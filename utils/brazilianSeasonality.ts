import { EditorialDocument, SessionPlan } from '../types';

export type SeasonalityNiche =
  | 'geral'
  | 'saude'
  | 'estetica'
  | 'arquitetura'
  | 'direito'
  | 'gastronomia'
  | 'moda'
  | 'b2b'
  | 'fitness';

export interface BrazilianSeasonalDate {
  id: string;
  month: number; // 1-12
  day: string;
  title: string;
  niches: string[];
  editorialAngle: string;
}

export const MONTH_NAMES_PT: readonly string[] = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

/**
 * Calendário editorial sazonal brasileiro (12 meses) com ângulos anti-clichê.
 */
export const BRAZILIAN_SEASONAL_DATES: BrazilianSeasonalDate[] = [
  // ── JANEIRO (1) ──
  {
    id: 'jan-replanejamento',
    month: 1,
    day: '01-15',
    title: 'Abertura de Ciclo & Metas Realistas',
    niches: ['geral', 'b2b', 'fitness'],
    editorialAngle:
      'Substitua o clichê de "ano novo, vida nova" por um manifesto sobre o que sua marca ou método decide eliminar este ano para gerar resultado sustentável.',
  },
  {
    id: 'jan-branco',
    month: 1,
    day: 'Mês inteiro',
    title: 'Janeiro Branco (Saúde Mental e Equilíbrio)',
    niches: ['saude', 'geral', 'b2b', 'fitness'],
    editorialAngle:
      'Aborde a sobrecarga silenciosa do seu público com dados práticos e postura acolhedora, mostrando como rotina, ambiente ou método reduzem a ansiedade decisória.',
  },
  {
    id: 'jan-verao-pele',
    month: 1,
    day: '10-31',
    title: 'Pico de Verão & Fotoproteção Inteligente',
    niches: ['saude', 'estetica', 'moda', 'gastronomia'],
    editorialAngle:
      'Desconstrua mitos de verão no Brasil: o que realmente protege, hidrata e mantém elegância no calor extremo sem protocolos irreais.',
  },
  {
    id: 'jan-revisao-contratos',
    month: 1,
    day: '20',
    title: 'Revisão Patrimonial, Tributária e Contratual',
    niches: ['direito', 'b2b'],
    editorialAngle:
      'A maioria dos empresários só revisa contratos e regime tributário quando surge um passivo. Mostre 3 cláusulas invisíveis que custam caro ao longo do ano.',
  },

  // ── FEVEREIRO (2) ──
  {
    id: 'fev-dermatologista',
    month: 2,
    day: '05',
    title: 'Dia do Dermatologista',
    niches: ['saude', 'estetica'],
    editorialAngle:
      'Evite autorreferência vazia: traduza a diferença entre protocolo estético de moda e medicina baseada em anatomia, longevidade e naturalidade.',
  },
  {
    id: 'fev-volta-rotina',
    month: 2,
    day: '01-15',
    title: 'Retorno à Rotina & Fim das Férias Escolares',
    niches: ['geral', 'b2b', 'fitness', 'arquitetura'],
    editorialAngle:
      'Mostre como reorganizar a casa, a agenda ou a operação quando o ritmo comercial realmente engrena no Brasil.',
  },
  {
    id: 'fev-carnaval-pos-folia',
    month: 2,
    day: 'Movel',
    title: 'Carnaval & Recuperação Pós-Folia',
    niches: ['geral', 'saude', 'estetica', 'fitness', 'gastronomia', 'moda'],
    editorialAngle:
      'Em vez de desejar "bom feriado", produza um guia inteligente de preparação e recuperação (pele, energia, cardápio funcional ou estilo atemporal para o descanso).',
  },
  {
    id: 'fev-conforto-termico',
    month: 2,
    day: '18',
    title: 'Conforto Térmico e Ventilação Natural',
    niches: ['arquitetura'],
    editorialAngle:
      'Aproveite as ondas de calor brasileiras para provar que arquitetura de alto padrão não é sobre aparência: é sobre conforto térmico, materiais e luz bem pensada.',
  },

  // ── MARÇO (3) ──
  {
    id: 'mar-dia-mulher',
    month: 3,
    day: '08',
    title: 'Dia Internacional da Mulher',
    niches: ['geral', 'moda', 'estetica', 'saude', 'direito', 'b2b'],
    editorialAngle:
      'Fuja de flores e frases genéricas. Traga um recorte de autonomia real: decisões financeiras, saúde preventiva, imagem de liderança ou direitos frequentemente ignorados.',
  },
  {
    id: 'mar-dia-consumidor',
    month: 3,
    day: '15',
    title: 'Dia do Consumidor',
    niches: ['geral', 'b2b', 'direito', 'moda', 'gastronomia'],
    editorialAngle:
      'Transforme a data em posicionamento de valor: explique por que transparência, atendimento consultivo e pós-venda vencem guerra de desconto.',
  },
  {
    id: 'mar-outono',
    month: 3,
    day: '20',
    title: 'Início do Outono & Transição de Estação',
    niches: ['moda', 'estetica', 'gastronomia', 'arquitetura'],
    editorialAngle:
      'Apresente a mudança de estação como convite à sofisticação: novas texturas, protocolos de renovação pós-sol, paleta terrosa ou menu sazonal.',
  },
  {
    id: 'mar-sustentabilidade',
    month: 3,
    day: '22',
    title: 'Dia Mundial da Água & Consumo Consciente',
    niches: ['arquitetura', 'b2b', 'moda', 'gastronomia'],
    editorialAngle:
      'Mostre bastidores reais de eficiência, durabilidade de materiais ou redução de desperdício — sem greenwashing.',
  },

  // ── ABRIL (4) ──
  {
    id: 'abr-saude',
    month: 4,
    day: '07',
    title: 'Dia Mundial da Saúde',
    niches: ['saude', 'fitness', 'gastronomia'],
    editorialAngle:
      'Enfrente o mito da saúde estética versus saúde metabólica e funcional: apresente 3 marcadores silenciosos que merecem atenção antes dos sintomas.',
  },
  {
    id: 'abr-pascoa',
    month: 4,
    day: 'Movel',
    title: 'Páscoa & Rituais de Mesa / Presente',
    niches: ['geral', 'gastronomia', 'moda', 'arquitetura'],
    editorialAngle:
      'Explore o simbolismo de hospitalidade, curadoria de ingredientes, receber bem em casa ou escolhas conscientes sem culpa.',
  },
  {
    id: 'abr-cafe',
    month: 4,
    day: '14',
    title: 'Dia Mundial do Café',
    niches: ['gastronomia', 'b2b', 'geral'],
    editorialAngle:
      'Use o ritual do café como metáfora de pausa estratégica, cultura de escritório ou curadoria sensorial de produto.',
  },
  {
    id: 'abr-design',
    month: 4,
    day: '27',
    title: 'Dia Mundial do Design',
    niches: ['arquitetura', 'moda', 'b2b'],
    editorialAngle:
      'Prove que design não é decoração: compare uma solução bonita porém disfuncional com um projeto pensado para a rotina real do usuário.',
  },

  // ── MAIO (5) ──
  {
    id: 'mai-trabalho',
    month: 5,
    day: '01',
    title: 'Dia do Trabalho & Cultura de Excelência',
    niches: ['b2b', 'direito', 'geral'],
    editorialAngle:
      'Bastidores de ofício, liderança madura ou novas relações trabalhistas e prestação de serviço: celebre o rigor técnico por trás da entrega.',
  },
  {
    id: 'mai-maes',
    month: 5,
    day: '2º domingo',
    title: 'Dia das Mães',
    niches: ['geral', 'estetica', 'moda', 'gastronomia', 'saude'],
    editorialAngle:
      'Abandone o estereótipo da mãe sacrificada. Fale sobre tempo de qualidade, autocuidado legítimo, legado entre gerações e presentes com significado real.',
  },
  {
    id: 'mai-temporada-interiores',
    month: 5,
    day: '15-31',
    title: 'Temporada de Mostras de Arquitetura e Interiores',
    niches: ['arquitetura', 'moda'],
    editorialAngle:
      'Faça uma curadoria crítica das tendências do ano: o que realmente envelhece bem em uma residência real versus o que é apenas cenário de exposição.',
  },
  {
    id: 'mai-pre-inverno-estetica',
    month: 5,
    day: '20',
    title: 'Abertura da Temporada de Tratamentos de Alta Performance',
    niches: ['estetica', 'saude'],
    editorialAngle:
      'Com menor incidência solar, eduque o paciente sobre por que maio e junho são a janela ideal para lasers, peelings e protocolos estruturais planejados.',
  },

  // ── JUNHO (6) ──
  {
    id: 'jun-meio-ambiente',
    month: 6,
    day: '05',
    title: 'Dia Mundial do Meio Ambiente',
    niches: ['arquitetura', 'moda', 'b2b', 'gastronomia'],
    editorialAngle:
      'Conecte longevidade a luxo contemporâneo: comprar menos e melhor, construir com menor manutenção e valorizar cadeia local.',
  },
  {
    id: 'jun-namorados',
    month: 6,
    day: '12',
    title: 'Dia dos Namorados',
    niches: ['geral', 'gastronomia', 'moda', 'estetica'],
    editorialAngle:
      'Trabalhe o conceito de experiência a dois, presença e intenção — escapando do varejo apressado com curadoria editorial de alto valor percebido.',
  },
  {
    id: 'jun-inverno',
    month: 6,
    day: '21',
    title: 'Início do Inverno Brasileiro',
    niches: ['moda', 'estetica', 'gastronomia', 'arquitetura', 'saude'],
    editorialAngle:
      'Mostre como adaptar pele, guarda-roupa, iluminação residencial ou cardápio para o clima seco e ameno do inverno no Brasil.',
  },
  {
    id: 'jun-fechamento-semestre',
    month: 6,
    day: '25-30',
    title: 'Balanço de Meio de Ano',
    niches: ['b2b', 'direito', 'fitness', 'geral'],
    editorialAngle:
      'Conduza uma auditoria franca dos primeiros 6 meses: o que gerou margem, saúde ou consistência — e o que precisa ser recalculado antes de julho.',
  },

  // ── JULHO (7) ──
  {
    id: 'jul-ferias-familia',
    month: 7,
    day: '01-20',
    title: 'Férias de Julho & Rotina Flexível',
    niches: ['geral', 'gastronomia', 'fitness', 'saude'],
    editorialAngle:
      'Ajude o público a manter constância sem radicalismo durante viagens e recessos: protocolos portáteis, alimentação inteligente ou planejamento familiar.',
  },
  {
    id: 'jul-pico-inverno-estetica',
    month: 7,
    day: '10',
    title: 'Auge da Temporada de Renovação Celular',
    niches: ['estetica', 'saude'],
    editorialAngle:
      'Mostre estudos de caso e linhas do tempo realistas de recuperação, reforçando que resultados naturais exigem planejamento trimestral.',
  },
  {
    id: 'jul-dia-amigo',
    month: 7,
    day: '20',
    title: 'Dia do Amigo & Comunidade de Marca',
    niches: ['geral', 'moda', 'gastronomia', 'b2b'],
    editorialAngle:
      'Troque a postagem sentimental por prova social elegante: o poder da indicação orgânica e das parcerias construídas sobre confiança.',
  },
  {
    id: 'jul-planejamento-s2',
    month: 7,
    day: '22-31',
    title: 'Arquitetura do Segundo Semestre',
    niches: ['b2b', 'direito', 'arquitetura'],
    editorialAngle:
      'Quem espera outubro para planejar fim de ano paga mais caro e entrega atrasado. Mostre o cronograma inteligente de obras, contratos ou campanhas.',
  },

  // ── AGOSTO (8) ──
  {
    id: 'ago-pais',
    month: 8,
    day: '2º domingo',
    title: 'Dia dos Pais',
    niches: ['geral', 'moda', 'gastronomia', 'saude', 'estetica'],
    editorialAngle:
      'Explore masculinidade contemporânea, autocuidado sem tabu, legado patrimonial ou gastronomia de celebração fora do óbvio.',
  },
  {
    id: 'ago-advogado',
    month: 8,
    day: '11',
    title: 'Dia da Advocacia',
    niches: ['direito', 'b2b'],
    editorialAngle:
      'Posicione a advocacia como arquitetura preventiva de segurança e liberdade de decisão, não apenas resolução de conflitos em tribunal.',
  },
  {
    id: 'ago-tempo-seco',
    month: 8,
    day: '15',
    title: 'Baixa Umidade & Cuidados de Inverno Seco',
    niches: ['saude', 'estetica', 'arquitetura'],
    editorialAngle:
      'Tema de altíssima utilidade no Brasil: hidratação de barreira cutânea, saúde respiratória e soluções arquitetônicas de ventilação e paisagismo interno.',
  },
  {
    id: 'ago-nutricionista',
    month: 8,
    day: '31',
    title: 'Dia do Nutricionista',
    niches: ['saude', 'fitness', 'gastronomia'],
    editorialAngle:
      'Desmonte modismos restritivos e mostre como ciência nutricional, prazer à mesa e consistência constroem performance real.',
  },

  // ── SETEMBRO (9) ──
  {
    id: 'set-educacao-fisica',
    month: 9,
    day: '01',
    title: 'Dia do Profissional de Educação Física',
    niches: ['fitness', 'saude'],
    editorialAngle:
      'Destaque o treino como seguro de longevidade e clareza mental para quem tem agenda executiva intensa — muito além da estética imediata.',
  },
  {
    id: 'set-amarelo',
    month: 9,
    day: 'Mês inteiro',
    title: 'Setembro Amarelo (Saúde Emocional e Escuta)',
    niches: ['geral', 'saude', 'b2b'],
    editorialAngle:
      'Trate o tema com sobriedade e responsabilidade, evitando frases prontas. Foque em sinais sutis de esgotamento, limites saudáveis e canais de apoio.',
  },
  {
    id: 'set-cliente',
    month: 9,
    day: '15',
    title: 'Dia do Cliente',
    niches: ['geral', 'b2b', 'moda', 'estetica', 'gastronomia', 'arquitetura'],
    editorialAngle:
      'Em vez de cupom genérico, revele os padrões invisíveis de cuidado e bastidores que seus clientes nunca veem, mas sentem em cada entrega.',
  },
  {
    id: 'set-primavera',
    month: 9,
    day: '22',
    title: 'Início da Primavera & Preparação Pré-Verão',
    niches: ['moda', 'arquitetura', 'estetica', 'gastronomia', 'fitness'],
    editorialAngle:
      'Marque a virada de energia: renovação de espaços com luz natural, paleta fresca, preparo gradual de corpo e pele com antecedência de 90 dias.',
  },

  // ── OUTUBRO (10) ──
  {
    id: 'out-rosa',
    month: 10,
    day: 'Mês inteiro',
    title: 'Outubro Rosa (Prevenção e Diagnóstico Precoce)',
    niches: ['geral', 'saude', 'estetica', 'moda'],
    editorialAngle:
      'Vá além do laço rosa: traga informação prática sobre rotina de exames, direitos da paciente e hábitos protetivos com linguagem clara e respeitosa.',
  },
  {
    id: 'out-criancas',
    month: 10,
    day: '12',
    title: 'Dia das Crianças',
    niches: ['geral', 'gastronomia', 'arquitetura', 'saude'],
    editorialAngle:
      'Converse com quem decide: pais que buscam memórias reais, ambientes lúdicos bem projetados ou alimentação equilibrada na infância.',
  },
  {
    id: 'out-medico',
    month: 10,
    day: '18',
    title: 'Dia do Médico',
    niches: ['saude', 'estetica'],
    editorialAngle:
      'Conte a filosofia clínica por trás da conduta: escuta ativa, tempo de consulta e medicina personalizada como contraponto à pressa do mercado.',
  },
  {
    id: 'out-dentista',
    month: 10,
    day: '25',
    title: 'Dia do Cirurgião-Dentista',
    niches: ['saude', 'estetica'],
    editorialAngle:
      'Mostre a conexão entre saúde bucal, harmonia facial natural e autoconfiança — fugindo do exagero artificial.',
  },
  {
    id: 'out-pre-black-friday',
    month: 10,
    day: '20-31',
    title: 'Aquecimento Estratégico de Q4',
    niches: ['b2b', 'moda', 'arquitetura', 'estetica'],
    editorialAngle:
      'Eduque o público com antecedência para construir desejo antes do ruído de novembro. Quem cria autoridade em outubro vende sem queimar margem.',
  },

  // ── NOVEMBRO (11) ──
  {
    id: 'nov-azul',
    month: 11,
    day: 'Mês inteiro',
    title: 'Novembro Azul (Saúde Integral Masculina)',
    niches: ['geral', 'saude', 'fitness'],
    editorialAngle:
      'Quebre a resistência masculina à prevenção com comunicação direta, objetiva e livre de paternalismo.',
  },
  {
    id: 'nov-empreendedorismo-feminino',
    month: 11,
    day: '19',
    title: 'Dia do Empreendedorismo Feminino',
    niches: ['b2b', 'direito', 'moda', 'geral'],
    editorialAngle:
      'Traga casos concretos de gestão, precificação, posicionamento e governança construídos por mulheres líderes.',
  },
  {
    id: 'nov-consciencia-negra',
    month: 11,
    day: '20',
    title: 'Dia da Consciência Negra',
    niches: ['geral', 'moda', 'arquitetura', 'direito', 'gastronomia'],
    editorialAngle:
      'Valorize referências reais, repertório cultural, estética, arquitetura e liderança negra no Brasil com profundidade e respeito.',
  },
  {
    id: 'nov-black-friday',
    month: 11,
    day: 'Última sexta',
    title: 'Black Friday de Alto Valor (Sem Desvalorizar a Marca)',
    niches: ['geral', 'b2b', 'moda', 'estetica', 'gastronomia', 'fitness'],
    editorialAngle:
      'Marcas premium não gritam desconto: criam condições exclusivas de upgrade, pacotes fechados ou acesso prioritário para clientes da base.',
  },

  // ── DEZEMBRO (12) ──
  {
    id: 'dez-arquiteto',
    month: 12,
    day: '15',
    title: 'Dia do Arquiteto e Urbanista',
    niches: ['arquitetura'],
    editorialAngle:
      'Mostre como o espaço molda comportamento, descanso e valor patrimonial — transformando técnica invisível em narrativa de desejo.',
  },
  {
    id: 'dez-verao',
    month: 12,
    day: '21',
    title: 'Início do Verão Brasileiro',
    niches: ['moda', 'estetica', 'saude', 'fitness', 'gastronomia'],
    editorialAngle:
      'Traga um guia editorial de leveza, hidratação, tecidos naturais e manutenção inteligente para atravessar as festas e férias com bem-estar.',
  },
  {
    id: 'dez-natal',
    month: 12,
    day: '25',
    title: 'Natal & Arte de Celebrar',
    niches: ['geral', 'gastronomia', 'moda', 'arquitetura'],
    editorialAngle:
      'Em vez de cartão corporativo frio, compartilhe uma crônica autêntica sobre os vínculos, aprendizados e encontros que deram sentido ao ano.',
  },
  {
    id: 'dez-fechamento-manifesto',
    month: 12,
    day: '26-31',
    title: 'Retrospectiva Estratégica & Visão do Próximo Ano',
    niches: ['geral', 'b2b', 'direito', 'fitness'],
    editorialAngle:
      'Feche o ano com autoridade: 3 decisões que elevaram o padrão da sua marca e a tese central que vai guiar seus clientes no próximo ciclo.',
  },
];

