import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('C:/projetos/editorial-frontend/motion/flyover/inspect');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Check which executable playwright expects vs installed
let executablePath;
const candidate = path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1248', 'chrome-win64', 'chrome.exe');
if (fs.existsSync(candidate)) {
  executablePath = candidate;
}

const browser = await chromium.launch({
  headless: true,
  executablePath,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2
});

const page = await context.newPage();
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 30000 });
await page.waitForTimeout(1000);

// Scroll slowly to the bottom once so lazy images and scroll animations finish
const totalHeight = await page.evaluate(async () => {
  const step = 300;
  for (let y = 0; y <= document.body.scrollHeight + 900; y += step) {
    window.scrollTo(0, y);
    await new Promise(r => setTimeout(r, 120));
  }
  await new Promise(r => setTimeout(r, 800));
  window.scrollTo(0, 0);
  await new Promise(r => setTimeout(r, 400));
  return {
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.body.scrollHeight,
    title: document.title,
    bg: getComputedStyle(document.body).backgroundColor
  };
});

console.log('PAGE_META:', JSON.stringify(totalHeight));

// Check WebGL2 GPU renderer info
const gpuInfo = await page.evaluate(() => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  if (!gl) return { webgl2: false };
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  return {
    webgl2: true,
    renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    maxAniso: aniso ? gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 0
  };
});
console.log('GPU_INFO:', JSON.stringify(gpuInfo));

// Extract DOM structure: sections, headings, text nodes, images, buttons, cards, chips
const domReport = await page.evaluate(() => {
  const scrollY = window.scrollY;
  const rectOf = el => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.left),
      y: Math.round(r.top + scrollY),
      w: Math.round(r.width),
      h: Math.round(r.height)
    };
  };

  // Top-level sections / main children
  const sections = [];
  const main = document.querySelector('main') || document.body;
  const roots = Array.from(document.querySelectorAll('header, nav, section, footer, main > div'));
  const seen = new Set();
  for (const el of roots) {
    if (seen.has(el)) continue;
    const r = rectOf(el);
    if (r.w < 200 || r.h < 30) continue;
    seen.add(el);
    const headings = Array.from(el.querySelectorAll('h1, h2, h3')).map(h => ({
      tag: h.tagName,
      text: h.innerText.trim().replace(/\s+/g, ' ').slice(0, 120),
      rect: rectOf(h)
    }));
    sections.push({
      tag: el.tagName,
      id: el.id || '',
      cls: (el.className && typeof el.className === 'string') ? el.className.slice(0, 120) : '',
      rect: r,
      bg: getComputedStyle(el).backgroundColor,
      headings
    });
  }

  // All visible text snippets (to check language)
  const allText = document.body.innerText.split('\n').map(s => s.trim()).filter(Boolean);

  // Check fixed/sticky elements
  const fixedOrSticky = [];
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.position === 'sticky') {
      fixedOrSticky.push({
        tag: el.tagName,
        cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
        pos: cs.position,
        rect: rectOf(el)
      });
    }
  }

  // Check images and SVGs
  const media = [];
  for (const el of document.querySelectorAll('img, video, canvas, svg')) {
    const r = rectOf(el);
    if (r.w >= 40 && r.h >= 40) {
      media.push({
        tag: el.tagName,
        src: el.tagName === 'IMG' ? el.getAttribute('src') : (el.tagName === 'VIDEO' ? el.getAttribute('src') : ''),
        alt: el.getAttribute('alt') || '',
        cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
        rect: r
      });
    }
  }

  return { sections, allText, fixedOrSticky, media };
});

fs.writeFileSync(path.join(OUT_DIR, 'dom-report.json'), JSON.stringify(domReport, null, 2));

// Save full page screenshot at 1x for fast overview, plus 1440px tall slices so we can inspect everything clearly
await page.screenshot({ path: path.join(OUT_DIR, 'fullpage.png'), fullPage: true });
const H = totalHeight.scrollHeight;
let idx = 0;
for (let y = 0; y < H; y += 1100) {
  const clipH = Math.min(1150, H - y);
  await page.screenshot({
    path: path.join(OUT_DIR, `slice_${idx}.png`),
    fullPage: true,
    clip: { x: 0, y, width: 1440, height: clipH }
  });
  idx++;
}

console.log(`SAVED ${idx} slices and dom-report.json`);
await browser.close();
