---
name: ae-motion-reel
description: Produz vídeos motion da Runa (anúncios, tutoriais, reels de produto) renderizados a partir de código determinístico com telas reais do app e identidade Runa 2.0. Use quando pedirem um vídeo, anúncio, reel, explainer ou filme da plataforma.
---

# Runa Motion Reel — Direção e Pipeline (Runa 2.0)

Pipeline em `motion/` (leia `motion/CLAUDE.md` antes de começar).

## Insumos a confirmar
Objetivo do filme, duração, formatos (`9:16`, `1:1`, `16:9`), referência visual (se houver) e trilha (sintetizada em `audio.mjs` ou arquivo medido com `beats.py`).

## Regras duras (inegociáveis)
1. **Só UI real do produto:** todas as telas vêm de `node capture.mjs` + coordenadas em `assets/layout.json`. Nunca invente interfaces ou telas que não existem no app.
2. **100% determinístico via `window.seek(t)`:** cada quadro é função pura do tempo `t`. Proibido `Math.random`, `setTimeout`, `requestAnimationFrame` no render, estado acumulado entre quadros ou transições CSS. Ruído somente com `M.rng(seed)`.
3. **Sem estética "AI slop":** proibido `ease-in-out` genérico para movimento físico, glow/neon, gradientes atrás de título centralizado, rótulos miúdos de canto, molduras decorativas, emojis/confete ou tudo entrando em fade simples.
4. **Identidade Runa 2.0 obrigatória:**
   - Paleta **Ateliê Papel & Nanquim**: papel `#F5F0E6` (`C.paper`), elevado `#FAF7F2` (`C.elevated`), sutil `#EBE4D7` (`C.subtle`), nanquim `#1A1817` (`C.ink`), secundário `#57524C` (`C.graphite`), escuro `#161413` (`C.darkBg`), superfície escura `#1F1C1A` (`C.darkSurface`), acento de aprovação `#2E6F4E` / `#7CCBA2`.
   - Tipografia local (`assets/fonts.css`): **Fraunces** (display/títulos, tracking `-0.025em`), **Plus Jakarta Sans** (UI/corpo) e **JetBrains Mono** (dados, contadores e tags técnicas).
   - Marca oficial: `<script src="../assets/runa-logo-paths.js"></script>` + `FILM_RT.runaLogo(x, y, h, { variant: 'stacked' | 'horizontal' | 'icon' | 'wordmark', p })` (Nuvem-Lâmpada + wordmark RUNA).
   - Título em no máximo 2 linhas (`fit()` obrigatório), alinhado à esquerda (só o fechamento pode centralizar), superfícies separadas por degrau de tom ou borda limpa `1.5px`.

---

## 1. Direção de Movimento (Craft)

### Câmera e Composição
- **Plano contínuo antes de corte seco:** conecte beats relacionados por viagem de câmera (`whipCamera()` / `camera()`) em vez de empilhar "slides" isolados.
- **Macro na UI real:** mostre o componente que conta a história (1 botão, 1 card de preset, 1 bloco do Dossiê Runa, 1 toggle) ocupando 60–80% da área visual — nunca a janela inteira em miniatura ilegível.
- **Foco seletivo:** quando exibir uma região da UI, use `screen(..., { dimOutside })` ou degrau de tom/blur leve no entorno para o olho ir direto ao elemento ativo.
- **Pull-back de fechamento:** nos últimos 2–3s, abra a câmera do detalhe para revelar o **Dossiê Runa** completo + logo oficial e CTA, de modo que o último quadro funcione como pôster estático.
- **Inclinação acoplada à velocidade:** durante whip-pans, use `whipCamera()` para aplicar micro-tilt (`±2°–3°`) derivado de `M.trackVel`, zerando (`0°`) ao pousar.

### Ritmo e Física
- **Hierarquia de massas (`M.S`):**
  - `snappy [320, 30]` → cliques, toggles, chips, recoil de botão, bordas de ataque.
  - `ui [220, 26]` → cards, morph de pílula, containers.
  - `heavy [120, 24]` → tipografia display grande (`Fraunces`), logo oficial, revelação do Dossiê.
  - `camera()` / `whipCamera()` / `cursorAt()` → sempre criticamente amortecidas (`z = 1`, zero overshoot).
