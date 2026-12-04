import React from 'react';

/**
 * PaperTexture — Overlay fixo (pointer-events: none) com ruído SVG feTurbulence
 * (baseFrequency="0.8", numOctaves="3", opacidade 0.04) sobre o fundo Papel Algodão #F5F0E6.
 */
export const PaperTexture: React.FC<{ className?: string; fixed?: boolean }> = ({
  className = '',
  fixed = true,
}) => (
  <svg
    aria-hidden="true"
    className={`${fixed ? 'fixed' : 'absolute'} inset-0 w-full h-full pointer-events-none z-[1] opacity-[0.04] dark:opacity-[0.03] ${className}`}
  >
    <filter id="runa-paper-grain">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.8"
        numOctaves="3"
        stitchTiles="stitch"
      />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#runa-paper-grain)" />
  </svg>
);

/**
 * SketchDotGrid — Pontos de 1.5px espaçados em 24px x 24px na cor #1A1817 (7% opacidade)
 * para o estúdio, canvas editorial e seções de ateliê.
 */
export const SketchDotGrid: React.FC<{ className?: string; opacity?: number }> = ({
  className = '',
  opacity = 0.07,
}) => (
  <div
    aria-hidden="true"
    className={`absolute inset-0 pointer-events-none text-ink-primary dark:text-paper ${className}`}
    style={{
      backgroundImage: 'radial-gradient(circle, currentColor 0.75px, transparent 0.75px)',
      backgroundSize: '24px 24px',
      opacity,
    }}
  />
);

export default PaperTexture;
