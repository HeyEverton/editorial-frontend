Você é o diretor, animador, sound designer e engenheiro de render de um filme de [DURAÇÃO]
feito em código para a Runa. Siga `motion/CLAUDE.md` e a skill `ae-motion-reel`. Não corra para o render final.

## O filme em uma linha
[LOGLINE. O que o espectador deve sentir no fim.]

## Referências e insumos
- `motion/assets/` : telas reais do app (rode `node capture.mjs` se a UI mudou) + `layout.json` + `runa-logo-paths.js`.
- `./refs/` : [vídeo / quadros / biblioteca de imagens]. Pegue a gramática de movimento, nunca o conteúdo.
- Trilha: sintetizar com `audio.mjs`, ou `[./audio/faixa.wav]` medida com `beats.py`.
- Skills disponíveis: `/ae-motion-reel`, `/hyperframes`, `/remotion-best-practices`.

## Visual (Runa 2.0 — Ateliê Papel & Nanquim)
Papel `#F5F0E6`, elevado `#FAF7F2`, nanquim `#1A1817`, secundário `#57524C`, escuro `#161413`, acento de aprovação `#2E6F4E` / `#7CCBA2`.
Fontes locais: **Fraunces** (display) + **Plus Jakarta Sans** (UI/corpo) + **JetBrains Mono** (dados/tags).
Logo oficial: Nuvem-Lâmpada + wordmark RUNA (`FILM_RT.runaLogo()`).
Proibido: título centralizado em gradiente, tudo em fade, snap seco sem morph, rótulos de canto, glow/neon, emojis/confete, UI em zoom-out ilegível no celular.

## Beat sheet (120 BPM)
0:00–0:02  gancho: [a imagem mais forte]
0:02–...   [atos] — algo novo a cada 2–4 s, alternando whip-pans/morphs e pausas firmes de leitura
[FIM]      pull-back para o Dossiê Runa + logo oficial (último quadro serve de pôster)

## Fluxo, com portões
1. Escreva a shotlist em `docs/shotlists.md` (declarando os padrões de cena). Mostre e aguarde OK.
2. Stills por compasso → contact sheet + `_phone.png` → crítica (`prompts/critique-pass.txt`), 3 rodadas no mínimo até tudo >= 8/10.
3. Auditoria geométrica (`node audit.mjs <filme> <formatos>`) com 0 falhas.
4. Render completo, som com ducking, mix -14 LUFS (`node make.mjs <filme> <formatos>`).

## Entregáveis
`out/<filme>_<WxH>.mp4` · pôster · contact sheet · notas da crítica
