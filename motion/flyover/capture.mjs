import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_DIR = 'C:/projetos/editorial-frontend/motion/flyover';
const CAP_DIR = path.join(BASE_DIR, 'capture');
const LAYERS_DIR = path.join(CAP_DIR, 'layers');
fs.rmSync(LAYERS_DIR, { recursive: true, force: true });
fs.mkdirSync(LAYERS_DIR, { recursive: true });

const PAD = 28; // CSS px padding around each isolated layer

const browser = await chromium.launch({
  headless: true,
  executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1248', 'chrome-win64', 'chrome.exe'),
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2
});

const page = await context.newPage();

// Intercept setInterval on presets or timers? Better: let page load, scroll all the way down, then freeze animations & timers cleanly.
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 30000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);

// Scroll slowly to the bottom once so lazy images and scroll animations finish
await page.evaluate(async () => {
  document.documentElement.style.scrollBehavior = 'auto';
  for (let y = 0; y <= document.body.scrollHeight + 900; y += 350) {
    window.scrollTo(0, y);
    await new Promise(r => setTimeout(r, 90));
  }
  await new Promise(r => setTimeout(r, 700));
  window.scrollTo(0, 0);
  await new Promise(r => setTimeout(r, 300));
});

// Clear all active JS intervals/timeouts so preset switcher won't flip mid-capture
await page.evaluate(() => {
  const maxId = window.setInterval(() => {}, 10000);
  for (let i = 1; i <= maxId; i++) {
    window.clearInterval(i);
    window.clearTimeout(i);
  }
});

// Select MINIMAL SAND preset explicitly (click its button so it's deterministic)
const minimalBtn = page.locator('#presets button', { hasText: 'MINIMAL SAND' }).first();
if (await minimalBtn.count() > 0) {
  await minimalBtn.click();
  await page.waitForTimeout(350);
}

// Seek hero video to 15.5s (sharpest, 100% PT-BR Dossiê Clínica Lumière frame) and freeze
await page.evaluate(async () => {
  const v = document.querySelector('video');
  if (v) {
    v.pause();
    v.muted = true;
    v.currentTime = 15.5;
    await new Promise(r => {
      const done = () => r();
      v.addEventListener('seeked', done, { once: true });
      setTimeout(done, 1200);
    });
    // Wait two rAFs to guarantee decoded video frame is composited
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  }
});

// Freeze layout, pin fixed nav to top of document, hide fixed noise SVG, localize "SCROLL" -> "ROLE"
const pageMeta = await page.evaluate(() => {
  // Disable all transitions/animations
  const st = document.createElement('style');
  st.id = '__capture_freeze__';
  st.textContent = `
    *, *::before, *::after {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
    html, body {
      overflow-x: hidden !important;
    }
  `;
  document.head.appendChild(st);

  // Convert fixed nav to absolute at top=0 so it renders cleanly once at page top
  const nav = document.querySelector('nav.runa-nav');
  if (nav) {
    nav.style.position = 'absolute';
    nav.style.top = '0px';
    nav.style.left = '0px';
    nav.style.right = '0px';
    nav.style.width = '1440px';
    nav.style.backdropFilter = 'none';
    nav.style.backgroundColor = 'rgba(250, 247, 242, 0.96)';
  }

  // Hide fixed full-viewport SVG noise overlays (prevent tiling seam across bands)
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') {
      el.style.display = 'none';
    }
  }

  // Localize the tiny "SCROLL" text at the bottom of hero to "ROLE" so 100% of text is PT-BR
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && /^\s*scroll\s*$/i.test(node.nodeValue)) {
      node.nodeValue = node.nodeValue.replace(/scroll/i, 'ROLE');
    }
  }

  window.scrollTo(0, 0);

  return {
    width: 1440,
    height: document.body.scrollHeight,
    bg: getComputedStyle(document.body).backgroundColor
  };
});

console.log('LOCKED_PAGE_META:', JSON.stringify(pageMeta));

