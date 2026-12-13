import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cpu,
  Database,
  Globe,
  Pause,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import api from '../../services/authService';

type TelescopeTab = 'requests' | 'ai' | 'queries' | 'http' | 'exceptions';

interface TelescopeOverview {
  recording: boolean;
  uptimeSeconds: number;
  nodeVersion: string;
  env: string;
  memoryMb: {
    rss: number;
    heapUsed: number;
    heapTotal: number;
  };
  counts: {
    requests: number;
    ai: number;
    http: number;
    queries: number;
    exceptions: number;
  };
  metrics: {
    avgRequestMs: number;
    avgAiMs: number;
    errorRatePercent: number;
    slowQueriesCount: number;
    slowQueryThresholdMs: number;
  };
  aiCircuitBreaker: Record<
    string,
    { open: boolean; remainingMs: number; consecutiveFailures: number; lastError?: string }
  >;
}

const TABS: { id: TelescopeTab; label: string; icon: React.ReactNode }[] = [
  { id: 'requests', label: 'Requests', icon: <Activity size={14} /> },
  { id: 'ai', label: 'IA (Gemini)', icon: <Sparkles size={14} /> },
  { id: 'queries', label: 'Queries (Prisma)', icon: <Database size={14} /> },
  { id: 'http', label: 'HTTP Externo', icon: <Globe size={14} /> },
  { id: 'exceptions', label: 'Exceptions', icon: <AlertTriangle size={14} /> },
];

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

function statusBadgeClass(code?: number, status?: string): string {
  if (status === 'error' || (code !== undefined && code >= 500)) {
    return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30';
  }
  if (code !== undefined && code >= 400) {
    return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';
  }
  return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30';
}

function latencyClass(ms: number, warnAt: number, dangerAt: number): string {
  if (ms >= dangerAt) return 'text-red-600 dark:text-red-400 font-bold';
  if (ms >= warnAt) return 'text-amber-700 dark:text-amber-300 font-semibold';
  return 'text-ink-secondary dark:text-paper/70';
}

