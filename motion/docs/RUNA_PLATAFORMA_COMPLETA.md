# RUNA — Guia Completo da Plataforma para Criação de Motion

> Documento de referência completo sobre o funcionamento da plataforma **Runa** (`useruna.com`) — unindo produto, jornada do usuário, fluxos de ponta a ponta, identidade visual, diferenciais de IA e arquitetura técnica (frontend + backend) para embasar roteiro, storyboard e direção de arte de vídeos motion.

---

## 1. O que é a Runa? (Proposta de Valor)

A **Runa** é uma plataforma SaaS de **Planejamento Editorial Estratégico com IA** criada para **Social Medias, Designers, Estrategistas de Conteúdo e Agências Boutique**.

Seu entregável central é o **Dossiê Runa**: um documento editorial completo com estética e profundidade de agência de alto padrão — contendo arquitetura de posicionamento, cronograma de conteúdos (`Reels`, `Carrossel`, `Post`, `Foto`, `Meme`, `Stories`), ganchos de retenção, roteiros cena a cena, direção de arte, legendas persuasivas e assinaturas da equipe — gerado em minutos em **português do Brasil sofisticado e sem clichês ("zero cheiro de IA")**.

### A Promessa Central
- **Problema que resolve:** Social medias perdem horas criando planilhas frias ou listas genéricas de ideias que parecem amadoras e dificultam cobrar caro.
- **Transformação:** Transformar um briefing simples (ou até um áudio gravado pelo cliente) em um **Dossiê Editorial irrefutável**, elevando a percepção de valor da entrega para fechar e reter contratos de alto ticket (**R$ 2.500 a R$ 5.000/mês**).
- **Frases-chave oficiais (copy do produto):**
  - *"Planejamento editorial pronto em minutos. Com cara de agência."*
  - *"Você responde. A Runa planeja. Sem escrever prompt. Sem começar do zero."*
  - *"Chega de lista de ideias. Entregue um Dossiê Runa."*
  - *"Pare de entregar lista. Entregue estratégia."*

### Público-Alvo (3 Perfis)
1. **Social Media Freelancer / Solo** (1 a 3 clientes) — plano *Essencial*.
2. **Estrategista Digital / Social Media Sênior** (4 a 15 clientes) — plano *Estrategista* (*Mais escolhido*).
3. **Agências Boutique e Consultorias** (clientes ilimitados, operação 100% white-label) — plano *Boutique*.

---

## 2. Identidade Visual & Direção de Arte (Runa 2.0)

O conceito visual da plataforma é **"Ateliê Papel & Nanquim"** (Light Mode) e **"Caderno Carvão"** (Dark Mode) — uma estética editorial, tátil e sofisticada que foge do visual genérico de SaaS roxo/neon.

### Paleta de Cores

| Papel | Light Mode (*Papel & Nanquim*) | Dark Mode (*Caderno Carvão*) |
|---|---|---|
| **Fundo Principal** | `#F5F0E6` (Papel Algodão) | `#161413` (Carvão) |
| **Superfície / Cards** | `#FAF7F2` (Papel Elevado) | `#1F1C1A` (Superfície Carvão) |
| **Superfície Sutil** | `#EBE4D7` | `#2A2623` |
| **Tinta / Texto Primário** | `#1A1817` (Nanquim) | `#F5F0E6` (Off-white Papel) |
| **Texto Secundário** | `#57524C` | — |
| **Texto Muted** | `#8C857D` | — |
| **Bordas** | `#DDD5C7` (sutil) / `#1A1817` (forte) | `#332E2B` |

**Cores Semânticas Dessaturadas (Ateliê):**
- **Sucesso / Aprovado:** `#2E6F4E` (fundo `#E3EFE8` / destaque dark `#7CCBA2`)
- **Alerta / Ajuste Solicitado:** `#B4690E` (fundo `#F7EBDA`)
- **Erro / Perigo:** `#B8382C` (fundo `#F8E3E0`)
- **Informação:** `#355C7D` (fundo `#E4ECF2`)

### Tipografia
- **Display / Títulos:** `Fraunces` (serifada editorial, muito usada em itálico).
- **Interface / Corpo:** `Plus Jakarta Sans`.
- **Tags / Metadados / KPIs:** `JetBrains Mono` (caixa alta, tracking amplo `0.14em`–`0.28em`).
- **Fontes dos Presets do Dossiê:** `Playfair Display`, `Cormorant Garamond`, `Syne`, `Montserrat`, `Inter`, `Caveat`, `JetBrains Mono`.

