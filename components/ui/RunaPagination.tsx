import React from 'react';
import { Root as PaginationRoot } from '@animate-ui/react/primitives/pagination';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { RunaButton } from './RunaButton';

export interface RunaPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemLabel?: string;
  className?: string;
}

function getPageItems(page: number, totalPages: number): (number | 'ellipsis-left' | 'ellipsis-right')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) items.push('ellipsis-left');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < totalPages - 1) items.push('ellipsis-right');
  items.push(totalPages);

  return items;
}

export const RunaPagination: React.FC<RunaPaginationProps> = ({
  page,
  totalPages,
  onPageChange,
  totalItems,
  itemLabel = 'itens',
  className = '',
}) => {
  if (totalPages <= 1) return null;

  const items = getPageItems(page, totalPages);

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border-subtle dark:border-charcoal-border bg-paper/60 dark:bg-charcoal-bg/50 ${className}`}
    >
      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted dark:text-paper/50">
        Página <strong className="text-ink-primary dark:text-paper">{page}</strong> de{' '}
        <strong className="text-ink-primary dark:text-paper">{totalPages}</strong>
        {typeof totalItems === 'number' && (
          <span> · {totalItems} {itemLabel}</span>
        )}
      </div>

      <PaginationRoot aria-label="Paginação" className="flex items-center gap-1.5">
        <RunaButton
          variant="secondary"
          size="xs"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label="Página anterior"
        >
          <ChevronLeft size={13} />
          <span className="hidden sm:inline">Anterior</span>
        </RunaButton>

        <ul className="flex items-center gap-1 list-none m-0 p-0">
          {items.map((item) => {
            if (typeof item !== 'number') {
              return (
                <li key={item} className="w-8 h-8 flex items-center justify-center text-ink-muted dark:text-paper/40">
                  <MoreHorizontal size={14} />
                </li>
              );
            }
            const isCurrent = item === page;
            return (
              <li key={item}>
                <button
                  type="button"
                  data-slot="pagination-link"
                  data-active={isCurrent ? 'true' : undefined}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => onPageChange(item)}
                  className={`min-w-[32px] h-8 px-2 rounded-[8px] font-mono text-xs font-semibold inline-flex items-center justify-center cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/40 ${
                    isCurrent
                      ? 'bg-ink-primary text-paper border-[1.5px] border-ink-primary shadow-ink-sm dark:bg-paper dark:text-ink-primary dark:border-paper'
                      : 'text-ink-secondary hover:bg-paper-subtle hover:text-ink-primary dark:text-paper/70 dark:hover:bg-charcoal-hover dark:hover:text-paper'
                  }`}
                >
                  {item}
                </button>
              </li>
            );
          })}
        </ul>

        <RunaButton
          variant="secondary"
          size="xs"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          aria-label="Próxima página"
        >
          <span className="hidden sm:inline">Próxima</span>
          <ChevronRight size={13} />
        </RunaButton>
      </PaginationRoot>
    </div>
  );
};
