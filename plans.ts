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
    sub: "1 a 3 clientes",
    audience: "Para quem atende de 1 a 3 clientes.",
    cta: "Começar no Essencial",
    featured: false,
    priceMensal: "67",
    periodMensal: "/mês",
    priceAnual: "660",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 55 · Economia de R$ 144/ano",
    installmentAnualLabel: "12x de R$ 55",
    items: [
      "10 planejamentos por mês",
      "Até 3 clientes salvos",
      "5 presets de identidade visual",
      "Dossiê Runa em PDF sem o selo da Runa",
      "Suporte por e-mail",
    ],
  },
  {
    id: "elite",
    slugAlias: "estrategista",
    name: "Estrategista",
    sub: "4 a 15 clientes",
    audience: "Para quem atende de 4 a 15 clientes.",
    cta: "Assinar Estrategista",
    featured: true,
    tag: "MAIS ESCOLHIDO",
    priceMensal: "147",
    periodMensal: "/mês",
    priceAnual: "1.428",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 119 · Economia de R$ 336/ano",
    installmentAnualLabel: "12x de R$ 119",
    items: [
      "Planejamentos ilimitados",
      "Edição com IA bloco a bloco",
      "Até 15 clientes salvos, com paleta, logo e assinaturas de cada um",
      "Link para o cliente aprovar a pauta com 1 clique, sem login",
      "Modo para apresentar o diagnóstico em reunião de venda",
      "Dossiê Runa em versão para celular e teleprompter para Reels",
      "12+ presets, sua própria marca d'água e assinatura de Designer, Social Media e Agência",
    ],
  },
  {
    id: "master",
    slugAlias: "boutique",
    name: "Boutique",
    sub: "Agências e consultorias",
    audience: "Para agências e consultorias.",
    cta: "Assinar Boutique",
    featured: false,
    priceMensal: "297",
    periodMensal: "/mês",
    priceAnual: "2.868",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 239 · Economia de R$ 696/ano",
    installmentAnualLabel: "12x de R$ 239",
    items: [
      "Tudo do Estrategista, sem limites",
      "Clientes e projetos ilimitados",
      "White-label: Dossiê Runa e link de aprovação com a sua marca",
      "Exportação para CSV e Notion",
      "Suporte prioritário por WhatsApp",
    ],
  },
];

export const FREE_TASTING_PLAN = {
  name: "Teste grátis",
  price: "R$ 0",
  badge: "SEM CARTÃO DE CRÉDITO",
  description:
    "Crie sua conta grátis e gere 1 planejamento completo no Dossiê Runa, com 1 cliente salvo e exportação em PDF (com selo discreto \"Produzido com Runa\").",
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
