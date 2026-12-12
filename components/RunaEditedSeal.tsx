import React from 'react';

export interface RunaEditedSealProps {
  /** Altura do ícone em pixels (padrão 26px para harmonizar com a logo Runa 48px) */
  size?: number;
  /** Cor explícita opcional (herda currentColor por padrão — funciona em Light, Dark e PDF) */
  color?: string;
  /** Timestamp ISO opcional da última edição manual */
  editedAt?: string | null;
  /** Exibe o micro-rótulo "EDITADO" abaixo/ao lado do ícone */
  showLabel?: boolean;
  className?: string;
}

/**
 * Selo autoral "Documento Editado" no mesmo traço nanquim artesanal da logo RUNA 2.0.
 * Usa exclusivamente caminhos `fill="currentColor"` para compatibilidade total com
 * Light/Dark e pré-rasterização SVG → PNG na exportação PDF A3/Mobile.
 */
export const RunaEditedSeal: React.FC<RunaEditedSealProps> = ({
  size = 26,
  color,
  editedAt,
  showLabel = true,
  className = '',
}) => {
  const formattedDate = (() => {
    if (!editedAt) return null;
    const d = new Date(editedAt);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  })();

  const tooltip = formattedDate
    ? `Documento editado manualmente em ${formattedDate}`
    : 'Documento editado manualmente após a geração';

  return (
    <span
      style={color ? { color } : undefined}
      title={tooltip}
      role="img"
      aria-label={tooltip}
      className={`inline-flex flex-col items-center justify-end gap-0.5 select-none ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        fill={color || 'currentColor'}
        style={{ height: size, width: size }}
        className="block shrink-0"
        aria-hidden="true"
      >
        <path d="M13.6 10.4c-.6-1.4-1.3-2.9-2.2-4.1-.5-.7-1.6-.2-1.2.7.7 1.4 1.4 2.8 2.1 4.1.4.8 1.7.1 1.3-.7z" />
        <path d="M19.8 8.3c.2-1.4.5-2.8.9-4.1.2-.8-1-1.3-1.4-.5-.6 1.3-1 2.8-1.2 4.3-.1.9 1.5 1.2 1.7.3z" />
        <path d="M9.4 15.8c-1.3-.6-2.7-1.1-4.1-1.3-.8-.1-1.1 1.1-.3 1.4 1.3.5 2.5 1 3.7 1.5.8.3 1.5-1.2.7-1.6z" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M34.9 7.6c1.5-1.4 3.9-1.2 5.4.3l1.6 1.6c1.5 1.5 1.7 3.9.2 5.4L21.8 35.3c-.5.5-1.2.9-1.9 1.1l-7.9 2.2c-1.1.3-2.1-.7-1.8-1.8l2.2-7.8c.2-.7.6-1.4 1.1-1.9L34.9 7.6zm2.1 2.2l-2.6 2.6 3.8 3.8 2.6-2.6c.5-.5.5-1.4-.1-2l-1.7-1.7c-.6-.6-1.5-.6-2-.1zm-4.5 4.5L16.3 30.5l3.7 3.7 16.2-16.2-3.7-3.7zm-17.8 18.2l-1.2 4.2 4.3-1.2-3.1-3z"
        />
        <path d="M29.4 19.2L19.9 28.7c-.5.5.2 1.3.8.8l9.5-9.5c.6-.5-.2-1.3-.8-.8z" />
        <path d="M8.2 41.8c5.8-1.1 12.1-1.5 18.1-1.1 4.2.3 8.4 1 12.6.4.9-.1.8-1.6-.2-1.5-4.1.5-8.1-.2-12.2-.5-6.2-.4-12.7 0-18.8 1.2-.9.2-.5 1.7.5 1.5z" />
      </svg>
      {showLabel && (
        <span className="font-mono text-[7px] font-bold uppercase tracking-[0.26em] opacity-70 leading-none whitespace-nowrap">
          EDITADO
        </span>
      )}
    </span>
  );
};

export default RunaEditedSeal;
