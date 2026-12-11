# Shotlists — Runa 2.0

120 BPM → batida `0,5 s`, compasso `2 s`. Todo corte e gesto cai no grid. Telas = capturas reais Runa 2.0 (`assets/`, `node capture.mjs`). Paleta **Ateliê Papel & Nanquim** (`#F5F0E6` / `#1A1817` / `#161413` / `#2E6F4E`), fontes **Fraunces + Plus Jakarta Sans + JetBrains Mono**, logo oficial Nuvem-Lâmpada (`runaLogo`).

## Anúncio — `films/ad.html` · 24 s · `9:16`, `1:1`, `16:9`

| Tempo | Plano | Padrão & técnica (`ae-motion-reel`) | Som (`audio.mjs`) |
|---|---|---|---|
| `0–3` | **Gancho.** *"Chega de lista de ideias."* → *"Entregue um Dossiê Runa."* Planilha fria (`pauta_cliente_v7_FINAL.xlsx`) monta linha a linha e cai com antecipação + aceleração cúbica. | Reveal mascarado `Fraunces` 700/itálico em `#161413` + antecipação na saída | `impact`, `tick` por linha, `whip` |
| `3–5` | **Revelação Runa 2.0.** Logo oficial Nuvem-Lâmpada + RUNA entra em estágios (nuvem → wordmark → raios com pop `snappy`), *"Planejamento editorial com cara de agência."* + *"Para social medias e designers."* | `runaLogo(..., { p })` em papel `#F5F0E6`, `para()` escalonado | `drop`, `tick`, `confirm` |
| `5–11` | **5 Perguntas + Dois Especialistas.** *"Dois especialistas no seu planejamento."* Odômetro tabular `01 → 05` perguntas + **Diretor Criativo** × **Arquiteto Editorial** alternando nas batidas com `swapAlpha`, superfícies em degrau de tom (`#1F1C1A`), raios concêntricos e `pillMorph` (`Briefing → Estratégia pronta`). | `odometer()`, `pillMorph()`, `swapAlpha()`, `innerRadius()` | `whip`, `pop` + `tick` por fala, `confirm` |
| `11–15` | **Um clique, outra identidade.** Montagem em faixas do Dossiê real (`doc_standard_full.png`), `whipCamera()` descendo com micro-tilt acoplado à velocidade até o carrossel e troca tátil de presets (`Standard → Classic Gold → Dark Onyx → Minimal Sand`) com indicador elástico. | `whipCamera()`, `indicator()`, `pressScale()`, wipe diagonal `snappy` | `drop`, `paper`, `press`+`click`+`whip` por preset |
| `15–19` | **Seu layout. Sua marca.** White-label real (`doc_whitelabel_full.png` — Atelier Nobre): `whipCamera()` em macro na marca d'água, assinaturas reais de Designer, Social Media e Agência (`y=5705`) + `pillMorph` (`Pendente → Aprovado em 1 clique`). | `whipCamera()` macro + `pillMorph()` verde `#2E6F4E` | `whip`, `tick`, `confirm` |
| `19–21` | **Exportação em alta resolução.** Macro real do botão `EXPORTAR A3` (`app_dark_whitelabel.png`, `x:1503 y:172`) clicado em 4 tempos (`cursorAt` + `pressScale` + `ripple`) → Dossiê Runa em duas páginas lado a lado assentando com `heavy` + `pendulum`. | Clique tátil 4 tempos + pull-back do Dossiê | `whip`, `press`, `click`, `paper` |
| `21–24` | **Fechamento (único centralizado / pôster).** Papel `#F5F0E6`, `runaLogo` stacked, *"Planejamento editorial pronto em minutos."*, botão tátil `Testar grátis →` clicado com `pressScale` + `ripple`, `useruna.com · Sem cartão de crédito`. | Pôster estático limpo no último quadro | `drop`, `press`, `click`, `confirm`, `chime` |

## Tutorial "Ver como funciona" — `films/tutorial.html` · 50 s · `16:9`

Janela real do app Runa 2.0 em plano contínuo com `whipCamera()`, foco seletivo (`spotlight`), cliques táteis em 4 tempos (`press` + `click` + `pressScale` + `ripple`), `pillMorph` de status, odômetro tabular nos passos e trilho inferior com indicador elástico.

| Tempo | Passo | Ação na tela real (`capture.mjs` Runa 2.0) |
|---|---|---|
| `0–3,5` | **Abertura Runa 2.0.** Logo oficial + *"Veja a Runa montar um Dossiê completo."* | Janela real da Home (`app_dark_home.png`) entra pela direita com mola `heavy` |
| `4–19` | **Responda 5 perguntas.** Nicho, público, dores, objetivo e tom de voz — atalhos + digitação real no formulário (`app_dark_form_vazio` → `form_cheio`) + clique tátil em Gerar. | `whipCamera()` em macro nos campos + `odometer` (`01 → 05`) + `press`+`click`+`type` |
| `19–24` | **A Runa planeja.** Sem escrever prompt: tela real de geração (`app_dark_gerando`) com push-in → Estúdio aberto (`app_dark_studio`). | Push-in macro + `pillMorph` (`Montando pauta... → Dossiê pronto`) |
| `24–32,5` | **Estratégia, roteiros e direção de arte.** `whipCamera()` percorrendo em macro o Dossiê Runa real (`doc_standard_full.png`): Estratégia Base → Carrossel tela a tela → Reels numerado → Manifesto. | `whipCamera()` contínuo com micro-tilt sutil |
| `32,5–42` | **Um clique, outra identidade.** Aba `2. PERSONALIZAÇÃO`, cursor clicando em `Classic Gold` → `Dark Onyx` → `Minimal Sand`, depois white-label (tipografia + marca d'água + assinaturas reais). | Cliques táteis + foco macro na marca d'água |
| `42–46,4` | **Pronto para apresentar.** Foco macro em `EXPORTAR A3`, clique tátil, janela recua acelerando, pull-back revelando o Dossiê Runa em espelho com assinaturas reais (`Designer, Social Media e Agência`). | Clique 4 tempos + pull-back com `pendulum` |
| `46,4–50` | **Fechamento Pôster Runa 2.0.** Papel `#F5F0E6`, `runaLogo` stacked, *"Comece seu primeiro Dossiê Runa."*, CTA `Testar grátis →` + `useruna.com · Sem cartão de crédito`. | Pôster limpo no último quadro |
