import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'C:/projetos/editorial-frontend/motion/flyover/inspect';
const VOUT = path.join(OUT, 'video_frames');
fs.mkdirSync(VOUT, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1248', 'chrome-win64', 'chrome.exe')
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1500 }, deviceScaleFactor: 1 });
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

// Sample video frames
const info = await page.evaluate(() => {
  const v = document.querySelector('video');
  if (!v) return null;
  v.pause();
  const sources = Array.from(v.querySelectorAll('source')).map(s => s.src);
  return { src: v.currentSrc || v.src, sources, duration: v.duration, vw: v.videoWidth, vh: v.videoHeight };
});
console.log('VIDEO_INFO:', JSON.stringify(info));
if (info && info.duration) {
  const times = [1.5, 4, 7, 10, 14, 18, 22, 27, 32, 38];
  for (const t of times) {
    if (t >= info.duration) continue;
    await page.evaluate(async (tt) => {
      const v = document.querySelector('video');
      v.pause();
      v.currentTime = tt;
      await new Promise(r => { v.onseeked = r; setTimeout(r, 600); });
    }, t);
    await page.locator('video').first().screenshot({ path: path.join(VOUT, `t_${String(t).padStart(4, '0')}.png`) });
  }
}

// Force scroll-behavior auto, scroll all the way down, then back to 0
await page.evaluate(async () => {
  document.documentElement.style.scrollBehavior = 'auto';
  for (let y = 0; y <= document.body.scrollHeight + 1000; y += 400) {
    window.scrollTo(0, y);
    await new Promise(r => setTimeout(r, 80));
  }
  await new Promise(r => setTimeout(r, 500));
  window.scrollTo(0, 0);
  await new Promise(r => setTimeout(r, 300));
});

// Inspect detailed DOM tree of cards, buttons, pills/chips, mockups per section
const detailed = await page.evaluate(() => {
  const sections = Array.from(document.querySelectorAll('section'));
  const rectOf = el => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.left),
      y: Math.round(r.top + window.scrollY),
      w: Math.round(r.width),
      h: Math.round(r.height)
    };
  };

  return sections.map((sec, si) => {
    const sr = rectOf(sec);
    const items = [];
    // Find candidate elements with borders, background-color different from section, border-radius, buttons, etc.
    const secBg = getComputedStyle(sec).backgroundColor;
    const walk = (el, depth) => {
      if (depth > 8) return;
      const cs = getComputedStyle(el);
      const r = rectOf(el);
      if (r.w < 40 || r.h < 20) return;
      const hasBorder = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopColor !== 'rgba(0, 0, 0, 0)';
      const hasBg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== secBg;
      const hasShadow = cs.boxShadow && cs.boxShadow !== 'none';
      const hasRadius = parseFloat(cs.borderTopLeftRadius) >= 6;
      const isBtn = el.tagName === 'BUTTON' || el.tagName === 'A';
      if ((hasBorder || hasBg || hasShadow || isBtn) && r.w < 1300 && r.h < 950) {
        items.push({
          depth,
          tag: el.tagName,
          cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
          text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 70),
          rect: r,
          bg: cs.backgroundColor,
          radius: cs.borderTopLeftRadius,
          border: cs.borderTopWidth + ' ' + cs.borderTopColor
        });
      }
      for (const ch of el.children) walk(ch, depth + 1);
    };
    walk(sec, 0);
    return { index: si, id: sec.id || '', rect: sr, bg: secBg, items };
  });
});

fs.writeFileSync(path.join(OUT, 'detailed-elements.json'), JSON.stringify(detailed, null, 2));
console.log('Wrote detailed-elements.json');
await browser.close();
