import React from 'react';
import {
  AvatarGroup,
  AvatarGroupTooltip,
  AvatarGroupTooltipArrow,
} from '@animate-ui/react/primitives/avatar-group';

export interface RunaAvatarItem {
  id: string;
  name: string;
  subtitle?: string;
  imageUrl?: string | null;
  color?: string;
  onClick?: () => void;
}

export interface RunaAvatarGroupProps {
  items: RunaAvatarItem[];
  maxVisible?: number;
  size?: 'sm' | 'md';
  className?: string;
}

function getInitials(name: string): string {
  const parts = (name || '?').trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || '?').slice(0, 2).toUpperCase();
}

export const RunaAvatarGroup: React.FC<RunaAvatarGroupProps> = ({
  items,
  maxVisible = 5,
  size = 'md',
  className = '',
}) => {
  if (!items || items.length === 0) return null;

  const visible = items.slice(0, maxVisible);
  const overflow = items.length - visible.length;
  const dim = size === 'sm' ? 'w-8 h-8 text-[10px]' : 'w-10 h-10 text-xs';

  return (
    <div className={`inline-flex items-center ${className}`}>
      <AvatarGroup
        invertOverlap
        translate="-24%"
        side="top"
        sideOffset={8}
        className="flex items-center -space-x-2.5"
      >
        {visible.map((item) => (
          <div
            key={item.id}
            onClick={item.onClick}
            role={item.onClick ? 'button' : undefined}
            tabIndex={item.onClick ? 0 : undefined}
            onKeyDown={
              item.onClick
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      item.onClick?.();
                    }
                  }
                : undefined
            }
            className={`${dim} relative rounded-full border-2 border-paper dark:border-charcoal-bg overflow-hidden flex items-center justify-center font-mono font-bold tracking-wider select-none shadow-sm ${
              item.onClick ? 'cursor-pointer' : ''
            }`}
            style={{
              backgroundColor: item.color || '#1A1817',
              color: '#F5F0E6',
            }}
          >
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-full h-full object-cover bg-paper-elevated"
              />
            ) : (
              <span>{getInitials(item.name)}</span>
            )}
            <AvatarGroupTooltip className="z-[10030] rounded-[10px] border border-ink-primary/20 dark:border-paper/20 bg-ink-primary dark:bg-paper text-paper dark:text-ink-primary px-3 py-1.5 shadow-ink-sm text-left">
              <p className="font-sans text-[11px] font-semibold leading-tight whitespace-nowrap">
                {item.name}
              </p>
              {item.subtitle && (
                <p className="font-mono text-[9px] opacity-70 uppercase tracking-wider whitespace-nowrap mt-0.5">
                  {item.subtitle}
                </p>
              )}
              <AvatarGroupTooltipArrow className="fill-ink-primary dark:fill-paper" />
            </AvatarGroupTooltip>
          </div>
        ))}
      </AvatarGroup>

      {overflow > 0 && (
        <span
          className={`${dim} -ml-2 relative z-0 rounded-full border-2 border-paper dark:border-charcoal-bg bg-paper-subtle dark:bg-charcoal-hover text-ink-secondary dark:text-paper/80 font-mono font-bold inline-flex items-center justify-center`}
          title={`+${overflow} clientes`}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
};
