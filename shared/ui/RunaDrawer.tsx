import React from 'react';
import {
  Root as DrawerRoot,
  Portal as DrawerPortal,
  Overlay as DrawerOverlay,
  Content as DrawerContent,
  Handle as DrawerHandle,
} from '@animate-ui/react/primitives/radix-ui/drawer';
import { X } from 'lucide-react';
import { RunaIconButton } from './RunaButton';

export interface RunaDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eyebrow?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  direction?: 'right' | 'bottom';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const RunaDrawer: React.FC<RunaDrawerProps> = ({
  open,
  onOpenChange,
  eyebrow,
  title,
  description,
  direction = 'right',
  children,
  footer,
}) => {
  const isRight = direction === 'right';

  return (
    <DrawerRoot open={open} onOpenChange={onOpenChange} direction={direction}>
      <DrawerPortal>
        <DrawerOverlay className="fixed inset-0 z-[9980] bg-ink-primary/45 dark:bg-black/65 backdrop-blur-[3px]" />
        <DrawerContent
          className={`fixed z-[9985] flex flex-col bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper border-ink-primary dark:border-paper/30 shadow-ink-lg dark:shadow-ink-lg-dark focus:outline-none ${
            isRight
              ? 'inset-y-0 right-0 w-full max-w-[460px] border-l-[1.5px] rounded-l-[20px]'
              : 'inset-x-0 bottom-0 max-h-[88dvh] border-t-[1.5px] rounded-t-[20px]'
          }`}
        >
          {!isRight && (
            <div className="pt-3 pb-1 flex justify-center">
              <DrawerHandle className="w-12 h-1.5 rounded-full bg-border-input dark:bg-charcoal-border" />
            </div>
          )}

          <div className="shrink-0 flex items-start justify-between gap-4 px-6 py-5 border-b-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg/70">
            <div className="min-w-0 flex-1 space-y-1">
              {eyebrow && (
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-paper/50 block">
                  {eyebrow}
                </span>
              )}
              {title && (
                <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-primary dark:text-paper leading-snug">
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-xs text-ink-secondary dark:text-paper/65 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
            <RunaIconButton
              variant="subtle"
              size="sm"
              onClick={() => onOpenChange(false)}
              aria-label="Fechar painel"
            >
              <X size={16} strokeWidth={1.8} />
            </RunaIconButton>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">{children}</div>

          {footer && (
            <div className="shrink-0 px-6 py-4 border-t-[1.5px] border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg/80 flex items-center justify-end gap-3">
              {footer}
            </div>
          )}
        </DrawerContent>
      </DrawerPortal>
    </DrawerRoot>
  );
};