export const TelescopeDashboard: React.FC = () => {
  const [tab, setTab] = useState<TelescopeTab>('requests');
  const [overview, setOverview] = useState<TelescopeOverview | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [search, setSearch] = useState('');
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [onlySlow, setOnlySlow] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [ovRes, enRes] = await Promise.all([
        api.get<TelescopeOverview>('/admin/telescope/overview'),
        api.get<{ entries: any[] }>('/admin/telescope/entries', {
          params: {
            type: tab,
            search: search.trim() || undefined,
            onlyErrors: onlyErrors ? 'true' : undefined,
            onlySlow: onlySlow && tab === 'queries' ? 'true' : undefined,
            limit: 120,
          },
        }),
      ]);
      setOverview(ovRes.data);
      setEntries(enRes.data.entries || []);
      setError(null);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          'Erro ao carregar dados do Runa Telescope.'
      );
    } finally {
      setLoading(false);
    }
  }, [tab, search, onlyErrors, onlySlow]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(fetchData, 5000);
    return () => window.clearInterval(id);
  }, [autoRefresh, fetchData]);

  const handleToggleRecording = async () => {
    if (!overview) return;
    try {
      const res = await api.post<{ recording: boolean }>('/admin/telescope/toggle', {
        enabled: !overview.recording,
      });
      setOverview((prev) => (prev ? { ...prev, recording: res.data.recording } : prev));
    } catch (err: any) {
      setError(err?.message || 'Erro ao alternar gravação.');
    }
  };

  const handleClear = async () => {
    try {
      await api.post('/admin/telescope/clear', { type: tab });
      setSelected(null);
      await fetchData();
    } catch (err: any) {
      setError(err?.message || 'Erro ao limpar registros.');
    }
  };

  const circuitEntries = overview ? Object.entries(overview.aiCircuitBreaker) : [];

  return (
    <div className="h-full overflow-y-auto p-6 sm:p-8 space-y-6 bg-paper dark:bg-charcoal-bg text-ink-primary dark:text-paper">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b-[1.5px] border-border-subtle dark:border-charcoal-border pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-ink-muted dark:text-paper/50">
              OBSERVABILIDADE EM TEMPO REAL · RAM-LIGHT
            </span>
            {overview && (
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono text-[9px] uppercase tracking-wider border ${
                  overview.recording
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    overview.recording ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {overview.recording ? 'Gravando' : 'Pausado'}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl italic font-normal tracking-tight">
            Runa Telescope
          </h1>
          <p className="text-xs text-ink-secondary dark:text-paper/65">
            Inspecione requests HTTP, chamadas de IA (modelo, tokens e thinking), queries Prisma,
            APIs externas e exceptions sem custo extra de infra.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`px-3 py-2 rounded-[10px] border-[1.5px] font-mono text-[10px] uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer ${
              autoRefresh
                ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-ink-primary dark:border-paper'
                : 'bg-paper-elevated dark:bg-charcoal-surface border-border-subtle dark:border-charcoal-border text-ink-secondary dark:text-paper/70'
            }`}
          >
            Auto 5s: {autoRefresh ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={handleToggleRecording}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface font-mono text-[10px] uppercase tracking-[0.14em] font-semibold hover:border-ink-primary dark:hover:border-paper cursor-pointer"
          >
            {overview?.recording ? <Pause size={12} /> : <Play size={12} />}
            <span>{overview?.recording ? 'Pausar' : 'Retomar'}</span>
          </button>

          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface font-mono text-[10px] uppercase tracking-[0.14em] font-semibold hover:border-ink-primary dark:hover:border-paper cursor-pointer"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            <span>Atualizar</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border-[1.5px] border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 font-mono text-[10px] uppercase tracking-[0.14em] font-semibold hover:bg-red-500/20 cursor-pointer"
          >
            <Trash2 size={12} />
            <span>Limpar aba</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-[12px] border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Cards de Saúde do Servidor */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="p-4 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface space-y-1">
            <div className="flex items-center justify-between text-ink-muted dark:text-paper/50">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em]">RAM (RSS)</span>
              <Cpu size={13} />
            </div>
            <p className="font-mono text-xl font-bold">{overview.memoryMb.rss} MB</p>
            <p className="font-mono text-[10px] text-ink-muted dark:text-paper/45">
              Heap {overview.memoryMb.heapUsed}/{overview.memoryMb.heapTotal} MB
            </p>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface space-y-1">
            <div className="flex items-center justify-between text-ink-muted dark:text-paper/50">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em]">Média HTTP</span>
              <Activity size={13} />
            </div>
            <p className="font-mono text-xl font-bold">{overview.metrics.avgRequestMs} ms</p>
            <p className="font-mono text-[10px] text-ink-muted dark:text-paper/45">
              Erros 5xx: {overview.metrics.errorRatePercent}%
            </p>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface space-y-1">
            <div className="flex items-center justify-between text-ink-muted dark:text-paper/50">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em]">Média IA</span>
              <Sparkles size={13} />
            </div>
            <p className="font-mono text-xl font-bold">
              {(overview.metrics.avgAiMs / 1000).toFixed(2)} s
            </p>
            <p className="font-mono text-[10px] text-ink-muted dark:text-paper/45">
              {overview.counts.ai} chamadas no buffer
            </p>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface space-y-1">
            <div className="flex items-center justify-between text-ink-muted dark:text-paper/50">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em]">Queries Lentas</span>
              <Database size={13} />
            </div>
            <p className="font-mono text-xl font-bold">{overview.metrics.slowQueriesCount}</p>
            <p className="font-mono text-[10px] text-ink-muted dark:text-paper/45">
              &ge; {overview.metrics.slowQueryThresholdMs}ms ({overview.counts.queries} total)
            </p>
          </div>

          <div className="p-4 rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface space-y-1">
            <div className="flex items-center justify-between text-ink-muted dark:text-paper/50">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em]">Uptime</span>
              <AlertTriangle size={13} />
            </div>
            <p className="font-mono text-xl font-bold">{formatUptime(overview.uptimeSeconds)}</p>
            <p className="font-mono text-[10px] text-ink-muted dark:text-paper/45">
              {overview.counts.exceptions} exceptions · {overview.nodeVersion}
            </p>
          </div>
        </div>
      )}

      {/* Circuit Breaker de IA ao vivo */}
      {circuitEntries.length > 0 && (
        <div className="p-3.5 rounded-[12px] border border-amber-500/35 bg-amber-500/10 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-800 dark:text-amber-300">
            AI Circuit Breaker:
          </span>
          {circuitEntries.map(([key, info]) => (
            <span
              key={key}
              className={`px-2 py-0.5 rounded-[6px] font-mono text-[10px] border ${
                info.open
                  ? 'bg-red-500/15 border-red-500/35 text-red-700 dark:text-red-300'
                  : 'bg-paper border-border-subtle text-ink-secondary dark:bg-charcoal-surface dark:text-paper/75'
              }`}
              title={info.lastError}
            >
              {key} · {info.open ? `COOLDOWN ${Math.ceil(info.remainingMs / 1000)}s` : `${info.consecutiveFailures} falhas`}
            </span>
          ))}
        </div>
      )}

      {/* Abas + Filtros */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const active = tab === t.id;
            const count = overview?.counts?.[t.id] ?? 0;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setSelected(null);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] border-[1.5px] font-mono text-[10px] uppercase tracking-[0.14em] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary border-ink-primary dark:border-paper shadow-ink-sm'
                    : 'bg-paper-elevated dark:bg-charcoal-surface border-border-subtle dark:border-charcoal-border text-ink-secondary dark:text-paper/70 hover:border-ink-primary dark:hover:border-paper'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                <span className="opacity-70">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted dark:text-paper/45"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar rota, modelo, erro..."
              className="ui-input pl-8 pr-3 py-1.5 text-xs w-56"
            />
          </div>

          {tab !== 'exceptions' && (
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none px-2.5 py-1.5 rounded-[8px] border border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface">
              <input
                type="checkbox"
                checked={onlyErrors}
                onChange={(e) => setOnlyErrors(e.target.checked)}
              />
              <span className="font-mono text-[10px] uppercase">Só erros</span>
            </label>
          )}

          {tab === 'queries' && (
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none px-2.5 py-1.5 rounded-[8px] border border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface">
              <input
                type="checkbox"
                checked={onlySlow}
                onChange={(e) => setOnlySlow(e.target.checked)}
              />
              <span className="font-mono text-[10px] uppercase">Só lentas</span>
            </label>
          )}
        </div>
      </div>

      {/* Lista + Painel de Detalhe */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div
          className={`${
            selected ? 'xl:col-span-7' : 'xl:col-span-12'
          } rounded-[14px] border-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface overflow-hidden`}
        >
          {entries.length === 0 ? (
            <div className="p-10 text-center space-y-1.5">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-muted dark:text-paper/50">
                Nenhum evento registrado nesta aba
              </p>
              <p className="text-xs text-ink-secondary dark:text-paper/60">
                Os eventos aparecem aqui em tempo real conforme o backend processa requisições.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border-subtle dark:border-charcoal-border font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted dark:text-paper/50 bg-paper/60 dark:bg-charcoal-bg/50">
                    <th className="py-2.5 px-3">Hora</th>
                    {tab === 'requests' && (
                      <>
                        <th className="py-2.5 px-3">Método</th>
                        <th className="py-2.5 px-3">Rota</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Tempo</th>
                      </>
                    )}
                    {tab === 'ai' && (
                      <>
                        <th className="py-2.5 px-3">Operação</th>
                        <th className="py-2.5 px-3">Modelo / Think</th>
                        <th className="py-2.5 px-3">Tokens (in/out/think)</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Tempo</th>
                      </>
                    )}
                    {tab === 'queries' && (
                      <>
                        <th className="py-2.5 px-3">Model</th>
                        <th className="py-2.5 px-3">Action</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Tempo</th>
                      </>
                    )}
                    {tab === 'http' && (
                      <>
                        <th className="py-2.5 px-3">Método</th>
                        <th className="py-2.5 px-3">URL Externa</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Tempo</th>
                      </>
                    )}
                    {tab === 'exceptions' && (
                      <>
                        <th className="py-2.5 px-3">Erro</th>
                        <th className="py-2.5 px-3">Rota</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle/60 dark:divide-charcoal-border/60">
                  {entries.map((item) => {
                    const isSelected = selected?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelected(item)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-ink-primary/10 dark:bg-paper/10'
                            : 'hover:bg-paper dark:hover:bg-charcoal-hover/60'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap text-ink-muted dark:text-paper/55">
                          {formatTime(item.timestamp)}
                        </td>

                        {tab === 'requests' && (
                          <>
                            <td className="py-2.5 px-3 font-mono font-bold text-[11px]">
                              {item.method}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] max-w-[300px] truncate">
                              {item.path}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-[6px] border font-mono text-[10px] font-semibold ${statusBadgeClass(
                                  item.statusCode
                                )}`}
                              >
                                {item.statusCode}
                              </span>
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono text-[11px] whitespace-nowrap ${latencyClass(
                                item.durationMs,
                                500,
                                2000
                              )}`}
                            >
                              {item.durationMs} ms
                            </td>
                          </>
                        )}

                        {tab === 'ai' && (
                          <>
                            <td className="py-2.5 px-3 font-mono text-[11px] font-semibold">
                              {item.operation}
                              {item.streamed && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-ink-primary/10 dark:bg-paper/15 text-[9px]">
                                  SSE
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px]">
                              {item.model}{' '}
                              <span className="opacity-60">({item.thinkingEffort})</span>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-ink-secondary dark:text-paper/70">
                              {item.promptTokens ?? '-'} / {item.outputTokens ?? '-'} /{' '}
                              {item.thoughtTokens ?? 0}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-[6px] border font-mono text-[10px] font-semibold uppercase ${statusBadgeClass(
                                  undefined,
                                  item.status
                                )}`}
                              >
                                {item.status}
                              </span>
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono text-[11px] whitespace-nowrap ${latencyClass(
                                item.durationMs,
                                4000,
                                15000
                              )}`}
                            >
                              {(item.durationMs / 1000).toFixed(2)} s
                            </td>
                          </>
                        )}

                        {tab === 'queries' && (
                          <>
                            <td className="py-2.5 px-3 font-mono font-bold text-[11px]">
                              {item.model}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px]">{item.action}</td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-[6px] border font-mono text-[10px] font-semibold uppercase ${statusBadgeClass(
                                  undefined,
                                  item.status
                                )}`}
                              >
                                {item.slow ? 'SLOW' : item.status}
                              </span>
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono text-[11px] whitespace-nowrap ${latencyClass(
                                item.durationMs,
                                80,
                                250
                              )}`}
                            >
                              {item.durationMs} ms
                            </td>
                          </>
                        )}

                        {tab === 'http' && (
                          <>
                            <td className="py-2.5 px-3 font-mono font-bold text-[11px]">
                              {item.method}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] max-w-[340px] truncate">
                              {item.url}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-[6px] border font-mono text-[10px] font-semibold ${statusBadgeClass(
                                  item.statusCode,
                                  item.status
                                )}`}
                              >
                                {item.statusCode ?? item.status}
                              </span>
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono text-[11px] whitespace-nowrap ${latencyClass(
                                item.durationMs,
                                800,
                                3000
                              )}`}
                            >
                              {item.durationMs} ms
                            </td>
                          </>
                        )}

                        {tab === 'exceptions' && (
                          <>
                            <td className="py-2.5 px-3">
                              <p className="font-mono text-[11px] font-bold text-red-700 dark:text-red-300">
                                {item.name}
                              </p>
                              <p className="text-xs text-ink-secondary dark:text-paper/75 line-clamp-1">
                                {item.message}
                              </p>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                              {item.method ? `${item.method} ${item.path || ''}` : '-'}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Inspector lateral */}
        {selected && (
          <div className="xl:col-span-5 rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper bg-paper-elevated dark:bg-charcoal-surface p-4 space-y-3 h-fit sticky top-4">
            <div className="flex items-center justify-between border-b border-border-subtle dark:border-charcoal-border pb-2.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                INSPECTOR · {tab.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 rounded hover:bg-paper dark:hover:bg-charcoal-hover cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            <pre className="p-3 rounded-[10px] bg-paper dark:bg-charcoal-bg border border-border-subtle dark:border-charcoal-border font-mono text-[11px] leading-relaxed overflow-x-auto max-h-[540px] whitespace-pre-wrap break-words">
              {JSON.stringify(selected, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default TelescopeDashboard;
