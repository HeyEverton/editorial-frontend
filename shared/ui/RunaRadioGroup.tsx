import React from 'react';
import * as RadioGroupPrimitive from '@animate-ui/react/primitives/radix-ui/radio-group';

export interface RunaRadioOption {
  value: string;
  label: string;
  description?: string;
}

export interface RunaRadioGroupProps {
  value: string;
  onValueChange: (value: string) => void;
  options: RunaRadioOption[];
  columns?: 1 | 2 | 3;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

export const RunaRadioGroup: React.FC<RunaRadioGroupProps> = ({
  value,
  onValueChange,
  options,
  columns = 2,
  disabled = false,
  className = '',
  'aria-label': ariaLabel,
}) => {
  const gridCls =
    columns === 3
      ? 'grid-cols-2 sm:grid-cols-3'
      : columns === 1
      ? 'grid-cols-1'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`grid gap-2 ${gridCls} ${className}`}
    >
      {options.map((opt) => {
        const isChecked = value === opt.value;
        return (
          <RadioGroupPrimitive.Item
            key={opt.value}
            value={opt.value}
            className={`group flex items-start gap-2.5 p-3 rounded-[10px] border-[1.5px] text-left cursor-pointer transition-[border-color,background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/30 disabled:opacity-45 disabled:cursor-not-allowed ${
              isChecked
                ? 'border-ink-primary dark:border-paper bg-paper dark:bg-charcoal-hover shadow-ink-sm dark:shadow-ink-sm-dark'
                : 'border-border-subtle dark:border-charcoal-border bg-paper-elevated dark:bg-charcoal-bg hover:border-ink-primary/60 dark:hover:border-paper/50'
            }`}
          >
            <span
              className={`mt-0.5 w-4 h-4 rounded-full border-[1.5px] shrink-0 flex items-center justify-center transition-colors ${
                isChecked
                  ? 'border-ink-primary dark:border-paper'
                  : 'border-border-input dark:border-charcoal-border'
              }`}
            >
              <RadioGroupPrimitive.Indicator className="w-2 h-2 rounded-full bg-ink-primary dark:bg-paper block" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-sans text-xs font-semibold text-ink-primary dark:text-paper leading-snug">
                {opt.label}
              </span>
              {opt.description && (
                <span className="block font-sans text-[10px] text-ink-secondary dark:text-paper/60 leading-snug mt-0.5">
                  {opt.description}
                </span>
              )}
            </span>
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
};
