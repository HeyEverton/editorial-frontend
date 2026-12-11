# Estúdio de motion — regras da casa (Runa 2.0)

Vale para todo filme feito em `motion/`. Roteiros e estilo ficam em `docs/`.

## Contrato de render
- Cada filme é uma função pura do tempo: `window.seek(t)` pinta o quadro t (`films/*.html`).
- Sem transições CSS, sem `setTimeout`, sem `requestAnimationFrame` no modo render, sem estado
  carregado entre quadros. Ruído só com semente (`M.rng`), nunca `Math.random`.
- Render: `node make.mjs <filme> <WxH>...` → H.264 yuv420p CRF 16, 30 fps, 5 subquadros (motion blur real).
- Hero da landing: `node webm.mjs out/ad_1920x1080.mp4` → VP9 duas passadas, 1280 px, sem áudio.
- Fontes locais em `assets/fonts` (`assets/fonts.css`) e logo vetorial local em `assets/runa-logo-paths.js` (render determinístico, zero rede).

## UI real, nunca inventada
- Telas vêm de `node capture.mjs` (app rodando em `localhost:3000`, API simulada no Playwright).
- Coordenadas de cliques vêm de `assets/layout.json`. Recorte em macro e anime a coisa real.
- Mudou a UI do app? Rode `capture.mjs` de novo antes de renderizar.

## Visual — marca Runa 2.0 ("Ateliê Papel & Nanquim")
- Paleta em `lib/film.js` (`C`): papel `#F5F0E6`, elevado `#FAF7F2`, sutil `#EBE4D7`, nanquim `#1A1817`,
  secundário `#57524C`, pedra `#8C857D`, escuro `#161413`, superfície escura `#1F1C1A`, borda `#DDD5C7`,
  acento de confirmação `#2E6F4E` / `#7CCBA2`.
- Três famílias locais (`F`): **Fraunces** (títulos display, tracking `-0.025em`), **Plus Jakarta Sans**
  (UI, corpo e legendas) e **JetBrains Mono** (dados, contadores e tags técnicas).
- Marca oficial: logo Nuvem-Lâmpada + wordmark RUNA via `assets/runa-logo-paths.js` + `FILM_RT.runaLogo(x, y, h, { variant, p })`.
- Disciplina anti-"AI slop": título em no máximo 2 linhas (`fit()` garante que cabe), sem rótulo miúdo
  em caixa alta espaçada de canto, sem grades/linhas decorativas, sem gradiente atrás de título, sem glow/neon,
  sem confete/emojis, superfícies separadas por degrau de tom ou borda `1.5px`, raios concêntricos (`M.innerRadius`).
  Alinhado à esquerda; só o fechamento (pôster) é centralizado.
- A cada 2–4 s algo novo acontece. Movimento físico só com molas de `lib/motion.js`
  (`snappy` UI/recoil, `ui` cards/morph, `heavy` tipografia/logo); câmera e cursor com mola criticamente
  amortecida (`camera()`, `whipCamera()`, `cursorAt()`), sem overshoot. Overshoot só onde algo aterrissa.
- Saídas aceleram (ease-in / `M.anticipation`) e entradas desaceleram: a velocidade passa de um plano para o outro.
- Entradas em cascata de 60–90 ms, subindo 16–32 px. Texto em movimento só precisa ser lido parado.
- Contagens e valores usam `FILM_RT.odometer()` (largura tabular fixa, rolagem vertical mascarada).
- Trocas de estado de botão/pílula usam `FILM_RT.pillMorph()` / `M.indicator()` + `M.swapAlpha()` (zero snap).
- Cliques do cursor combinam `cursorAt()`, `pressScale()` no alvo e `ripple()`.
- Um valor com vários alvos usa `track()` (soma de uma mola por mudança), nunca reinicia a mola.
- Layout por formato (`9:16`, `1:1`, `16:9`) com função de layout própria — nunca recortar um 16:9 para vertical.
  `9:16` deixa `>= 280 px` livres embaixo para a interface do Reels/Stories.
- Cursor nunca sai da tela: `cursor(..., { bounds })` prende a seta no retângulo.

## Som
- Trilha e SFX sintetizados em `audio.mjs`, travados no BPM do filme (120), com ducking sutil nos picos (`impact`, `drop`, `whip`).
- SFX disponíveis nos `cues` (`window.FILM.cues`): `impact`, `drop`, `press`, `click`, `confirm`, `tick`, `pop`, `whip`, `whoosh`, `swoosh`, `scratch`, `paper`, `riser`, `chime`, `type`. Mix final -14 LUFS.
- Trilha fornecida? Meça com `python beats.py faixa.wav > beats.json` e alinhe os cortes a ela.

## Loop antes de mostrar qualquer coisa
1. `node render.mjs --film <f> --w W --h H --stills beat` + `node critique.mjs stills <f>_<W>x<H>`.
2. Olhe `_contact.png`, `_strip.png` e `_phone.png`. Nota 1–10 em: gancho nos 2 primeiros segundos, leitura em tela de celular (360 px), qualidade do movimento, coreografia tátil de UI, variedade/ritmo, composição/foco, fidelidade à marca Runa 2.0, sincronia do som e pôster final.
3. Corrija os 3 piores problemas. Repita por no mínimo 3 rodadas até tudo `>= 8` (ver `prompts/critique-pass.txt`).
4. `node audit.mjs <f> <WxH>...` tem que passar limpo (letra cortada, máscara cortando descendente,
   cursor fora da tela, texto sobre tela/texto, faixa do Reels no 9:16).
5. Só então o render completo e `node critique.mjs video out/<arquivo>.mp4`.
