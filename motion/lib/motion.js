// lib/motion.js — primitivas de movimento. Tudo é função pura do tempo (seek(t) determinístico).
// Script clássico (não-módulo) para funcionar via file:// no Chromium headless; expõe window.M.
(function (root) {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const inv = (a, b, x) => clamp((x - a) / (b - a));

  // Mola amortecida em forma fechada, 0 → 1. k = rigidez, d = amortecimento.
  function spring(t, k = 170, d = 26) {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(k), z = d / (2 * w0);
    if (z < 1) {
      const wd = w0 * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  }

  // Derivada analítica da mola (velocidade instantânea d/dt) — para acoplar micro-tilt e blur em whip-pans.
  function springVel(t, k = 170, d = 26) {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(k), z = d / (2 * w0);
    if (z < 1) {
      const wd = w0 * Math.sqrt(1 - z * z);
      return (w0 * w0 / wd) * Math.exp(-z * w0 * t) * Math.sin(wd * t);
    }
    return w0 * w0 * t * Math.exp(-w0 * t);
  }

  // Presets de mola: UI ágil, padrão, pesado, brincalhão.
  const S = {
    snappy: [320, 30],  // botões, toggles, recoil de clique, bordas de ataque
    ui: [220, 26],      // cards, morph de pílulas, containers
    heavy: [120, 24],   // tipografia display grande, logotipo, Dossiê
    playful: [260, 14], // overshoot visível (usar apenas em aterrissagens pontuais)
  };
  const sp = (t, kind = 'ui') => spring(t, ...S[kind]);

  // Valor com vários alvos = soma de uma mola por mudança. keys: [[tempo, valor], ...]
  function track(t, keys, k = 170, d = 26) {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) v += (keys[i][1] - keys[i - 1][1]) * spring(t - keys[i][0], k, d);
    return v;
  }
  // Velocidade instantânea de um track (d/dt)
  function trackVel(t, keys, k = 170, d = 26) {
    let v = 0;
    for (let i = 1; i < keys.length; i++) v += (keys[i][1] - keys[i - 1][1]) * springVel(t - keys[i][0], k, d);
    return v;
  }
  // Igual a track, mas para objetos {x, y, w...}
  function trackObj(t, keys, k, d) {
    const out = {};
    for (const p of Object.keys(keys[0][1])) out[p] = track(t, keys.map(([tt, o]) => [tt, o[p]]), k, d);
    return out;
  }

  // Recuo curto de antecipação (0 → -pull → 0) imediatamente antes de t0.
  function anticipation(t, t0, dur = 0.14, pull = 0.12) {
    const p = (t - (t0 - dur)) / dur;
    if (p <= 0 || p >= 1) return 0;
    return -pull * Math.sin(Math.PI * p);
  }

  // Raio concêntrico para elementos internos aninhados (r_interno = r_externo - padding).
  const innerRadius = (outerR, pad = 0) => Math.max(0, outerR - pad);

  // Morph físico de retângulo { x, y, w, h, r } entre dois estados com mola.
  function morph(t, t0, fromRect, toRect, kind = 'ui') {
    const p = sp(t - t0, kind);
    return {
      x: lerp(fromRect.x, toRect.x, p),
      y: lerp(fromRect.y, toRect.y, p),
      w: lerp(fromRect.w, toRect.w, p),
      h: lerp(fromRect.h, toRect.h, p),
      r: lerp(fromRect.r ?? 0, toRect.r ?? fromRect.r ?? 0, p),
      p,
    };
  }

  // Odômetro tabular: devolve cada caractere/dígito e sua fração vertical (0..1) sem pular largura.
  function odometerDigits(t, t0, fromVal, toVal, o = {}) {
    const p = clamp(sp(t - t0, o.kind || 'ui'), 0, 1);
    const val = lerp(fromVal, toVal, p);
    const decimals = o.decimals ?? 0;
    const minDigits = o.minDigits ?? String(Math.max(Math.abs(Math.round(fromVal)), Math.abs(Math.round(toVal)))).length;
    const formatted = Math.abs(val).toFixed(decimals);
    const [intPart, decPart] = formatted.split('.');
    const paddedInt = intPart.padStart(minDigits, '0');
    const sep = o.thousandSep ?? '';
    const groupedInt = sep ? paddedInt.replace(/\B(?=(\d{3})+(?!\d))/g, sep) : paddedInt;
    const fullStr = decPart !== undefined ? `${groupedInt}${o.decimalSep ?? ','}${decPart}` : groupedInt;

    const absVal = Math.abs(val);
    const scale = Math.pow(10, decimals);
    const scaled = absVal * scale;
    const cols = [];
    let digitIdxFromRight = fullStr.replace(/[^0-9]/g, '').length - 1;

    for (let i = 0; i < fullStr.length; i++) {
      const ch = fullStr[i];
      if (ch < '0' || ch > '9') {
        cols.push({ isDigit: false, ch, curr: ch, next: ch, frac: 0 });
        continue;
      }
      const place = Math.pow(10, digitIdxFromRight);
      const raw = scaled / place;
      const base = Math.floor(raw);
      const rem = raw - base;
      // Colunas superiores só rolam nos últimos 15% da virada para imitar odômetro mecânico real
      const frac = digitIdxFromRight === 0 ? rem : clamp((rem - 0.85) / 0.15);
      const curr = base % 10;
      const next = (curr + 1) % 10;
      cols.push({ isDigit: true, ch, curr: String(curr), next: String(next), frac });
      digitIdxFromRight--;
    }
    return { val, p, cols, text: fullStr };
  }

  // Oscilação pendular amortecida determinística (em radianos) para assentamento tátil sutil.
  function pendulum(t, t0, amp = 0.08, freq = 1.6, damping = 2.6) {
    const dt = t - t0;
    if (dt <= 0) return 0;
    return amp * Math.exp(-damping * dt) * Math.sin(Math.PI * 2 * freq * dt);
  }

  // Indicador de aba que estica: borda de ataque mais rígida que a de fuga.
  function indicator(t, stops, width = 120) {
    const lead = track(t, stops, 320, 30);
    const trail = track(t, stops, 140, 22);
    return { left: Math.min(lead, trail), right: Math.max(lead, trail) + width };
  }

  // Texto dentro de uma caixa que muda: entra depois da mudança começar, sai antes da próxima.
  function swapAlpha(t, tIn, tOut) {
    return Math.min(clamp((t - tIn - 0.08) / 0.12), clamp((tOut - 0.1 - t) / 0.1));
  }

  const loopT = (t, dur) => ((t % dur) + dur) % dur;

  // Ruído com semente (mulberry32) — nunca Math.random.
  function rng(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Easings só para coisas que não são "movimento físico" (opacidade, máscaras).
  const easeOut = (p) => 1 - Math.pow(1 - clamp(p), 3);
  const easeInOut = (p) => { p = clamp(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };

  root.M = {
    clamp, lerp, inv, spring, springVel, sp, S,
    track, trackVel, trackObj, anticipation, innerRadius, morph, odometerDigits, pendulum,
    indicator, swapAlpha, loopT, rng, easeOut, easeInOut,
  };
})(typeof window !== 'undefined' ? window : globalThis);
