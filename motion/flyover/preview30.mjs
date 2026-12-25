import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('C:/projetos/editorial-frontend/motion/flyover');
const OUT_DIR = path.join(ROOT, 'out');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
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
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

const FPS = 30;
const DUR = 14.5;
const TOTAL = Math.round(DUR * FPS); // 435 frames
const outMp4 = path.join(OUT_DIR, 'preview_30fps.mp4');
const camLog = [];

const { server, port } = await startServer(ROOT);
const browser = await chromium.launch({
  headless: true,
  executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1248', 'chrome-win64', 'chrome.exe'),
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
});

const page = await browser.newPage({ viewport: { width: 1440, height: 1152 }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error('[PAGEERROR]', e.message); process.exitCode = 1; });
await page.goto(`http://127.0.0.1:${port}/film.html?render=1`, { waitUntil: 'load' });
await page.evaluate(() => window.READY);

// Check EXT_color_buffer_float support for GPU 16-subframe accumulation!
const floatSupport = await page.evaluate(() => {
  const c = document.getElementById('gl');
  const gl = c.getContext('webgl2');
  return {
    colorBufferFloat: !!gl.getExtension('EXT_color_buffer_float'),
    colorBufferHalfFloat: !!gl.getExtension('EXT_color_buffer_half_float'),
    floatLinear: !!gl.getExtension('OES_texture_float_linear')
  };
});
console.log('GPU_FLOAT_EXT:', JSON.stringify(floatSupport));

const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
  outMp4
], { stdio: ['pipe', 'inherit', 'inherit'] });

const t0 = Date.now();
for (let f = 0; f < TOTAL; f++) {
  const t = f / FPS;
  const cam = await page.evaluate(tt => {
    window.seek(tt);
    return window.debugCam(tt);
  }, t);
  camLog.push({ f, t, lookY: cam.lookY, D: cam.D, tilt: cam.tilt });
  const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1440, height: 1152 } });
  if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 60 === 0 || f === TOTAL - 1) {
    console.log(`preview30: frame ${f}/${TOTAL} (t=${t.toFixed(2)}s) elapsed=${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}

ff.stdin.end();
await new Promise(r => ff.on('close', r));
fs.writeFileSync(path.join(OUT_DIR, 'cam_log_30fps.json'), JSON.stringify(camLog));
await browser.close();
server.close();
console.log(`DONE preview30 -> ${outMp4} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