// Tag all 26 disjoint liftable elements with data-layer and collect exact rects + section landmarks
const captureSpec = await page.evaluate(() => {
  const sections = Array.from(document.querySelectorAll('section'));
  const rectOf = el => {
    const r = el.getBoundingClientRect();
    return {
      x: r.left + window.scrollX,
      y: r.top + window.scrollY,
      w: r.width,
      h: r.height
    };
  };

  const layers = [];
  const mark = (el, id, group, role) => {
    if (!el) {
      console.warn('MISSING LAYER:', id);
      return;
    }
    el.setAttribute('data-layer', id);
    const r = rectOf(el);
    const cs = getComputedStyle(el);
    layers.push({
      id,
      group,
      role,
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.w),
      h: Math.round(r.h),
      radius: parseFloat(cs.borderTopLeftRadius) || 0,
      bg: cs.backgroundColor
    });
  };

  const isStyledBox = el => {
    const cs = getComputedStyle(el);
    const hasBg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
    const hasBorder = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopColor !== 'rgba(0, 0, 0, 0)';
    return hasBg || hasBorder;
  };
  const dedupeOutermost = list => {
    const styled = list.filter(isStyledBox);
    return styled.filter(el => !styled.some(other => other !== el && other.contains(el)));
  };

  // --- Section 0: Hero ---
  const s0 = sections[0];
  const s0All = Array.from(s0.querySelectorAll('div, button, a'));
  const heroBadge = s0All.find(el => el.tagName === 'DIV' && el.innerText.trim() === 'PARA SOCIAL MEDIAS E DESIGNERS' && isStyledBox(el));
  const heroBtnPrimary = Array.from(s0.querySelectorAll('button, a')).find(el => el.innerText.includes('TESTAR GRÁTIS'));
  const heroBtnSecondary = Array.from(s0.querySelectorAll('button, a')).find(el => el.innerText.includes('Ver como funciona'));
  const heroVideo = s0.querySelector('video');
  // Find the outer dark browser mockup frame wrapping the video (w ~ 860, h ~ 525)
  let heroMockup = heroVideo ? heroVideo.parentElement : null;
  while (heroMockup && heroMockup !== s0) {
    const r = rectOf(heroMockup);
    if (r.w >= 840 && r.w <= 920 && r.h >= 480 && r.h <= 600 && isStyledBox(heroMockup)) break;
    heroMockup = heroMockup.parentElement;
  }
  mark(heroBadge, 'hero-badge', 'hero', 'hero-chip');
  mark(heroBtnPrimary, 'hero-cta', 'hero', 'hero-button');
  mark(heroBtnSecondary, 'hero-cta-secondary', 'hero', 'hero-chip');
  mark(heroMockup, 'hero-mockup', 'hero', 'hero-mockup');

  // --- Section 1: #solucao (5 step cards) ---
  const s1 = sections[1];
  const s1Cards = dedupeOutermost(Array.from(s1.querySelectorAll('div')).filter(el => {
    const r = rectOf(el);
    return r.w >= 190 && r.w <= 240 && r.h >= 240 && r.h <= 300;
  }));
  s1Cards.sort((a, b) => rectOf(a).x - rectOf(b).x);
  s1Cards.forEach((el, idx) => {
    const role = (idx === 0 || idx === 4) ? 'sec2-chip-fly' : 'sec2-feature';
    mark(el, `solucao-card-${idx}`, 'solucao', role);
  });

  // --- Section 2: Dois especialistas (2 dark cards) ---
  const s2 = sections[2];
  const s2Cards = dedupeOutermost(Array.from(s2.querySelectorAll('div')).filter(el => {
    const r = rectOf(el);
    return r.w >= 400 && r.w <= 480 && r.h >= 260 && r.h <= 340;
  }));
  s2Cards.sort((a, b) => rectOf(a).x - rectOf(b).x);
  s2Cards.forEach((el, idx) => mark(el, `spec-card-${idx}`, 'especialistas', 'card-float'));

  // --- Section 3: #presets (5 pill buttons + showcase card) ---
  const s3 = sections[3];
  const s3Chips = dedupeOutermost(Array.from(s3.querySelectorAll('button')).filter(el => {
    const r = rectOf(el);
    return r.h >= 30 && r.h <= 50 && r.w >= 120 && r.w <= 220;
  }));
  s3Chips.sort((a, b) => rectOf(a).x - rectOf(b).x);
  s3Chips.forEach((el, idx) => mark(el, `preset-chip-${idx}`, 'presets', 'chip-wave'));
  const s3Card = dedupeOutermost(Array.from(s3.querySelectorAll('div')).filter(el => {
    const r = rectOf(el);
    return r.w >= 740 && r.w <= 820 && r.h >= 340 && r.h <= 420;
  }))[0];
  mark(s3Card, 'preset-card', 'presets', 'card-float');

  // --- Section 4: #recursos (4 format cards) ---
  const s4 = sections[4];
  const s4Cards = dedupeOutermost(Array.from(s4.querySelectorAll('div')).filter(el => {
    const r = rectOf(el);
    return r.w >= 240 && r.w <= 290 && r.h >= 300 && r.h <= 380;
  }));
  s4Cards.sort((a, b) => rectOf(a).x - rectOf(b).x);
  s4Cards.forEach((el, idx) => mark(el, `format-card-${idx}`, 'recursos', 'card-float'));

  // --- Section 5: #planos (toggle + 3 pricing cards + trial banner) ---
  const s5 = sections[5];
  const s5Toggle = dedupeOutermost(Array.from(s5.querySelectorAll('div')).filter(el => {
    const r = rectOf(el);
    return r.w >= 220 && r.w <= 280 && r.h >= 44 && r.h <= 64 && el.innerText.includes('MENSAL');
  }))[0];
  mark(s5Toggle, 'planos-toggle', 'planos', 'chip-lift');
  const s5Cards = dedupeOutermost(Array.from(s5.querySelectorAll('div')).filter(el => {
    const r = rectOf(el);
    return r.w >= 330 && r.w <= 390 && r.h >= 700 && r.h <= 800;
  }));
  s5Cards.sort((a, b) => rectOf(a).x - rectOf(b).x);
  s5Cards.forEach((el, idx) => mark(el, `plan-card-${idx}`, 'planos', idx === 1 ? 'plan-hero' : 'plan-side'));
  const s5Trial = dedupeOutermost(Array.from(s5.querySelectorAll('div')).filter(el => {
    const r = rectOf(el);
    return r.w >= 1050 && r.w <= 1160 && r.h >= 140 && r.h <= 220;
  }))[0];
  mark(s5Trial, 'trial-banner', 'planos', 'card-float');

  // --- Section 7: Antes e Depois (2 showcase comparison cards — testimonial-style hero lift w/ 34px white edge!) ---
  const s7 = sections[7];
  const s7Cards = dedupeOutermost(Array.from(s7.querySelectorAll('div')).filter(el => {
    const r = rectOf(el);
    return r.w >= 450 && r.w <= 510 && r.h >= 420 && r.h <= 500;
  }));
  s7Cards.sort((a, b) => rectOf(a).x - rectOf(b).x);
  s7Cards.forEach((el, idx) => mark(el, `compare-card-${idx}`, 'comparativo', 'testimonial-slab'));

  // --- Section 9: Footer CTA button ---
  const s9 = sections[9];
  const footerCta = Array.from(s9.querySelectorAll('button, a')).find(el => el.innerText.includes('TESTAR GRÁTIS'));
  mark(footerCta, 'footer-cta', 'footer', 'cta-float');

  // Verify zero nesting among data-layer elements
  const marked = Array.from(document.querySelectorAll('[data-layer]'));
  const nested = [];
  for (const el of marked) {
    let p = el.parentElement;
    while (p) {
      if (p.hasAttribute('data-layer')) nested.push([el.getAttribute('data-layer'), p.getAttribute('data-layer')]);
      p = p.parentElement;
    }
  }

  // Record landmark heading Ys for exact timing calibration
  const landmarks = {};
  const addLandmark = (key, el) => {
    if (!el) return;
    const r = rectOf(el);
    landmarks[key] = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h), cy: Math.round(r.y + r.h / 2) };
  };
  addLandmark('hero_h1', sections[0]?.querySelector('h1'));
  addLandmark('sec2_h2', sections[1]?.querySelector('h2'));
  addLandmark('sec3_h2', sections[2]?.querySelector('h2'));
  addLandmark('presets_h2', sections[3]?.querySelector('h2'));
  addLandmark('recursos_h2', sections[4]?.querySelector('h2'));
  addLandmark('planos_h2', sections[5]?.querySelector('h2'));
  addLandmark('manifesto_h2', sections[6]?.querySelector('h2'));
  addLandmark('compare_h2', sections[7]?.querySelector('h2'));
  addLandmark('faq_h2', sections[8]?.querySelector('h2'));
  addLandmark('footer_h2', sections[9]?.querySelector('h2'));
  addLandmark('hero_section', sections[0]);

  return { layers, nested, landmarks };
});

