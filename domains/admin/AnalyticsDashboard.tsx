import React, { useState, useEffect } from 'react';
import Chart from 'react-apexcharts';
import { Users, FolderCheck, Zap, DollarSign, TrendingUp, AlertTriangle, ShieldCheck, CheckCircle2, Award } from 'lucide-react';
import api from '../auth/authService';
import IdeaSparkLoader from '../projects/IdeaSparkLoader';

interface AnalyticsData {
  period: string;
  kpis: {
    totalUsers: number;
    totalProjects: number;
    totalGenerations: number;
    estimatedMRR: number;
    totalTokensLeft: number;
  };
  badges: {
    newUsersToday: number;
    aiGenerationsToday: number;
    activePlansCount: number;
    alertCount: number;
  };
  timeSeries: Array<{
    date: string;
    generations: number;
    revenue: number;
    newUsers: number;
  }>;
  roleDistribution: Array<{
    name: string;
    count: number;
    percentage: number;
  }>;
  planDistribution: Array<{
    name: string;
    count: number;
    percentage: number;
  }>;
  topUsers: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    plan: string;
    projectsCount: number;
    generationsThisMonth: number;
  }>;
}

interface AnalyticsDashboardProps {
  currentUser?: any;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ currentUser }) => {
  const [period, setPeriod] = useState<'7d' | '30d' | '90d' | '1a'>('30d');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [userData, setUserData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const isAdmin =
    currentUser?.isSystemAdmin ||
    currentUser?.role === 'Admin System' ||
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'Admin' ||
    (typeof currentUser?.role === 'string' && currentUser.role.toLowerCase().includes('admin'));

  const fetchAnalytics = async (p: string) => {
    try {
      setIsLoading(true);
      if (isAdmin) {
        const { data: result } = await api.get<AnalyticsData>('/admin/analytics', {
          params: { period: p },
        });
        setData(result);
      } else {
        const { data: result } = await api.get('/user/analytics', {
          params: { period: p },
        });
        setUserData(result);
      }
    } catch (err) {
      console.error('Erro ao buscar dados de analytics:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(period);
  }, [period, isAdmin]);

  const dates = data?.timeSeries.map((t) => t.date) || [];
  const genSeries = data?.timeSeries.map((t) => t.generations) || [];
  const revSeries = data?.timeSeries.map((t) => t.revenue) || [];
  const usersSeries = data?.timeSeries.map((t) => t.newUsers) || [];

  // ApexCharts Configs — Paleta RUNA 2.0 ("Ateliê Papel & Nanquim" / "Caderno Carvão")
  const atelierPalette = isDark
    ? ['#F5F0E6', '#C4BBAF', '#4E9A72', '#6B96BA', '#D9933B']
    : ['#1A1817', '#57524C', '#2E6F4E', '#355C7D', '#B4690E'];

  const textColor = isDark ? '#C4BBAF' : '#57524C';
  const gridColor = isDark ? '#332E2B' : '#DDD5C7';
  const fontSans = "'Plus Jakarta Sans', system-ui, sans-serif";
  const fontMono = "'JetBrains Mono', monospace";

  const generationsChartOptions: any = {
    chart: {
      type: 'area',
      toolbar: { show: false },
      sparkline: { enabled: false },
      background: 'transparent',
      fontFamily: fontSans,
    },
    colors: [atelierPalette[0]],
    stroke: { curve: 'smooth', width: 2 },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: isDark ? 0.35 : 0.22,
        opacityTo: 0.02,
      },
    },
    xaxis: {
      categories: dates,
      labels: { style: { colors: textColor, fontSize: '10px', fontFamily: fontMono } },
      axisBorder: { color: gridColor },
      axisTicks: { color: gridColor },
    },
    yaxis: { labels: { style: { colors: textColor, fontSize: '10px', fontFamily: fontMono } } },
    grid: { borderColor: gridColor, strokeDashArray: 3 },
    tooltip: { theme: isDark ? 'dark' : 'light', style: { fontFamily: fontSans } },
  };

  const revenueChartOptions: any = {
    chart: {
      type: 'line',
      toolbar: { show: false },
      background: 'transparent',
      fontFamily: fontSans,
    },
    colors: [atelierPalette[2]],
    stroke: { curve: 'smooth', width: 2.5 },
    xaxis: {
      categories: dates,
      labels: { style: { colors: textColor, fontSize: '10px', fontFamily: fontMono } },
      axisBorder: { color: gridColor },
      axisTicks: { color: gridColor },
    },
    yaxis: { labels: { style: { colors: textColor, fontSize: '10px', fontFamily: fontMono } } },
    grid: { borderColor: gridColor, strokeDashArray: 3 },
    tooltip: { theme: isDark ? 'dark' : 'light', style: { fontFamily: fontSans } },
  };

  const newUsersChartOptions: any = {
    chart: {
      type: 'bar',
      toolbar: { show: false },
      background: 'transparent',
      fontFamily: fontSans,
    },
    colors: [atelierPalette[3]],
    plotOptions: { bar: { borderRadius: 6, columnWidth: '50%' } },
    xaxis: {
      categories: dates,
      labels: { style: { colors: textColor, fontSize: '10px', fontFamily: fontMono } },
      axisBorder: { color: gridColor },
      axisTicks: { color: gridColor },
    },
    yaxis: { labels: { style: { colors: textColor, fontSize: '10px', fontFamily: fontMono } } },
    grid: { borderColor: gridColor, strokeDashArray: 3 },
    tooltip: { theme: isDark ? 'dark' : 'light', style: { fontFamily: fontSans } },
  };

  // Donut Charts Configs
  const roleChartOptions: any = {
    chart: { type: 'donut', background: 'transparent', fontFamily: fontSans },
    labels: data?.roleDistribution.map((r) => r.name) || [],
    colors: atelierPalette,
    legend: { position: 'bottom', labels: { colors: textColor }, fontFamily: fontSans, fontSize: '11px' },
    stroke: { show: true, width: 2, colors: [isDark ? '#1F1C1A' : '#FAF7F2'] },
    dataLabels: { enabled: true, style: { fontFamily: fontMono, fontSize: '10px' } },
    tooltip: { theme: isDark ? 'dark' : 'light', style: { fontFamily: fontSans } },
  };

  const planChartOptions: any = {
    chart: { type: 'donut', background: 'transparent', fontFamily: fontSans },
    labels: data?.planDistribution.map((p) => p.name) || [],
    colors: [atelierPalette[0], atelierPalette[2], atelierPalette[3], atelierPalette[4], atelierPalette[1]],
    legend: { position: 'bottom', labels: { colors: textColor }, fontFamily: fontSans, fontSize: '11px' },
    stroke: { show: true, width: 2, colors: [isDark ? '#1F1C1A' : '#FAF7F2'] },
    dataLabels: { enabled: true, style: { fontFamily: fontMono, fontSize: '10px' } },
    tooltip: { theme: isDark ? 'dark' : 'light', style: { fontFamily: fontSans } },
  };

  if (!isAdmin) {
    const userDates = userData?.timeSeries.map((t: any) => t.date) || [];
    const userGenSeries = userData?.timeSeries.map((t: any) => t.generations) || [];

    const userGenChartOptions: any = {
      chart: { type: 'area', toolbar: { show: false }, background: 'transparent', fontFamily: fontSans },
      colors: [atelierPalette[0]],
      stroke: { curve: 'smooth', width: 2 },
      fill: {
        type: 'gradient',
        gradient: { shadeIntensity: 1, opacityFrom: isDark ? 0.32 : 0.22, opacityTo: 0.02 },
      },
      xaxis: {
        categories: userDates,
        labels: { style: { colors: textColor, fontSize: '10px', fontFamily: fontMono } },
        axisBorder: { color: gridColor },
        axisTicks: { color: gridColor },
      },
      yaxis: { labels: { style: { colors: textColor, fontSize: '10px', fontFamily: fontMono } } },
      grid: { borderColor: gridColor, strokeDashArray: 3 },
      tooltip: { theme: isDark ? 'dark' : 'light', style: { fontFamily: fontSans } },
    };

    const userFormatChartOptions: any = {
      chart: { type: 'donut', background: 'transparent', fontFamily: fontSans },
      labels: userData?.formatDistribution.map((f: any) => f.name) || [],
      colors: atelierPalette,
      legend: { position: 'bottom', labels: { colors: textColor }, fontFamily: fontSans, fontSize: '11px' },
      stroke: { show: true, width: 2, colors: [isDark ? '#1F1C1A' : '#FAF7F2'] },
      dataLabels: { enabled: true, style: { fontFamily: fontMono, fontSize: '10px' } },
      tooltip: { theme: isDark ? 'dark' : 'light', style: { fontFamily: fontSans } },
    };

    const maxGenerations = userData?.user?.maxGenerations;
    const isUnlimitedGenerations = typeof maxGenerations === 'number' && maxGenerations < 0;
    const generationsUsed = userData?.user?.generationsThisMonth || 0;
    const genPercentage = isUnlimitedGenerations
      ? 100
      : Math.min(100, Math.max(0, Math.round((generationsUsed / (maxGenerations || 1)) * 100)));

    return (
      <div className="min-h-full bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper transition-colors duration-300 font-sans">
        <div className="p-6 sm:p-12 space-y-12 max-w-7xl mx-auto overflow-hidden page-unfold">
          <header className="space-y-5">
            <div className="flex items-center gap-4">
              <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.28em] uppercase">
                MINHAS MÉTRICAS & PRODUTIVIDADE ESTRATÉGICA
              </span>
              <div className="h-[1.5px] w-16 bg-border-subtle dark:bg-charcoal-border" />
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
              <div>
                <h1 className="font-display text-4xl sm:text-6xl italic font-normal tracking-tight text-ink-primary dark:text-paper leading-tight mb-2">
                  Analytics Pessoal
                </h1>
                <p className="text-xs font-medium text-ink-secondary dark:text-paper/65 leading-relaxed max-w-xl">
                  Acompanhe seu consumo de tokens, gerações de IA e histórico de produção de manuscritos.
                </p>
              </div>

              {/* Filter Tabs */}
              <div className="flex border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[10px] p-1 bg-paper-elevated dark:bg-charcoal-surface shrink-0">
                {(['7d', '30d', '90d', '1a'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setPeriod(t)}
                    className={`px-4 py-2 rounded-[6px] font-mono text-[11px] font-semibold tracking-[0.14em] uppercase transition-all ${
                      period === t
                        ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary shadow-ink-sm dark:shadow-ink-sm-dark'
                        : 'text-ink-muted dark:text-paper/50 hover:text-ink-primary dark:hover:text-paper'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[1.5px] w-32 bg-border-subtle dark:bg-charcoal-border mt-6" />
          </header>

          {isLoading ? (
            <div className="py-20 text-center flex flex-col items-center gap-4">
              <IdeaSparkLoader compact size={48} />
              <p className="font-mono text-xs font-semibold text-ink-muted dark:text-paper/50 tracking-[0.18em] uppercase">
                Carregando dados de produção...
              </p>
            </div>
          ) : (
            <>
              {/* ── 4 CARDS HERO PESSOAIS ── */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                {/* Card 1: Saldo de Tokens */}
                <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                      SALDO DISPONÍVEL
                    </span>
                    <div className="p-2 rounded-[10px] bg-paper-subtle dark:bg-charcoal-hover border border-border-subtle dark:border-charcoal-border">
                      <Zap size={16} className="text-ink-primary dark:text-paper" />
                    </div>
                  </div>
                  <div className="space-y-1 py-4">
                    <h2 className="font-display text-4xl italic font-semibold text-ink-primary dark:text-paper">
                      {userData?.user?.tokensLeft || 0}
                    </h2>
                    <span className="text-xs font-medium text-ink-secondary dark:text-paper/60 block">
                      Tokens em conta
                    </span>
                  </div>
                  <div className="font-mono text-[10px] font-semibold text-semantic-success dark:text-[#78CCA0] tracking-[0.14em] uppercase">
                    Status: Ativo
                  </div>
                </div>

                {/* Card 2: Total de Projetos */}
                <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                      MANUSCRITOS CRIADOS
                    </span>
                    <div className="p-2 rounded-[10px] bg-paper-subtle dark:bg-charcoal-hover border border-border-subtle dark:border-charcoal-border">
                      <FolderCheck size={16} className="text-ink-primary dark:text-paper" />
                    </div>
                  </div>
                  <div className="space-y-1 py-4">
                    <h2 className="font-display text-4xl italic font-semibold text-ink-primary dark:text-paper">
                      {userData?.user?.totalProjects || 0}
                    </h2>
                    <span className="text-xs font-medium text-ink-secondary dark:text-paper/60 block">
                      Projetos em seu acervo
                    </span>
                  </div>
                  <div className="font-mono text-[10px] font-medium text-ink-muted dark:text-paper/45 tracking-[0.12em] uppercase">
                    Salvos no Banco de Dados
                  </div>
                </div>

                {/* Card 3: Média Semanal */}
                <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                      MÉDIA DE PRODUÇÃO
                    </span>
                    <div className="p-2 rounded-[10px] bg-paper-subtle dark:bg-charcoal-hover border border-border-subtle dark:border-charcoal-border">
                      <TrendingUp size={16} className="text-ink-primary dark:text-paper" />
                    </div>
                  </div>
                  <div className="space-y-1 py-4">
                    <h2 className="font-display text-4xl italic font-semibold text-ink-primary dark:text-paper">
                      {userData?.user?.weeklyAverage || 0}
                    </h2>
                    <span className="text-xs font-medium text-ink-secondary dark:text-paper/60 block">
                      Projetos por semana
                    </span>
                  </div>
                  <div className="font-mono text-[10px] font-medium text-ink-muted dark:text-paper/45 tracking-[0.12em] uppercase">
                    Ritmo de Criação
                  </div>
                </div>

                {/* Card 4: Uso do Plano */}
                <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                      GERAÇÕES DE I.A NO MÊS
                    </span>
                    <div className="p-2 rounded-[10px] bg-paper-subtle dark:bg-charcoal-hover border border-border-subtle dark:border-charcoal-border">
                      <Award size={16} className="text-ink-primary dark:text-paper" />
                    </div>
                  </div>
                  <div className="space-y-2.5 py-4">
                    <div className="flex justify-between items-baseline">
                      <h2 className="font-display text-3xl italic font-semibold text-ink-primary dark:text-paper">
                        {isUnlimitedGenerations
                          ? `${generationsUsed} / Ilimitado`
                          : `${generationsUsed} / ${maxGenerations || 10}`}
                      </h2>
                    </div>
                    {/* Barra de Progresso */}
                    <div className="w-full h-2 bg-paper-subtle dark:bg-charcoal-hover rounded-full overflow-hidden border border-border-subtle dark:border-charcoal-border">
                      <div
                        className="h-full bg-ink-primary dark:bg-paper transition-all duration-500 rounded-full"
                        style={{ width: `${genPercentage}%` }}
                      />
                    </div>
                  </div>
                  <div className="font-mono text-[10px] font-medium text-ink-secondary dark:text-paper/60 tracking-[0.1em] uppercase">
                    Plano {userData?.user?.planName || 'Degustação'}{' '}
                    {isUnlimitedGenerations ? '(Ilimitado)' : `(${genPercentage}% usado)`}
                  </div>
                </div>
              </div>

              {/* ── GRÁFICOS PESSOAIS (GERAÇÕES E DISTRIBUIÇÃO DE FORMATO) ── */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
                {/* Gráfico 1: Gerações no período */}
                <div className="lg:col-span-2 ui-card rounded-[14px] p-6 space-y-4">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                    EVOLUÇÃO DAS SUAS GERAÇÕES NO PERÍODO
                  </span>
                  <Chart
                    options={userGenChartOptions}
                    series={[{ name: 'Suas Gerações', data: userGenSeries }]}
                    type="area"
                    height={250}
                  />
                </div>

                {/* Gráfico 2: Formatos mais Utilizados */}
                <div className="ui-card rounded-[14px] p-6 space-y-4">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                    FORMATOS MAIS UTILIZADOS
                  </span>
                  <Chart
                    options={userFormatChartOptions}
                    series={userData?.formatDistribution?.map((f: any) => f.count) || []}
                    type="donut"
                    height={250}
                  />
                </div>
              </div>

              {/* ── HISTÓRICO DE MANUSCRITOS RECENTES ── */}
              <div className="ui-card rounded-[14px] p-6 sm:p-7 space-y-5">
                <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                  MEUS MANUSCRITOS RECENTES
                </span>

                <div className="overflow-x-auto rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-paper-subtle dark:bg-charcoal-hover border-b-[1.5px] border-border-subtle dark:border-charcoal-border font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-ink-secondary dark:text-paper/60">
                        <th className="py-3.5 px-4">NOME DO PROJETO</th>
                        <th className="py-3.5 px-4">DESCRIÇÃO ESTRATÉGICA</th>
                        <th className="py-3.5 px-4 text-right">ÚLTIMA ATUALIZAÇÃO</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle/70 dark:divide-charcoal-border">
                      {userData?.recentProjects && userData.recentProjects.length > 0 ? (
                        userData.recentProjects.map((p: any) => (
                          <tr
                            key={p.id}
                            className="hover:bg-paper-subtle/45 dark:hover:bg-charcoal-hover/45 transition-colors"
                          >
                            <td className="py-4 px-4 font-semibold text-ink-primary dark:text-paper uppercase tracking-wider">
                              {p.name}
                            </td>
                            <td className="py-4 px-4 text-ink-secondary dark:text-paper/65 text-xs">
                              {p.shortDescription}
                            </td>
                            <td className="py-4 px-4 text-right font-mono text-[11px] text-ink-muted dark:text-paper/50">
                              {new Date(p.updatedAt).toLocaleString('pt-BR')}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="py-8 text-center text-ink-muted dark:text-paper/50 text-xs">
                            Nenhum projeto encontrado no seu acervo pessoal.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper transition-colors duration-300 font-sans">
      <div className="p-6 sm:p-12 space-y-12 max-w-7xl mx-auto overflow-hidden page-unfold">
        {/* ── HEADER DA PÁGINA COM SELETOR DE PERÍODO ── */}
        <header className="space-y-5">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.28em] uppercase">
              EXECUTIVE ANALYTICS & SAAS PERFORMANCE
            </span>
            <div className="h-[1.5px] w-16 bg-border-subtle dark:bg-charcoal-border" />
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
            <div>
              <h1 className="font-display text-4xl sm:text-6xl italic font-normal tracking-tight text-ink-primary dark:text-paper leading-tight mb-2">
                Analytics
              </h1>
              <p className="text-xs font-medium text-ink-secondary dark:text-paper/65 leading-relaxed max-w-xl">
                Visão consolidada de desempenho do acervo editorial e da plataforma SaaS.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex border-[1.5px] border-border-subtle dark:border-charcoal-border rounded-[10px] p-1 bg-paper-elevated dark:bg-charcoal-surface shrink-0">
              {(['7d', '30d', '90d', '1a'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setPeriod(t)}
                  className={`px-4 py-2 rounded-[6px] font-mono text-[11px] font-semibold tracking-[0.14em] uppercase transition-all ${
                    period === t
                      ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary shadow-ink-sm dark:shadow-ink-sm-dark'
                      : 'text-ink-muted dark:text-paper/50 hover:text-ink-primary dark:hover:text-paper'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[1.5px] w-32 bg-border-subtle dark:bg-charcoal-border mt-6" />
        </header>

        {isLoading ? (
          <div className="py-20 text-center flex flex-col items-center gap-4">
            <IdeaSparkLoader compact size={48} />
            <p className="font-mono text-xs font-semibold text-ink-muted dark:text-paper/50 tracking-[0.18em] uppercase">
              Consolidando dados operacionais...
            </p>
          </div>
        ) : (
          <>
            {/* ── METRICAS HERO (4 CARDS PRINCIPAIS) ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
              {/* Card 1: Usuários */}
              <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                    USUÁRIOS ATIVOS
                  </span>
                  <div className="p-2 rounded-[10px] bg-paper-subtle dark:bg-charcoal-hover border border-border-subtle dark:border-charcoal-border">
                    <Users size={16} className="text-ink-primary dark:text-paper" />
                  </div>
                </div>
                <div className="space-y-1 py-4">
                  <h2 className="font-display text-4xl italic font-semibold text-ink-primary dark:text-paper">
                    {data?.kpis.totalUsers || 0}
                  </h2>
                </div>
                <div className="flex justify-between items-center font-mono text-[10px] font-medium text-ink-secondary dark:text-paper/60 tracking-[0.08em] uppercase">
                  <span>+{data?.badges.newUsersToday || 0} hoje</span>
                  <span>{data?.badges.activePlansCount || 0} assinantes</span>
                </div>
              </div>

              {/* Card 2: Projetos */}
              <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                    PROJETOS NO ACERVO
                  </span>
                  <div className="p-2 rounded-[10px] bg-paper-subtle dark:bg-charcoal-hover border border-border-subtle dark:border-charcoal-border">
                    <FolderCheck size={16} className="text-ink-primary dark:text-paper" />
                  </div>
                </div>
                <div className="space-y-1 py-4">
                  <h2 className="font-display text-4xl italic font-semibold text-ink-primary dark:text-paper">
                    {data?.kpis.totalProjects || 0}
                  </h2>
                </div>
                <div className="font-mono text-[10px] font-medium text-ink-secondary dark:text-paper/60 tracking-[0.08em] uppercase">
                  Manuscritos gerados
                </div>
              </div>

              {/* Card 3: Gerações no Mês */}
              <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                    GERAÇÕES NO MÊS
                  </span>
                  <div className="p-2 rounded-[10px] bg-paper-subtle dark:bg-charcoal-hover border border-border-subtle dark:border-charcoal-border">
                    <Zap size={16} className="text-ink-primary dark:text-paper" />
                  </div>
                </div>
                <div className="space-y-1 py-4">
                  <h2 className="font-display text-4xl italic font-semibold text-ink-primary dark:text-paper">
                    {data?.kpis.totalGenerations || 0}
                  </h2>
                </div>
                <div className="flex justify-between items-center font-mono text-[10px] font-medium text-ink-secondary dark:text-paper/60 tracking-[0.08em] uppercase">
                  <span>~{data?.badges.aiGenerationsToday || 0}/dia</span>
                  <span>Pool: {data?.kpis.totalTokensLeft || 0} tokens</span>
                </div>
              </div>

              {/* Card 4: Receita Mensal */}
              <div className="ui-card ui-card-hover rounded-[14px] p-6 sm:p-7 flex flex-col justify-between border-ink-primary/40 dark:border-paper/30">
                <div className="flex justify-between items-start">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.16em] uppercase">
                    RECEITA MENSAL ESTIMADA
                  </span>
                  <div className="p-2 rounded-[10px] bg-semantic-success-bg dark:bg-semantic-success/20 border border-semantic-success/35">
                    <DollarSign size={16} className="text-semantic-success dark:text-[#78CCA0]" />
                  </div>
                </div>
                <div className="space-y-1 py-4">
                  <h2 className="font-display text-3xl lg:text-4xl italic font-semibold text-ink-primary dark:text-paper">
                    R$ {(data?.kpis.estimatedMRR ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h2>
                </div>
                <div className="font-mono text-[10px] font-semibold text-semantic-success dark:text-[#78CCA0] tracking-[0.12em] uppercase">
                  {data?.badges.activePlansCount || 0} assinaturas ativas
                </div>
              </div>
            </div>

            {/* ── MINI INDICADORES SECUNDÁRIOS ── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: 'Projetos Ativos', val: data?.kpis.totalProjects ?? 0, icon: FolderCheck },
                { label: 'Gerações Hoje', val: `${data?.badges.aiGenerationsToday ?? 0}/dia`, icon: Zap },
                { label: 'Assinantes Ativos', val: data?.badges.activePlansCount ?? 0, icon: Award },
                { label: 'Novos Hoje', val: data?.badges.newUsersToday ?? 0, icon: CheckCircle2 },
                { label: 'Pool de Tokens', val: data?.kpis.totalTokensLeft ?? 0, icon: ShieldCheck },
                { label: 'Alertas Operacionais', val: data?.badges.alertCount ?? 0, icon: AlertTriangle, isAlert: true },
              ].map((m, i) => (
                <div
                  key={i}
                  className={`p-4 rounded-[12px] border-[1.5px] space-y-2 transition-colors ${
                    m.isAlert && Number(m.val) > 0
                      ? 'border-semantic-warning/50 bg-semantic-warning-bg/70 dark:bg-semantic-warning/15'
                      : 'border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface'
                  }`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-mono text-[9px] font-semibold text-ink-muted dark:text-paper/50 tracking-[0.12em] uppercase">
                      {m.label}
                    </span>
                    <m.icon
                      size={13}
                      className={
                        m.isAlert && Number(m.val) > 0
                          ? 'text-semantic-warning dark:text-[#E5A95C] shrink-0'
                          : 'text-ink-muted dark:text-paper/45 shrink-0'
                      }
                    />
                  </div>
                  <span className="font-display text-xl italic font-semibold text-ink-primary dark:text-paper block">
                    {m.val}
                  </span>
                </div>
              ))}
            </div>

            {/* ── EVOLUÇÃO NO PERÍODO (3 GRÁFICOS) ── */}
            <div className="space-y-6 pt-2">
              <div className="flex items-center gap-3 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-4">
                <TrendingUp size={18} className="text-ink-primary dark:text-paper" />
                <h3 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper">
                  Evolução no período
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Chart 1: Gerações por dia */}
                <div className="ui-card rounded-[14px] p-6 space-y-4">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                    GERAÇÕES DE I.A POR DIA
                  </span>
                  <Chart
                    options={generationsChartOptions}
                    series={[{ name: 'Gerações', data: genSeries }]}
                    type="area"
                    height={220}
                  />
                </div>

                {/* Chart 2: Receita por dia */}
                <div className="ui-card rounded-[14px] p-6 space-y-4">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                    RECEITA ESTIMADA POR DIA (R$)
                  </span>
                  <Chart
                    options={revenueChartOptions}
                    series={[{ name: 'Receita (R$)', data: revSeries }]}
                    type="line"
                    height={220}
                  />
                </div>

                {/* Chart 3: Novos cadastros */}
                <div className="ui-card rounded-[14px] p-6 space-y-4">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                    NOVOS CADASTROS NO PERÍODO
                  </span>
                  <Chart
                    options={newUsersChartOptions}
                    series={[{ name: 'Novos Usuários', data: usersSeries }]}
                    type="bar"
                    height={220}
                  />
                </div>
              </div>
            </div>

            {/* ── DISTRIBUIÇÕES DE PERFIL E PLANOS (DONUTS) ── */}
            <div className="space-y-6 pt-2">
              <h3 className="font-display text-3xl italic font-normal text-ink-primary dark:text-paper border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-4">
                Distribuições
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Donut 1: Usuários por Perfil */}
                <div className="ui-card rounded-[14px] p-6 space-y-4">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                    USUÁRIOS POR PERFIL / CARGO
                  </span>
                  <Chart
                    options={roleChartOptions}
                    series={data?.roleDistribution.map((r) => r.count) || []}
                    type="donut"
                    height={260}
                  />
                </div>

                {/* Donut 2: Usuários por Plano */}
                <div className="ui-card rounded-[14px] p-6 space-y-4">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                    USUÁRIOS POR PLANO DE ASSINATURA
                  </span>
                  <Chart
                    options={planChartOptions}
                    series={data?.planDistribution.map((p) => p.count) || []}
                    type="donut"
                    height={260}
                  />
                </div>
              </div>
            </div>

            {/* ── RANKINGS E ATENÇÃO NECESSÁRIA ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
              {/* Rankings (2 cols) */}
              <div className="lg:col-span-2 ui-card rounded-[14px] p-6 space-y-5">
                <span className="font-mono text-[10px] font-semibold text-ink-muted dark:text-paper/45 tracking-[0.18em] uppercase block">
                  TOP ASSINANTES MAIS ATIVOS (RANKINGS)
                </span>

                <div className="overflow-x-auto rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-paper-subtle dark:bg-charcoal-hover border-b-[1.5px] border-border-subtle dark:border-charcoal-border font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-ink-secondary dark:text-paper/60">
                        <th className="py-3.5 px-4">ASSINANTE</th>
                        <th className="py-3.5 px-4">PLANO</th>
                        <th className="py-3.5 px-4">PROJETOS</th>
                        <th className="py-3.5 px-4 text-right">GERAÇÕES MÊS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle/70 dark:divide-charcoal-border">
                      {data?.topUsers.map((u, index) => (
                        <tr
                          key={u.id}
                          className="hover:bg-paper-subtle/45 dark:hover:bg-charcoal-hover/45 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-normal text-ink-primary dark:text-paper flex items-center gap-3">
                            <span className="w-6 h-6 rounded-full bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                              {index + 1}
                            </span>
                            <span className="font-display italic text-sm font-medium">{u.name}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-0.5 rounded-full border border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-primary dark:text-paper">
                              {u.plan}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-ink-secondary dark:text-paper/70">
                            {u.projectsCount} manuscritos
                          </td>
                          <td className="py-3.5 px-4 text-right font-display italic text-base font-semibold text-ink-primary dark:text-paper">
                            {u.generationsThisMonth}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Atenção Necessária (1 col) */}
              <div className="ui-card rounded-[14px] p-6 space-y-5">
                <div className="flex items-center gap-2 text-semantic-warning dark:text-[#E5A95C]">
                  <AlertTriangle size={18} />
                  <span className="font-mono text-[10px] font-semibold tracking-[0.2em] uppercase">
                    ATENÇÃO NECESSÁRIA
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="p-4 rounded-[10px] border-[1.5px] border-semantic-warning/35 bg-semantic-warning-bg dark:bg-semantic-warning/15 space-y-1.5">
                    <span className="text-xs font-semibold text-semantic-warning dark:text-[#E5A95C] block">
                      Alertas de Consumo de Limite
                    </span>
                    <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
                      {data?.badges.alertCount || 0} assinantes estão próximos de atingir o limite mensal de geração.
                    </p>
                  </div>

                  <div className="p-4 rounded-[10px] border-[1.5px] border-semantic-success/35 bg-semantic-success-bg dark:bg-semantic-success/15 space-y-1.5">
                    <span className="text-xs font-semibold text-semantic-success dark:text-[#78CCA0] block">
                      Resumo Operacional do Período
                    </span>
                    <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
                      {data?.badges.activePlansCount || 0} assinantes ativos e {data?.kpis.totalGenerations || 0} gerações de I.A contabilizadas neste ciclo.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
