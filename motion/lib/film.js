// lib/film.js — runtime comum dos filmes: canvas, assets, tipografia cinética, câmera sobre
// screenshots reais, cursor. Contrato: window.seek(t) pinta o quadro t. Nada de timers no render.
(function (root) {
  const { clamp, lerp, sp, spring, track, rng, easeOut } = root.M;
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

  // ── Marca Runa: um chão, uma tinta, um acento (bronze envelhecido) ──
  const C = {
    black: '#000000', ink: '#0B0B0A', night: '#121211', graphite: '#2A2927',
    stone: '#6E6A63', mist: '#A8A39A', paper: '#F3F0EA', tone: '#E8E4DC', white: '#FFFFFF',
    bronze: '#A27C4B', bronzeLight: '#C29A66',
    // aliases da versão anterior
    char: '#121211', muted: '#6E6A63', faint: '#A8A39A', gold: '#A27C4B',
    line: 'rgba(0,0,0,0.08)', lineInv: 'rgba(255,255,255,0.07)',
  };
  // Duas famílias: serifa de alto contraste para títulos, geométrica para dados e UI.
  const F = { serif: "'Bodoni Moda', serif", sans: "'Jost', sans-serif" };
  F.label = F.sans;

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
  function drawGrain(t, alpha = 0.05) {
    g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = 'overlay';
    g.fillStyle = g.createPattern(grain[Math.floor(t * 24) % 8], 'repeat'); g.fillRect(0, 0, W, H); g.restore();
  }

  // ── Fundos: cor chapada. (Grades e pontos decorativos saíram com a marca nova.) ──
  function bg(color) { g.fillStyle = color; g.fillRect(0, 0, W, H); }
  function gridTex() {}
  function dotTex() {}

  // ── Texto ──
  function font(size, fam = F.sans, weight = 400, italic = false) {
    return `${italic ? 'italic ' : ''}${weight} ${Math.round(size)}px ${fam}`;
  }
  // Tracking padrão: display em serifa fecha -0.02em; o resto fica neutro.
  const lsFor = (o, size) => o.ls ?? ((o.fam || F.sans) === F.serif && size >= 48 ? -0.02 * size : 0);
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
  // Rótulo: frase em caixa normal, tamanho legível (sem caixa-alta espaçada miúda).
  function label(str, x, y, o = {}) {
    text(str, x, y, { fam: F.sans, weight: o.weight || 500, size: o.size || 22 * U, color: o.color || C.stone, align: o.align, alpha: o.alpha });
  }

  // Maior tamanho (≤ size) em que todas as linhas cabem em maxW.
  function fit(lines, size, maxW, o = {}) {
    let s = size;
    for (const L of lines) {
      const w = measure(L, { size: s, fam: o.fam || F.serif, weight: o.weight || 400, italic: o.italic });
      if (w > maxW) s *= maxW / w;
    }
    return s;
  }

  // Tipografia cinética: cada palavra sobe de dentro de uma máscara da linha (mola pesada, sem overshoot)
  // e sai acelerando (ease-in) — a velocidade de saída entrega o movimento ao próximo plano.
  // lines: [{ words, size, fam, weight, italic, color }], entra em t0, sai em t1.
  function kinetic(t, lines, x, y, o = {}) {
    const t0 = o.t0 ?? 0, t1 = o.t1 ?? 1e9, stagger = o.stagger ?? 0.07, align = o.align || 'left';
    let yy = y, idx = 0;
    const nWords = lines.reduce((n, L) => n + L.words.split(' ').length, 0);
    for (const L of lines) {
      const size = L.size, lh = size * (L.lh || 1.06);
      const st = { size, fam: L.fam || F.serif, weight: L.weight || 400, italic: L.italic, ls: L.ls };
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
          // máscara alta o bastante para ascendentes, acentos (Á, Ê) e descendentes (g, p, ç)
          g.beginPath(); g.rect(xx - size * 0.2, yy - size * 1.12, ww + size * 0.4, size * 1.5); g.clip();
          text(w, xx, yy + off, { ...st, color: L.color || o.color || C.ink, alpha: L.alpha ?? 1, settled: Math.abs(off) < 1 });
          g.restore();
          if (AUD && Math.abs(off) < 1) {
            g.save(); g.font = font(size, st.fam, st.weight, st.italic); const mt = g.measureText(w); g.restore();
            if (yy + mt.actualBoundingBoxDescent > yy + size * 0.38 || mt.actualBoundingBoxAscent > size * 1.12)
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

  // Quebra de linha simples para parágrafos
  function wrap(str, maxW, o) {
    const out = []; let line = '';
    for (const w of str.split(' ')) {
      const test = line ? line + ' ' + w : w;
      if (measure(test, o) > maxW && line) { out.push(line); line = w; } else line = test;
    }
    if (line) out.push(line); return out;
  }

  // ── Marca: runa Raidō (ᚱ, o "R" do futhark) desenhada traço a traço + logotipo RUNA ──
  // p: 0→1 desenha; size = altura da haste.
  function rune(cx, cy, size, p, o = {}) {
    const h = size, w = size * 0.52, x0 = cx - w * 0.42, y0 = cy - h / 2;
    const segs = [
      [[x0, y0], [x0, y0 + h]],                              // haste
      [[x0, y0], [x0 + w, y0 + h * 0.25]],                    // ombro
      [[x0 + w, y0 + h * 0.25], [x0, y0 + h * 0.5]],          // bojo
      [[x0, y0 + h * 0.5], [x0 + w * 1.05, y0 + h]],          // perna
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
    // RUNA em Bodoni, caixa alta com respiro (é logotipo, não rótulo)
    text('RUNA', x, y, { size, fam: F.serif, weight: 500, ls: size * 0.22, color: o.color || C.ink, align: o.align || 'left', alpha: o.alpha });
  }

  // ── Formas ──
  function rrect(x, y, w, h, r) {
    g.beginPath(); g.roundRect(x, y, w, h, r);
  }
  function shadow(blur, oy, alpha) { g.shadowColor = `rgba(0,0,0,${alpha})`; g.shadowBlur = blur; g.shadowOffsetY = oy; }
  function noShadow() { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; }

  // ── "Tela": desenha a região `reg` de um screenshot dentro do retângulo `r` do canvas.
  // reg = { cx, cy, w } em pixels da imagem (altura sai do aspecto de r). Devolve o mapeador img→canvas.
  // Sem sombra por padrão: superfícies se separam por degrau de tom (o.mat), não por sombra.
  function screen(img, r, reg, o = {}) {
    const s = r.w / reg.w, rh = r.h / s;
    const sx = reg.cx - reg.w / 2, sy = reg.cy - rh / 2;
    g.save();
    if (o.shadow) shadow(o.shadowBlur ?? 80 * U, o.shadowY ?? 40 * U, o.shadowA ?? 0.28);
    rrect(r.x, r.y, r.w, r.h, o.radius ?? 4 * U); g.fillStyle = o.fill || '#000'; g.fill(); noShadow();
    g.clip();
    if (o.blur) g.filter = `blur(${o.blur}px)`;
    g.globalAlpha = o.alpha ?? 1;
    g.drawImage(img, sx, sy, reg.w, rh, r.x, r.y, r.w, r.h);
    audBox('ui', r.x, r.y, r.x + r.w, r.y + r.h);
    g.restore();
    return { x: (px) => r.x + (px - sx) * s, y: (py) => r.y + (py - sy) * s, s };
  }
  // Passe-partout: degrau de tom em volta de uma tela
  function mat(r, pad, color) { g.fillStyle = color; g.fillRect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2); }

  // ── Câmera cinematográfica: mola criticamente amortecida (sem overshoot) sobre keyframes ──
  // k baixo = mais "peso" de grua. z = d / (2√k) = 1.
  function camera(t, keys, k = 42) { return M.trackObj(t, keys, k, 2 * Math.sqrt(k)); }

  // ── Cursor (seta) + onda de clique ──
  function cursor(x, y, o = {}) {
    const s = (o.scale || 1) * 1.6 * U * (1 - 0.16 * (o.press || 0));
    // nunca sai da tela (nem do retângulo de recorte pedido)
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
  function ripple(x, y, dt, color = C.bronze) {
    if (dt < 0 || dt > 0.6) return;
    const p = easeOut(dt / 0.6);
    g.save(); g.globalAlpha = 1 - p; g.strokeStyle = color; g.lineWidth = 2.5 * U;
    g.beginPath(); g.arc(x, y, (10 + 44 * p) * U, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  // Caminho do cursor: keys [[t, {x,y}], ...]. Mola criticamente amortecida (k 150) = chega
  // rápido e assenta sem tremer; "press" afunda 16% nos cliques.
  function cursorAt(t, keys, clicks = []) {
    const p = M.trackObj(t, keys, 150, 2 * Math.sqrt(150));
    let press = 0; for (const ct of clicks) press = Math.max(press, clamp(1 - Math.abs(t - ct) / 0.12));
    return { ...p, press };
  }

  root.FILM_RT = { W, H, V, SQ, U, g, C, F, IMG, loadImages, drawGrain, bg, gridTex, dotTex, font, text, measure, label,
    fit, kinetic, para, wrap, rune, wordmark, rrect, shadow, noShadow, screen, mat, camera, cursor, ripple, cursorAt };
})(window);
