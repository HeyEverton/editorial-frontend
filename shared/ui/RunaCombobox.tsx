import React, { useMemo, useState, useRef, useEffect } from 'react';
import * as PopoverPrimitive from '@animate-ui/react/primitives/radix-ui/popover';
import { Highlight, HighlightItem } from '@animate-ui/react/primitives/effects/highlight';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';

export interface RunaComboboxOption {
  value: string;
  label: string;
  subtitle?: string;
  badgeColor?: string;
}

export interface RunaComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  options: RunaComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  allowClear?: boolean;
  className?: string;
  size?: 'sm' | 'md';
  'aria-label'?: string;
}

export const RunaCombobox: React.FC<RunaComboboxProps> = ({
  value,
  onValueChange,
  options,
  placeholder = 'Selecionar...',
  searchPlaceholder = 'Buscar...',
  emptyMessage = 'Nenhum resultado encontrado.',
  disabled = false,
  allowClear = false,
  className = '',
  size = 'md',
  'aria-label': ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subtitle && o.subtitle.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const id = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (val: string) => {
    onValueChange(val);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(filtered.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      handleSelect(filtered[activeIndex].value);
    }
  };

  const sizeCls = size === 'sm' ? 'h-9 px-3 text-xs rounded-[10px]' : 'h-11 px-3.5 text-sm rounded-[10px]';

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          disabled={disabled}
          className={`w-full inline-flex items-center justify-between gap-2 font-sans font-medium bg-paper-elevated dark:bg-charcoal-bg text-ink-primary dark:text-paper border-[1.5px] border-border-input dark:border-charcoal-border hover:border-ink-primary/70 dark:hover:border-paper/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/30 dark:focus-visible:ring-paper/30 transition-[border-color,background-color] duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeCls} ${className}`}
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            {selectedOption?.badgeColor && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-ink-primary/20"
                style={{ backgroundColor: selectedOption.badgeColor }}
              />
            )}
            <span className={`truncate ${selectedOption ? '' : 'text-ink-muted dark:text-paper/45'}`}>
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {allowClear && value && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Limpar seleção"
                onClick={(e) => {
                  e.stopPropagation();
                  onValueChange('');
                }}
                className="p-0.5 rounded hover:bg-paper-subtle dark:hover:bg-charcoal-hover text-ink-muted hover:text-ink-primary dark:text-paper/50 dark:hover:text-paper"
              >
                <X size={12} />
              </span>
            )}
            <ChevronsUpDown size={14} className="text-ink-muted dark:text-paper/55" />
          </span>
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          className="z-[10025] w-[var(--radix-popover-trigger-width)] min-w-[240px] rounded-[14px] border-[1.5px] border-ink-primary dark:border-paper/30 bg-paper-elevated dark:bg-charcoal-surface text-ink-primary dark:text-paper shadow-ink-md dark:shadow-ink-md-dark overflow-hidden"
        >
          <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border-subtle dark:border-charcoal-border bg-paper dark:bg-charcoal-bg/70">
            <Search size={14} className="text-ink-muted dark:text-paper/45 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs font-sans text-ink-primary dark:text-paper placeholder:text-ink-muted dark:placeholder:text-paper/40 outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-ink-muted hover:text-ink-primary dark:text-paper/45 dark:hover:text-paper"
                aria-label="Limpar busca"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5" role="listbox">
            {filtered.length === 0 ? (
              <p className="py-6 px-3 text-center text-xs text-ink-muted dark:text-paper/50 font-sans">
                {emptyMessage}
              </p>
            ) : (
              <Highlight
                hover
                controlledItems
                className="rounded-[8px] bg-paper-subtle dark:bg-charcoal-hover"
              >
                {filtered.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isActive = idx === activeIndex;
                  return (
                    <HighlightItem key={opt.value} value={opt.value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(opt.value)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`relative z-10 w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-[8px] text-left text-xs font-sans cursor-pointer transition-colors ${
                          isActive ? 'bg-paper-subtle/70 dark:bg-charcoal-hover/70' : ''
                        } ${isSelected ? 'font-semibold text-ink-primary dark:text-paper' : 'text-ink-secondary dark:text-paper/80'}`}
                      >
                        <span className="flex items-center gap-2 min-w-0 flex-1">
                          {opt.badgeColor && (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-ink-primary/20"
                              style={{ backgroundColor: opt.badgeColor }}
                            />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{opt.label}</span>
                            {opt.subtitle && (
                              <span className="block text-[10px] text-ink-muted dark:text-paper/45 font-normal truncate">
                                {opt.subtitle}
                              </span>
                            )}
                          </span>
                        </span>
                        {isSelected && <Check size={13} strokeWidth={2.4} className="shrink-0 text-ink-primary dark:text-paper" />}
                      </button>
                    </HighlightItem>
                  );
                })}
              </Highlight>
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
};
