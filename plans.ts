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
    priceMensal: "47",
    periodMensal: "/mês",
    priceAnual: "468",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 39 · Economia de R$ 96/ano",
    installmentAnualLabel: "12x de R$ 39",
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
    priceMensal: "97",
    periodMensal: "/mês",
    priceAnual: "948",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 79 · Economia de R$ 216/ano",
    installmentAnualLabel: "12x de R$ 79",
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
    slugAlias: "agencia",
    name: "Agência",
    sub: "Agências e consultorias",
    audience: "Para agências e consultorias.",
    cta: "Assinar Agência",
    featured: false,
    priceMensal: "197",
    periodMensal: "/mês",
    priceAnual: "1.908",
    periodAnual: "/ano",
    equivalentMensalAnual: "12x de R$ 159 · Economia de R$ 456/ano",
    installmentAnualLabel: "12x de R$ 159",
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
