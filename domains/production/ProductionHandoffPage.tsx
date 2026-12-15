import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toSafeHttpUrl } from '../../utils/safeUrl';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Link as LinkIcon,
  Palette,
  Save,
  Sparkles,
  Type,
} from 'lucide-react';
import {
  getPublicProduction,
  ProductionSessionState,
  ProductionStatus,
  PublicProductionData,
  updatePublicProductionStatus,
} from './productionService';
import { exportEditorialToCsv } from '../../utils/brazilianSeasonality';
import { RunaToast } from '../../shared/ui';
import { ReelsScript } from '../../types';
import RunaLogo from '../../shared/brand/RunaLogo';
import { IdeaSparkLoader } from '../projects/IdeaSparkLoader';

const STATUS_OPTIONS: Array<{
  value: ProductionStatus;
  label: string;
  activeClass: string;
}> = [
  {
    value: 'TODO',
    label: 'A fazer',
    activeClass: 'bg-paper-subtle text-ink-primary border-ink-primary',
  },
  {
    value: 'IN_PROGRESS',
    label: 'Em edição',
    activeClass: 'bg-semantic-warning-bg text-semantic-warning border-semantic-warning',
  },
  {
    value: 'READY',
    label: 'Pronto para agendar',
    activeClass: 'bg-semantic-success text-white border-semantic-success',
  },
];

const FONT_DISPLAY_NAMES: Record<string, string> = {
  playfair: 'Playfair Display',
  inter: 'Inter',
  syne: 'Syne',
  montserrat: 'Montserrat',
  caveat: 'Caveat',
  cormorant: 'Cormorant Garamond',
  jetbrains: 'JetBrains Mono',
};

function formatReelsScriptForCopy(theme: string, script: ReelsScript): string {
  const lines: string[] = [
    `ROTEIRO REELS: ${theme}`,
    '',
    `GANCHO (0-3s): ${script.hook}`,
    '',
  ];

  (script.scenes || []).forEach((scene) => {
    lines.push(`CENA ${String(scene.sceneNumber).padStart(2, '0')}`);
    lines.push(`- Ação Visual: ${scene.visualAction}`);
    lines.push(`- Fala / Locução: ${scene.audioSpeech}`);
    if (scene.transition) lines.push(`- Transição: ${scene.transition}`);
    if (scene.audioSuggestion) lines.push(`- Áudio Sugerido: ${scene.audioSuggestion}`);
    lines.push('');
  });

  if (script.cta) {
    lines.push(`CTA FINAL: ${script.cta}`);
  }

  return lines.join('\n').trim();
}

const ProductionHandoffPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [production, setProduction] = useState<PublicProductionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusMap, setStatusMap] = useState<Record<number, ProductionSessionState>>({});
  const [draftUrls, setDraftUrls] = useState<Record<number, string>>({});
  const [savingIdx, setSavingIdx] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'ALL' | ProductionStatus>('ALL');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    if (!token) {
      setError('Link do Modo Produção inválido.');
      setLoading(false);
      return;
    }

    getPublicProduction(token)
      .then((data) => {
        setProduction(data);
        const initialMap: Record<number, ProductionSessionState> = {};
        const initialUrls: Record<number, string> = {};
        (data.sessionStates || []).forEach((item) => {
          initialMap[item.sessionIndex] = item;
          if (item.rawAssetUrl) {
            initialUrls[item.sessionIndex] = item.rawAssetUrl;
          }
        });
        setStatusMap(initialMap);
        setDraftUrls(initialUrls);
      })
      .catch((err) => {
        setError(err?.message || 'Este link de produção foi desativado ou não existe.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleCopy = async (key: string, text: string, successLabel: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedKey(key);
      showToast(successLabel);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      showToast('Não foi possível copiar automaticamente.');
    }
  };

  const handleStatusChange = async (sessionIndex: number, nextStatus: ProductionStatus) => {
    if (!token) return;
    const prevState = statusMap[sessionIndex] || {
      sessionIndex,
      productionStatus: 'TODO' as ProductionStatus,
      rawAssetUrl: null,
    };

    setStatusMap((prev) => ({
      ...prev,
      [sessionIndex]: {
        ...prevState,
        sessionIndex,
        productionStatus: nextStatus,
      },
    }));

    try {
      setSavingIdx(sessionIndex);
      const res = await updatePublicProductionStatus(token, {
        sessionIndex,
        productionStatus: nextStatus,
      });

      if (res.sessionStates) {
        const nextMap: Record<number, ProductionSessionState> = {};
        res.sessionStates.forEach((s) => {
          nextMap[s.sessionIndex] = s;
        });
        setStatusMap((prev) => ({ ...prev, ...nextMap }));
      }
      const statusLabel = STATUS_OPTIONS.find((opt) => opt.value === nextStatus)?.label || nextStatus;
      showToast(`Sessão ${String(sessionIndex + 1).padStart(2, '0')} marcada como "${statusLabel}".`);
    } catch (err: any) {
      setStatusMap((prev) => ({ ...prev, [sessionIndex]: prevState }));
      showToast(err?.message || 'Erro ao salvar status de produção.');
    } finally {
      setSavingIdx(null);
    }
  };

  const handleSaveRawUrl = async (sessionIndex: number) => {
    if (!token) return;
    const currentStatus = statusMap[sessionIndex]?.productionStatus || 'TODO';
    const rawUrl = (draftUrls[sessionIndex] || '').trim();

    if (rawUrl && !toSafeHttpUrl(rawUrl)) {
      showToast('URL inválida. Informe um link começando com https:// ou http://.');
      return;
    }

    const safeUrl = rawUrl ? toSafeHttpUrl(rawUrl) || '' : '';

    try {
      setSavingIdx(sessionIndex);
      const res = await updatePublicProductionStatus(token, {
        sessionIndex,
        productionStatus: currentStatus,
        rawAssetUrl: safeUrl,
      });
      setStatusMap((prev) => ({
        ...prev,
        [sessionIndex]: {
          sessionIndex,
          productionStatus: currentStatus,
          rawAssetUrl: safeUrl || null,
        },
      }));
      if (res.sessionStates) {
        const nextMap: Record<number, ProductionSessionState> = {};
        res.sessionStates.forEach((s) => {
          nextMap[s.sessionIndex] = s;
        });
        setStatusMap((prev) => ({ ...prev, ...nextMap }));
      }
      showToast('Link do vídeo bruto / pasta Drive salvo com sucesso.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao salvar link do material bruto.');
    } finally {
      setSavingIdx(null);
    }
  };

  const sessions = production?.doc?.sessions || [];

  const readyCount = useMemo(
    () => sessions.filter((_, idx) => statusMap[idx]?.productionStatus === 'READY').length,
    [sessions, statusMap]
  );

  const progressPct = sessions.length > 0 ? Math.round((readyCount / sessions.length) * 100) : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <IdeaSparkLoader messages={['CARREGANDO MODO PRODUÇÃO...']} size={72} />
      </div>
    );
  }

  if (error || !production || !production.doc) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-8 text-center space-y-4 shadow-ink-md">
          <div className="mx-auto w-12 h-12 rounded-[10px] border-[1.5px] border-border-subtle bg-paper flex items-center justify-center">
            <RunaLogo variant="icon" size={26} />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink-primary">Link indisponível</h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            {error || 'Este ambiente de produção não está disponível no momento.'}
          </p>
        </div>
      </div>
    );
  }

  const { doc, settings } = production;
  const agencyDisplay = production.agencyName || settings?.companyName || '';
  const brandLabel = production.isWhiteLabel && agencyDisplay ? agencyDisplay : 'RUNA';

  const paletteSwatches = [
    { key: 'bg', label: 'Fundo', hex: settings?.colorBackground },
    { key: 'title', label: 'Título', hex: settings?.colorTitle },
    { key: 'text', label: 'Texto', hex: settings?.colorText },
    { key: 'card', label: 'Card', hex: settings?.colorCard },
    { key: 'accent', label: 'Destaque', hex: settings?.colorCardAccent },
  ].filter((swatch): swatch is { key: string; label: string; hex: string } => Boolean(swatch.hex));

  const titleFontName =
    FONT_DISPLAY_NAMES[settings?.fontTitle || 'playfair'] || settings?.fontTitle || 'Playfair Display';
  const bodyFontName =
    FONT_DISPLAY_NAMES[settings?.fontBody || 'inter'] || settings?.fontBody || 'Inter';

  const visibleSessions = sessions
    .map((session, idx) => ({ session, idx }))
    .filter(({ idx }) => {
      if (filterStatus === 'ALL') return true;
      const st = statusMap[idx]?.productionStatus || 'TODO';
      return st === filterStatus;
    });

  return (
    <div className="min-h-screen bg-paper text-ink-primary pb-24">
      <RunaToast
        toast={toast ? { id: toast, message: toast, tone: 'success' } : null}
        onClose={() => setToast(null)}
        position="bottom-right"
      />

      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-md border-b-[1.5px] border-border-subtle">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {production.isWhiteLabel && agencyDisplay ? (
              <span className="font-display text-lg font-bold tracking-tight text-ink-primary truncate">
                {agencyDisplay}
              </span>
            ) : (
              <RunaLogo variant="horizontal" size={24} />
            )}
            <span className="hidden sm:inline text-border-input">|</span>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              MODO PRODUÇÃO · DESIGNER & EDITOR
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-3 py-1.5 rounded-full border border-border-subtle bg-paper-elevated font-mono text-[11px] font-semibold text-ink-primary">
              {readyCount} / {sessions.length} prontos para agendar
            </span>
            <button
              type="button"
              onClick={() => {
                exportEditorialToCsv(doc, production.name);
                showToast('CSV exportado para Notion / ClickUp / Trello.');
              }}
              className="btn-runa-primary px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} />
              <span>Exportar CSV (Notion/ClickUp)</span>
            </button>
          </div>
        </div>
        <div className="h-1 bg-paper-subtle w-full">
          <div
            className="h-full bg-semantic-success transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-10 space-y-8">
        {/* Cabeçalho do Projeto + Paleta da Marca */}
        <section className="rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-6 sm:p-8 shadow-ink-md space-y-6">
          <div className="space-y-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted block">
              {production.clientName ? `HANDOFF DE PRODUÇÃO · ${production.clientName}` : 'HANDOFF DE PRODUÇÃO'}
            </span>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-ink-primary leading-tight">
              {doc.title || production.name}
            </h1>
            {doc.subtitle && (
              <p className="text-sm text-ink-secondary leading-relaxed max-w-3xl">
                {doc.subtitle}
              </p>
            )}
          </div>

          {/* Brand Palette Bar & Typography */}
          <div className="pt-5 border-t border-border-subtle grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-2.5">
              <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                <Palette size={13} />
                <span>PALETA DA MARCA (CLIQUE NO HEX PARA COPIAR)</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {paletteSwatches.map((swatch) => {
                  const swatchCopyKey = `swatch-${swatch.key}`;
                  const isCopied = copiedKey === swatchCopyKey;
                  const normalizedHex = swatch.hex.toUpperCase();

                  return (
                    <button
                      key={swatch.key}
                      type="button"
                      onClick={() =>
                        handleCopy(swatchCopyKey, normalizedHex, `Cor ${normalizedHex} copiada.`)
                      }
                      className="group inline-flex items-center gap-2.5 px-3 py-2 rounded-[10px] border border-border-subtle bg-paper hover:border-ink-primary transition-colors cursor-pointer"
                    >
                      <span
                        className="w-6 h-6 rounded-[6px] border border-ink-primary/20 shrink-0"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span className="text-left leading-tight">
                        <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
                          {swatch.label}
                        </span>
                        <span className="block font-mono text-xs font-bold text-ink-primary">
                          {isCopied ? 'Copiado' : normalizedHex}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 space-y-2.5">
              <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                <Type size={13} />
                <span>TIPOGRAFIA OFICIAL</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="px-3.5 py-2.5 rounded-[10px] border border-border-subtle bg-paper">
                  <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
                    Títulos
                  </span>
                  <span className="block text-xs font-bold text-ink-primary mt-0.5 truncate">
                    {titleFontName}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 rounded-[10px] border border-border-subtle bg-paper">
                  <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
                    Corpo
                  </span>
                  <span className="block text-xs font-bold text-ink-primary mt-0.5 truncate">
                    {bodyFontName}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Barra de Filtros de Produção */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-ink-primary">
            Peças para Produção ({visibleSessions.length})
          </h2>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { value: 'ALL', label: 'Todas' },
                { value: 'TODO', label: 'A fazer' },
                { value: 'IN_PROGRESS', label: 'Em edição' },
                { value: 'READY', label: 'Pronto' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilterStatus(tab.value)}
                className={`px-3 py-1.5 rounded-full border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                  filterStatus === tab.value
                    ? 'bg-ink-primary text-paper border-ink-primary'
                    : 'bg-paper-elevated text-ink-secondary border-border-subtle hover:border-ink-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {/* Lista de Sessões de Produção */}
        <section className="space-y-6">
          {visibleSessions.length === 0 ? (
            <div className="rounded-[16px] border border-border-subtle bg-paper-elevated p-10 text-center space-y-2">
              <p className="font-display text-xl font-bold text-ink-primary">
                Nenhuma peça neste status
              </p>
              <p className="text-xs text-ink-secondary">
                Altere o filtro acima para visualizar todas as sessões deste planejamento.
              </p>
            </div>
          ) : (
            visibleSessions.map(({ session, idx }) => {
              const state = statusMap[idx];
              const currentStatus: ProductionStatus = state?.productionStatus || 'TODO';
              const isSaving = savingIdx === idx;
              const isReels = Boolean(session.reelsScript) || session.format?.toUpperCase().includes('REELS');

              const FormatIcon =
                session.format === 'REELS'
                  ? Film
                  : session.format === 'CARROSSEL'
                  ? Layers
                  : session.format === 'FOTO'
                  ? ImageIcon
                  : FileText;

              return (
                <article
                  key={idx}
                  className={`rounded-[16px] border-[1.5px] bg-paper-elevated overflow-hidden transition-all shadow-runa-card ${
                    currentStatus === 'READY'
                      ? 'border-semantic-success'
                      : currentStatus === 'IN_PROGRESS'
                      ? 'border-semantic-warning'
                      : 'border-border-subtle'
                  }`}
                >
                  {/* Cabeçalho + Seletor de Status */}
                  <div className="px-6 py-4 bg-paper-subtle/60 border-b border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-ink-primary">
                        {session.session || `SESSÃO ${String(idx + 1).padStart(2, '0')}`}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-ink-primary text-paper font-mono text-[10px] font-semibold uppercase tracking-[0.14em]">
                        <FormatIcon size={11} />
                        {session.format}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {STATUS_OPTIONS.map((opt) => {
                        const isActive = currentStatus === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleStatusChange(idx, opt.value)}
                            className={`px-3 py-1.5 rounded-full border font-mono text-[10px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer disabled:opacity-50 ${
                              isActive
                                ? opt.activeClass
                                : 'bg-paper text-ink-muted border-border-subtle hover:border-ink-primary hover:text-ink-primary'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Corpo de Produção */}
                  <div className="p-6 space-y-6">
                    <div className="space-y-1.5">
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-ink-primary">
                        {session.theme}
                      </h3>
                      {session.creativeDirection && (
                        <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                          <strong className="text-ink-primary">Direção de Arte / Edição:</strong>{' '}
                          {session.creativeDirection}
                        </p>
                      )}
                    </div>

                    {/* CARROSSEL */}
                    {session.carouselSlides && session.carouselSlides.length > 0 && (
                      <div className="space-y-3">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted block">
                          SLIDES DO CARROSSEL ({session.carouselSlides.length})
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {session.carouselSlides.map((slide) => {
                            const slideNum = String(slide.slideNumber).padStart(2, '0');
                            const slideCopyKey = `slide-${idx}-${slide.slideNumber}`;
                            const isCopied = copiedKey === slideCopyKey;

                            return (
                              <div
                                key={slide.slideNumber}
                                className="p-4 rounded-[12px] bg-paper border border-border-subtle flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                                      SLIDE {slideNum}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopy(
                                          slideCopyKey,
                                          slide.textOnCard,
                                          `Texto do Slide ${slideNum} copiado.`
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-border-subtle bg-paper-elevated hover:border-ink-primary font-mono text-[10px] font-semibold text-ink-primary transition-colors cursor-pointer"
                                    >
                                      {isCopied ? <Check size={11} /> : <Copy size={11} />}
                                      <span>
                                        {isCopied ? 'Copiado' : `Copiar texto do Slide ${slideNum}`}
                                      </span>
                                    </button>
                                  </div>

                                  <p className="font-display text-base font-semibold text-ink-primary leading-snug">
                                    {slide.textOnCard}
                                  </p>
                                </div>

                                <div className="pt-2.5 border-t border-border-subtle space-y-1 text-xs text-ink-secondary">
                                  {slide.visualDescription && (
                                    <p>
                                      <strong className="text-ink-primary">Briefing do Designer:</strong>{' '}
                                      {slide.visualDescription}
                                    </p>
                                  )}
                                  {slide.imageSuggestion && (
                                    <p className="text-ink-muted">
                                      <strong className="text-ink-secondary">Imagem sugerida:</strong>{' '}
                                      {slide.imageSuggestion}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* REELS */}
                    {session.reelsScript && (
                      <div className="p-5 rounded-[12px] bg-paper border border-border-subtle space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-ink-muted">
                            ROTEIRO TÉCNICO DE REELS
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                `reels-${idx}`,
                                formatReelsScriptForCopy(session.theme, session.reelsScript!),
                                'Roteiro completo copiado.'
                              )
                            }
                            className="btn-runa-secondary px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedKey === `reels-${idx}` ? <Check size={13} /> : <Copy size={13} />}
                            <span>
                              {copiedKey === `reels-${idx}` ? 'Roteiro Copiado' : 'Copiar Roteiro'}
                            </span>
                          </button>
                        </div>

                        <div className="border-l-4 border-ink-primary pl-4">
                          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink-muted block mb-1">
                            GANCHO (0-3s)
                          </span>
                          <p className="font-display text-lg italic text-ink-primary">
                            "{session.reelsScript.hook}"
                          </p>
                        </div>

                        <div className="space-y-3">
                          {(session.reelsScript.scenes || []).map((scene) => (
                            <div
                              key={scene.sceneNumber}
                              className="p-3.5 rounded-[10px] bg-paper-elevated border border-border-subtle space-y-2.5 text-xs"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted block mb-1">
                                    CENA {String(scene.sceneNumber).padStart(2, '0')} · AÇÃO VISUAL
                                  </span>
                                  <p className="text-ink-secondary leading-relaxed">
                                    {scene.visualAction}
                                  </p>
                                </div>
                                <div>
                                  <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted block mb-1">
                                    FALA / LOCUÇÃO
                                  </span>
                                  <p className="text-ink-primary font-medium italic leading-relaxed">
                                    {scene.audioSpeech}
                                  </p>
                                </div>
                              </div>

                              {(scene.transition || scene.audioSuggestion) && (
                                <div className="pt-2 border-t border-border-subtle flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-ink-muted">
                                  {scene.transition && (
                                    <span>
                                      <strong className="text-ink-secondary">Transição:</strong>{' '}
                                      {scene.transition}
                                    </span>
                                  )}
                                  {scene.audioSuggestion && (
                                    <span>
                                      <strong className="text-ink-secondary">Áudio sugerido:</strong>{' '}
                                      {scene.audioSuggestion}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {session.reelsScript.cta && (
                          <p className="text-xs font-bold uppercase tracking-wide text-ink-primary pt-2 border-t border-border-subtle">
                            CTA: {session.reelsScript.cta}
                          </p>
                        )}
                      </div>
                    )}

                    {/* LINK DO VÍDEO BRUTO / PASTA DRIVE (Reels ou qualquer vídeo) */}
                    {isReels && (
                      <div className="p-4 rounded-[12px] bg-paper-subtle/50 border border-border-subtle space-y-2.5">
                        <label
                          htmlFor={`raw-asset-${idx}`}
                          className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-primary"
                        >
                          <LinkIcon size={12} />
                          <span>LINK DO VÍDEO BRUTO / PASTA DRIVE</span>
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            id={`raw-asset-${idx}`}
                            type="url"
                            value={draftUrls[idx] ?? state?.rawAssetUrl ?? ''}
                            onChange={(e) =>
                              setDraftUrls((prev) => ({ ...prev, [idx]: e.target.value }))
                            }
                            placeholder="https://drive.google.com/drive/folders/..."
                            className="ui-input flex-1 px-3.5 py-2 text-xs"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleSaveRawUrl(idx)}
                              className="btn-runa-primary px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                            >
                              <Save size={13} />
                              <span>{isSaving ? 'Salvando...' : 'Salvar Link'}</span>
                            </button>
                            {(() => {
                              const safeHref = toSafeHttpUrl(state?.rawAssetUrl || draftUrls[idx]);
                              if (!safeHref) return null;
                              return (
                                <a
                                  href={safeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-runa-secondary px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1"
                                >
                                  <ExternalLink size={13} />
                                  <span>Abrir</span>
                                </a>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* POST ESTÁTICO */}
                    {session.staticPostInfo && (
                      <div className="p-5 rounded-[12px] bg-paper border border-border-subtle space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                            POST ESTÁTICO · HEADLINE DO CARD
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                `headline-${idx}`,
                                session.staticPostInfo!.headlineOnCard,
                                'Headline copiada.'
                              )
                            }
                            className="btn-runa-secondary px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedKey === `headline-${idx}` ? (
                              <Check size={13} />
                            ) : (
                              <Copy size={13} />
                            )}
                            <span>
                              {copiedKey === `headline-${idx}`
                                ? 'Headline Copiada'
                                : 'Copiar Headline'}
                            </span>
                          </button>
                        </div>

                        <p className="font-display text-xl font-bold text-ink-primary">
                          {session.staticPostInfo.headlineOnCard}
                        </p>
                        {session.staticPostInfo.visualComposition && (
                          <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                            <strong className="text-ink-primary">Composição Visual:</strong>{' '}
                            {session.staticPostInfo.visualComposition}
                          </p>
                        )}
                        {session.staticPostInfo.imageSuggestion && (
                          <p className="text-xs text-ink-muted">
                            <strong className="text-ink-secondary">Sugestão de Imagem:</strong>{' '}
                            {session.staticPostInfo.imageSuggestion}
                          </p>
                        )}
                      </div>
                    )}

                    {/* LEGENDA */}
                    {session.caption && (
                      <div className="p-5 rounded-[12px] bg-paper-subtle/50 border border-border-subtle space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                            LEGENDA PRONTA
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                `caption-${idx}`,
                                session.caption,
                                `Legenda da Sessão ${String(idx + 1).padStart(2, '0')} copiada.`
                              )
                            }
                            className="btn-runa-secondary px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedKey === `caption-${idx}` ? (
                              <Check size={13} />
                            ) : (
                              <Copy size={13} />
                            )}
                            <span>
                              {copiedKey === `caption-${idx}` ? 'Legenda Copiada' : 'Copiar Legenda'}
                            </span>
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-ink-primary whitespace-pre-wrap leading-relaxed">
                          {session.caption}
                        </p>
                      </div>
                    )}

                    {/* NOTAS DE EXECUÇÃO */}
                    {session.executionNotes && (
                      <p className="text-xs text-ink-muted pt-2 border-t border-border-subtle">
                        <strong className="font-mono uppercase tracking-wider text-[10px] text-ink-secondary">
                          Notas de Execução:{' '}
                        </strong>
                        {session.executionNotes}
                      </p>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>

        <footer className="text-center pt-6 border-t border-border-subtle space-y-1">
          {production.isWhiteLabel ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
              Ambiente de Produção · {brandLabel}
            </p>
          ) : (
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted inline-flex items-center gap-1.5">
              <Sparkles size={11} /> Modo Produção via Runa · useruna.com
            </p>
          )}
        </footer>
      </main>
    </div>
  );
};

export default ProductionHandoffPage;
