import React from 'react';
import * as ContextMenuPrimitive from '@animate-ui/react/primitives/radix-ui/context-menu';
import { ChevronRight } from 'lucide-react';

export const RunaContextMenu = ContextMenuPrimitive.Root;
export const RunaContextMenuTrigger = ContextMenuPrimitive.Trigger;
export const RunaContextMenuSub = ContextMenuPrimitive.Sub;

export const RunaContextMenuContent: React.FC<ContextMenuPrimitive.ContextMenuContentProps> = ({
  className = '',
  collisionPadding = 12,
  ...props
}) => (
  <ContextMenuPrimitive.Portal>
    <ContextMenuPrimitive.Content
      collisionPadding={collisionPadding}
      className={`z-[10040] min-w-[210px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] overflow-y-auto overflow-x-hidden rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper/30 bg-paper-elevated dark:bg-charcoal-surface p-1.5 text-ink-primary dark:text-paper shadow-ink-md dark:shadow-ink-md-dark font-sans ${className}`}
      {...props}
    />
  </ContextMenuPrimitive.Portal>
);

export const RunaContextMenuSubContent: React.FC<ContextMenuPrimitive.ContextMenuSubContentProps> = ({
  className = '',
  collisionPadding = 12,
  ...props
}) => (
  <ContextMenuPrimitive.Portal>
    <ContextMenuPrimitive.SubContent
      collisionPadding={collisionPadding}
      className={`z-[10045] min-w-[200px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] overflow-y-auto overflow-x-hidden rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper/30 bg-paper-elevated dark:bg-charcoal-surface p-1.5 text-ink-primary dark:text-paper shadow-ink-md dark:shadow-ink-md-dark font-sans ${className}`}
      {...props}
    />
  </ContextMenuPrimitive.Portal>
);

export const RunaContextMenuSubTrigger: React.FC<ContextMenuPrimitive.ContextMenuSubTriggerProps> = ({
  className = '',
  children,
  ...props
}) => (
  <ContextMenuPrimitive.SubTrigger
    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[9px] text-xs font-medium text-ink-primary dark:text-paper outline-none select-none cursor-pointer data-[highlighted]:bg-paper-subtle dark:data-[highlighted]:bg-charcoal-hover data-[state=open]:bg-paper-subtle dark:data-[state=open]:bg-charcoal-hover transition-colors ${className}`}
    {...props}
  >
    <span className="inline-flex items-center gap-2 min-w-0">{children}</span>
    <ChevronRight size={13} className="shrink-0 opacity-60" />
  </ContextMenuPrimitive.SubTrigger>
);

export const RunaContextMenuItem: React.FC<
  ContextMenuPrimitive.ContextMenuItemProps & { tone?: 'default' | 'danger' | 'accent' }
> = ({ className = '', tone = 'default', ...props }) => {
  const toneCls =
    tone === 'danger'
      ? 'text-semantic-danger data-[highlighted]:bg-semantic-danger-bg dark:data-[highlighted]:bg-semantic-danger/20'
      : tone === 'accent'
      ? 'font-semibold text-ink-primary dark:text-paper data-[highlighted]:bg-paper-subtle dark:data-[highlighted]:bg-charcoal-hover'
      : 'text-ink-primary dark:text-paper data-[highlighted]:bg-paper-subtle dark:data-[highlighted]:bg-charcoal-hover';

  return (
    <ContextMenuPrimitive.Item
      className={`flex items-center gap-2.5 px-3 py-2 rounded-[9px] text-xs font-medium outline-none select-none cursor-pointer data-[disabled]:opacity-40 data-[disabled]:pointer-events-none transition-colors ${toneCls} ${className}`}
      {...props}
    />
  );
};

export const RunaContextMenuLabel: React.FC<ContextMenuPrimitive.ContextMenuLabelProps> = ({
  className = '',
  ...props
}) => (
  <ContextMenuPrimitive.Label
    className={`px-3 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-muted dark:text-paper/45 ${className}`}
    {...props}
  />
);

export const RunaContextMenuSeparator: React.FC<ContextMenuPrimitive.ContextMenuSeparatorProps> = ({
  className = '',
  ...props
}) => (
  <ContextMenuPrimitive.Separator
    className={`my-1.5 h-px bg-border-subtle dark:bg-charcoal-border ${className}`}
    {...props}
  />
);
