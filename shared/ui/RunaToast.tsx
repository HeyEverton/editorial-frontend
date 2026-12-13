import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  blur,
  scale,
  spring,
  transition as motionTransition,
  useTempoTransition,
  ReducedMotionConfig,
} from '@animate-ui/react/utils/motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type RunaToastTone = 'success' | 'error' | 'info' | 'warning';

export interface RunaToastData {
  id?: string | number;
  message: string;
  tone?: RunaToastTone;
  type?: 'success' | 'error' | 'info' | 'warning';
}

export interface RunaToastProps {
  toast: RunaToastData | null;
  onClose?: () => void;
  position?: 'bottom-right' | 'top-right' | 'bottom-center';
}

const toneStyles: Record<
  RunaToastTone,
  { border: string; iconBg: string; iconColor: string; Icon: React.ComponentType<{ size?: number; strokeWidth?: number }> }
> = {
  success: {
    border: 'border-semantic-success/60 dark:border-semantic-success/70',
    iconBg: 'bg-semantic-success-bg dark:bg-semantic-success/20',
    iconColor: 'text-semantic-success dark:text-[#6DBB90]',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-semantic-danger/60 dark:border-semantic-danger/70',
    iconBg: 'bg-semantic-danger-bg dark:bg-semantic-danger/20',
    iconColor: 'text-semantic-danger dark:text-[#F08C82]',
    Icon: AlertCircle,
  },
  warning: {
    border: 'border-semantic-warning/60 dark:border-semantic-warning/70',
    iconBg: 'bg-semantic-warning-bg dark:bg-semantic-warning/20',
    iconColor: 'text-semantic-warning dark:text-[#E5A758]',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-ink-primary/40 dark:border-paper/30',
    iconBg: 'bg-paper-subtle dark:bg-charcoal-hover',
    iconColor: 'text-ink-primary dark:text-paper',
    Icon: Info,
  },
};

const positionClasses: Record<NonNullable<RunaToastProps['position']>, string> = {
  'bottom-right': 'bottom-5 right-5 items-end',
  'top-right': 'top-5 right-5 items-end',
  'bottom-center': 'bottom-5 left-1/2 -translate-x-1/2 items-center',
};

export const RunaToast: React.FC<RunaToastProps> = ({
  toast,
  onClose,
  position = 'bottom-right',
}) => {
  const enter = useTempoTransition(spring.toast);
  const leave = useTempoTransition(motionTransition.dismiss);
  const isTop = position === 'top-right';

  if (typeof document === 'undefined') return null;

  const tone: RunaToastTone = toast?.tone || toast?.type || 'info';
  const style = toneStyles[tone] || toneStyles.info;
  const Icon = style.Icon;

  return createPortal(
    <ReducedMotionConfig>
      <div
        className={`fixed z-[10050] pointer-events-none flex flex-col gap-2 max-w-[calc(100vw-2.5rem)] w-full sm:w-auto sm:min-w-[320px] sm:max-w-md ${positionClasses[position]}`}
      >
        <AnimatePresence initial={false}>
          {toast && (
            <motion.div
              key={toast.id ?? `${tone}-${toast.message}`}
              role="status"
              aria-live="polite"
              layout="position"
              initial={{
                opacity: 0,
                y: isTop ? '-100%' : '100%',
                scale: scale.toast,
                filter: blur.surface,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                filter: 'blur(0px)',
                transition: enter,
              }}
              exit={{
                opacity: 0,
                scale: scale.toast,
                filter: blur.surface,
                transition: leave,
              }}
              transition={enter}
              style={{ originY: isTop ? 0 : 1 }}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-[14px] border-[1.5px] bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper shadow-ink-md dark:shadow-ink-md-dark ${style.border}`}
            >
              <span
                className={`w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor}`}
              >
                <Icon size={16} strokeWidth={2} />
              </span>
              <p className="text-xs font-sans font-medium leading-snug text-ink-primary dark:text-paper flex-1 min-w-0 break-words">
                {toast.message}
              </p>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar aviso"
                  className="p-1.5 rounded-[7px] text-ink-muted hover:text-ink-primary hover:bg-paper-subtle dark:text-paper/50 dark:hover:text-paper dark:hover:bg-charcoal-hover transition-colors cursor-pointer shrink-0"
                >
                  <X size={14} />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ReducedMotionConfig>,
    document.body
  );
};
