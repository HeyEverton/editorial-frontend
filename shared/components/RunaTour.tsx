import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';

export interface RunaTourStep {
  /** Seletor CSS do elemento a destacar (ex: '[data-tour="home-kpis"]'). Se omitido, centraliza o card. */
  target?: string;
  eyebrow?: string;
  title: string;
  description: string;
}

interface RunaTourProps {
  tourId: string;
  steps: RunaTourStep[];
  /** Inicia automaticamente no primeiro acesso a esta tela/modal */
  autoStart?: boolean;
  /** Condição extra para permitir o auto-start (ex: !loading) */
  ready?: boolean;
  /** Controle manual externo (botão "Tour guiado") */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const STORAGE_PREFIX = 'runa_tour_v1_seen_';

export function hasSeenTour(tourId: string): boolean {
  try {
    return localStorage.getItem(`${STORAGE_PREFIX}${tourId}`) === '1';
  } catch {
    return true;
  }
}

export function markTourSeen(tourId: string): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${tourId}`, '1');
  } catch {
    // ignora storage bloqueado
  }
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const RunaTour: React.FC<RunaTourProps> = ({
  tourId,
  steps,
  autoStart = true,
  ready = true,
  open: controlledOpen,
  onOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardPos, setCardPos] = useState<{ top: number; left: number; centered: boolean }>({
    top: 0,
    left: 0,
    centered: true,
  });

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  // Auto-start no primeiro acesso quando a tela estiver pronta
  useEffect(() => {
    if (!autoStart || !ready || steps.length === 0) return;
    if (hasSeenTour(tourId)) return;

    const timer = window.setTimeout(() => {
      setStepIndex(0);
      setOpen(true);
    }, 550);

    return () => window.clearTimeout(timer);
  }, [autoStart, ready, steps.length, tourId, setOpen]);

  // Reinicia no passo 0 ao reabrir manualmente
  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  const currentStep = steps[stepIndex];

  const closeAndMarkSeen = useCallback(() => {
    markTourSeen(tourId);
    setOpen(false);
  }, [tourId, setOpen]);

  const handleNext = useCallback(() => {
    if (stepIndex >= steps.length - 1) {
      closeAndMarkSeen();
    } else {
      setStepIndex((i) => i + 1);
    }
  }, [stepIndex, steps.length, closeAndMarkSeen]);

  const handlePrev = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  // Atalhos de teclado (Esc fecha, setas navegam)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAndMarkSeen();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeAndMarkSeen, handleNext, handlePrev]);

  // Mede o elemento alvo do passo atual
  const measureTarget = useCallback(() => {
    if (!isOpen || !currentStep?.target) {
      setTargetRect(null);
      return;
    }
    const findVisibleTarget = (selector: string): HTMLElement | null => {
      const nodes = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return node;
      }
      return null;
    };

    const el = findVisibleTarget(currentStep.target);
    if (!el) {
      setTargetRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (
      r.width === 0 ||
      r.height === 0 ||
      r.bottom <= 0 ||
      r.top >= vh ||
      r.right <= 0 ||
      r.left >= vw
    ) {
      setTargetRect(null);
      return;
    }

    const pad = vw < 640 ? 6 : 8;
    const top = Math.max(4, r.top - pad);
    const left = Math.max(4, r.left - pad);
    const right = Math.min(vw - 4, r.right + pad);
    const bottom = Math.min(vh - 4, r.bottom + pad);

    if (right <= left || bottom <= top) {
      setTargetRect(null);
      return;
    }

    setTargetRect({
      top,
      left,
      width: right - left,
      height: bottom - top,
    });
  }, [isOpen, currentStep]);

  useEffect(() => {
    if (!isOpen) return;
    if (currentStep?.target) {
      const nodes = Array.from(document.querySelectorAll(currentStep.target)) as HTMLElement[];
      const el = nodes.find((n) => {
        const rect = n.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }
    measureTarget();
    const t1 = window.setTimeout(measureTarget, 220);
    const t2 = window.setTimeout(measureTarget, 480);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, stepIndex, currentStep, measureTarget]);

  // Posiciona o card ao lado/abaixo/acima do spotlight sem sair da viewport
  useLayoutEffect(() => {
    if (!isOpen) return;
    const updatePosition = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 640;
      const cardW = isMobile ? vw - 24 : Math.min(360, vw - 24);
      const cardH = Math.min(cardRef.current?.offsetHeight || 230, vh - 24);
      const gap = isMobile ? 12 : 14;

      if (!targetRect) {
        setCardPos({
          top: Math.max(12, (vh - cardH) / 2),
          left: Math.max(12, (vw - cardW) / 2),
          centered: true,
        });
        return;
      }

      if (isMobile) {
        // No mobile, ancora no topo ou no rodapé da tela sem nunca cortar nem sobrepor mal
        const targetCenterY = targetRect.top + targetRect.height / 2;
        const placeAtTop = targetCenterY > vh * 0.52;
        const top = placeAtTop ? 12 : Math.max(12, vh - cardH - 12);
        setCardPos({ top, left: 12, centered: false });
        return;
      }

      const spaceBelow = vh - (targetRect.top + targetRect.height);
      const spaceAbove = targetRect.top;
      const spaceRight = vw - (targetRect.left + targetRect.width);
      const spaceLeft = targetRect.left;

      let top = targetRect.top + targetRect.height + gap;
      let left = targetRect.left;

      if (spaceBelow >= cardH + gap) {
        top = targetRect.top + targetRect.height + gap;
        left = Math.min(Math.max(12, targetRect.left), vw - cardW - 12);
      } else if (spaceAbove >= cardH + gap) {
        top = targetRect.top - cardH - gap;
        left = Math.min(Math.max(12, targetRect.left), vw - cardW - 12);
      } else if (spaceRight >= cardW + gap) {
        top = Math.min(Math.max(16, targetRect.top), vh - cardH - 16);
        left = targetRect.left + targetRect.width + gap;
      } else if (spaceLeft >= cardW + gap) {
        top = Math.min(Math.max(16, targetRect.top), vh - cardH - 16);
        left = targetRect.left - cardW - gap;
      } else {
        top = Math.max(16, vh - cardH - 20);
        left = Math.max(12, (vw - cardW) / 2);
      }

      setCardPos({ top, left, centered: false });
    };

    updatePosition();
    const raf = window.requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, targetRect, stepIndex]);

  if (!isOpen || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const progressPct = ((stepIndex + 1) / steps.length) * 100;

  return createPortal(
    <AnimatePresence>
      <div
        className="no-print fixed inset-0 z-[9990] pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Tour guiado do Runa"
      >
        {/* Overlay escurecido com recorte real no elemento alvo */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={closeAndMarkSeen}
          className="fixed inset-0"
          style={{
            backgroundColor: targetRect ? 'transparent' : 'rgba(18, 16, 15, 0.56)',
            backdropFilter: targetRect ? undefined : 'blur(2px)',
          }}
        />

        {/* Spotlight recortado com box-shadow gigante + moldura editorial */}
        {targetRect && (
          <motion.div
            initial={false}
            animate={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            className="fixed rounded-[14px] pointer-events-none border-2 border-paper dark:border-paper"
            style={{
              boxShadow: '0 0 0 9999px rgba(18, 16, 15, 0.58)',
            }}
          />
        )}

        {/* Card do Tour */}
        <motion.div
          ref={cardRef}
          key={`${tourId}-${stepIndex}`}
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          style={{
            top: cardPos.top,
            left: cardPos.left,
            width: typeof window !== 'undefined' && window.innerWidth < 640
              ? window.innerWidth - 24
              : Math.min(360, typeof window !== 'undefined' ? window.innerWidth - 24 : 360),
            maxHeight: 'calc(100dvh - 24px)',
          }}
          className="fixed z-[9995] rounded-[16px] border-[1.5px] border-ink-primary dark:border-paper bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper shadow-2xl overflow-y-auto"
        >
          {/* Barra de progresso fina no topo */}
          <div className="h-1 w-full bg-ink-primary/10 dark:bg-paper/10">
            <motion.div
              className="h-full bg-ink-primary dark:bg-paper"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <div className="p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-ink-muted dark:text-paper/50">
                    {currentStep.eyebrow || 'TOUR GUIADO'}
                  </span>
                  <span className="font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded bg-ink-primary/10 dark:bg-paper/15">
                    {String(stepIndex + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-display italic text-xl font-medium leading-snug">
                  {currentStep.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeAndMarkSeen}
                title="Fechar tour (Esc)"
                className="p-1.5 rounded-[8px] text-ink-muted hover:text-ink-primary dark:hover:text-paper hover:bg-paper dark:hover:bg-charcoal-hover transition-colors cursor-pointer shrink-0"
              >
                <X size={14} />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-ink-secondary dark:text-paper/75">
              {currentStep.description}
            </p>

            <div className="flex items-center justify-between pt-2 border-t border-border-subtle dark:border-charcoal-border">
              <button
                type="button"
                onClick={closeAndMarkSeen}
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted hover:text-ink-primary dark:hover:text-paper transition-colors cursor-pointer"
              >
                Pular tour
              </button>

              <div className="flex items-center gap-2">
                {!isFirst && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-border-subtle dark:border-charcoal-border font-mono text-[10px] uppercase tracking-[0.12em] hover:border-ink-primary dark:hover:border-paper transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={11} /> Voltar
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] bg-ink-primary text-paper dark:bg-paper dark:text-ink-primary font-mono text-[10px] font-bold uppercase tracking-[0.12em] hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {isLast ? (
                    <>
                      <Check size={12} /> Entendi
                    </>
                  ) : (
                    <>
                      Próximo <ArrowRight size={11} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
};

export const RunaTourTrigger: React.FC<{
  onClick: () => void;
  label?: string;
  className?: string;
}> = ({ onClick, label = 'Tour guiado', className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-surface text-ink-secondary dark:text-paper/75 hover:border-ink-primary dark:hover:border-paper hover:text-ink-primary dark:hover:text-paper font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer ${className}`}
    title="Ver guia rápido desta tela"
  >
    <Compass size={12} />
    <span>{label}</span>
  </button>
);

export default RunaTour;
