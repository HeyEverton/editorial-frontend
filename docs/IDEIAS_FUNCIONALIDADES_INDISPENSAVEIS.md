# RUNA — Funcionalidades Indispensáveis ("Efeito FoodOS")

> **Conceito Central:** Assim como no **FoodOS** o cardápio digital com acompanhamento de pedido em tempo real, notificações no WhatsApp e instalação via PWA transformou um ERP de restaurante em algo que o dono **não consegue mais desligar**, o **RUNA** pode deixar de ser apenas um "gerador de planejamento com IA" para virar o **Sistema Operacional de Relacionamento entre Agência/Estrategista, Cliente Final e Equipe de Produção**.
>
> **Regra de ouro do Moat:** Quem usa a ferramenta só internamente cancela fácil no mês 2. Quando o **cliente final** passa a acompanhar, aprovar, gravar e responder por dentro do seu portal da marca (com PWA no celular e alertas no WhatsApp), o custo de troca (switching cost) vai para o teto e cada cliente da agência vira propaganda orgânica do RUNA.

---

## 1. Portal do Cliente (PWA White-Label da Agência) — *O "Cardápio Digital" do RUNA*

Cada cliente cadastrado no **Cofre de Clientes** ganha seu próprio **Mini-App instalável no celular (PWA)** em um link elegante (`app.useruna.com/c/clinica-aurum` ou domínio próprio no plano Boutique: `editorial.suaagencia.com.br/clinica-aurum`).

- **Experiência do Cliente Final (sem senha complexa — Magic Link / PIN):**
  - Abre no celular como aplicativo instalado na tela inicial com o ícone e paleta da agência/cliente.
  - **Linha do Tempo do Mês em Tempo Real** (igual rastreio de pedido de delivery!):
    `Briefing Recebido` → `Estratégia em Arquitetura` → `Pauta Pronta para Aprovação` → `Em Produção (Design/Gravação)` → `Agendado / Publicado`.
  - **Aba "Aprovar Pautas":** aprovação em 1 toque (Aprovar / Pedir Ajuste com áudio ou texto).
  - **Aba "Estúdio de Gravação (Teleprompter no Celular)":** o médico, advogado ou empresário abre o app no carro ou consultório, vê a lista de Reels do mês, aperta "Gravar" e o roteiro sobe em formato Teleprompter + checklist de figurino/cenário + botão para **subir o vídeo bruto direto para a agência** (eliminando perda de qualidade no WhatsApp!).
  - **Aba "Cofre de Ativos":** histórico de todos os meses anteriores, PDFs baixáveis e referências aprovadas.

**Por que nenhum concorrente faz isso:** mLabs/Postgrain focam em agendamento pós-arte; ChatGPT/Gamma só geram texto/slides; Aprova.ai só aprova arte estática. Nenhum cria o **app de bolso do cliente** unindo estratégia + rastreio + aprovação + teleprompter + upload de brutos.

---

## 2. Automação de Ciclo via WhatsApp (Evolution API / Cloud API) — *Zero Aprovação Perdida em Áudio*

No Brasil, 95% das agências vivem no caos do WhatsApp. Em vez de lutar contra o WhatsApp, o RUNA **orquestra o WhatsApp automaticamente** (exatamente como os alertas de status de pedido no FoodOS):

1. **Envio da Pauta com 1 Clique:** ao finalizar o planejamento, o RUNA envia uma mensagem elegante no WhatsApp do cliente:
   > *"Olá Dra. Camila! Seu Planejamento Editorial de Maio já está pronto. Acesse seu portal para revisar e aprovar as 8 pautas em 2 minutos: [link]"*
2. **Alerta Instantâneo para a Agência e Designer:**
   - Cliente aprovou tudo? O RUNA dispara no grupo interno / WhatsApp do estrategista e do designer: *"Pauta de Maio da Clínica Aurum 100% APROVADA! 3 Carrosséis e 4 Reels liberados para produção."*
   - Cliente pediu ajuste na Sessão 03? Dispara exatamente qual sessão e o comentário, já com link direto para a edição cirúrgica com IA.
3. **Lembrete Educado de Aprovação (Anti-Atraso):** se o cliente não abriu o link em 48h, o RUNA envia um lembrete automático e respeitoso — tirando o social media do papel constrangedor de "ficar cobrando cliente".
4. **Lembrete de Dia de Gravação:** na manhã do dia agendado para gravar os Reels, o WhatsApp envia o link direto do **Teleprompter** das cenas do dia + briefing de áudio/enquadramento.

---

## 3. Portal de Briefing Inteligente (Onboarding & Renovação Mensal via Link)

- A agência não precisa mais mandar Google Forms feio ou ficar 40 minutos em call anotando tudo no caderno.
- **Link de Onboarding White-Label:** o cliente recebe um link com a cara da agência, responde perguntas guiadas (ou **grava áudios de WhatsApp/microfone** que o RUNA transcreve automaticamente via Gemini!).
- **Botão "Transformar Briefing em Arquitetura":** as respostas do cliente caem direto no Cofre de Clientes e geram o planejamento do mês em 1 clique.
- **Check-in Mensal de 3 Minutos ("Mês 2 Inteligente"):** todo dia 20, o cliente recebe no WhatsApp um micro-formulário de 3 perguntas (*"Qual produto/procedimento quer empurrar no próximo mês?", "Algum evento ou promoção?", "Alguma objeção nova dos clientes?"*). O RUNA cruza isso com o histórico do mês anterior (sem repetir temas!) e datas sazonais brasileiras, deixando o próximo mês 80% pronto antes mesmo da reunião.

