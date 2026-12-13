import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CheckCircle2,
  MessageSquareWarning,
  Clock,
  Send,
  Sparkles,
  FileText,
  Film,
  Layers,
  Image as ImageIcon,
} from 'lucide-react';
import {
  getPublicReview,
  submitPublicFeedback,
  PublicReviewProject,
} from './reviewService';
import { SessionFeedback, SessionFeedbackStatus } from '../projects/projectService';
import RunaLogo from '../../shared/brand/RunaLogo';
import { IdeaSparkLoader } from '../projects/IdeaSparkLoader';
import { RunaToast } from '../../shared/ui';

const STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  APPROVED: {
    label: 'Aprovado pelo Cliente',
    badgeClass: 'bg-semantic-success-bg text-semantic-success border-semantic-success/40',
  },
  CHANGES_REQUESTED: {
    label: 'Ajustes Solicitados',
    badgeClass: 'bg-semantic-warning-bg text-semantic-warning border-semantic-warning/40',
  },
  PENDING_REVIEW: {
    label: 'Aguardando Aprovação',
    badgeClass: 'bg-paper-subtle text-ink-secondary border-border-subtle',
  },
  DRAFT: {
    label: 'Em Revisão',
    badgeClass: 'bg-paper-subtle text-ink-secondary border-border-subtle',
  },
};

const ClientApprovalPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [project, setProject] = useState<PublicReviewProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewerName, setReviewerName] = useState(() => localStorage.getItem('runa_reviewer_name') || '');
  const [openCommentIdx, setOpenCommentIdx] = useState<number | null>(null);
  const [draftComments, setDraftComments] = useState<Record<number, string>>({});
  const [submittingIdx, setSubmittingIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!token) {
      setError('Link de aprovação inválido.');
      setLoading(false);
      return;
    }

    getPublicReview(token)
      .then((data) => {
        setProject(data);
        const commentsMap: Record<number, string> = {};
        (data.sessionFeedbacks || []).forEach((f) => {
          if (f.comment) commentsMap[f.sessionIndex] = f.comment;
        });
        setDraftComments(commentsMap);
      })
      .catch((err) => {
        setError(err?.message || 'Este link de aprovação foi desativado ou não existe.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleFeedback = async (
    sessionIndex: number,
    status: SessionFeedbackStatus,
    comment?: string
  ) => {
    if (!token || !project) return;
    if (reviewerName.trim()) {
      localStorage.setItem('runa_reviewer_name', reviewerName.trim());
    }

    try {
      setSubmittingIdx(sessionIndex);
      const res = await submitPublicFeedback(token, {
        sessionIndex,
        status,
        comment: comment ?? draftComments[sessionIndex] ?? '',
        reviewerName: reviewerName.trim() || undefined,
      });

      setProject((prev) =>
        prev
          ? {
              ...prev,
              approvalStatus: res.approvalStatus,
              sessionFeedbacks: res.sessionFeedbacks,
            }
          : prev
      );
      if (status === 'APPROVED') {
        setOpenCommentIdx(null);
        showToast(`Sessão 0${sessionIndex + 1} aprovada.`);
      } else {
        setOpenCommentIdx(null);
        showToast(`Pedido de ajuste enviado na Sessão 0${sessionIndex + 1}.`);
      }
    } catch (err: any) {
      showToast(err?.message || 'Erro ao registrar avaliação.');
    } finally {
      setSubmittingIdx(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <IdeaSparkLoader messages={['CARREGANDO ARQUITETURA EDITORIAL...']} size={72} />
      </div>
    );
  }

  if (error || !project || !project.doc) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-8 text-center space-y-4 shadow-ink-md">
          <div className="mx-auto w-12 h-12 rounded-[10px] border-[1.5px] border-border-subtle bg-paper flex items-center justify-center">
            <RunaLogo variant="icon" size={26} />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink-primary">Link indisponível</h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            {error || 'Este documento de aprovação não está disponível no momento.'}
          </p>
        </div>
      </div>
    );
  }

  const { doc, settings } = project;
  const sessions = doc.sessions || [];
  const feedbackMap = new Map<number, SessionFeedback>();
  (project.sessionFeedbacks || []).forEach((f) => feedbackMap.set(f.sessionIndex, f));

  const approvedCount = sessions.filter((_, idx) => feedbackMap.get(idx)?.status === 'APPROVED').length;
  const revisionCount = sessions.filter((_, idx) => feedbackMap.get(idx)?.status === 'REVISION').length;
  const progressPct = sessions.length > 0 ? Math.round((approvedCount / sessions.length) * 100) : 0;
  const overallMeta = STATUS_META[project.approvalStatus] || STATUS_META.PENDING_REVIEW;
  const brandLabel = project.isWhiteLabel && settings?.companyName ? settings.companyName : 'RUNA';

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
            {project.isWhiteLabel && settings?.companyName ? (
              <span className="font-display text-lg font-bold tracking-tight text-ink-primary truncate">
                {settings.companyName}
              </span>
            ) : (
              <RunaLogo variant="horizontal" size={24} />
            )}
            <span className="hidden sm:inline text-border-input">|</span>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              PORTAL DE APROVAÇÃO DE PAUTA
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span
              className={`px-3 py-1 rounded-full border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${overallMeta.badgeClass}`}
            >
              {overallMeta.label}
            </span>
            <span className="font-mono text-xs font-semibold text-ink-primary">
              {approvedCount}/{sessions.length} aprovadas
            </span>
          </div>
        </div>
        {/* Barra de progresso */}
        <div className="h-1 bg-paper-subtle w-full">
          <div
            className="h-full bg-semantic-success transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-10 space-y-10">
        {/* Capa & Identificação do Revisor */}
        <section className="rounded-[16px] border-[1.5px] border-ink-primary bg-paper-elevated p-6 sm:p-10 shadow-ink-md space-y-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted block">
                {project.clientName ? `CLIENTE · ${project.clientName}` : 'APROVAÇÃO EDITORIAL'}
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary leading-tight">
                {doc.title}
              </h1>
              {doc.subtitle && (
                <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                  {doc.subtitle}
                </p>
              )}
              {doc.positionPhrase && (
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-primary pt-2 border-t border-border-subtle">
                  {doc.positionPhrase}
                </p>
              )}
            </div>

            <div className="w-full md:w-64 space-y-2 p-4 rounded-[12px] bg-paper-subtle/75 border border-border-subtle shrink-0">
              <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-secondary font-semibold">
                SEU NOME (OPCIONAL)
              </label>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Ex: Dra. Camila"
                className="ui-input w-full px-3 py-2 text-xs"
              />
              <p className="text-[11px] text-ink-muted leading-snug">
                Revise cada pauta abaixo e clique em Aprovar ou Pedir Ajuste.
              </p>
            </div>
          </div>

          {/* Arquitetura Base */}
          {doc.architecture && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border-subtle">
              {[
                { label: 'Atmosfera', value: doc.architecture.feeling },
                { label: 'Foco de Dor', value: doc.architecture.pain },
                { label: 'Autoridade', value: doc.architecture.authority },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-4 rounded-[12px] bg-paper border border-border-subtle space-y-1.5"
                >
                  <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-muted block">
                    {item.label}
                  </span>
                  <p className="text-xs sm:text-sm text-ink-primary leading-relaxed">{item.value}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Lista Interativa de Sessões para Aprovação */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-ink-primary">
              Pautas para Revisão ({sessions.length})
            </h2>
            {revisionCount > 0 && (
              <span className="font-mono text-xs font-semibold text-semantic-warning">
                {revisionCount} pauta(s) com pedido de ajuste
              </span>
            )}
          </div>

          {sessions.map((session, idx) => {
            const fb = feedbackMap.get(idx);
            const isApproved = fb?.status === 'APPROVED';
            const isRevision = fb?.status === 'REVISION';
            const isCommentOpen = openCommentIdx === idx;
            const isSubmitting = submittingIdx === idx;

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
                className={`rounded-[16px] border-[1.5px] bg-paper-elevated overflow-hidden transition-all shadow-card ${
                  isApproved
                    ? 'border-semantic-success'
                    : isRevision
                    ? 'border-semantic-warning'
                    : 'border-border-subtle'
                }`}
              >
                {/* Cabeçalho da Sessão */}
                <div className="px-6 py-4 bg-paper-subtle/60 border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-ink-primary">
                      {session.session || `SESSÃO 0${idx + 1}`}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-ink-primary text-paper font-mono text-[10px] font-semibold uppercase tracking-[0.14em]">
                      <FormatIcon size={11} />
                      {session.format}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-semantic-success-bg text-semantic-success font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                        <CheckCircle2 size={13} /> Aprovada
                      </span>
                    ) : isRevision ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-semantic-warning-bg text-semantic-warning font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                        <MessageSquareWarning size={13} /> Ajuste Solicitado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper text-ink-muted border border-border-subtle font-mono text-[10px] font-semibold uppercase tracking-[0.12em]">
                        <Clock size={12} /> Pendente
                      </span>
                    )}
                  </div>
                </div>

                {/* Corpo da Sessão */}
                <div className="p-6 space-y-5">
                  <div className="space-y-1.5">
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-ink-primary">
                      {session.theme}
                    </h3>
                    {session.strategicIntent && (
                      <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                        <strong className="text-ink-primary">Intenção estratégica:</strong> {session.strategicIntent}
                      </p>
                    )}
                  </div>

                  {/* Conteúdo específico por formato */}
                  {session.reelsScript && (
                    <div className="p-4 sm:p-5 rounded-[12px] bg-paper border border-border-subtle space-y-4">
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
                            className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-[10px] bg-paper-elevated border border-border-subtle text-xs"
                          >
                            <div>
                              <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted block mb-1">
                                CENA {scene.sceneNumber} · AÇÃO VISUAL
                              </span>
                              <p className="text-ink-secondary">{scene.visualAction}</p>
                            </div>
                            <div>
                              <span className="font-mono text-[9px] uppercase tracking-wider text-ink-muted block mb-1">
                                FALA / LOCUÇÃO
                              </span>
                              <p className="text-ink-primary font-medium italic">{scene.audioSpeech}</p>
                            </div>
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

                  {session.carouselSlides && session.carouselSlides.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {session.carouselSlides.map((slide) => (
                        <div
                          key={slide.slideNumber}
                          className="p-4 rounded-[12px] bg-paper border border-border-subtle space-y-2"
                        >
                          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted block">
                            SLIDE 0{slide.slideNumber}
                          </span>
                          <p className="font-display text-base font-semibold text-ink-primary">
                            {slide.textOnCard}
                          </p>
                          <p className="text-xs text-ink-secondary">{slide.visualDescription}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {session.staticPostInfo && (
                    <div className="p-4 rounded-[12px] bg-paper border border-border-subtle space-y-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted block">
                        HEADLINE DO CARD
                      </span>
                      <p className="font-display text-xl font-bold text-ink-primary">
                        {session.staticPostInfo.headlineOnCard}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {session.staticPostInfo.visualComposition}
                      </p>
                    </div>
                  )}

                  {/* Legenda */}
                  {session.caption && (
                    <div className="p-4 rounded-[12px] bg-paper-subtle/50 border border-border-subtle space-y-1.5">
                      <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-muted block">
                        LEGENDA SUGERIDA
                      </span>
                      <p className="text-xs sm:text-sm text-ink-primary whitespace-pre-wrap leading-relaxed">
                        {session.caption}
                      </p>
                    </div>
                  )}

                  {/* Comentário já registrado */}
                  {fb?.comment && !isCommentOpen && (
                    <div className="p-3.5 rounded-[10px] bg-semantic-warning-bg/70 border border-semantic-warning/40 text-xs text-semantic-warning">
                      <strong>Comentário registrado{fb.reviewerName ? ` (${fb.reviewerName})` : ''}:</strong>{' '}
                      {fb.comment}
                    </div>
                  )}

                  {/* Barra de Ação: Aprovar ou Pedir Ajuste */}
                  <div className="pt-4 border-t border-border-subtle flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleFeedback(idx, 'APPROVED', '')}
                      className={`px-5 py-2.5 rounded-[10px] border-[1.5px] font-sans text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-all cursor-pointer ${
                        isApproved
                          ? 'bg-semantic-success text-white border-semantic-success'
                          : 'bg-ink-primary text-paper border-ink-primary shadow-ink-sm hover:opacity-90'
                      }`}
                    >
                      <CheckCircle2 size={14} />
                      <span>{isApproved ? 'Pauta Aprovada' : 'Aprovar Pauta'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setOpenCommentIdx(isCommentOpen ? null : idx)}
                      className="btn-runa-secondary px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <MessageSquareWarning size={14} />
                      <span>{isRevision ? 'Editar Pedido de Ajuste' : 'Pedir Ajuste'}</span>
                    </button>
                  </div>

                  {/* Caixa de comentário para pedido de ajuste */}
                  {isCommentOpen && (
                    <div className="p-4 rounded-[12px] bg-paper border-[1.5px] border-ink-primary space-y-3">
                      <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-secondary">
                        O QUE GOSTARIA DE AJUSTAR NESTA PAUTA?
                      </label>
                      <textarea
                        rows={3}
                        value={draftComments[idx] || ''}
                        onChange={(e) =>
                          setDraftComments((prev) => ({ ...prev, [idx]: e.target.value }))
                        }
                        placeholder="Ex: Gostei da ideia, mas prefiro um tom menos direto no gancho inicial..."
                        className="ui-input w-full px-3.5 py-2.5 text-xs"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setOpenCommentIdx(null)}
                          className="btn-runa-secondary px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={isSubmitting || !(draftComments[idx] || '').trim()}
                          onClick={() => handleFeedback(idx, 'REVISION', draftComments[idx])}
                          className="btn-runa-primary px-5 py-2 text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                        >
                          <Send size={13} />
                          <span>{isSubmitting ? 'Enviando...' : 'Enviar Solicitação'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        {/* Veredito / Rodapé */}
        {doc.observation && (
          <section className="p-6 sm:p-8 rounded-[16px] border-[1.5px] border-border-subtle bg-paper-elevated space-y-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted block">
              NOTA DO DIRETOR CRIATIVO
            </span>
            <p className="font-display text-xl italic text-ink-primary leading-relaxed">
              "{doc.observation}"
            </p>
          </section>
        )}

        <footer className="text-center pt-6 border-t border-border-subtle space-y-1">
          {project.isWhiteLabel ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
              Documento Estratégico Exclusivo · {brandLabel}
            </p>
          ) : (
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted inline-flex items-center gap-1.5">
              <Sparkles size={11} /> Arquitetura Editorial produzida com Runa · useruna.com
            </p>
          )}
        </footer>
      </main>
    </div>
  );
};

export default ClientApprovalPage;