### Assinatura Visual e Motion Language
- **Logo:** Ícone **Nuvem-Lâmpada** (raios de faísca superiores + nuvem + filamento interno) + wordmark **RUNA**.
- **Texturas:** Ruído sutil de papel (`feTurbulence` 3–4%) e grade pontilhada de ateliê (`24px × 24px`).
- **Botões "Tactile Stamp":** Bordas sólidas `1.5px`/`2px` e sombras secas deslocadas sem blur (`3px 3px 0 #1A1817` / `6px 6px 0 #1A1817`) que "carimbam" ao clicar.
- **Curva de Animação Padrão:** `cubic-bezier(0.22, 1, 0.36, 1)` (*atelier easing* — entrada rápida com desaceleração elegante e sem bounce artificial).

---

## 3. Como Funciona a Plataforma: Jornada Ponta a Ponta

A Runa não é apenas um "gerador de posts". Ela cobre **todo o ciclo operacional e comercial de Social Media**, dividido em **7 etapas conectadas**:

```text
[1. COFRE DE CLIENTES] ──► [2. BRIEFING POR ÁUDIO/TEXTO] ──► [3. MOTOR DE IA (DUAL BRAIN)]
                                                                       │
                                                                       ▼
[7. PRODUÇÃO & HANDOFF] ◄── [6. APROVAÇÃO 1-CLIQUE] ◄── [5. PROPOSTA COMERCIAL] ◄── [4. RUNA STUDIO]
```

### Etapa 1 — Cofre de Clientes & Brand Voice DNA (`/elite/clientes`)
Antes de criar conteúdo, a agência cadastra o **Brand Kit** de cada cliente:
- **Dados estratégicos:** nicho, público-alvo, dores, desejos, tom de voz, diferencial e WhatsApp.
- **Identidade visual do Dossiê:** preset favorito, 6 cores customizáveis, fontes, padrão de fundo, logo/marca d'água e assinaturas (Social Media, Designer, Agência).
- **Extrator de Brand Voice DNA (IA):** o estrategista cola textos reais que o cliente já escreveu + palavras proibidas. A IA analisa e gera um **DNA Linguístico em 5 blocos** (Cadência, Vocabulário, Postura, Pilares de Argumentação e Regras Anti-Clichê). Tudo que a Runa gerar para esse cliente respeita esse DNA.

### Etapa 2 — Portal de Briefing Inteligente (`/briefing/:token`, sem login)
Em vez de cobrar respostas em mensagens soltas no WhatsApp, a agência gera um link exclusivo para o cliente (em dois modos: **Onboarding** com 8 perguntas ou **Check-in Mensal** com 4 perguntas).
- O cliente pode digitar **ou gravar um áudio direto no navegador**.
- O Gemini multimodal **transcreve o áudio automaticamente** e estrutura a resposta.
- Ao enviar, a agência recebe um **alerta automático no WhatsApp**.
- Com **1 clique**, as respostas são sincronizadas no Cofre de Clientes e enviadas direto para o Runa Studio.

### Etapa 3 — Criação com IA: Os 3 Fluxos + Inteligência Editorial (`/elite/criar`)
No início de um novo projeto, o usuário escolhe entre **3 fluxos**:
1. **Fluxo Guiado (5 Pilares):** preenche (ou herda do cliente) *Nicho, Público, Dores, Objetivo e Tom de Voz*.
2. **Briefing Livre / Estruturar Texto:** cola um rascunho ou texto bruto e a IA organiza na hierarquia visual do Dossiê sem inventar temas fora do escopo.
3. **Diagnóstico Pré-Venda / Proposta Comercial:** gera um **Mini-Dossiê Estratégico** para reuniões de fechamento (percepção atual vs. desejada, 3 gargalos invisíveis, plano de 90 dias, 3 pautas demonstrativas e veredito comercial).

**Diferenciais automáticos injetados na geração:**
- **Dual Brain (Dois Especialistas):** a geração combina um *Diretor Criativo* (ganchos que seguram o scroll, roteiros, direção de arte, legendas) e um *Arquiteto Editorial* (hierarquia, equilíbrio de formatos, jornada de autoridade).
- **Radar Sazonal Brasileiro:** calendário curado (Jan–Dez) filtrado por 8 nichos (saúde, estética, arquitetura, direito, gastronomia, moda, B2B, fitness), sempre com ângulos editoriais sofisticados e anti-clichê.
- **Mês 2 Inteligente:** consulta os temas dos últimos 6 projetos do cliente para nunca repetir pautas nos meses seguintes.
- **Loader Mágico (`IdeaSparkLoader`):** enquanto gera, o ícone Nuvem-Lâmpada pulsa com faíscas e textos rotativos (*"ESBOÇANDO ROTEIRO..."*, *"ARQUITETANDO ESTRATÉGIA..."*, *"POLINDO ARTE..."*).

