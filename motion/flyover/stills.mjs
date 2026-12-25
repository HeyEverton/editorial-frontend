import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('C:/projetos/editorial-frontend/motion/flyover');
const OUT_DIR = path.join(ROOT, 'stills');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2'
};

function startServer(rootDir) {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const fullPath = path.join(rootDir, urlPath === '/' ? 'film.html' : urlPath);
      if (!fullPath.startsWith(rootDir) || !fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

const timesArg = process.argv[2];
const TIMES = timesArg
  ? timesArg.split(',').map(Number)
  : [0, 1.6, 2.5, 5, 6.5, 9.3, 11, 5.4, 8.0, 9.7];

const { server, port } = await startServer(ROOT);
const browser = await chromium.launch({
  headless: true,
  executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1248', 'chrome-win64', 'chrome.exe'),
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
});

const page = await browser.newPage({ viewport: { width: 1440, height: 1152 }, deviceScaleFactor: 1 });
page.on('console', m => console.log('[PAGE]', m.text()));
page.on('pageerror', e => { console.error('[PAGEERROR]', e.message); process.exitCode = 1; });

await page.goto(`http://127.0.0.1:${port}/film.html?render=1`, { waitUntil: 'load' });
const readyInfo = await page.evaluate(() => window.READY);
console.log('READY_INFO:', JSON.stringify(readyInfo));

for (const t of TIMES) {
  const cam = await page.evaluate(tt => {
    window.seek(tt);
    return window.debugCam(tt);
  }, t);
  const label = String(t).replace('.', '_');
  const outPath = path.join(OUT_DIR, `still_${label}s.png`);
  await page.screenshot({ path: outPath, type: 'png', clip: { x: 0, y: 0, width: 1440, height: 1152 } });
  console.log(`SAVED still_${label}s.png | lookY=${cam.lookY.toFixed(0)} D=${cam.D.toFixed(0)} tilt=${(cam.tilt * 180 / Math.PI).toFixed(1)}° focus=${cam.focus.toFixed(0)}`);
}

await browser.close();
server.close();
