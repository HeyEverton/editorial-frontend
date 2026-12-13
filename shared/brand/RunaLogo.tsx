import React from 'react';
import {
  RUNA_LOGO_VIEWBOX,
  RUNA_LOGO_RAYS,
  RUNA_LOGO_FILAMENT,
  RUNA_LOGO_CLOUD,
  RUNA_LOGO_WORDMARK,
} from '../../assets/brand/logoPaths';

export type RunaLogoVariant = 'stacked' | 'horizontal' | 'icon' | 'wordmark';

export interface RunaLogoProps {
  variant?: RunaLogoVariant;
  /** Altura base em pixels (escala proporcionalmente conforme a variação) */
  size?: number;
  className?: string;
  /** Cor explícita opcional (sobrescreve dark/light da UI — útil em documentos/PDF) */
  color?: string;
  /** Exibe legenda opcional abaixo na variação horizontal/stacked */
  showSubtitle?: boolean;
  subtitle?: string;
}

const IconSvg: React.FC<{ height: number; className?: string }> = ({ height, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox={RUNA_LOGO_VIEWBOX.icon}
    fill="currentColor"
    style={{ height, width: 'auto' }}
    className={`shrink-0 block ${className}`}
    aria-hidden="true"
  >
    <g>
      {RUNA_LOGO_RAYS.map((d, idx) => (
        <path key={`ray-${idx}`} d={d} />
      ))}
    </g>
    <g>
      {RUNA_LOGO_CLOUD.map((d, idx) => (
        <path key={`cloud-${idx}`} d={d} />
      ))}
    </g>
    <g>
      {RUNA_LOGO_FILAMENT.map((d, idx) => (
        <path key={`fil-${idx}`} d={d} />
      ))}
    </g>
  </svg>
);

const WordmarkSvg: React.FC<{ height: number; className?: string }> = ({ height, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox={RUNA_LOGO_VIEWBOX.wordmark}
    fill="currentColor"
    style={{ height, width: 'auto' }}
    className={`shrink-0 block ${className}`}
    aria-hidden="true"
  >
    {RUNA_LOGO_WORDMARK.map((d, idx) => (
      <path key={`wm-${idx}`} d={d} />
    ))}
  </svg>
);

/**
 * Logo oficial RUNA 2.0 ("Ateliê Papel & Nanquim")
 * Usa `fill="currentColor"` para adaptar automaticamente a #1A1817 (Light) e #F5F0E6 (Dark).
 */
export const RunaLogo: React.FC<RunaLogoProps> = ({
  variant = 'horizontal',
  size = 36,
  className = '',
  color,
  showSubtitle = false,
  subtitle = 'ATELIÊ EDITORIAL',
}) => {
  const colorStyle = color ? { color } : undefined;
  const defaultColorClass = color ? '' : 'text-ink-primary dark:text-paper';

  if (variant === 'icon') {
    return (
      <span
        style={colorStyle}
        className={`inline-flex items-center justify-center ${defaultColorClass} ${className}`}
        role="img"
        aria-label="Runa"
      >
        <IconSvg height={size} />
      </span>
    );
  }

  if (variant === 'wordmark') {
    return (
      <span
        style={colorStyle}
        className={`inline-flex flex-col items-start ${defaultColorClass} ${className}`}
        role="img"
        aria-label="Runa"
      >
        <WordmarkSvg height={size} />
        {showSubtitle && (
          <span className="font-mono text-[9px] font-medium uppercase tracking-[0.22em] text-ink-muted dark:text-paper/50 mt-1">
            {subtitle}
          </span>
        )}
      </span>
    );
  }

  if (variant === 'stacked') {
    return (
      <span
        style={colorStyle}
        className={`inline-flex flex-col items-center ${defaultColorClass} ${className}`}
        role="img"
        aria-label="Runa — Arquitetura Editorial"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={RUNA_LOGO_VIEWBOX.full}
          fill={color || 'currentColor'}
          style={{ height: size, width: 'auto' }}
          className="block"
          aria-hidden="true"
        >
          <g>
            {RUNA_LOGO_RAYS.map((d, idx) => (
              <path key={`s-ray-${idx}`} d={d} />
            ))}
            {RUNA_LOGO_CLOUD.map((d, idx) => (
              <path key={`s-cloud-${idx}`} d={d} />
            ))}
            {RUNA_LOGO_FILAMENT.map((d, idx) => (
              <path key={`s-fil-${idx}`} d={d} />
            ))}
          </g>
          <g>
            {RUNA_LOGO_WORDMARK.map((d, idx) => (
              <path key={`s-wm-${idx}`} d={d} />
            ))}
          </g>
        </svg>
        {showSubtitle && (
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-ink-muted dark:text-paper/55 mt-2">
            {subtitle}
          </span>
        )}
      </span>
    );
  }

  // variant === 'horizontal': ícone Nuvem-Lâmpada à esquerda + gap 10px + wordmark RUNA à direita
  const iconHeight = Math.round(size * 0.92);
  const wordmarkHeight = Math.round(size * 0.86);

  return (
    <span
      className={`inline-flex items-center gap-[10px] text-ink-primary dark:text-paper ${className}`}
      role="img"
      aria-label="Runa — Arquitetura Editorial"
    >
      <IconSvg height={iconHeight} />
      <span className="flex flex-col items-start justify-center">
        <WordmarkSvg height={wordmarkHeight} />
        {showSubtitle && (
          <span className="font-mono text-[8.5px] font-medium uppercase tracking-[0.22em] text-ink-muted dark:text-paper/50 mt-0.5 leading-none">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
};

export default RunaLogo;
