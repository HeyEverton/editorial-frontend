import React, { useState } from 'react';
import { CheckCircle, XCircle, X, AlertTriangle } from 'lucide-react';
import {
  RunaAlertDialog,
  RunaAlertDialogTitle,
  RunaAlertDialogDescription,
  RunaButton,
  RunaIconButton,
  RunaAutoHeight,
} from '../../shared/ui';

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

  return (
    <RunaAlertDialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) handleClose();
      }}
      contentClassName="text-center font-sans"
    >
      <div className="absolute top-4 right-4">
        <RunaIconButton
          variant="subtle"
          size="sm"
          onClick={handleClose}
          disabled={isSubmitting}
          aria-label="Fechar"
        >
          <X size={17} strokeWidth={1.7} />
        </RunaIconButton>
      </div>

      <RunaAutoHeight deps={[step]}>
        {step === 'prompt' && (
          <div className="space-y-5 py-2">
            <div className="w-16 h-16 mx-auto rounded-[14px] border-[1.5px] border-semantic-warning bg-semantic-warning-bg dark:bg-semantic-warning/15 flex items-center justify-center text-semantic-warning shadow-ink-sm">
              <AlertTriangle size={28} strokeWidth={1.7} />
            </div>

            <div className="space-y-2">
              <span className="font-mono text-[10px] font-medium text-ink-muted dark:text-paper/50 tracking-[0.2em] uppercase block">
                {title}
              </span>
              <RunaAlertDialogTitle className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary dark:text-paper leading-snug">
                {confirmationQuestion}
              </RunaAlertDialogTitle>
            </div>

            <RunaAlertDialogDescription className="text-xs text-ink-secondary dark:text-paper/65 leading-relaxed max-w-xs mx-auto">
              Esta ação não poderá ser desfeita após a confirmação.
            </RunaAlertDialogDescription>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border">
              <RunaButton
                variant="secondary"
                size="md"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="uppercase tracking-[0.12em] text-[11px] px-6 py-3"
              >
                {cancelText}
              </RunaButton>
              <RunaButton
                variant={danger ? 'danger' : 'primary'}
                size="md"
                onClick={handleConfirm}
                disabled={isSubmitting}
                className="uppercase tracking-[0.12em] text-[11px] px-7 py-3"
              >
                {isSubmitting ? 'PROCESSANDO...' : confirmText}
              </RunaButton>
            </div>
          </div>
        )}

        {step === 'confirmed' && (
          <div className="space-y-5 py-4">
            <div className="w-16 h-16 mx-auto rounded-[14px] border-[1.5px] border-semantic-success bg-semantic-success-bg dark:bg-semantic-success/15 flex items-center justify-center text-semantic-success shadow-ink-sm">
              <CheckCircle size={30} strokeWidth={1.7} />
            </div>

            <div className="space-y-2">
              <RunaAlertDialogTitle className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary dark:text-paper">
                {confirmTitle}
              </RunaAlertDialogTitle>
              <RunaAlertDialogDescription className="text-xs text-ink-secondary dark:text-paper/65">
                {confirmMsg}
              </RunaAlertDialogDescription>
            </div>

            <RunaButton
              variant="primary"
              size="lg"
              onClick={handleClose}
              className="w-full uppercase tracking-[0.15em] text-[11px]"
            >
              OK
            </RunaButton>
          </div>
        )}

        {step === 'cancelled' && (
          <div className="space-y-5 py-4">
            <div className="w-16 h-16 mx-auto rounded-[14px] border-[1.5px] border-semantic-danger bg-semantic-danger-bg dark:bg-semantic-danger/15 flex items-center justify-center text-semantic-danger shadow-ink-sm">
              <XCircle size={30} strokeWidth={1.7} />
            </div>

            <div className="space-y-2">
              <RunaAlertDialogTitle className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary dark:text-paper">
                {cancelTitle}
              </RunaAlertDialogTitle>
              <RunaAlertDialogDescription className="text-xs text-ink-secondary dark:text-paper/65">
                {cancelMsg}
              </RunaAlertDialogDescription>
            </div>

            <RunaButton
              variant="secondary"
              size="lg"
              onClick={handleClose}
              className="w-full uppercase tracking-[0.15em] text-[11px]"
            >
              OK
            </RunaButton>
          </div>
        )}
      </RunaAutoHeight>
    </RunaAlertDialog>
  );
};
