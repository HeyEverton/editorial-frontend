import React from 'react';
import * as SliderPrimitive from '@animate-ui/react/primitives/radix-ui/slider';

export interface RunaSliderProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
  darkSurface?: boolean;
  'aria-label'?: string;
}

export const RunaSlider: React.FC<RunaSliderProps> = ({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  className = '',
  darkSurface = false,
  'aria-label': ariaLabel,
}) => {
  return (
    <SliderPrimitive.Root
      value={[value]}
      onValueChange={(vals) => {
        if (typeof vals[0] === 'number') onValueChange(vals[0]);
      }}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`relative flex w-full touch-none select-none items-center py-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
    >
      <SliderPrimitive.Track
        className={`relative h-1.5 w-full grow overflow-hidden rounded-full ${
          darkSurface
            ? 'bg-[#332E2B]'
            : 'bg-paper-subtle dark:bg-charcoal-border'
        }`}
      >
        <SliderPrimitive.Range
          className={`absolute h-full rounded-full ${
            darkSurface
              ? 'bg-[#F5F0E6]'
              : 'bg-ink-primary dark:bg-paper'
          }`}
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        className={`block h-4 w-4 rounded-full border-[1.5px] cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 ${
          darkSurface
            ? 'bg-[#F5F0E6] border-[#161413] shadow-[0_1px_4px_rgba(0,0,0,0.4)] focus-visible:ring-[#F5F0E6]/40'
            : 'bg-paper-elevated dark:bg-paper border-ink-primary dark:border-charcoal-bg shadow-ink-sm dark:shadow-ink-sm-dark focus-visible:ring-ink-primary/40 dark:focus-visible:ring-paper/40'
        }`}
      />
    </SliderPrimitive.Root>
  );
};
