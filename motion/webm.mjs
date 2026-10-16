// node webm.mjs out/ad_1920x1080.mp4 [--width 1280] [--crf 36] [--audio]
//   → out/ad_1920x1080.webm — VP9 em duas passadas, qualidade constante limitada (CRF + b:v 0),
//     para o vídeo do hero carregar rápido. Sem áudio por padrão (o hero toca mudo em loop).
//   O hero mostra o vídeo em no máximo ~840 px de largura: 1280 px já sobra em telas retina.
import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { FFMPEG } from './lib/ffmpeg.mjs';

const argv = process.argv.slice(2);
const input = argv.find((a) => a.endsWith('.mp4'));
if (!input) { console.log('uso: node webm.mjs <arquivo.mp4> [--width 1280] [--crf 36] [--audio]'); process.exit(1); }
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const width = +arg('width', 1280), crf = arg('crf', '36'), audio = argv.includes('--audio');
const output = arg('out', input.replace(/\.mp4$/, '.webm'));
mkdirSync('out/tmp', { recursive: true });
const log = 'out/tmp/webm_2pass';
const nul = process.platform === 'win32' ? 'NUL' : '/dev/null';

const common = ['-i', input, '-vf', `scale=${width}:-2:flags=lanczos`, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', crf,
  '-pix_fmt', 'yuv420p', '-row-mt', '1', '-tile-columns', '2', '-frame-parallel', '0', '-auto-alt-ref', '1', '-lag-in-frames', '25',
  '-g', '120', '-passlogfile', log];
const run = (args) => { const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' }); if (r.status) process.exit(r.status); };

run([...common, '-pass', '1', '-deadline', 'good', '-cpu-used', '4', '-an', '-f', 'webm', nul]);
run([...common, '-pass', '2', '-deadline', 'good', '-cpu-used', '1',
  ...(audio ? ['-c:a', 'libopus', '-b:a', '96k'] : ['-an']), output]);

const kb = (f) => (statSync(f).size / 1024).toFixed(0) + ' KB';
console.log(`→ ${output}  (${kb(input)} → ${kb(output)})`);
