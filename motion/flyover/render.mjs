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

const FPS = 60;
const SUB = 16;
const SHUTTER = 0.7;
const DUR = 14.5;
const TOTAL = Math.round(DUR * FPS); // 870 frames
const AUDIO_WAV = path.join(OUT_DIR, 'audio_mix.wav');
const OUT_MP4 = path.join(OUT_DIR, 'runa_flyover_1440x1152_60fps.mp4');

// Optional quick test mode: --test-blur captures 2 single 16-subframe motion-blur check stills (t=2.0s & t=9.72s)
const TEST_BLUR = process.argv.includes('--test-blur');

const { server, port } = await startServer(ROOT);
const browser = await chromium.launch({
  headless: true,
  executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1248', 'chrome-win64', 'chrome.exe'),
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
});

const page = await browser.newPage({ viewport: { width: 1440, height: 1152 }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error('[PAGEERROR]', e.message); process.exitCode = 1; });
await page.goto(`http://127.0.0.1:${port}/film.html?render=1`, { waitUntil: 'load' });
const readyInfo = await page.evaluate(() => window.READY);
console.log('READY:', JSON.stringify(readyInfo));

if (TEST_BLUR) {
  const tStart = Date.now();
  for (const tt of [2.0, 9.72, 11.0]) {
    const t0 = Date.now();
    await page.evaluate(([t, s, sh, f]) => window.seekBlur(t, s, sh, f), [tt, SUB, SHUTTER, FPS]);
    const buf = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1440, height: 1152 } });
    const outP = path.join(OUT_DIR, `mblur_test_${String(tt).replace('.', '_')}s.png`);
    fs.writeFileSync(outP, buf);
    console.log(`TEST_MBLUR t=${tt}s -> ${outP} (${Date.now() - t0}ms)`);
  }
  console.log(`TEST_BLUR DONE in ${Date.now() - tStart}ms`);
  await browser.close();
  server.close();
  process.exit(0);
}

// Full 60fps 16-subframe GPU render muxed with mixed audio_mix.wav into H.264 MP4
const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(FPS), '-i', '-',
  '-i', AUDIO_WAV,
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-c:a', 'aac', '-b:a', '256k', '-ar', '44100',
  '-movflags', '+faststart',
  '-shortest',
  OUT_MP4
], { stdio: ['pipe', 'inherit', 'inherit'] });

const t0 = Date.now();
for (let f = 0; f < TOTAL; f++) {
  const t = f / FPS;
  await page.evaluate(([tt, s, sh, fps]) => window.seekBlur(tt, s, sh, fps), [t, SUB, SHUTTER, FPS]);
  const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1440, height: 1152 } });
  if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));

  if (f % 60 === 0 || f === TOTAL - 1) {
    const elapsed = (Date.now() - t0) / 1000;
    const rate = (f + 1) / Math.max(elapsed, 0.1);
    const eta = (TOTAL - f - 1) / Math.max(rate, 0.01);
    console.log(`RENDER 60fps (16x GPU MB): frame ${f + 1}/${TOTAL} (t=${t.toFixed(2)}s) | ${elapsed.toFixed(1)}s elapsed | ETA ${eta.toFixed(0)}s`);
  }
}

ff.stdin.end();
const exitCode = await new Promise(r => ff.on('close', r));
await browser.close();
server.close();

if (exitCode !== 0) throw new Error(`FFmpeg exited with code ${exitCode}`);
const stat = fs.statSync(OUT_MP4);
console.log(`FINAL RENDER COMPLETE -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