- **Transferência de velocidade:** saídas aceleram (ease-in cúbico ou `M.anticipation()` de 60–120ms) e entradas desaceleram com mola — o corte ou whip-pan herda o momento do plano anterior.
- **Cadência:** algo novo acontece a cada `2–4s`, travado no grid de batidas (`BPM = 120`, batida `0.5s`, compasso `2.0s`). Intercale **picos de velocidade** (whip-pan / morph) com **pausas firmes de leitura** (`1.2–2.2s` com texto parado).
- **Stagger curto:** entradas em cascata de `60–90ms`, deslocamento de `16–32px`. Nunca dispare tudo no mesmo milissegundo.

### Coreografia de UI
- **Clique em 4 tempos:** cursor chega com `cursorAt()` → micro-pausa de `80–120ms` → afundamento (`press`) + reação física do elemento clicado (`pressScale()` `0.97 → 1.0`) → `ripple()` + mudança de estado.
- **Morph em vez de snap:** botões, abas e badges que mudam de texto/estado usam `pillMorph()` / `indicator()` / `M.morph()` com `M.swapAlpha()` sincronizado — nunca troca seca em 1 frame.
- **Raios concêntricos:** todo elemento interno aninhado respeita `M.innerRadius(outerR, pad)`.
- **Micro-demos vivas:** dentro de cada enquadramento de UI sempre existe ação acontecendo (digitação em campo real, troca de preset, toggle Mensal↔Anual, aprovação com 1 clique).

### Tipografia Cinética
- **Reveal mascarado:** títulos entram palavra a palavra por máscara (`kinetic()`) com margem segura para acentos (`Á, Ê, Ã`) e descendentes (`g, p, ç, q`).
- **Odômetro tabular:** todo número que muda (perguntas, presets, preços, métricas) usa `FILM_RT.odometer()` com rolagem vertical mascarada por dígito — largura 100% fixa, zero tremor horizontal.
- **Leitura sempre parada:** texto só existe para ser lido quando `settled === true`.

### Acabamento e Sound Design
- **Textura sutil:** `drawGrain(t, 0.04–0.05)` com semente fixa para unidade cinematográfica sem sujar texto pequeno.
- **Cues travados no gesto:** declare todo evento em `window.FILM.cues` alinhado ao instante físico da ação:
  - `whip` / `whoosh` no pico da viagem de câmera;
  - `press` (ataque) + `click` (soltura) + `pop` no clique tátil;
  - `tick` no odômetro/checklist;
  - `paper` em trocas de preset/documento;
  - `confirm` / `impact` / `chime` na aterrissagem e fechamento.

---

## 2. Catálogo de Padrões de Cena Reutilizáveis

| Padrão | Quando usar | Primitivas (`lib/motion.js` + `lib/film.js`) |
|---|---|---|
| **1. Macro-Zoom na UI** | Destacar 1 componente real (botão gerar, preset, aprovação) | `camera(t, [[t0, regFull], [t1, regMacro]], 42)` + `screen(img, r, cam, { dimOutside })` |
| **2. Whip-Pan Contínuo** | Passar entre telas/estações sem corte seco | `whipCamera(t, keys, { k: 72, maxTilt: 0.055 })` + `screen(img, r, cam)` + cue `whip` |
| **3. Clique Tátil + Resposta** | Interação real (trocar preset, aprovar pauta, exportar) | `cursorAt(t, keys, clicks)` + `pressScale(t, clicks)` + `ripple()` + cues `press` + `click` |
| **4. Morph de Estado / Aba** | Trocar estado de botão/aba (Mensal↔Anual, Pendente→Aprovado) | `pillMorph(t, t0, rA, rB, lblA, lblB)` / `indicator()` + `M.innerRadius()` + cue `confirm` |
| **5. Reveal Mascarado de Título** | Gancho e transições de ato | `fit(lines, base, headW)` + `kinetic(t, lines, hx, y, { t0, t1, kind: 'heavy' })` |
| **6. Odômetro Tabular** | Escala/valor (`5 perguntas`, `12+ presets`, `R$ 67 → R$ 147`) | `odometer(t, t0, fromVal, toVal, x, y, { prefix, suffix })` + cues `tick` |
| **7. Pull-Back Pôster Final** | Fechamento revelando o Dossiê Runa inteiro + marca oficial | `camera()` abrindo do macro para a folha inteira + `runaLogo(..., { variant: 'stacked', p })` |

