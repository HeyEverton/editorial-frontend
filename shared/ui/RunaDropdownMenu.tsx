import React from 'react';
import * as DropdownMenuPrimitive from '@animate-ui/react/primitives/radix-ui/dropdown-menu';
import { ChevronRight } from 'lucide-react';

export const RunaDropdownMenu = DropdownMenuPrimitive.Root;
export const RunaDropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const RunaDropdownMenuSub = DropdownMenuPrimitive.Sub;

export const RunaDropdownMenuContent: React.FC<DropdownMenuPrimitive.DropdownMenuContentProps> = ({
  className = '',
  sideOffset = 6,
  collisionPadding = 12,
  ...props
}) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={`z-[10040] min-w-[210px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] overflow-y-auto overflow-x-hidden rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper/30 bg-paper-elevated dark:bg-charcoal-surface p-1.5 text-ink-primary dark:text-paper shadow-ink-md dark:shadow-ink-md-dark font-sans ${className}`}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
);

export const RunaDropdownMenuSubContent: React.FC<DropdownMenuPrimitive.DropdownMenuSubContentProps> = ({
  className = '',
  collisionPadding = 12,
  ...props
}) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.SubContent
      collisionPadding={collisionPadding}
      className={`z-[10045] min-w-[200px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-24px)] overflow-y-auto overflow-x-hidden rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper/30 bg-paper-elevated dark:bg-charcoal-surface p-1.5 text-ink-primary dark:text-paper shadow-ink-md dark:shadow-ink-md-dark font-sans ${className}`}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
);

export const RunaDropdownMenuSubTrigger: React.FC<DropdownMenuPrimitive.DropdownMenuSubTriggerProps> = ({
  className = '',
  children,
  ...props
}) => (
  <DropdownMenuPrimitive.SubTrigger
    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[9px] text-xs font-medium text-ink-primary dark:text-paper outline-none select-none cursor-pointer data-[highlighted]:bg-paper-subtle dark:data-[highlighted]:bg-charcoal-hover data-[state=open]:bg-paper-subtle dark:data-[state=open]:bg-charcoal-hover transition-colors ${className}`}
    {...props}
  >
    <span className="inline-flex items-center gap-2 min-w-0">{children}</span>
    <ChevronRight size={13} className="shrink-0 opacity-60" />
  </DropdownMenuPrimitive.SubTrigger>
);

export const RunaDropdownMenuItem: React.FC<
  DropdownMenuPrimitive.DropdownMenuItemProps & { tone?: 'default' | 'danger' }
> = ({ className = '', tone = 'default', ...props }) => {
  const toneCls =
    tone === 'danger'
      ? 'text-semantic-danger data-[highlighted]:bg-semantic-danger-bg dark:data-[highlighted]:bg-semantic-danger/20'
      : 'text-ink-primary dark:text-paper data-[highlighted]:bg-paper-subtle dark:data-[highlighted]:bg-charcoal-hover';

  return (
    <DropdownMenuPrimitive.Item
      className={`flex items-center gap-2.5 px-3 py-2 rounded-[9px] text-xs font-medium outline-none select-none cursor-pointer data-[disabled]:opacity-40 data-[disabled]:pointer-events-none transition-colors ${toneCls} ${className}`}
      {...props}
    />
  );
};

export const RunaDropdownMenuLabel: React.FC<DropdownMenuPrimitive.DropdownMenuLabelProps> = ({
  className = '',
  ...props
}) => (
  <DropdownMenuPrimitive.Label
    className={`px-3 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-muted dark:text-paper/45 ${className}`}
    {...props}
  />
);

export const RunaDropdownMenuSeparator: React.FC<DropdownMenuPrimitive.DropdownMenuSeparatorProps> = ({
  className = '',
  ...props
}) => (
  <DropdownMenuPrimitive.Separator
    className={`my-1.5 h-px bg-border-subtle dark:bg-charcoal-border ${className}`}
    {...props}
  />
);
