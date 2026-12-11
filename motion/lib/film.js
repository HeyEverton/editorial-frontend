// lib/film.js — runtime comum dos filmes Runa 2.0: canvas, assets, tipografia cinética,
// câmera contínua com micro-tilt, morph de estado, odômetro tabular, logo oficial e cursor tátil.
// Contrato: window.seek(t) pinta o quadro t. Nada de timers ou Math.random no render.
(function (root) {
  const { clamp, lerp, sp, spring, track, trackVel, trackObj, innerRadius, morph, odometerDigits, swapAlpha, rng, easeOut } = root.M;
  const q = new URLSearchParams(location.search);
  const W = +(q.get('w') || 1920), H = +(q.get('h') || 1080);
  const c = document.getElementById('c');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const V = H > W * 1.2, SQ = !V && H > W * 0.8;      // vertical / quadrado / horizontal
  const U = Math.min(W, H) / 1080;                     // unidade de escala tipográfica

  // ── Auditoria (?audit=1): cada texto, tela e cursor registra a caixa real (com transformação)
  // para o audit.mjs checar letras cortadas, cursor fora da tela e sobreposições. ──
  const AUD = q.get('audit') ? [] : null;
  function audBox(kind, x0, y0, x1, y1, extra = {}) {
    if (!AUD) return;
    const m = g.getTransform();
    const pts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    AUD.push({ kind, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), a: g.globalAlpha, ...extra });
  }
  root.AUDIT_FRAME = () => { const r = AUD ? AUD.slice() : []; if (AUD) AUD.length = 0; return r; };

  // ── Marca Runa 2.0 ("Ateliê Papel & Nanquim") + aliases retrocompatíveis ──
  const C = {
    paper: '#F5F0E6',
    elevated: '#FAF7F2',
    subtle: '#EBE4D7',
    tone: '#EBE4D7',
    ink: '#1A1817',
    inkHover: '#2D2926',
    graphite: '#57524C',
    stone: '#8C857D',
    mist: '#B8B1A6',
    border: '#DDD5C7',
    darkBg: '#161413',
    night: '#161413',
    darkSurface: '#1F1C1A',
    darkHover: '#2A2623',
    darkBorder: '#332E2B',
    black: '#000000',
    white: '#FFFFFF',
    success: '#2E6F4E',
    successLight: '#7CCBA2',
    // aliases de filmes v1
    bronze: '#A27C4B',
    bronzeLight: '#C29A66',
    char: '#161413',
    muted: '#8C857D',
    faint: '#B8B1A6',
    gold: '#A27C4B',
    line: 'rgba(26,24,23,0.10)',
    lineInv: 'rgba(245,240,230,0.10)',
  };

  // Três famílias oficiais Runa 2.0: Fraunces (display editorial), Plus Jakarta Sans (UI/corpo), JetBrains Mono (dados/tags).
  const F = {
    serif: "'Fraunces', Georgia, serif",
    sans: "'Plus Jakarta Sans', system-ui, sans-serif",
    mono: "'JetBrains Mono', monospace",
    label: "'Plus Jakarta Sans', system-ui, sans-serif",
  };

  // ── Pré-compila os paths vetoriais oficiais da logo Runa 2.0 (se runa-logo-paths.js estiver carregado) ──
  let LOGO_PATHS = null;
  function getLogoPaths() {
    if (LOGO_PATHS) return LOGO_PATHS;
    if (!root.RUNA_LOGO || typeof Path2D === 'undefined') return null;
    LOGO_PATHS = {
      viewBox: root.RUNA_LOGO.viewBox,
      rays: root.RUNA_LOGO.rays.map((d) => new Path2D(d)),
      cloud: root.RUNA_LOGO.cloud.map((d) => new Path2D(d)),
      filament: root.RUNA_LOGO.filament.map((d) => new Path2D(d)),
      wordmark: root.RUNA_LOGO.wordmark.map((d) => new Path2D(d)),
    };
    return LOGO_PATHS;
  }

  // ── Assets ──
  const IMG = {};
  function loadImages(map) {
    return Promise.all(Object.entries(map).map(([k, src]) => new Promise((res, rej) => {
      const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => rej(new Error('img ' + src)); im.src = src;
    })));
  }

  // ── Grão de filme pré-gerado com semente (8 tiles, troca a 24 fps) ──
  const grain = [];
  (function () {
    const r = rng(42);
    for (let i = 0; i < 8; i++) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const x = cv.getContext('2d'), d = x.createImageData(256, 256);
      for (let p = 0; p < d.data.length; p += 4) { const v = r() * 255; d.data[p] = d.data[p + 1] = d.data[p + 2] = v; d.data[p + 3] = 255; }
      x.putImageData(d, 0, 0); grain.push(cv);
    }
  })();
  function drawGrain(t, alpha = 0.045) {
    g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = 'overlay';
    g.fillStyle = g.createPattern(grain[Math.floor(t * 24) % 8], 'repeat'); g.fillRect(0, 0, W, H); g.restore();
  }

  // ── Fundos: cor chapada (sem grades/texturas decorativas) ──
  function bg(color) { g.fillStyle = color; g.fillRect(0, 0, W, H); }
  function gridTex() {}
  function dotTex() {}

  // ── Texto ──
  function font(size, fam = F.sans, weight = 400, italic = false) {
    return `${italic ? 'italic ' : ''}${weight} ${Math.round(size)}px ${fam}`;
  }
  // Tracking padrão: Fraunces display fecha -0.025em; o resto fica neutro.
  const lsFor = (o, size) => o.ls ?? ((o.fam || F.sans) === F.serif && size >= 44 ? -0.025 * size : 0);
  function text(str, x, y, o = {}) {
    const size = o.size || 32 * U;
    g.save();
    g.font = font(size, o.fam || F.sans, o.weight || 400, o.italic);
    g.letterSpacing = lsFor(o, size) + 'px';
    g.fillStyle = o.color || C.ink; g.globalAlpha *= (o.alpha ?? 1);
    g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
    g.fillText(str, x, y);
    if (AUD && str.trim()) {
      const mt = g.measureText(str);
      audBox('text', x - mt.actualBoundingBoxLeft, y - mt.actualBoundingBoxAscent, x + mt.actualBoundingBoxRight, y + mt.actualBoundingBoxDescent,
        { str, settled: o.settled ?? true, inUI: !!o.inUI, size });
    }
    g.restore();
  }
  function measure(str, o = {}) {
    const size = o.size || 32 * U;
    g.save(); g.font = font(size, o.fam || F.sans, o.weight || 400, o.italic);
    g.letterSpacing = lsFor(o, size) + 'px'; const w = g.measureText(str).width; g.restore(); return w;
  }
  function label(str, x, y, o = {}) {
    text(str, x, y, { fam: F.sans, weight: o.weight || 500, size: o.size || 22 * U, color: o.color || C.stone, align: o.align, alpha: o.alpha });
  }

  // Maior tamanho (≤ size) em que todas as linhas cabem em maxW.
  function fit(lines, size, maxW, o = {}) {
    let s = size;
    for (const L of lines) {
      const w = measure(L, { size: s, fam: o.fam || F.serif, weight: o.weight || 600, italic: o.italic });
      if (w > maxW) s *= maxW / w;
    }
    return s;
  }

  // Tipografia cinética: cada palavra sobe de dentro de uma máscara da linha (mola pesada, sem overshoot)
  // e sai acelerando (ease-in) — a velocidade de saída entrega o movimento ao próximo plano.
  function kinetic(t, lines, x, y, o = {}) {
    const t0 = o.t0 ?? 0, t1 = o.t1 ?? 1e9, stagger = o.stagger ?? 0.07, align = o.align || 'left';
    let yy = y, idx = 0;
    const nWords = lines.reduce((n, L) => n + L.words.split(' ').length, 0);
    for (const L of lines) {
      const size = L.size, lh = size * (L.lh || 1.06);
      const st = { size, fam: L.fam || F.serif, weight: L.weight || 600, italic: L.italic, ls: L.ls };
      const words = L.words.split(' ');
      const total = measure(L.words, st);
      let xx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
      const space = measure(' ', st);
      for (const w of words) {
        const ww = measure(w, st);
        const pin = sp(t - t0 - idx * stagger, o.kind || 'heavy');
        const pout = clamp((t - t1 + (o.outStagger ?? 0.025) * (nWords - idx)) / 0.3);
        const off = (1 - pin) * size * 1.25 - pout * pout * pout * size * 1.25;
        if (pin > 0.001 && pout < 1) {
          g.save();
          // máscara generosa para ascendentes, acentos (Á, Ê, Ã) e descendentes (g, p, ç)
          g.beginPath(); g.rect(xx - size * 0.2, yy - size * 1.15, ww + size * 0.4, size * 1.55); g.clip();
          text(w, xx, yy + off, { ...st, color: L.color || o.color || C.ink, alpha: L.alpha ?? 1, settled: Math.abs(off) < 1 });
          g.restore();
          if (AUD && Math.abs(off) < 1) {
            g.save(); g.font = font(size, st.fam, st.weight, st.italic); const mt = g.measureText(w); g.restore();
            if (yy + mt.actualBoundingBoxDescent > yy + size * 0.4 || mt.actualBoundingBoxAscent > size * 1.15)
              audBox('maskcut', xx, yy - size, xx + ww, yy, { str: w });
          }
        }
        xx += ww + space; idx++;
      }
      yy += lh;
    }
    return yy;
  }

  // Parágrafo que sobe 24 px com opacidade, linha a linha (stagger de 70 ms).
  function para(t, lines, x, y, o = {}) {
    const lh = o.lh || o.size * 1.45, t0 = o.t0 ?? 0, t1 = o.t1 ?? 1e9;
    lines.forEach((ln, i) => {
      const pin = sp(t - t0 - i * 0.07, 'ui');
      const pout = clamp((t - t1 + (lines.length - i) * 0.03) / 0.25);
      const a = clamp(pin * 1.4) * (1 - pout);
      if (a <= 0) return;
      text(ln, x, y + i * lh + (1 - pin) * 24 * U - pout * pout * 24 * U, { ...o, alpha: a * (o.alpha ?? 1), settled: pin > 0.99 && pout === 0 });
    });
    return y + lines.length * lh;
  }

  function wrap(str, maxW, o) {
    const out = []; let line = '';
    for (const w of str.split(' ')) {
      const test = line ? line + ' ' + w : w;
      if (measure(test, o) > maxW && line) { out.push(line); line = w; } else line = test;
    }
    if (line) out.push(line); return out;
  }

  // ── Odômetro tabular: números com coluna de largura fixa e rolagem vertical mascarada ──
  function odometer(t, t0, fromVal, toVal, x, y, o = {}) {
    const size = o.size || 64 * U;
    const fam = o.fam || F.serif;
    const weight = o.weight || 700;
    const color = o.color || C.ink;
    const prefix = o.prefix || '';
    const suffix = o.suffix || '';
    const st = { size, fam, weight, italic: o.italic, ls: 0 };
    const digitW = measure('8', st) * 1.04;
    const od = odometerDigits(t, t0, fromVal, toVal, o);
    const prefW = prefix ? measure(prefix, st) : 0;
    const suffW = suffix ? measure(suffix, st) : 0;
    const colWidths = od.cols.map((col) => (col.isDigit ? digitW : measure(col.ch, st)));
    const totalW = prefW + colWidths.reduce((a, b) => a + b, 0) + suffW;
    let cx = o.align === 'center' ? x - totalW / 2 : o.align === 'right' ? x - totalW : x;

    g.save();
    g.globalAlpha *= (o.alpha ?? 1);
    if (prefix) {
      text(prefix, cx, y, { ...st, color, settled: od.p > 0.99, inUI: o.inUI });
      cx += prefW;
    }
    const lh = size * 1.15;
    od.cols.forEach((col, i) => {
      const cw = colWidths[i];
      if (!col.isDigit) {
        text(col.ch, cx, y, { ...st, color, settled: od.p > 0.99, inUI: o.inUI });
      } else {
        g.save();
        g.beginPath();
        g.rect(cx - 2, y - size * 0.95, cw + 4, size * 1.25);
        g.clip();
        const dy = col.frac * lh;
        text(col.curr, cx + cw / 2, y - dy, { ...st, color, align: 'center', settled: od.p > 0.99 && col.frac < 0.01, inUI: o.inUI });
        if (col.frac > 0.005) {
          text(col.next, cx + cw / 2, y + lh - dy, { ...st, color, align: 'center', settled: false, inUI: o.inUI });
        }
        g.restore();
      }
      cx += cw;
    });
    if (suffix) {
      text(suffix, cx, y, { ...st, color, settled: od.p > 0.99, inUI: o.inUI });
    }
    g.restore();
    return { width: totalW, value: od.val, text: `${prefix}${od.text}${suffix}` };
  }

  // ── Logo oficial Runa 2.0 (Nuvem-Lâmpada + Wordmark RUNA em Path2D) ──
  // variant: 'stacked' | 'horizontal' | 'icon' | 'wordmark'
  // p: 0→1 revela em estágios (nuvem/filamento → wordmark → raios com pop)
  function runaLogo(x, y, height, o = {}) {
    const lp = getLogoPaths();
    const variant = o.variant || 'stacked';
    const color = o.color || C.ink;
    const p = clamp(o.p ?? 1, 0, 1);
    const align = o.align || 'left';
    if (!lp) {
      wordmark(x, y + height * 0.78, height * 0.72, { color, align, alpha: (o.alpha ?? 1) * p });
      return { width: height * 1.8, height };
    }

    const drawGroup = (paths, alpha = 1, scaleX = 1, scaleY = 1, ox = 0, oy = 0) => {
      if (alpha <= 0.005) return;
      g.save();
      g.globalAlpha *= alpha;
      if (scaleX !== 1 || scaleY !== 1) {
        g.translate(ox, oy);
        g.scale(scaleX, scaleY);
        g.translate(-ox, -oy);
      }
      g.fillStyle = color;
      for (const path of paths) g.fill(path);
      g.restore();
    };

    const pIcon = easeOut(clamp(p / 0.55));
    const pWord = easeOut(clamp((p - 0.18) / 0.55));
    const pRays = sp(Math.max(0, (p - 0.52) / 0.48), 'snappy');

    g.save();
    g.globalAlpha *= (o.alpha ?? 1);

    if (variant === 'horizontal') {
      const [, , iw, ih] = lp.viewBox.icon;
      const [, , ww, wh] = lp.viewBox.wordmark;
      const iconH = height * 0.94, wordH = height * 0.86, gap = height * 0.28;
      const sIcon = iconH / ih, sWord = wordH / wh;
      const totalW = iw * sIcon + gap + ww * sWord;
      const x0 = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;

      // Ícone à esquerda
      g.save();
      g.translate(x0, y + (height - iconH) / 2);
      g.scale(sIcon, sIcon);
      g.translate(-lp.viewBox.icon[0], -lp.viewBox.icon[1]);
      drawGroup(lp.cloud, pIcon);
      drawGroup(lp.filament, pIcon);
      drawGroup(lp.rays, clamp(pRays), 0.85 + 0.15 * pRays, 0.85 + 0.15 * pRays, 610, 82);
      g.restore();

      // Wordmark à direita (revelação mascarada)
      const wx0 = x0 + iw * sIcon + gap;
      g.save();
      g.beginPath();
      g.rect(wx0 - 4, y - 4, (ww * sWord + 8) * pWord, height + 8);
      g.clip();
      g.translate(wx0 + (1 - pWord) * -18 * U, y + (height - wordH) / 2);
      g.scale(sWord, sWord);
      g.translate(-lp.viewBox.wordmark[0], -lp.viewBox.wordmark[1]);
      drawGroup(lp.wordmark, clamp(pWord * 1.4));
      g.restore();

      g.restore();
      return { width: totalW, height };
    }

    const vb = variant === 'icon' ? lp.viewBox.icon : variant === 'wordmark' ? lp.viewBox.wordmark : lp.viewBox.full;
    const scale = height / vb[3];
    const totalW = vb[2] * scale;
    const x0 = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;

    g.translate(x0, y);
    g.scale(scale, scale);
    g.translate(-vb[0], -vb[1]);

    if (variant !== 'wordmark') {
      drawGroup(lp.cloud, pIcon);
      drawGroup(lp.filament, pIcon);
      drawGroup(lp.rays, clamp(pRays), 0.85 + 0.15 * pRays, 0.85 + 0.15 * pRays, 610, 82);
    }
    if (variant !== 'icon') {
      drawGroup(lp.wordmark, pWord);
    }

    g.restore();
    return { width: totalW, height };
  }

  // Retrocompatibilidade para filmes que chamam rune() / wordmark(): agora desenham a marca oficial Runa 2.0!
  function rune(cx, cy, size, p = 1, o = {}) {
    if (getLogoPaths()) {
      return runaLogo(cx, cy - size / 2, size, { variant: 'icon', align: 'center', color: o.color || C.ink, p, alpha: o.alpha });
    }
    const h = size, w = size * 0.52, x0 = cx - w * 0.42, y0 = cy - h / 2;
    const segs = [
      [[x0, y0], [x0, y0 + h]],
      [[x0, y0], [x0 + w, y0 + h * 0.25]],
      [[x0 + w, y0 + h * 0.25], [x0, y0 + h * 0.5]],
      [[x0, y0 + h * 0.5], [x0 + w * 1.05, y0 + h]],
    ];
    g.save(); g.strokeStyle = o.color || C.ink; g.lineWidth = o.lw || size * 0.075;
    g.lineCap = 'round'; g.lineJoin = 'round';
    segs.forEach(([a, b], i) => {
      const s = clamp(p * segs.length - i * (o.overlap ?? 0.85));
      if (s <= 0) return;
      const e = easeOut(clamp(s));
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], b[0], e), lerp(a[1], b[1], e)); g.stroke();
    });
    g.restore();
  }
  function wordmark(x, y, size, o = {}) {
    if (getLogoPaths() && !o.forceText) {
      return runaLogo(x, y - size * 0.82, size * 0.96, { variant: 'wordmark', align: o.align || 'left', color: o.color || C.ink, p: o.p ?? 1, alpha: o.alpha });
    }
    text('RUNA', x, y, { size, fam: F.serif, weight: 700, ls: size * 0.14, color: o.color || C.ink, align: o.align || 'left', alpha: o.alpha });
  }

  // ── Formas ──
  function rrect(x, y, w, h, r) {
    g.beginPath(); g.roundRect(x, y, w, h, r);
  }
  function shadow(blur, oy, alpha) { g.shadowColor = `rgba(0,0,0,${alpha})`; g.shadowBlur = blur; g.shadowOffsetY = oy; }
  function noShadow() { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; }

  // ── Morph físico de pílula / botão com raio concêntrico e crossfade limpo (zero snap) ──
  function pillMorph(t, t0, rectA, rectB, labelA, labelB, o = {}) {
    const m = morph(t, t0, rectA, rectB, o.kind || 'snappy');
    const fillA = o.fillA || C.elevated, fillB = o.fillB || C.ink;
    const textA = o.textA || C.ink, textB = o.textB || C.paper;
    const switched = m.p > 0.5;
    const pad = o.pad ?? 0;
    const rad = pad ? innerRadius(m.r, pad) : m.r;

    g.save();
    g.globalAlpha *= (o.alpha ?? 1);
    rrect(m.x, m.y, m.w, m.h, rad);
    g.fillStyle = switched ? fillB : fillA;
    g.fill();
    if (o.border) {
      g.lineWidth = (o.borderW ?? 1.5) * U;
      g.strokeStyle = o.borderColor || C.ink;
      g.stroke();
    }
    g.clip();

    const aOut = clamp(1 - (t - t0) / 0.1);
    const aIn = clamp((t - t0 - 0.08) / 0.14);
    const fontSize = o.fontSize || 22 * U;
    const cy = m.y + m.h / 2 + fontSize * 0.34;
    if (aOut > 0.01) {
      text(labelA, m.x + m.w / 2, cy - (1 - aOut) * 8 * U, {
        size: fontSize, fam: o.fam || F.sans, weight: o.weight || 600, color: textA, align: 'center', alpha: aOut, settled: aOut > 0.98, inUI: true,
      });
    }
    if (aIn > 0.01) {
      text(labelB, m.x + m.w / 2, cy + (1 - aIn) * 8 * U, {
        size: fontSize, fam: o.fam || F.sans, weight: o.weight || 600, color: textB, align: 'center', alpha: aIn, settled: aIn > 0.98, inUI: true,
      });
    }
    g.restore();
    return m;
  }

  // ── "Tela": desenha a região `reg` de um screenshot dentro do retângulo `r` do canvas.
  // Suporta micro-tilt (`rot`), escala tátil (`scale`), borda e foco seletivo (`dimOutside`).
  function screen(img, r, reg, o = {}) {
    const s = r.w / reg.w, rh = r.h / s;
    const sx = reg.cx - reg.w / 2, sy = reg.cy - rh / 2;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const rot = o.rot ?? reg.rot ?? 0;
    const sc = o.scale ?? 1;

    if (o.dimOutside) {
      g.save();
      g.fillStyle = o.dimColor || 'rgba(22,20,19,0.52)';
      g.globalAlpha *= o.dimOutside;
      g.fillRect(0, 0, W, H);
      g.restore();
    }

    g.save();
    if (rot || sc !== 1) {
      g.translate(cx, cy);
      if (rot) g.rotate(rot);
      if (sc !== 1) g.scale(sc, sc);
      g.translate(-cx, -cy);
    }
    if (o.shadow) shadow(o.shadowBlur ?? 80 * U, o.shadowY ?? 40 * U, o.shadowA ?? 0.28);
    rrect(r.x, r.y, r.w, r.h, o.radius ?? 12 * U); g.fillStyle = o.fill || C.darkBg; g.fill(); noShadow();
    g.save();
    g.clip();
    if (o.blur) g.filter = `blur(${o.blur}px)`;
    g.globalAlpha *= (o.alpha ?? 1);
    g.drawImage(img, sx, sy, reg.w, rh, r.x, r.y, r.w, r.h);
    audBox('ui', r.x, r.y, r.x + r.w, r.y + r.h);
    g.restore();
    if (o.border) {
      rrect(r.x, r.y, r.w, r.h, o.radius ?? 12 * U);
      g.lineWidth = (o.borderW ?? 1.5) * U;
      g.strokeStyle = o.borderColor || C.border;
      g.stroke();
    }
    g.restore();
    return { x: (px) => r.x + (px - sx) * s, y: (py) => r.y + (py - sy) * s, s };
  }
  function mat(r, pad, color, radius = 0) {
    g.save();
    g.fillStyle = color;
    if (radius) { rrect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, radius); g.fill(); }
    else g.fillRect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
    g.restore();
  }

  // ── Câmera cinematográfica: mola criticamente amortecida (sem overshoot) sobre keyframes ──
  function camera(t, keys, k = 42) { return trackObj(t, keys, k, 2 * Math.sqrt(k)); }

  // Câmera contínua com whip-pan e micro-tilt acoplado à velocidade real (zera ao pousar).
  function whipCamera(t, keys, o = {}) {
    const k = o.k ?? 72;
    const d = 2 * Math.sqrt(k);
    const cam = trackObj(t, keys, k, d);
    const vx = trackVel(t, keys.map(([tt, v]) => [tt, v.cx]), k, d);
    const maxTilt = o.maxTilt ?? 0.055; // ~3.1° máximo
    const tiltFactor = o.tiltFactor ?? 0.000045;
    cam.rot = clamp(-vx * tiltFactor, -maxTilt, maxTilt);
    return cam;
  }

  // Escala tátil de botão/card durante cliques (recoil 0.97 → 1.0)
  function pressScale(t, clicks = [], depth = 0.03) {
    let press = 0;
    for (const ct of clicks) press = Math.max(press, clamp(1 - Math.abs(t - ct) / 0.11));
    return 1 - depth * press;
  }

  // ── Cursor (seta) + onda de clique ──
  function cursor(x, y, o = {}) {
    const s = (o.scale || 1) * 1.6 * U * (1 - 0.16 * (o.press || 0));
    const b = o.bounds || { x: 0, y: 0, w: W, h: H };
    x = clamp(x, b.x + 4 * U, b.x + b.w - 30 * s); y = clamp(y, b.y + 4 * U, b.y + b.h - 30 * s);
    if ((o.alpha ?? 1) > 0.05) audBox('cursor', x, y, x + 16 * s, y + 26 * s);
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = o.alpha ?? 1;
    shadow(6, 2, 0.3);
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(0, 22); g.lineTo(5.5, 17); g.lineTo(9.5, 26); g.lineTo(13, 24.5); g.lineTo(9, 16); g.lineTo(16, 16); g.closePath();
    g.fillStyle = o.dark ? '#fff' : '#000'; g.fill(); noShadow();
    g.lineWidth = 1.4; g.strokeStyle = o.dark ? '#000' : '#fff'; g.stroke();
    g.restore();
    return { x, y };
  }
  function ripple(x, y, dt, color = C.ink) {
    if (dt < 0 || dt > 0.6) return;
    const p = easeOut(dt / 0.6);
    g.save(); g.globalAlpha = 1 - p; g.strokeStyle = color; g.lineWidth = 2.5 * U;
    g.beginPath(); g.arc(x, y, (10 + 44 * p) * U, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  function cursorAt(t, keys, clicks = []) {
    const p = trackObj(t, keys, 150, 2 * Math.sqrt(150));
    let press = 0; for (const ct of clicks) press = Math.max(press, clamp(1 - Math.abs(t - ct) / 0.12));
    return { ...p, press };
  }

  root.FILM_RT = {
    W, H, V, SQ, U, g, C, F, IMG, loadImages, drawGrain, bg, gridTex, dotTex, font, text, measure, label,
    fit, kinetic, para, wrap, odometer, runaLogo, rune, wordmark, rrect, shadow, noShadow,
    pillMorph, screen, mat, camera, whipCamera, pressScale, cursor, ripple, cursorAt,
  };
})(window);