---

## 3. Adaptação Multi-Formato (`9:16`, `1:1`, `16:9`)

Nunca dê "zoom out" na tela 16:9 para caber no vertical. Cada formato define seu layout `L` e seus próprios recortes `reg`:
- **`16:9` (YouTube / Landing Hero):** composição assimétrica — coluna tipográfica à esquerda (`~38–42%`), palco visual macro à direita (`~50–54%`), respiro lateral generoso.
- **`1:1` (Feed):** título compacto em 1–2 linhas no terço superior (`headY ~ 80–96 * U`), macro de 1 componente real nos `2/3` inferiores.
- **`9:16` (Reels / Shorts / TikTok):**
  - Zona segura superior: `>= 180px` livres (barra de status/topo).
  - Zona segura inferior: **`>= 280px` livres** (legenda, CTA e botões do Reels/Shorts).
  - Enquadramento **mais fechado (`reg.w` menor)** na UI para que textos reais do app continuem nítidos em tela de `360px` (`_phone.png`).

---

## 4. Pipeline e Portões de Qualidade

1. **Captura real:** app em `localhost:3000` (`pnpm dev -- --port 3000`) → `cd motion && node capture.mjs` (re-rode sempre que a UI mudar).
2. **Grid musical:** trilha externa → `python beats.py faixa.wav > beats.json`; senão `audio.mjs` sintetiza a 120 BPM com ducking automático nos cues.
3. **Shotlist:** atualizar `docs/shotlists.md` no grid de batidas (explicitando qual padrão do catálogo entra em cada compasso) e aguardar aprovação.
4. **Construção:** criar/editar `films/<nome>.html` carregando `lib/motion.js`, `assets/runa-logo-paths.js`, `lib/film.js` e `assets/layout.js`.
5. **Loop de crítica (mínimo 3 rodadas antes do render final):**
   - `node render.mjs --film <nome> --w W --h H --stills beat`
   - `node critique.mjs stills <nome>_<W>x<H>`
   - Inspecionar `_contact.png`, `_strip.png` e `_phone.png` com `prompts/critique-pass.txt`.
   - Corrigir os 3 maiores problemas e re-renderizar o trecho (`--from A --to B`) até todas as notas ficarem `>= 8/10`.
6. **Auditoria geométrica obrigatória:** `node audit.mjs <nome> <WxH>...` deve passar com 0 falhas.
7. **Render final e validação de vídeo:** `node make.mjs <nome> 1080x1920 1080x1080 1920x1080` → `node critique.mjs video out/<arquivo>.mp4`. Entregar MP4, pôster, contact sheet e próximos refinamentos.

---

## 5. Critérios Rigorosos de Aprovação (o que REPROVA automaticamente)

Qualquer item abaixo **reprova** a rodada e exige correção antes do render final:
- [ ] **Cara de slide animado:** 2+ beats seguidos usando apenas fade/slide linear sem viagem de câmera ou transferência de velocidade.
- [ ] **UI ilegível no celular (`_phone.png` a 360px):** print da tela inteira em zoom-out onde texto/ação vira borrão.
- [ ] **Snap seco de estado:** texto/cor/largura de botão mudando em 1 frame sem `swapAlpha` ou morph por mola.
- [ ] **Cursor "fantasma":** cursor encosta em botão/card sem afundamento (`press`), sem reação tátil (`pressScale`) e sem `ripple`.
- [ ] **Número pulando largura:** contador animando sem `odometer` tabular.
- [ ] **Raios não-concêntricos:** elemento interno com raio desconexo do container (`M.innerRadius` ignorado).
- [ ] **Defeito geométrico (`audit.mjs`):** letra/descendente cortado por máscara, cursor fora da tela, texto sobrepondo UI/texto, título com 3+ linhas ou conteúdo invadindo os `280px` inferiores do `9:16`.
- [ ] **Quadro morto:** intervalo `> 3.5s` sem mudança visual significativa ou sem micro-movimento vivo.
- [ ] **Último quadro fraco:** frame final em movimento/transição ou sem composição limpa para servir de pôster.
