import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats, getProjects, Project, DashboardStats } from './projectService';
import { getClients, ClientBrandKit } from '../clients/clientService';
import { getCurrentUser, User } from '../auth/authService';
import { RotateCw, Briefcase } from 'lucide-react';
import { RunaAvatarGroup, RunaButton, RunaCountingNumber } from '../../shared/ui';
import { RunaTour, RunaTourTrigger, RunaTourStep } from '../../shared/components/RunaTour';

const HOME_TOUR_STEPS: RunaTourStep[] = [
    {
        eyebrow: 'BEM-VINDO AO RUNA',
        title: 'Seu ateliê editorial com IA',
        description:
            'Aqui você cria planejamentos editoriais completos, gerencia o DNA de voz dos seus clientes e entrega dossiês prontos para aprovação em poucos minutos.',
    },
    {
        target: '[data-tour="home-kpis"]',
        eyebrow: 'PAINEL RÁPIDO',
        title: 'Acompanhe seu acervo e saldo',
        description:
            'Veja rapidamente quantos projetos ativos você tem, volte ao último documento editado em um clique e acompanhe seus créditos disponíveis.',
    },
    {
        target: '[data-tour="home-recent"]',
        eyebrow: 'FLUXO DE TRABALHO',
        title: 'Projetos recentes e Cofre de Clientes',
        description:
            'Retome manuscritos recentes ou acesse o Cofre de Clientes para salvar a identidade visual e o tom de voz de cada marca antes de gerar novas pautas.',
    },
];

const CURATOR_NOTES_PACKS = [
  {
    quote: `"A simplicidade é o último grau da sofisticação. Sua biblioteca editorial reflete uma disciplina visual impecável neste mês."`,
    layoutTip: `Experimente usar a fonte Playfair Display ou Cormorant Garamond em itálico nos seus títulos para um toque mais artesanal.`,
    monthlyTrend: `Uso de espaços negativos aumentou 15% em seus projetos recentes, melhorando a legibilidade.`
  },
  {
    quote: `"O bom design é invisível. Ele não chama atenção para a ferramenta, mas para a elegância da ideia."`,
    layoutTip: `Combine títulos serifados com copy em fonte Inter ou Syne para um ar de revista editorial europeia.`,
    monthlyTrend: `Carrosséis com menos de 5 slides e altíssima densidade de valor tiveram 32% mais salvamentos.`
  },
  {
    quote: `"A autoridade de uma marca de luxo não se grita; ela se manifesta na clareza do espaço em branco e na precisão das palavras."`,
    layoutTip: `Utilize contraste monocromático com fundo Preto Absoluto ou Areia do Deserto para transmitir exclusividade.`,
    monthlyTrend: `Reels com gancho de 3 segundos em caixa-alta aumentaram a retenção do espectador.`
  },
  {
    quote: `"Edição não é sobre o que adicionar, mas sobre ter a coragem de remover até revelar o essencial."`,
    layoutTip: `Mantenha os parágrafos de legenda com no máximo 3 linhas por bloco para facilitar a leitura no mobile.`,
    monthlyTrend: `Conteúdos com direção criativa minimalista registram 40% mais respostas em caixas de Stories.`
  },
  {
    quote: `"Um layout harmonioso orienta os olhos do leitor com a mesma precisão de uma composição musical."`,
    layoutTip: `Alterne entre presets 'Preto Absoluto' e 'Clássico Branco' conforme a intenção estratégica da semana.`,
    monthlyTrend: `Narrativas de bastidores sensoriais geraram 25% mais conversão em consultorias de alto ticket.`
  },
  {
    quote: `"Identidade visual marcante é a constância do refinamento aplicada a cada detalhe do manuscrito."`,
    layoutTip: `Experimente alinhamento à esquerda em títulos A3 para passar mais modernidade e fluidez visual.`,
    monthlyTrend: `Uso de perguntas de desejo inconsciente no segundo slide aumentou a taxa de deslize em carrosséis.`
  },
  {
    quote: `"No mercado premium, o silêncio visual comunica mais poder do que o excesso de elementos decorativos."`,
    layoutTip: `Aplique margens amplas e espaçamento generoso entre as sessões para destacar os ganchos magnéticos.`,
    monthlyTrend: `Direção de arte inspirada em publicações de luxo tem liderado a conversão de clientes high-ticket.`
  },
  {
    quote: `"A consistência estratégica transforma uma simples grade de conteúdo em um acervo de reputação inabalável."`,
    layoutTip: `Adicione notas editoriais no final do documento para alinhar a direção de fotografia com seu designer.`,
    monthlyTrend: `Projetos que alinham psicologia do espectador com Reels curtos registram 2x mais engajamento.`
  }
];

