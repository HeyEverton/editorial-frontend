# Estúdio de motion — regras da casa

Vale para todo filme feito em `motion/`. Roteiros e estilo ficam em `docs/`.

## Contrato de render
- Cada filme é uma função pura do tempo: `window.seek(t)` pinta o quadro t (`films/*.html`).
- Sem transições CSS, sem `setTimeout`, sem `requestAnimationFrame` no modo render, sem estado
  carregado entre quadros. Ruído só com semente (`M.rng`), nunca `Math.random`.
- Render: `node make.mjs <filme> <WxH>...` → H.264 yuv420p CRF 16, 30 fps, 5 subquadros (motion blur).
- Hero da landing: `node webm.mjs out/ad_1920x1080.mp4` → VP9 duas passadas, 1280 px, sem áudio.
- Fontes locais em `assets/fonts` (render determinístico, sem rede).

## UI real, nunca inventada
- Telas vêm de `node capture.mjs` (app rodando em `localhost:3000`, API simulada no Playwright).
- Coordenadas de cliques vêm de `assets/layout.json`. Recorte e anime a coisa real.
- Mudou a UI do app? Rode `capture.mjs` de novo antes de renderizar.

## Visual — marca Runa (quiet luxury, publicação europeia)
- Paleta em `lib/film.js` (`C`): papel `#F3F0EA`, preto absoluto, tinta `#0B0B0A`, grafite `#2A2927`,
  pedra `#6E6A63` (texto secundário). Um acento: bronze envelhecido `#A27C4B`, de preferência na ação (CTA).
- Duas famílias (`F`): Bodoni Moda (títulos, display, tracking -0.02em) e Jost (dados, UI, legendas).
- Marca: runa Raidō ᚱ desenhada traço a traço (`rune()`) + logotipo RUNA (`wordmark()`).
- Regras do taste-skill aplicadas ao vídeo: título em no máximo 2 linhas (`fit()` garante que cabe),
  sem palavra de destaque estilizada dentro do título, sem rótulo miúdo em caixa alta espaçada,
  sem números de índice (01, 02), sem grades/linhas decorativas, sem gradiente, sem glow, sem sombra
  em elemento parado (superfícies se separam por degrau de tom). Alinhado à esquerda; só o
  fechamento é centralizado.
- A cada 2–4 s algo novo acontece. Movimento só com molas de `lib/motion.js`
  (`snappy` UI, `ui` cards, `heavy` tipografia/logo); câmera e cursor com mola criticamente
  amortecida (`camera()`, `cursorAt()`), sem overshoot. Overshoot só onde algo aterrissa.
- Saídas aceleram (ease-in) e entradas desaceleram: a velocidade passa de um plano para o outro.
- Entradas em cascata de 60–90 ms, subindo 16–32 px. Texto em movimento só precisa ser lido parado.
- Um valor com vários alvos usa `track()` (soma de uma mola por mudança), nunca reinicia a mola.
- Texto em caixa que muda: entra depois da mudança, sai antes da próxima (`swapAlpha`).
- Layout por formato (9:16, 1:1, 16:9) com função de layout — nunca recortar um 16:9 para vertical.
  9:16 deixa ~280 px livres embaixo para a interface do Reels/Stories.
- Cursor nunca sai da tela: `cursor(..., { bounds })` prende a seta no retângulo.

## Som
- Trilha e SFX sintetizados em `audio.mjs`, travados no BPM do filme (120).
- SFX nos `cues` que o próprio filme declara (`window.FILM.cues`). Mix final -14 LUFS.
- Trilha fornecida? Meça com `python beats.py faixa.wav > beats.json` e alinhe os cortes a ela.

## Loop antes de mostrar qualquer coisa
1. `node render.mjs --film <f> --w W --h H --stills beat` + `node critique.mjs stills <f>_<W>x<H>`.
2. Olhe o contact sheet. Nota 1–10 em: gancho nos 2 primeiros segundos, leitura em tela de celular,
   qualidade do movimento, variedade, fidelidade à marca, sincronia do som.
3. Corrija os 3 piores problemas. Repita até tudo ≥ 8 (ver `prompts/critique-pass.txt`).
4. `node audit.mjs <f> <WxH>...` tem que passar limpo (letra cortada, máscara cortando descendente,
   cursor fora da tela, texto sobre tela/texto, faixa do Reels no 9:16).
5. Só então o render completo e `node critique.mjs video out/<arquivo>.mp4`.
