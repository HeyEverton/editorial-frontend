import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, XCircle, X, AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  confirmationQuestion: string;
  confirmTitle?: string;
  confirmMsg?: string;
  cancelTitle?: string;
  cancelMsg?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'CONFIRMAÇÃO DE EXCLUSÃO',
  confirmationQuestion,
  confirmTitle = 'Item Excluído',
  confirmMsg = 'O registro foi excluído com sucesso do sistema.',
  cancelTitle = 'Cancelado',
  cancelMsg = 'A exclusão foi cancelada.',
  confirmText = 'CONFIRMAR EXCLUSÃO',
  cancelText = 'CANCELAR',
  danger = true,
}) => {
  const [step, setStep] = useState<'prompt' | 'confirmed' | 'cancelled'>('prompt');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm();
      setStep('confirmed');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setStep('cancelled');
  };

  const handleClose = () => {
    setStep('prompt');
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink-primary/55 backdrop-blur-[4px] p-4 font-sans animate-modal-overlay">
      <div className="bg-paper dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper p-8 shadow-ink-lg dark:shadow-ink-lg-dark max-w-lg w-full relative text-center space-y-6 rounded-[20px] animate-modal-content">
        <button
          onClick={handleClose}
          className="ui-dialog-close-btn absolute top-4 right-4 p-2 text-ink-muted hover:text-ink-primary dark:text-paper/50 dark:hover:text-paper hover:bg-paper-subtle dark:hover:bg-charcoal-hover"
          aria-label="Fechar"
        >
          <X size={18} strokeWidth={1.6} />
        </button>

        {step === 'prompt' && (
          <div className="space-y-5 py-2">
            <div className="w-16 h-16 mx-auto rounded-[14px] border-[1.5px] border-semantic-warning bg-semantic-warning-bg dark:bg-semantic-warning/15 flex items-center justify-center text-semantic-warning shadow-ink-sm">
              <AlertTriangle size={28} strokeWidth={1.7} />
            </div>

            <div className="space-y-2">
              <span className="font-mono text-[10px] font-medium text-ink-muted dark:text-paper/50 tracking-[0.2em] uppercase">
                {title}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary dark:text-paper leading-snug">
                {confirmationQuestion}
              </h3>
            </div>

            <p className="text-xs text-ink-secondary dark:text-paper/65 leading-relaxed max-w-xs mx-auto">
              Esta ação não poderá ser desfeita após a confirmação.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="btn-runa-secondary px-6 py-3 text-[11px] font-semibold tracking-[0.12em] uppercase"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isSubmitting}
                className={`px-7 py-3 text-[11px] font-semibold tracking-[0.12em] uppercase rounded-[10px] border-[1.5px] transition-all duration-150 disabled:opacity-50 ${
                  danger
                    ? 'bg-semantic-danger text-paper border-ink-primary shadow-ink-sm hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
                    : 'btn-runa-primary'
                }`}
              >
                {isSubmitting ? 'PROCESSANDO...' : confirmText}
              </button>
            </div>
          </div>
        )}

        {step === 'confirmed' && (
          <div className="space-y-5 py-4 page-unfold">
            <div className="w-16 h-16 mx-auto rounded-[14px] border-[1.5px] border-semantic-success bg-semantic-success-bg dark:bg-semantic-success/15 flex items-center justify-center text-semantic-success shadow-ink-sm">
              <CheckCircle size={30} strokeWidth={1.7} />
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary dark:text-paper">
                {confirmTitle}
              </h3>
              <p className="text-xs text-ink-secondary dark:text-paper/65">{confirmMsg}</p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="btn-runa-primary w-full py-3.5 text-[11px] font-semibold tracking-[0.15em] uppercase"
            >
              OK
            </button>
          </div>
        )}

        {step === 'cancelled' && (
          <div className="space-y-5 py-4 page-unfold">
            <div className="w-16 h-16 mx-auto rounded-[14px] border-[1.5px] border-semantic-danger bg-semantic-danger-bg dark:bg-semantic-danger/15 flex items-center justify-center text-semantic-danger shadow-ink-sm">
              <XCircle size={30} strokeWidth={1.7} />
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary dark:text-paper">
                {cancelTitle}
              </h3>
              <p className="text-xs text-ink-secondary dark:text-paper/65">{cancelMsg}</p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="btn-runa-secondary w-full py-3.5 text-[11px] font-semibold tracking-[0.15em] uppercase"
            >
              OK
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