const KPI_STAGGER_CLASSES = [
  'unfold-stagger-1',
  'unfold-stagger-2',
  'unfold-stagger-3',
];

const RECENT_STAGGER_CLASSES = [
  'unfold-stagger-2',
  'unfold-stagger-3',
  'unfold-stagger-4',
];

const Home: React.FC = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [recentProjects, setRecentProjects] = useState<Project[]>([]);
    const [clients, setClients] = useState<ClientBrandKit[]>([]);
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [tourOpen, setTourOpen] = useState(false);

    const [curatorNote, setCuratorNote] = useState(() => {
        const randomIndex = Math.floor(Math.random() * CURATOR_NOTES_PACKS.length);
        return CURATOR_NOTES_PACKS[randomIndex];
    });

    const rotateCuratorNote = () => {
        setCuratorNote(prev => {
            let nextIndex = Math.floor(Math.random() * CURATOR_NOTES_PACKS.length);
            while (CURATOR_NOTES_PACKS[nextIndex].quote === prev.quote) {
                nextIndex = Math.floor(Math.random() * CURATOR_NOTES_PACKS.length);
            }
            return CURATOR_NOTES_PACKS[nextIndex];
        });
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsData, projectsData, userData, clientsRes] = await Promise.all([
                    getDashboardStats(),
                    getProjects(),
                    getCurrentUser(),
                    getClients().catch(() => ({ clients: [] as ClientBrandKit[] })),
                ]);
                setStats(statsData);
                setRecentProjects(projectsData.slice(0, 2));
                setUser(userData);
                setClients(clientsRes?.clients || []);
            } catch (error) {
                console.error("Erro ao carregar dados do dashboard:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    };

    const getTimeAgo = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInMs = now.getTime() - date.getTime();
        const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));

        if (diffInHours < 1) return "Editado agora pouco";
        if (diffInHours === 1) return "Editado há 1 hora";
        if (diffInHours < 24) return `Editado há ${diffInHours} horas`;
        return `Editado em ${date.toLocaleDateString('pt-BR')}`;
    };

    return (
        <div className="min-h-full bg-paper dark:bg-charcoal-bg transition-colors duration-300">
            <div className="p-6 sm:p-12 space-y-12 sm:space-y-16 max-w-7xl mx-auto">
                {/* Boas-Vindas */}
                <header className="space-y-6 page-unfold">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-4">
                            <span className="font-mono text-[10px] font-medium text-ink-muted dark:text-paper/45 tracking-[0.28em] uppercase">
                                VISÃO GERAL DO ATELIÊ
                            </span>
                            <div className="h-[1.5px] w-16 bg-border-subtle dark:bg-charcoal-border" />
                        </div>
                        <RunaTourTrigger onClick={() => setTourOpen(true)} />
                    </div>
                    <div className="space-y-1.5">
                        <h1 className="font-display italic text-4xl sm:text-7xl font-normal tracking-tight text-ink-primary dark:text-paper leading-[1.05]">
                            Seja bem-vindo{user?.nome ? `, ${user.nome.split(' ')[0]}` : ''},
                        </h1>
                        <h1 className="font-display italic text-4xl sm:text-7xl font-light tracking-tight text-ink-secondary dark:text-paper/65 leading-[1.05]">
                            Seu acervo está em dia.
                        </h1>
                    </div>
                    <div className="h-[1.5px] w-32 bg-ink-primary/20 dark:bg-paper/20 mt-6" />
                </header>

                {/* Grid de Métricas — 4 KPI Cards */}
                <div data-tour="home-kpis" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                    {[
                      {
                        label: "TOTAL DE PROJETOS",
                        numericValue: loading ? null : (stats?.totalProjects ?? 0),
                        value: loading ? "..." : String(stats?.totalProjects ?? 0),
                        suffix: "Projetos ativos no diretório",
                      },
                      {
                        label: "ÚLTIMO PROJETO ALTERADO",
                        numericValue: null as number | null,
                        value: loading ? "..." : stats?.lastUpdatedProject?.name || "Nenhum projeto",
                        suffix: stats?.lastUpdatedProject ? getTimeAgo(stats.lastUpdatedProject.updatedAt) : "Comece a criar agora",
                        isSmall: true,
                        projectId: stats?.lastUpdatedProject?.id,
                      },
                      {
                        label: "TOTAL DE TOKENS",
                        numericValue: loading ? null : (user?.tokens ?? 0),
                        value: loading ? "..." : `${user?.tokens || 0}`,
                        suffix: "Créditos editoriais disponíveis",
                      },
                    ].map((stat, i) => (
                      <div
                        key={i}
                        onClick={() => stat.projectId && navigate(`/elite/criar?id=${stat.projectId}`)}
                        className={`ui-card rounded-[14px] p-6 bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-border-subtle dark:border-charcoal-border shadow-runa-card dark:shadow-runa-card-dark page-unfold ${KPI_STAGGER_CLASSES[i]} group relative flex flex-col justify-between ${
                          stat.projectId ? 'ui-card-hover cursor-pointer' : ''
                        }`}
                      >
                        <div className="space-y-5">
                            <p className="font-mono text-[10px] font-medium text-ink-muted dark:text-paper/45 tracking-[0.22em] uppercase group-hover:text-ink-primary dark:group-hover:text-paper transition-colors leading-relaxed">
                                {stat.label}
                            </p>
                            <h2 className={`font-display italic font-bold tracking-tight text-ink-primary dark:text-paper leading-snug ${stat.isSmall ? 'text-xl line-clamp-2 break-words' : 'text-4xl sm:text-5xl'}`}>
                                {stat.numericValue !== null ? (
                                    <RunaCountingNumber number={stat.numericValue} />
                                ) : (
                                    stat.value
                                )}
                            </h2>
                            <p className="font-sans text-[11px] font-medium text-ink-secondary dark:text-paper/55 tracking-wide">
                                {stat.suffix}
                            </p>
                        </div>
                      </div>
                    ))}

                    {/* Card de Destaque - Status da Assinatura / Próxima Renovação */}
                    {(() => {
                        const isActiveSub = Boolean(
                            user?.isSystemAdmin ||
                            user?.subscriptionStatus === 'ACTIVE' ||
                            user?.plan?.isActive
                        );
                        const isPendingSub = user?.subscriptionStatus === 'PENDING';
                        const hasDueDate = Boolean(user?.subscriptionDueDate);
                        const planLabel = user?.plan?.name
                            ? `Plano ${user.plan.name}${user.billingCycle ? ` · ${user.billingCycle}` : ''}`
                            : 'Sem plano ativo';

                        return (
                            <div className="rounded-[14px] p-6 bg-paper-elevated dark:bg-charcoal-surface border-[2px] border-ink-primary dark:border-paper shadow-ink-md dark:shadow-ink-md-dark page-unfold unfold-stagger-4 flex flex-col justify-between">
                                <div className="flex justify-between items-start gap-2">
                                    <p className="font-mono text-[10px] font-medium text-ink-secondary dark:text-paper/60 tracking-[0.22em] uppercase">
                                        {isActiveSub ? 'PRÓXIMA RENOVAÇÃO' : 'ASSINATURA'}
                                    </p>
                                    {user?.subscriptionStatus && (
                                        <span className={`font-mono text-[9px] font-semibold tracking-[0.14em] uppercase px-2.5 py-0.5 rounded-full border ${
                                            isActiveSub
                                                ? 'bg-semantic-success-bg text-semantic-success border-semantic-success/30 dark:bg-semantic-success/20 dark:text-[#7CCBA2] dark:border-semantic-success/40'
                                                : isPendingSub
                                                ? 'bg-semantic-warning-bg text-semantic-warning border-semantic-warning/30 dark:bg-semantic-warning/20 dark:text-[#E5A758] dark:border-semantic-warning/40'
                                                : 'bg-paper-subtle text-ink-secondary border-border-subtle dark:bg-charcoal-hover dark:text-paper/70 dark:border-charcoal-border'
                                        }`}>
                                            {isActiveSub ? 'ATIVA' : isPendingSub ? 'PENDENTE' : 'DEGUSTAÇÃO'}
                                        </span>
                                    )}
                                </div>
                                <div className="space-y-1 py-4">
                                    <h2 className="font-display italic text-2xl lg:text-3xl font-bold tracking-tight text-ink-primary dark:text-paper break-words">
                                        {loading
                                            ? '...'
                                            : isActiveSub
                                            ? (hasDueDate ? formatDate(user!.subscriptionDueDate!) : 'Acesso Ativo')
                                            : 'Modo Degustação'}
                                    </h2>
                                </div>
                                {isActiveSub ? (
                                    <p className="font-mono text-[10px] font-medium text-ink-secondary dark:text-paper/55 tracking-[0.14em] uppercase">
                                        {planLabel}
                                    </p>
                                ) : (
                                    <button
                                        onClick={() => navigate('/#planos')}
                                        className="btn-runa-primary w-full py-2.5 px-4 font-sans text-[10px] font-bold tracking-[0.18em] uppercase cursor-pointer"
                                    >
                                        ASSINAR PLANO →
                                    </button>
                                )}
                            </div>
                        );
                    })()}
                </div>

                {/* Seção Central - Manuscritos Recentes + Notas do Curador */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    <div data-tour="home-recent" className="lg:col-span-2 space-y-8 page-unfold unfold-stagger-2">
                        <div className="flex flex-wrap justify-between items-end gap-4 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-5">
                            <h3 className="font-display text-3xl italic font-medium text-ink-primary dark:text-paper">
                                Manuscritos Recentes
                            </h3>
                            <div className="flex flex-wrap items-center gap-3">
                                {clients.length > 0 && (
                                    <RunaAvatarGroup
                                        size="sm"
                                        maxVisible={4}
                                        items={clients.map((c) => ({
                                            id: c.id,
                                            name: c.name,
                                            subtitle: c.niche || 'Cofre de Clientes',
                                            imageUrl: c.watermarkImage || null,
                                            color: c.colorTitle || c.colorBackground || '#1A1817',
                                            onClick: () => navigate(`/elite/criar?clientId=${c.id}`),
                                        }))}
                                    />
                                )}
                                <RunaButton
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => navigate('/elite/clientes')}
                                    className="font-mono text-[10px] tracking-[0.16em] uppercase"
                                >
                                    <Briefcase size={12} />
                                    <span>COFRE DE CLIENTES &amp; BRIEFINGS</span>
                                </RunaButton>
                                <button
                                    onClick={() => navigate('/elite/criar')}
                                    className="font-mono text-[10px] font-semibold tracking-[0.2em] uppercase text-ink-secondary dark:text-paper/60 hover:text-ink-primary dark:hover:text-paper transition-colors cursor-pointer"
                                >
                                    VER GALERIA COMPLETA →
                                </button>
                            </div>
                        </div>

                        <div className="space-y-5">
                            {loading ? (
                                <div className="space-y-5 animate-pulse">
                                    {[1, 2].map(i => (
                                        <div key={i} className="ui-card rounded-[14px] p-5 flex gap-6 items-center">
                                            <div className="w-28 h-40 rounded-[10px] bg-paper-subtle dark:bg-charcoal-hover" />
                                            <div className="flex-1 space-y-3">
                                                <div className="h-2.5 w-24 rounded bg-paper-subtle dark:bg-charcoal-hover" />
                                                <div className="h-7 w-64 rounded bg-paper-subtle dark:bg-charcoal-hover" />
                                                <div className="h-4 w-48 rounded bg-paper-subtle dark:bg-charcoal-hover" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : recentProjects.length > 0 ? (
                                recentProjects.map((item, idx) => (
                                    <div
                                        key={item.id}
                                        onClick={() => navigate(`/elite/criar?id=${item.id}`)}
                                        className={`ui-card ui-card-hover rounded-[14px] p-5 sm:p-6 flex flex-col sm:flex-row gap-6 group cursor-pointer items-start sm:items-center page-unfold ${
                                            RECENT_STAGGER_CLASSES[idx] || 'unfold-stagger-3'
                                        }`}
                                    >
                                        <div className="w-28 h-40 bg-paper-subtle dark:bg-charcoal-hover border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[10px] p-2.5 shrink-0 transition-transform duration-300 ease-atelier group-hover:-translate-y-1">
                                            <div className="w-full h-full rounded-[6px] border border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface flex flex-col items-center justify-center gap-1.5">
                                                <span className="font-display italic text-xs text-ink-muted dark:text-paper/35">
                                                    EDITORIAL
                                                </span>
                                                <span className="w-6 h-[1.5px] bg-border-subtle dark:bg-charcoal-border" />
                                            </div>
                                        </div>
                                        <div className="flex-1 space-y-3 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="inline-block font-mono text-[9px] font-semibold tracking-[0.2em] uppercase px-2.5 py-0.5 rounded-[6px] bg-paper-subtle dark:bg-charcoal-hover text-ink-secondary dark:text-paper/70 border border-border-subtle dark:border-charcoal-border">
                                                    {item.content.doc.sessions[0]?.format || 'PROJETO'}
                                                </span>
                                                {item.client?.name && (
                                                    <span className="inline-block font-mono text-[9px] font-semibold tracking-[0.14em] uppercase px-2.5 py-0.5 rounded-[6px] bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper border border-border-subtle dark:border-charcoal-border">
                                                        {item.client.name}
                                                    </span>
                                                )}
                                                {item.shareEnabled && item.approvalStatus && item.approvalStatus !== 'DRAFT' && (
                                                    <span className={`inline-block font-mono text-[9px] font-semibold tracking-[0.14em] uppercase px-2.5 py-0.5 rounded-[6px] border ${
                                                        item.approvalStatus === 'APPROVED'
                                                            ? 'bg-semantic-success-bg text-semantic-success border-semantic-success/40'
                                                            : item.approvalStatus === 'CHANGES_REQUESTED'
                                                            ? 'bg-semantic-warning-bg text-semantic-warning border-semantic-warning/40'
                                                            : 'bg-paper-subtle text-ink-secondary border-border-subtle'
                                                    }`}>
                                                        {item.approvalStatus === 'APPROVED'
                                                            ? 'APROVADO'
                                                            : item.approvalStatus === 'CHANGES_REQUESTED'
                                                            ? 'AJUSTE SOLICITADO'
                                                            : 'EM APROVAÇÃO'}
                                                    </span>
                                                )}
                                                {item.proposalEnabled && item.proposalStatus === 'ACCEPTED' && (
                                                    <span className="inline-block font-mono text-[9px] font-semibold tracking-[0.14em] uppercase px-2.5 py-0.5 rounded-[6px] border bg-semantic-success-bg text-semantic-success border-semantic-success/40 dark:bg-semantic-success/20 dark:text-[#7CCBA2] dark:border-semantic-success/40">
                                                        PROPOSTA ACEITA
                                                    </span>
                                                )}
                                                {item.proposalEnabled && item.proposalStatus !== 'ACCEPTED' && (item.proposalViewsCount || 0) > 0 && (
                                                    <span className="inline-block font-mono text-[9px] font-semibold tracking-[0.14em] uppercase px-2.5 py-0.5 rounded-[6px] border bg-paper-subtle dark:bg-charcoal-hover text-ink-secondary dark:text-paper/75 border-border-subtle dark:border-charcoal-border">
                                                        PROPOSTA · {item.proposalViewsCount} {item.proposalViewsCount === 1 ? 'VISITA' : 'VISITAS'}
                                                    </span>
                                                )}
                                            </div>
                                            <h4 className="font-display text-2xl sm:text-3xl italic font-medium text-ink-primary dark:text-paper group-hover:underline decoration-1 underline-offset-4 break-words">
                                                {item.name}
                                            </h4>
                                            <p className="font-sans text-xs text-ink-secondary dark:text-paper/60 leading-relaxed max-w-md line-clamp-2">
                                                {item.shortDescription}
                                            </p>
                                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                                <span className="font-mono text-[10px] font-medium tracking-[0.14em] text-ink-muted dark:text-paper/45 whitespace-nowrap uppercase">
                                                    {item.content.doc.sessions.length} SESSÕES
                                                </span>
                                                <div className="w-1 h-1 rounded-full bg-border-subtle dark:bg-charcoal-border" />
                                                <span className="font-mono text-[10px] font-medium tracking-[0.14em] text-ink-muted dark:text-paper/45 uppercase">
                                                    {item.content.settings.fontTitle} + {item.content.settings.fontBody}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="py-16 px-6 text-center rounded-[14px] border-[1.5px] border-dashed border-border-subtle dark:border-charcoal-border bg-paper-elevated/60 dark:bg-charcoal-surface/50">
                                    <p className="font-display text-xl italic text-ink-muted dark:text-paper/35">
                                        Nenhum manuscrito encontrado em sua biblioteca
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Notas do Curador */}
                    <div className="p-8 sm:p-9 bg-paper-subtle dark:bg-charcoal-surface border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[14px] space-y-8 flex flex-col justify-between page-unfold unfold-stagger-4">
                        <div className="space-y-8">
                            <div className="flex justify-between items-center">
                                <span className="font-mono text-[10px] font-semibold tracking-[0.24em] text-ink-secondary dark:text-paper/55 uppercase">
                                    NOTAS DO CURADOR
                                </span>
                                <button
                                    onClick={rotateCuratorNote}
                                    className="p-2 text-ink-secondary dark:text-paper/60 hover:text-ink-primary dark:hover:text-paper border border-transparent hover:border-border-subtle dark:hover:border-charcoal-border transition-all transform hover:rotate-180 duration-500 rounded-full hover:bg-paper-elevated dark:hover:bg-charcoal-hover cursor-pointer"
                                    title="Alternar Nota do Curador"
                                >
                                    <RotateCw size={14} />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <p className="font-display text-xl sm:text-2xl italic font-normal text-ink-primary dark:text-paper leading-relaxed transition-opacity duration-300">
                                    {curatorNote.quote}
                                </p>
                            </div>

                            <div className="space-y-6 pt-5 border-t-[1.5px] border-border-subtle dark:border-charcoal-border">
                                <div className="space-y-1.5">
                                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-primary dark:text-paper">
                                        Dica de Layout
                                    </p>
                                    <p className="font-sans text-xs text-ink-secondary dark:text-paper/65 leading-relaxed">
                                        {curatorNote.layoutTip}
                                    </p>
                                </div>
                                <div className="space-y-1.5">
                                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-primary dark:text-paper">
                                        Tendência Mensal
                                    </p>
                                    <p className="font-sans text-xs text-ink-secondary dark:text-paper/65 leading-relaxed">
                                        {curatorNote.monthlyTrend}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => navigate('/elite/criar')}
                            className="btn-runa-primary w-full py-4 px-6 font-sans text-[11px] font-bold tracking-[0.2em] uppercase cursor-pointer"
                        >
                            INICIAR NOVO PROJETO
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <footer className="pt-12 border-t-[1.5px] border-border-subtle dark:border-charcoal-border flex flex-col md:flex-row justify-between items-start md:items-end gap-6 text-ink-muted dark:text-paper/40 pb-8">
                    <div className="font-mono text-[10px] font-medium tracking-[0.22em] uppercase">
                        RUNA LABS · v2.0 • ATELIÊ ATIVO
                    </div>
                </footer>
                <RunaTour
                    tourId="home"
                    steps={HOME_TOUR_STEPS}
                    ready={!loading}
                    open={tourOpen}
                    onOpenChange={setTourOpen}
                />
            </div>
        </div>
    );
};

export default Home;
