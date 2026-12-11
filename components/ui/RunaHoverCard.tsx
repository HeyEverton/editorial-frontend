import React from 'react';
import * as HoverCardPrimitive from '@animate-ui/react/primitives/radix-ui/hover-card';
import { Info } from 'lucide-react';

export interface RunaSectionHoverCardProps {
  eyebrow: string;
  title: string;
  description: string;
  tip?: string;
  children: React.ReactNode;
  disabled?: boolean;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
}

export const RunaSectionHoverCard: React.FC<RunaSectionHoverCardProps> = ({
  eyebrow,
  title,
  description,
  tip = 'Clique para editar no painel ou use o botão direito para melhorar com IA.',
  children,
  disabled = false,
  side = 'top',
  align = 'start',
}) => {
  if (disabled) {
    return <>{children}</>;
  }

  return (
    <HoverCardPrimitive.Root openDelay={260} closeDelay={110}>
      <HoverCardPrimitive.Trigger asChild>{children}</HoverCardPrimitive.Trigger>
      <HoverCardPrimitive.Portal>
        <HoverCardPrimitive.Content
          side={side}
          align={align}
          sideOffset={8}
          className="z-[10035] w-72 rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper/30 bg-paper-elevated dark:bg-charcoal-surface p-4 text-ink-primary dark:text-paper shadow-ink-md dark:shadow-ink-md-dark font-sans"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-paper/50">
              <Info size={11} className="shrink-0" />
              <span>{eyebrow}</span>
            </div>
            <p className="font-display text-base font-bold text-ink-primary dark:text-paper leading-snug">
              {title}
            </p>
            <p className="text-xs text-ink-secondary dark:text-paper/70 leading-relaxed">
              {description}
            </p>
            {tip && (
              <p className="pt-2 border-t border-border-subtle dark:border-charcoal-border font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted dark:text-paper/50 leading-relaxed">
                {tip}
              </p>
            )}
          </div>
        </HoverCardPrimitive.Content>
      </HoverCardPrimitive.Portal>
    </HoverCardPrimitive.Root>
  );
};