### Etapa 4 — Runa Studio: Edição ao Vivo & Identidade Visual (`/elite/criar` → Studio)
Tela split-screen: **Painel de Controle à esquerda** + **Dossiê Runa ao vivo à direita**.
- **Troca de Identidade em 1 Clique (12+ Presets):** `Classic Gold`, `Dark Onyx`, `Modern Obsidian`, `Luxury Cream`, `Minimal Sand`, `Deep Ocean`, etc. Cores, tipografia, padrões de fundo e contraste WCAG se ajustam instantaneamente.
- **Edição Cirúrgica com IA (Bloco a Bloco):** clicando com o botão direito (ou no ícone de refino) em qualquer bloco específico — *gancho de 0–3s, legenda, título, direção de arte, fala de cena ou story* — o usuário escolhe um tom (ex.: *Scroll-Stopper / Provocativo*) ou digita uma instrução livre. Só aquele bloco é reescrito sem regenerar o restante do Dossiê.
- **Preview Interativo de Carrossel:** carrosséis podem ser deslizados slide por slide dentro do próprio Dossiê (`SLIDE 1 / 5`).
- **Teleprompter de Reels Integrado:** modo fullscreen escuro (*Caderno Carvão*) com auto-scroll, controle de velocidade (`1.0x`–`6.0x`), tamanho de fonte, espelhamento para vidro de câmera e exportação de **Folha de Gravação em PDF**.
- **Exportações:** **PDF A3** (alta resolução para apresentação), **PDF Mobile** (leitura vertical perfeita no WhatsApp) e **CSV / Notion**.

### Etapa 5 — Proposta Comercial Interativa + Read Receipt (`/proposta/:token`, sem login)
Para fechar novos clientes:
- A agência acopla até **6 pacotes comerciais** (destacando o recomendado) ao Diagnóstico gerado pela IA e envia o link público.
- **Telemetria de Leitura (Read Receipt):** enquanto o prospecto navega na proposta, a plataforma registra **quantas vezes ele abriu e exatamente quantos minutos/segundos passou lendo** (ex.: `PROPOSTA · 3 VISITAS · 4m 12s`).
- O prospecto escolhe o pacote e faz o **Aceite Digital em 1 clique** → a agência recebe notificação no WhatsApp → com 1 clique converte o prospecto em cliente oficial no Cofre.

### Etapa 6 — Portal de Aprovação do Cliente em 1 Clique (`/aprovar/:token`, sem login)
- O cliente abre o link (sem precisar criar conta, 100% white-label no plano Boutique).
- Visualiza uma barra de progresso no topo e avalia peça por peça: **Aprovar** (selo verde) ou **Solicitar Ajuste** (com comentário específico naquela sessão).
- O status global do Dossiê atualiza sozinho (`Pendente` → `Ajuste Solicitado` ou `Aprovado`) e dispara **notificação automática no WhatsApp da agência**.

### Etapa 7 — Modo Produção / Handoff para Equipe (`/producao/:token`, sem login)
- Link exclusivo para **Designer e Editor de Vídeo**, que **oculta qualquer dado comercial/preço**.
- Exibe paleta de cores copiável, tipografia, direção de arte, roteiros, slides, comentários de aprovação do cliente e link para pasta de arquivos brutos.
- A equipe atualiza o status de cada peça (`A fazer` → `Em edição` → `Pronto para agendar`) e copia legendas/roteiros em 1 clique.

---

## 4. Mapa Completo de Telas e Rotas

### Área Pública & Portais Sem Login
| Rota | Tela | Função |
|---|---|---|
| `/` | Landing Page | Apresentação, vídeo, 5 pilares, seletor interativo de presets, planos e FAQ |
| `/checkout` | Checkout Wizard (3 etapas) | Identificação, Pix (QR Code + polling) ou Cartão (até 12x), acesso imediato |
| `/briefing/:token` | Portal de Briefing | Onboarding / Check-in Mensal com gravador de áudio + transcrição IA |
| `/proposta/:token` | Proposta Interativa | Diagnóstico + pacotes + Read Receipt + aceite digital em 1 clique |
| `/aprovar/:token` | Portal de Aprovação | Aprovação ou pedido de ajuste sessão por sessão sem login |
| `/producao/:token` | Modo Produção (Handoff) | Visão técnica para designer/editor com status e cópia 1-clique |

### Área Autenticada (`/elite/*` e `/studio/*`)
| Rota | Tela | Função |
|---|---|---|
| `/elite/auth/login` | Login / Cadastro / Reset | Acesso ou criação de conta gratuita sem cartão |
| `/elite/home` | Dashboard (Ateliê) | KPIs animados, Manuscritos Recentes com selos de status, Avatar Group de clientes e Notas do Curador |
| `/elite/criar` | Runa Studio | Wizard de criação + Editor split-screen + Presets + Edição Cirúrgica IA + Teleprompter + Exportações |
| `/elite/clientes` | Cofre de Clientes | Brand Kits, extrator de DNA de Voz, links de briefing e histórico |
| `/elite/analytics` | Analytics | Distribuição de formatos (Reels/Carrossel/Post/Stories), volume e painel executivo admin (MRR) |
| `/elite/configuracoes` | Configurações | Integração WhatsApp (Evolution API) para alertas automáticos em tempo real |
| `/elite/perfil` | Perfil & Assinatura | Dados cadastrais, plano ativo e histórico de faturas |

