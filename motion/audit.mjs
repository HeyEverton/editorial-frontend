// node audit.mjs ad 1080x1920 1080x1080 1920x1080   |   node audit.mjs tutorial 1920x1080
// Revisão automática antes do render. Varre o filme a 10 amostras/s com ?audit=1 e acusa:
//   · texto parado cortado na borda do quadro (inclui descendentes passando da base)
//   · descendente/acento cortado pela máscara da tipografia cinética
//   · cursor fora da tela
//   · texto parado sobre uma tela do app ou sobre outro texto (persistindo ≥ 0,3 s)
//   · 9:16: texto parado na faixa de 250 px de baixo (coberta pela interface do Reels/Stories)
// Sai com código 1 se houver qualquer problema.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';

const [film, ...sizes] = process.argv.slice(2);
const STEP = 0.1, PERSIST = 3;
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
let failed = 0;

const inter = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const area = (a) => (a.x1 - a.x0) * (a.y1 - a.y0);

for (const size of sizes.length ? sizes : ['1920x1080']) {
  const [W, H] = size.split('x').map(Number);
  const V = H > W * 1.2;
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => { console.error('pageerror:', e.message); failed++; });
  await page.goto(pathToFileURL(`films/${film}.html`).href + `?w=${W}&h=${H}&render=1&audit=1`);
  await page.evaluate(() => window.READY);
  const dur = await page.evaluate(() => window.FILM.dur);
  const issues = new Map();                      // chave → { first, last, n, msg }
  const streak = new Map();
  const note = (key, t, msg, persist = 1) => {
    const s = (streak.get(key)?.last ?? -1) >= +(t - STEP * 1.5).toFixed(2) ? streak.get(key).n + 1 : 1;
    streak.set(key, { n: s, last: t });
    if (s < persist) return;
    const it = issues.get(key) || { first: t, msg };
    it.last = t; issues.set(key, it);
  };
  for (let t = 0; t < dur; t = +(t + STEP).toFixed(2)) {
    const boxes = await page.evaluate((tt) => { window.AUDIT_FRAME(); window.seek(tt); return window.AUDIT_FRAME(); }, t);
    const texts = boxes.filter((b) => b.kind === 'text' && b.settled && b.a > 0.5 && !b.inUI);
    const uis = boxes.filter((b) => b.kind === 'ui' && b.a > 0.5);
    for (const b of texts) {
      if (b.x0 < -1 || b.x1 > W + 1 || b.y0 < -1 || b.y1 > H + 1) note(`edge:${b.str}`, t, `texto cortado na borda: "${b.str}"`);
      if (V && b.y1 > H - 250 && b.size > 0) note(`safe:${b.str}`, t, `texto na faixa da interface do Reels: "${b.str}"`, PERSIST);
      for (const u of uis) if (inter(b, u) > 0.15 * area(b)) note(`ui:${b.str}`, t, `texto sobre tela do app: "${b.str}"`, PERSIST);
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      if (inter(a, b) > 0.15 * Math.min(area(a), area(b))) note(`tt:${a.str}|${b.str}`, t, `texto sobre texto: "${a.str}" × "${b.str}"`, PERSIST);
    }
    for (const b of boxes.filter((x) => x.kind === 'maskcut')) note(`mask:${b.str}`, t, `máscara corta a palavra: "${b.str}"`);
    for (const b of boxes.filter((x) => x.kind === 'cursor')) if (b.x0 < 0 || b.y0 < 0 || b.x1 > W || b.y1 > H) note('cursor', t, 'cursor fora da tela');
  }
  await page.close();
  const tag = `${film}_${size}`;
  if (!issues.size) console.log(`✓ ${tag}: ${Math.round(dur / STEP)} quadros auditados, nenhum problema`);
  else {
    failed += issues.size;
    console.log(`✗ ${tag}: ${issues.size} problema(s)`);
    for (const it of issues.values()) console.log(`   ${it.first.toFixed(1)}–${it.last.toFixed(1)} s  ${it.msg}`);
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