console.log(`MARKED ${captureSpec.layers.length} layers, nested=${JSON.stringify(captureSpec.nested)}`);
console.log('LANDMARKS:', JSON.stringify(captureSpec.landmarks));

// 1. Save a complete untouched full-page reference (at 1x? no, 2 bands at 2x is fast!)
// First hide all [data-layer] elements to capture clean base page bands
await page.evaluate(() => {
  for (const el of document.querySelectorAll('[data-layer]')) {
    el.style.visibility = 'hidden';
  }
});
await page.waitForTimeout(100);

const H = pageMeta.height;
const SPLIT_Y = 5314; // right inside #planos solid top padding (5284..5495)
const OVERLAP = 32;   // 32 CSS px overlap so mipmap/AF filtering has zero seam

// Band 0: y = 0 .. SPLIT_Y + OVERLAP
const band0H = SPLIT_Y + OVERLAP;
await page.screenshot({
  path: path.join(CAP_DIR, 'page_band_0.png'),
  fullPage: true,
  clip: { x: 0, y: 0, width: 1440, height: band0H }
});
console.log(`Saved page_band_0.png (0..${band0H} @2x = 2880x${band0H * 2})`);

// Band 1: y = SPLIT_Y - OVERLAP .. H
const band1Y = SPLIT_Y - OVERLAP;
const band1H = H - band1Y;
await page.screenshot({
  path: path.join(CAP_DIR, 'page_band_1.png'),
  fullPage: true,
  clip: { x: 0, y: band1Y, width: 1440, height: band1H }
});
console.log(`Saved page_band_1.png (${band1Y}..${H} @2x = 2880x${band1H * 2})`);