---

## 5. Planos e Monetização

| Plano | Preço | Limites & Recursos-Chave |
|---|---|---|
| **Degustação Gratuita** | R$ 0 (sem cartão) | 1 planejamento completo/mês, 1 projeto, 1 cliente salvo, PDF com selo discreto |
| **Essencial** | R$ 67/mês *(ou R$ 660/ano)* | 10 gerações/mês, 5 projetos, 3 clientes, PDF sem selo da Runa |
| **Estrategista** *(Mais escolhido)* | R$ 147/mês *(ou R$ 1.428/ano)* | Gerações ilimitadas, 15 projetos, 15 clientes, **Edição Cirúrgica com IA**, Aprovação 1-clique, Diagnóstico Pré-Venda, Teleprompter, 12+ presets, marca d'água e assinaturas |
| **Boutique** | R$ 297/mês *(ou R$ 2.868/ano)* | Tudo ilimitado + **White-Label 100%** (Dossiê, Briefing, Proposta e Aprovação com a marca da agência), exportação CSV/Notion e suporte prioritário WhatsApp |

---

## 6. Resumo Técnico (Arquitetura)

- **Frontend (`editorial-frontend`):** React 19, TypeScript, Vite 6, Tailwind CSS 3.4, Radix UI, `@animate-ui/react` + `motion`, Embla Carousel, ApexCharts, Lucide Icons, `html2pdf.js` / `html-to-image`, `MediaRecorder` nativo e CASL (RBAC).
- **Backend (`editorial-backend`):** Node.js + Express + TypeScript (ESM), MySQL + Prisma ORM 6 (IDs em ULID), JWT + bcrypt + CASL, Rate Limiting granular e deploy no Railway.
- **Integrações:**
  - **Google Gemini AI (`@google/genai`):** Geração estruturada em JSON (`responseSchema`) com cadeia de fallback automático + transcrição multimodal de áudio.
  - **Asaas:** Assinaturas recorrentes, Pix com QR Code, Cartão até 12x, Boleto e webhooks idempotentes.
  - **WhatsApp (Evolution API):** Notificações automáticas em tempo real para a agência (briefing enviado, proposta aceita, pauta aprovada/ajuste solicitado).
  - **Resend:** E-mails transacionais (boas-vindas e redefinição de senha).
  - **Meta Conversions API (CAPI):** Rastreamento server-side do evento `Purchase`.

---

## 7. "Momentos Mágicos" — Sugestão de Cenas de Alto Impacto para o Motion

Se o objetivo do vídeo é mostrar o poder da plataforma de forma visual, rápida e memorável, estes são os **7 beats visuais mais fortes**:

1. **O Caos → A Ordem (Gancho):** Contraste rápido entre uma planilha feia / mensagens soltas no WhatsApp e o surgimento tátil do **Dossiê Runa** no papel algodão (`#F5F0E6`).
2. **Áudio do Cliente → Estratégia:** Waveform de um cliente gravando áudio no Portal de Briefing → transcrição instantânea → dados entrando nos 5 Pilares.
3. **A Faísca da IA (`IdeaSparkLoader`):** Logo Nuvem-Lâmpada acendendo com raios em stagger + palavras alternando (*"ARQUITETANDO ESTRATÉGIA..."*).
4. **Um Clique, Outra Identidade (Morph de Presets):** O mesmo Dossiê alternando ao vivo entre `Classic Gold` → `Dark Onyx` → `Luxury Cream` → `Deep Ocean` com mudança instantânea de paleta e tipografia.
5. **Edição Cirúrgica com IA + Carrossel:** Botão direito em um gancho de Reels → *"Melhorar com IA: Scroll-Stopper"* → shimmer no bloco → texto transformado; seguido de um carrossel deslizando `SLIDE 1 / 5`.
6. **Teleprompter de Reels:** Transição para o modo *Caderno Carvão* (`#161413`) com o roteiro rolando grande na tela pronto para gravar.
7. **O Ciclo Fecha Sozinho (Venda + Aprovação + Produção):**
   - Badge de Read Receipt: `PROPOSTA · 3 VISITAS · 4m 12s` → clique em **Aceitar Proposta**.
   - Barra de aprovação do cliente enchendo para **100% Aprovado** (verde `#2E6F4E`).
   - Notificação chegando no WhatsApp + Modo Produção passando cards para **Pronto para agendar**.
   - **Packshot Final:** Logo Runa + *"Pare de entregar lista. Entregue estratégia."* (`useruna.com`).
