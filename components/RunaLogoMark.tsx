import React from 'react';

interface RunaLogoMarkProps {
  size?: number;
  className?: string;
  invert?: boolean;
}

/**
 * Símbolo Oficial RUNA — Quadrado Concêntrico Arquitetônico (□■)
 * Proporção exata: moldura externa reta 0px + núcleo central sólido (~38.5%).
 */
export const RunaLogoMark: React.FC<RunaLogoMarkProps> = ({
  size = 24,
  className = '',
  invert = false,
}) => {
  const innerSize = Math.max(6, Math.round(size * 0.385));

  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`shrink-0 flex items-center justify-center border-[1.5px] ${
        invert
          ? 'border-white'
          : 'border-black dark:border-white'
      } ${className}`}
    >
      <div
        style={{ width: innerSize, height: innerSize }}
        className={invert ? 'bg-white' : 'bg-black dark:bg-white'}
      />
    </div>
  );
};

export default RunaLogoMark;