// 2. Capture each [data-layer] element alone on transparent background with 28px padding!
// Prepare transparent isolation stylesheet
await page.evaluate(() => {
  const st = document.createElement('style');
  st.id = '__isolate_style__';
  st.textContent = `
    html, body, body * {
      visibility: hidden !important;
    }
    html, body {
      background: transparent !important;
      background-color: transparent !important;
    }
    [data-layer-active="1"], [data-layer-active="1"] * {
      visibility: visible !important;
    }
    [data-layer-active="1"] {
      box-shadow: none !important;
    }
  `;
  document.head.appendChild(st);
});

for (const layer of captureSpec.layers) {
  await page.evaluate((id) => {
    document.querySelectorAll('[data-layer-active]').forEach(el => el.removeAttribute('data-layer-active'));
    const target = document.querySelector(`[data-layer="${id}"]`);
    if (target) target.setAttribute('data-layer-active', '1');
  }, layer.id);

  // Re-ensure video frame on hero-mockup
  if (layer.id === 'hero-mockup') {
    await page.evaluate(async () => {
      const v = document.querySelector('video');
      if (v && Math.abs(v.currentTime - 15.5) > 0.1) {
        v.pause();
        v.currentTime = 15.5;
        await new Promise(r => setTimeout(r, 200));
      }
    });
  }

  const cx = Math.max(0, layer.x - PAD);
  const cy = Math.max(0, layer.y - PAD);
  const cw = Math.min(1440 - cx, layer.w + PAD * 2);
  const ch = Math.min(H - cy, layer.h + PAD * 2);

  layer.clip = { x: cx, y: cy, w: cw, h: ch };
  layer.file = `layers/${layer.id}.png`;

  await page.screenshot({
    path: path.join(LAYERS_DIR, `${layer.id}.png`),
    fullPage: true,
    omitBackground: true,
    clip: { x: cx, y: cy, width: cw, height: ch }
  });
}
console.log(`Captured ${captureSpec.layers.length} isolated transparent layers`);

// 3. Render high-res Runa logo tile (512x512) + transparent dark icon mark (256x256) from useruna-logo.svg!
const svgRaw = fs.readFileSync('C:/projetos/editorial-frontend/public/brand/useruna-logo.svg', 'utf8');
// Extract only <g id="runa-icon">...</g>
const iconMatch = svgRaw.match(/<g id="runa-icon">[\s\S]*?<\/g>\s*(?=<g id="runa-wordmark">)/);
if (!iconMatch) throw new Error('Could not extract runa-icon from useruna-logo.svg');
const iconGroup = iconMatch[0];

