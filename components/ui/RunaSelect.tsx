import React from 'react';
import * as SelectPrimitive from '@animate-ui/react/primitives/radix-ui/select';
import { Check, ChevronDown } from 'lucide-react';

export interface RunaSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RunaSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: RunaSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  size?: 'xs' | 'sm' | 'md';
  id?: string;
  'aria-label'?: string;
}

const EMPTY_SENTINEL = '__RUNA_EMPTY__';

const triggerSizeClasses: Record<NonNullable<RunaSelectProps['size']>, string> = {
  xs: 'h-8 px-2.5 text-[11px] rounded-[8px]',
  sm: 'h-9 px-3 text-xs rounded-[10px]',
  md: 'h-11 px-3.5 text-sm rounded-[10px]',
};

export const RunaSelect: React.FC<RunaSelectProps> = ({
  value,
  onValueChange,
  options,
  placeholder = 'Selecione...',
  disabled = false,
  className = '',
  contentClassName = '',
  size = 'md',
  id,
  'aria-label': ariaLabel,
}) => {
  const internalValue = value === '' ? EMPTY_SENTINEL : value;

  const handleValueChange = (next: string) => {
    onValueChange(next === EMPTY_SENTINEL ? '' : next);
  };

  return (
    <SelectPrimitive.Root
      value={internalValue}
      onValueChange={handleValueChange}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        className={`w-full inline-flex items-center justify-between gap-2 font-sans font-medium bg-paper-elevated dark:bg-charcoal-bg text-ink-primary dark:text-paper border-[1.5px] border-border-input dark:border-charcoal-border hover:border-ink-primary/70 dark:hover:border-paper/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/30 dark:focus-visible:ring-paper/30 transition-[border-color,background-color,color] duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${triggerSizeClasses[size]} ${className}`}
      >
        <span className="truncate text-left">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon className="shrink-0 text-ink-muted dark:text-paper/55">
          <ChevronDown size={14} strokeWidth={2} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className={`z-[10020] min-w-[var(--radix-select-trigger-width)] max-h-72 overflow-hidden rounded-[12px] border-[1.5px] border-ink-primary dark:border-paper/30 bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper shadow-ink-md dark:shadow-ink-md-dark ${contentClassName}`}
        >
          <SelectPrimitive.Viewport className="p-1.5 max-h-68 overflow-y-auto">
            {options.map((opt) => {
              const itemVal = opt.value === '' ? EMPTY_SENTINEL : opt.value;
              return (
                <SelectPrimitive.Item
                  key={itemVal}
                  value={itemVal}
                  disabled={opt.disabled}
                  className="relative flex items-center justify-between gap-3 w-full px-3 py-2 rounded-[8px] text-xs font-sans font-medium text-ink-primary dark:text-paper outline-none select-none cursor-pointer data-[highlighted]:bg-paper-subtle dark:data-[highlighted]:bg-charcoal-hover data-[state=checked]:font-semibold data-[disabled]:opacity-40 data-[disabled]:pointer-events-none transition-colors duration-100"
                >
                  <div className="min-w-0 flex-1">
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                    {opt.description && (
                      <span className="block text-[10px] text-ink-muted dark:text-paper/50 font-normal truncate mt-0.5">
                        {opt.description}
                      </span>
                    )}
                  </div>
                  <SelectPrimitive.ItemIndicator className="shrink-0 text-ink-primary dark:text-paper">
                    <Check size={13} strokeWidth={2.4} />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              );
            })}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
};