---

## 4. Modo "Vendedor de Contratos" (Proposta Interativa + Calculadora de ROI + Assinatura)

A maior dor do estrategista freelancer/agência não é só entregar — é **fechar clientes de R$ 2.500–5.000/mês**.

- **Mini-Dossiê de Diagnóstico + Proposta Interativa:** o estrategista coloca o `@` e o nicho de um prospecto antes da reunião comercial. O RUNA gera um link interativo com:
  1. Diagnóstico de posicionamento e gargalos do perfil atual;
  2. 3 pautas demonstrativas exclusivas daquela marca (efeito "uau" imediato na reunião);
  3. Escopo de pacotes (ex: Essencial R$ 2.500 vs Full R$ 4.200) com botão **"Aceitar Proposta"** que gera notificação na hora e já converte o prospecto em cliente no Cofre!
- **Rastreamento de Visualização (Read Receipt):** igual a CRM de vendas — o estrategista recebe alerta: *"Dr. Marcelo acabou de abrir seu Diagnóstico e passou 4m12s lendo a Pauta 02"*.

---

## 5. Handoff Cirúrgico para Designer & Editor de Vídeo (Produção Sem Fricção)

Hoje o estrategista aprova a pauta e perde horas copiando texto do PDF para mandar para o designer e para o editor de vídeo.

- **Link "Modo Produção" (Visão do Designer / Editor):** link dedicado sem dados financeiros/estratégicos sensíveis, exibindo somente:
  - Carrosséis com botão **"Copiar texto do Slide 01"** em 1 clique + paleta da marca com códigos HEX clicáveis + link da pasta de fotos/brutos;
  - Reels com roteiro técnico (ação visual, fala, transição, sugestão de áudio) + vídeo bruto enviado pelo cliente;
  - **Checklist de Produção** (`A fazer` → `Em edição` → `Pronto para agendar`) que atualiza automaticamente a barra de status no Portal PWA do Cliente!
- **Exportação 1-Clique:** CSV estruturado para Notion, ClickUp, Trello, Asana e mLabs.

---

## 6. Banco de Voz Real da Marca (Brand Voice RAG + "Zero Cheiro de IA")

- Dentro do **Cofre de Clientes**, o estrategista pode colar 3 legendas antigas que bombaram, o link do site, ou subir o PDF de Manual da Marca e transcrições de entrevistas do cliente.
- O RUNA extrai automaticamente o **DNA de Linguagem** (vocabulário proibido, expressões características do dono, nível de formalidade, pilares de autoridade) e injeta isso em todas as gerações e edições cirúrgicas daquele cliente.

---

## 7. Radar de Tendências & Sazonalidade Brasileira por Nicho

- Calendário editorial brasileiro vivo dentro do Estúdio (Dia das Mães, Black Friday, Setembro Amarelo, datas específicas de saúde/estética/arquitetura/direito/gastronomia).
- Ao montar o planejamento de um mês, o RUNA sugere automaticamente 2–3 oportunidades sazonais relevantes para o nicho daquele cliente, com ângulo sofisticado (sem clichê de "Feliz Dia do...").

---

## 8. Matriz de Priorização Sugerida (Para Aprovação Pós-Fase 1)

| Prioridade | Funcionalidade | Impacto em Retenção / Lock-in | Complexidade | Plano Alvo |
| :--- | :--- | :--- | :--- | :--- |
| **P1 (Assinatura do Produto)** | **Portal do Cliente PWA + Linha do Tempo de Status** | Altíssimo (Efeito FoodOS) | Média | Estrategista & Boutique |
| **P1 (Viralidade BR)** | **Notificações Automáticas no WhatsApp (Aprovação + Gravação)** | Altíssimo (Resolve dor #1 BR) | Média | Estrategista & Boutique |
| **P2 (Produtividade)** | **Handoff para Designer/Editor + Upload de Vídeo Bruto** | Alto (Prende a equipe toda) | Média | Estrategista & Boutique |
| **P2 (Vendas)** | **Link de Proposta Comercial com Read Receipt (Visualizações)** | Alto (Aumenta ROI percebido) | Baixa/Média | Estrategista & Boutique |
| **P3 (Onboarding)** | **Portal de Briefing por Áudio/Link + Check-in Mensal Mês 2** | Muito Alto (Destrói churn mês 2) | Média | Estrategista & Boutique |
| **P3 (Qualidade IA)** | **Brand Voice RAG + Radar Sazonal BR** | Alto (Elimina "cheiro de IA") | Média/Alta | Boutique |

---

*Documento criado para revisão estratégica e aprovação de escopo antes da implementação da Fase 2/3.*