const NICHE_KEYWORDS: Record<Exclude<SeasonalityNiche, 'geral'>, string[]> = {
  saude: [
    'saude',
    'medic',
    'clinica',
    'clinic',
    'dermatolog',
    'odontolog',
    'dentist',
    'psicolog',
    'terap',
    'nutri',
    'fisioterap',
    'hospital',
    'biomed',
    'cardiolog',
    'ginecolog',
    'pediatr',
    'oftalmolog',
    'ortoped',
    'endocrin',
    'fonoaudiolog',
    'enferm',
    'farmac',
    'doutor',
    'dra ',
    'dr ',
  ],
  estetica: [
    'estetic',
    'dermatolog',
    'harmonizac',
    'beleza',
    'skincare',
    'pele',
    'cosmet',
    'laser',
    'botox',
    'preenchimento',
    'salao',
    'cabelo',
    'visagism',
    'spa',
    'sobrancelh',
    'micropigment',
    'plastica',
    'cirurgia plastica',
    'clinica',
  ],
  arquitetura: [
    'arquitet',
    'interior',
    'decor',
    'urbanism',
    'engenhari',
    'construc',
    'imobili',
    'moveis',
    'marcenari',
    'paisagism',
    'iluminac',
    'reforma',
    'obra',
    'design de interior',
  ],
  direito: [
    'direito',
    'advocac',
    'advogad',
    'juridic',
    'escritorio de advoc',
    'tributar',
    'trabalhist',
    'previdenci',
    'imobiliar',
    'empresarial',
    'penal',
    'familia',
    'sucessoes',
    'compliance',
    'oab',
  ],
  gastronomia: [
    'gastronom',
    'restaurant',
    'bistro',
    'cafe',
    'cafeteri',
    'padari',
    'confeitari',
    'doceri',
    'chef',
    'culinari',
    'vinho',
    'bar',
    'pizzari',
    'hamburgueri',
    'buffet',
    'alimentac',
    'food',
    'bakery',
  ],
  moda: [
    'moda',
    'fashion',
    'roupa',
    'vestuari',
    'atelie',
    'joia',
    'semijoia',
    'acessori',
    'calcado',
    'bolsa',
    'styling',
    'consultoria de imagem',
    'alfaiatari',
    'boutique',
    'brand',
    'loja',
  ],
  b2b: [
    'b2b',
    'agencia',
    'consultori',
    'saas',
    'tecnologi',
    'software',
    'contabil',
    'financeir',
    'investiment',
    'mentori',
    'negoci',
    'empres',
    'corporativ',
    'marketing',
    'vendas',
    'rh',
    'gestao',
    'industria',
    'logistica',
  ],
  fitness: [
    'fitness',
    'academi',
    'personal',
    'treino',
    'musculac',
    'pilates',
    'yoga',
    'crossfit',
    'corrida',
    'esporte',
    'atleta',
    'emagreciment',
    'performance',
    'bem-estar',
    'wellness',
  ],
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Identifica nichos compatíveis a partir de texto livre (ex: "Clínica de Dermatologia & Estética").
 */
export function detectNichesFromText(nicheText?: string): string[] {
  if (!nicheText || !nicheText.trim()) {
    return ['geral'];
  }

  const normalized = normalizeText(nicheText);
  const matched = new Set<string>();

  (Object.keys(NICHE_KEYWORDS) as Array<Exclude<SeasonalityNiche, 'geral'>>).forEach((nicheKey) => {
    if (normalized.includes(nicheKey)) {
      matched.add(nicheKey);
      return;
    }
    const keywords = NICHE_KEYWORDS[nicheKey];
    if (keywords.some((kw) => normalized.includes(kw))) {
      matched.add(nicheKey);
    }
  });

  matched.add('geral');
  return Array.from(matched);
}

/**
 * Retorna datas sazonais brasileiras para o mês (1-12) e nicho informados,
 * priorizando oportunidades específicas do nicho antes das datas gerais.
 */
export function getSeasonalDatesForMonthAndNiche(
  month: number,
  nicheText?: string
): BrazilianSeasonalDate[] {
  const safeMonth = Math.min(12, Math.max(1, Math.floor(month || new Date().getMonth() + 1)));
  const detectedNiches = detectNichesFromText(nicheText);
  const specificNiches = detectedNiches.filter((n) => n !== 'geral');

  const monthDates = BRAZILIAN_SEASONAL_DATES.filter((item) => item.month === safeMonth);

  const scored = monthDates
    .map((item) => {
      const specificHits = item.niches.filter((n) => specificNiches.includes(n)).length;
      const isGeneral = item.niches.includes('geral');
      return {
        item,
        specificHits,
        isGeneral,
      };
    })
    .filter((entry) => entry.specificHits > 0 || entry.isGeneral)
    .sort((a, b) => {
      if (b.specificHits !== a.specificHits) return b.specificHits - a.specificHits;
      return Number(b.isGeneral) - Number(a.isGeneral);
    });

  return scored.map((entry) => entry.item);
}

function escapeCsvCell(value: unknown): string {
  const text = String(value ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (/[",\n;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function extractHookOrHeadline(session: SessionPlan): string {
  if (session.reelsScript?.hook) {
    return session.reelsScript.hook;
  }
  if (session.staticPostInfo?.headlineOnCard) {
    return session.staticPostInfo.headlineOnCard;
  }
  if (session.carouselSlides && session.carouselSlides.length > 0) {
    return session.carouselSlides[0].textOnCard || '';
  }
  return session.theme || '';
}

function extractScriptOrSlides(session: SessionPlan): string {
  const parts: string[] = [];

  if (session.reelsScript) {
    if (session.reelsScript.hook) {
      parts.push(`GANCHO: ${session.reelsScript.hook}`);
    }
    (session.reelsScript.scenes || []).forEach((scene) => {
      const extras = [
        scene.transition ? `Transição: ${scene.transition}` : '',
        scene.audioSuggestion ? `Áudio: ${scene.audioSuggestion}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      parts.push(
        `Cena ${scene.sceneNumber}: [Visual] ${scene.visualAction} | [Fala] ${scene.audioSpeech}${
          extras ? ` | ${extras}` : ''
        }`
      );
    });
    if (session.reelsScript.cta) {
      parts.push(`CTA: ${session.reelsScript.cta}`);
    }
  } else if (session.carouselSlides && session.carouselSlides.length > 0) {
    session.carouselSlides.forEach((slide) => {
      const num = String(slide.slideNumber).padStart(2, '0');
      parts.push(
        `Slide ${num}: ${slide.textOnCard}${
          slide.visualDescription ? ` [Visual: ${slide.visualDescription}]` : ''
        }${slide.imageSuggestion ? ` [Imagem: ${slide.imageSuggestion}]` : ''}`
      );
    });
  } else if (session.staticPostInfo) {
    parts.push(`Headline: ${session.staticPostInfo.headlineOnCard}`);
    if (session.staticPostInfo.visualComposition) {
      parts.push(`Composição: ${session.staticPostInfo.visualComposition}`);
    }
    if (session.staticPostInfo.imageSuggestion) {
      parts.push(`Imagem: ${session.staticPostInfo.imageSuggestion}`);
    }
  } else if (session.visualElements) {
    const ve = [
      session.visualElements.cards ? `Cards: ${session.visualElements.cards}` : '',
      session.visualElements.reels ? `Reels: ${session.visualElements.reels}` : '',
      session.visualElements.stories ? `Stories: ${session.visualElements.stories}` : '',
    ].filter(Boolean);
    if (ve.length > 0) parts.push(...ve);
  }

  return parts.join('\n');
}

function slugifyFilename(input: string): string {
  return (
    normalizeText(input)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'planejamento-editorial'
  );
}

/**
 * Exporta o EditorialDocument em CSV UTF-8 com BOM compatível com Notion, ClickUp,
 * Trello, Asana, Excel e mLabs, disparando o download imediato no navegador.
 */
export function exportEditorialToCsv(doc: EditorialDocument, projectName?: string): void {
  const headers = [
    'Sessao',
    'Formato',
    'Tema',
    'Intencao Estrategica',
    'Gancho / Headline',
    'Roteiro / Slides',
    'Legenda',
    'Stories',
    'Direcao Criativa',
  ];

  const sessions = doc?.sessions || [];
  const rows = sessions.map((session, idx) => [
    session.session || `Sessao ${String(idx + 1).padStart(2, '0')}`,
    session.format || '',
    session.theme || '',
    session.strategicIntent || '',
    extractHookOrHeadline(session),
    extractScriptOrSlides(session),
    session.caption || '',
    (session.storySuggestions || []).join(' | '),
    [session.creativeDirection, session.executionNotes].filter(Boolean).join(' | '),
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  const bom = '\uFEFF';
  const csvContent = bom + csvLines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const filenameBase = slugifyFilename(projectName || doc?.title || 'planejamento-editorial');
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `runa-${filenameBase}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
