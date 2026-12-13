import React from 'react';
import {
  Cursor,
  CursorContainer,
  CursorFollow,
  CursorProvider,
} from '@animate-ui/react/primitives/cursor';

export interface RunaCanvasCursorProps {
  activeLabel?: string;
  activeSublabel?: string;
  enabled?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Custom editorial cursor + floating section pill for the interactive document canvas.
 * Automatically bypassed when `enabled={false}` (e.g. during PDF export or on touch devices).
 */
export const RunaCanvasCursor: React.FC<RunaCanvasCursorProps> = ({
  activeLabel = 'Estúdio Runa',
  activeSublabel = 'Clique para editar · Botão direito para IA',
  enabled = true,
  children,
  className = '',
}) => {
  if (!enabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <CursorProvider>
      <CursorContainer className={`relative ${className}`}>
        {children}

        <Cursor className="pointer-events-none z-[9500] hidden md:block">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_2px_4px_rgba(26,24,23,0.35)]"
          >
            <path
              d="M4.5 3.5L19.5 11.2L12.6 13.4L10.1 20.2L4.5 3.5Z"
              fill="#1A1817"
              stroke="#FAF7F2"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </svg>
        </Cursor>

        <CursorFollow
          side="bottom"
          sideOffset={14}
          align="start"
          alignOffset={12}
          className="pointer-events-none z-[9500] hidden md:block"
        >
          <div className="px-3 py-1.5 rounded-[10px] bg-ink-primary/95 text-paper border border-paper/20 shadow-ink-sm backdrop-blur-sm max-w-[260px]">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em] leading-tight whitespace-nowrap truncate">
              {activeLabel}
            </span>
            {activeSublabel && (
              <span className="block font-sans text-[10px] text-paper/75 leading-tight mt-0.5 whitespace-nowrap truncate">
                {activeSublabel}
              </span>
            )}
          </div>
        </CursorFollow>
      </CursorContainer>
    </CursorProvider>
  );
};
