import React from 'react';
import * as DialogPrimitive from '@animate-ui/react/primitives/radix-ui/dialog';
import * as AlertDialogPrimitive from '@animate-ui/react/primitives/radix-ui/alert-dialog';
import { X } from 'lucide-react';
import { RunaIconButton } from './RunaButton';

export interface RunaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  eyebrow?: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  hideCloseButton?: boolean;
  contentClassName?: string;
  bodyClassName?: string;
  headerExtra?: React.ReactNode;
}

export const RunaDialog: React.FC<RunaDialogProps> = ({
  open,
  onOpenChange,
  title,
  eyebrow,
  description,
  children,
  footer,
  maxWidthClass = 'max-w-2xl',
  hideCloseButton = false,
  contentClassName = '',
  bodyClassName = 'px-6 sm:px-7 py-5',
  headerExtra,
}) => {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-[9990] bg-ink-primary/55 dark:bg-black/75 backdrop-blur-[4px]"
        />
        <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4 sm:p-6 pointer-events-none overflow-y-auto">
          <DialogPrimitive.Content
            from="top"
            className={`pointer-events-auto relative w-full ${maxWidthClass} max-h-[90dvh] flex flex-col bg-paper-elevated dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper/30 rounded-[20px] shadow-ink-lg dark:shadow-ink-lg-dark text-ink-primary dark:text-paper overflow-hidden focus:outline-none ${contentClassName}`}
          >
            {(title || eyebrow || !hideCloseButton) && (
              <div className="shrink-0 flex items-start justify-between gap-4 px-6 sm:px-7 py-5 border-b-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg/70">
                <div className="min-w-0 flex-1 space-y-1">
                  {eyebrow && (
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted dark:text-paper/50 block">
                      {eyebrow}
                    </span>
                  )}
                  {title && (
                    <DialogPrimitive.Title className="font-display text-xl sm:text-2xl font-bold text-ink-primary dark:text-paper tracking-tight leading-snug">
                      {title}
                    </DialogPrimitive.Title>
                  )}
                  {description && (
                    <DialogPrimitive.Description className="text-xs text-ink-secondary dark:text-paper/65 leading-relaxed">
                      {description}
                    </DialogPrimitive.Description>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {headerExtra}
                  {!hideCloseButton && (
                    <DialogPrimitive.Close asChild>
                      <RunaIconButton variant="subtle" size="sm" aria-label="Fechar janela">
                        <X size={16} strokeWidth={1.8} />
                      </RunaIconButton>
                    </DialogPrimitive.Close>
                  )}
                </div>
              </div>
            )}

            <div className={`flex-1 overflow-y-auto ${bodyClassName}`}>
              {children}
            </div>

            {footer && (
              <div className="shrink-0 px-6 sm:px-7 py-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg/70 flex flex-wrap items-center justify-end gap-3">
                {footer}
              </div>
            )}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

export interface RunaAlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  contentClassName?: string;
}

export const RunaAlertDialog: React.FC<RunaAlertDialogProps> = ({
  open,
  onOpenChange,
  children,
  maxWidthClass = 'max-w-lg',
  contentClassName = '',
}) => {
  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay
          className="fixed inset-0 z-[9998] bg-ink-primary/60 dark:bg-black/75 backdrop-blur-[4px]"
        />
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pointer-events-none">
          <AlertDialogPrimitive.Content
            from="top"
            className={`pointer-events-auto relative w-full ${maxWidthClass} bg-paper dark:bg-charcoal-surface border-[1.5px] border-ink-primary dark:border-paper/35 p-7 sm:p-8 rounded-[20px] shadow-ink-lg dark:shadow-ink-lg-dark text-ink-primary dark:text-paper focus:outline-none ${contentClassName}`}
          >
            {children}
          </AlertDialogPrimitive.Content>
        </div>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
};

export const RunaAlertDialogTitle = AlertDialogPrimitive.Title;
export const RunaAlertDialogDescription = AlertDialogPrimitive.Description;
export const RunaAlertDialogAction = AlertDialogPrimitive.Action;
export const RunaAlertDialogCancel = AlertDialogPrimitive.Cancel;