// Compute exact tight bbox of runa-icon in browser and render BOTH obsidian tile and cream tile + plain dark icon
const tilePage = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
await tilePage.setContent(`
  <!doctype html>
  <html><head><style>
    html, body { margin: 0; padding: 0; background: transparent; width: 512px; height: 512px; overflow: hidden; }
  </style></head>
  <body>
    <svg id="probe" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" width="512" height="512" fill="#f5f0e6">
      ${iconGroup}
    </svg>
  </body></html>
`);
const iconBox = await tilePage.evaluate(() => {
  const g = document.getElementById('runa-icon');
  const b = g.getBBox();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
});
console.log('RUNA_ICON_BBOX:', JSON.stringify(iconBox));

const padSvg = Math.max(iconBox.w, iconBox.h) * 0.12;
const side = Math.max(iconBox.w, iconBox.h) + padSvg * 2;
const vx = iconBox.x - (side - iconBox.w) / 2;
const vy = iconBox.y - (side - iconBox.h) / 2;
const iconViewBox = `${vx.toFixed(2)} ${vy.toFixed(2)} ${side.toFixed(2)} ${side.toFixed(2)}`;

// Save standalone clean icon SVG for the end-card white pill
const standaloneIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${iconViewBox}" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">${iconGroup}</svg>`;
fs.writeFileSync(path.join(CAP_DIR, 'runa-icon.svg'), standaloneIconSvg);

// Render 512x512 obsidian tactile Runa tile (with 16px transparent margin inside 512x512 so edges are super clean!)
const renderTile = async (filename, bgCss, borderCss, iconColor, highlightCss) => {
  await tilePage.setContent(`
    <!doctype html>
    <html><head><style>
      html, body { margin: 0; padding: 0; background: transparent; width: 512px; height: 512px; display: flex; align-items: center; justify-content: center; }
      .tile {
        width: 480px; height: 480px;
        border-radius: 112px;
        background: ${bgCss};
        border: ${borderCss};
        box-shadow: inset 0 2px 1px ${highlightCss};
        display: flex; align-items: center; justify-content: center;
        box-sizing: border-box;
      }
      svg { width: 310px; height: 310px; display: block; }
    </style></head>
    <body>
      <div class="tile">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="${iconViewBox}" fill="${iconColor}" stroke="${iconColor}" stroke-width="1.4" stroke-linejoin="round">${iconGroup}</svg>
      </div>
    </body></html>
  `);
  await tilePage.screenshot({ path: path.join(CAP_DIR, filename), omitBackground: true });
};

// Primary Runa obsidian satin tile (rich charcoal #161413 with warm cream #f5f0e6 mark)
await renderTile(
  'logo_tile_dark.png',
  'linear-gradient(155deg, #272320 0%, #161413 55%, #0f0d0c 100%)',
  '3px solid rgba(245, 240, 230, 0.14)',
  '#f5f0e6',
  'rgba(255, 255, 255, 0.16)'
);

// Secondary Runa warm-ivory editorial tile (porcelain cream #faf7f2 with obsidian #161413 mark)
await renderTile(
  'logo_tile_light.png',
  'linear-gradient(155deg, #ffffff 0%, #f6f1e8 100%)',
  '3px solid rgba(22, 20, 19, 0.11)',
  '#161413',
  'rgba(255, 255, 255, 0.9)'
);

console.log('Saved logo_tile_dark.png, logo_tile_light.png, runa-icon.svg');

// Save manifest layers.json
const manifest = {
  page: {
    width: pageMeta.width,
    height: pageMeta.height,
    dpr: 2,
    splitY: SPLIT_Y,
    overlap: OVERLAP,
    bands: [
      { file: 'page_band_0.png', y0: 0, y1: SPLIT_Y, capY0: 0, capY1: band0H },
      { file: 'page_band_1.png', y0: SPLIT_Y, y1: H, capY0: band1Y, capY1: H }
    ]
  },
  landmarks: captureSpec.landmarks,
  pad: PAD,
  layers: captureSpec.layers
};

fs.writeFileSync(path.join(CAP_DIR, 'layers.json'), JSON.stringify(manifest, null, 2));
console.log('Saved layers.json');

await browser.close();
