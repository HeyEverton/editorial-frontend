export type BillingCycle = 'mensal' | 'anual';

export interface Plan {
  id: string;
  slugAlias?: string;
  name: string;
  sub: string;
  audience: string;
  cta: string;
  featured?: boolean;
  tag?: string;
  items: string[];
  priceMensal: string;
  periodMensal: string;
  priceAnual: string;
  periodAnual: string;
  equivalentMensalAnual?: string;
  installmentAnualLabel?: string;
}

export const PLANS: Plan[] = [
  {
    id: "essencial",
    slugAlias: "solo",
    name: "Essencial",
    sub: "Plano Solo",
    audience: "Para social medias iniciantes que atendem de 1 a 3 clientes.",
    cta: "Começar no Essencial",
    featured: false,
    priceMensal: "67",
    periodMensal: "/mês",
    priceAnual: "660",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 55 · Economia de R$ 144/ano",
    installmentAnualLabel: "12x de R$ 55",
    items: [
      "10 gerações editoriais por mês (reset mensal)",
      "Até 3 clientes salvos no Cofre de Clientes",
      "5 presets editoriais curados",
      "Exportação PDF A3 e A4 sem marca d'água Runa",
      "Suporte via e-mail",
    ],
  },
  {
    id: "elite",
    slugAlias: "estrategista",
    name: "Estrategista",
    sub: "Plano Pro",
    audience: "Para estrategistas consolidados com 4 a 15 clientes ativos.",
    cta: "Assinar Estrategista",
    featured: true,
    tag: "RECOMENDADO",
    priceMensal: "147",
    periodMensal: "/mês",
    priceAnual: "1.428",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 119 · Economia de R$ 336/ano",
    installmentAnualLabel: "12x de R$ 119",
    items: [
      "Gerações ilimitadas + Edição Cirúrgica com IA por bloco",
      "Até 15 clientes no Cofre (paleta, logo e assinaturas)",
      "Link Interativo de Aprovação de Pauta (1 clique sem login)",
      "Modo Diagnóstico Pré-Venda para reuniões comerciais",
      "PDF A3, Mobile-First e Modo Teleprompter de Reels",
      "12+ presets + Marca d'água e Assinatura Tripla",
    ],
  },
  {
    id: "master",
    slugAlias: "boutique",
    name: "Boutique",
    sub: "Plano Agência",
    audience: "Para agências boutique e consultorias de alto padrão.",
    cta: "Assinar Boutique",
    featured: false,
    priceMensal: "297",
    periodMensal: "/mês",
    priceAnual: "2.868",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 239 · Economia de R$ 696/ano",
    installmentAnualLabel: "12x de R$ 239",
    items: [
      "Tudo do Plano Estrategista sem limites",
      "Clientes e projetos ativos ilimitados no Cofre",
      "Modo White-Label total (PDFs e Link de Aprovação com sua marca)",
      "Exportação operacional (CSV/Notion/Teleprompter/Mobile)",
      "Suporte VIP prioritário via WhatsApp",
    ],
  },
];

export const FREE_TASTING_PLAN = {
  name: "Degustação",
  price: "R$ 0",
  badge: "SEM CARTÃO DE CRÉDITO",
  description:
    "Teste o Estúdio Runa na prática: 1 arquitetura editorial completa na tela + 1 cliente no Cofre + PDF A4 com selo discreto \"Produzido com Runa\".",
};

const PLAN_ALIAS_MAP: Record<string, string> = {
  solo: "essencial",
  estrategista: "elite",
  pro: "elite",
  boutique: "master",
  agencia: "master",
};

export const getPlanById = (id?: string | null): Plan | null => {
  if (!id) return null;
  const normalized = id.trim().toLowerCase();
  const canonical = PLAN_ALIAS_MAP[normalized] || normalized;
  const found = PLANS.find((p) => p.id.toLowerCase() === canonical);
  return found || null;
};
