import React from 'react';
import {
  RUNA_LOGO_VIEWBOX,
  RUNA_LOGO_RAYS,
  RUNA_LOGO_FILAMENT,
  RUNA_LOGO_CLOUD,
} from '../assets/brand/logoPaths';
import RotatingText from './RotatingText';

interface IdeaSparkLoaderProps {
  messages?: string[];
  subtitle?: string;
  statusMessage?: string | null;
  progressPercent?: number | null;
  size?: number;
  compact?: boolean;
  className?: string;
}

const DEFAULT_MESSAGES = [
  'ESBOÇANDO ROTEIRO...',
  'ARQUITETANDO ESTRATÉGIA...',
  'POLINDO ARTE...',
  'FINALIZANDO POST...',
];

/**
 * Loader oficial RUNA 2.0 ("Ateliê Papel & Nanquim"):
 * Ícone Nuvem-Lâmpada extraído de useruna-logo.svg com raios de faísca animados
 * em sequência rítmica (1.2s loop infinito com stagger) + filamento pulsando suavemente.
 */
export const IdeaSparkLoader: React.FC<IdeaSparkLoaderProps> = ({
  messages = DEFAULT_MESSAGES,
  subtitle = 'Sintetizando inteligência editorial em nanquim e papel...',
  statusMessage = null,
  progressPercent = null,
  size = 84,
  compact = false,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'gap-3' : 'gap-6'} ${className}`}>
      <div className="relative flex items-center justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={RUNA_LOGO_VIEWBOX.icon}
          fill="currentColor"
          style={{ height: size, width: 'auto' }}
          className="text-ink-primary dark:text-paper block overflow-visible"
          role="status"
          aria-label="Gerando conteúdo editorial"
        >
          {/* Raios de faísca superiores animados em sequência rítmica (1.2s loop + stagger) */}
          <g>
            {RUNA_LOGO_RAYS.map((d, idx) => (
              <path
                key={`spark-ray-${idx}`}
                d={d}
                className="idea-spark-ray"
                style={{
                  animationDelay: `${(idx % 4) * 0.16}s`,
                  transformOrigin: '605px 85px',
                }}
              />
            ))}
          </g>

          {/* Corpo da Nuvem-Lâmpada */}
          <g>
            {RUNA_LOGO_CLOUD.map((d, idx) => (
              <path key={`spark-cloud-${idx}`} d={d} />
            ))}
          </g>

          {/* Filamento interno pulsando suavemente */}
          <g className="idea-spark-filament" style={{ transformOrigin: '568px 165px' }}>
            {RUNA_LOGO_FILAMENT.map((d, idx) => (
              <path key={`spark-fil-${idx}`} d={d} />
            ))}
          </g>
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col items-center gap-3 max-w-lg">
          <p className="font-mono text-[10px] font-medium tracking-[0.28em] text-ink-muted dark:text-paper/45 uppercase">
            RUNA LABS · ATELIÊ EDITORIAL
          </p>

          {statusMessage ? (
            <div className="px-4 py-2 bg-ink-primary dark:bg-paper text-paper dark:text-ink-primary font-mono text-xs sm:text-sm uppercase tracking-[0.18em] font-semibold rounded-[10px] border-[1.5px] border-ink-primary dark:border-paper shadow-ink-sm text-center">
              {statusMessage}
            </div>
          ) : (
            <RotatingText
              texts={messages}
              mainClassName="px-4 py-2 bg-ink-primary dark:bg-paper text-paper dark:text-ink-primary font-mono text-xs sm:text-sm uppercase tracking-[0.18em] font-semibold rounded-[10px] border-[1.5px] border-ink-primary dark:border-paper shadow-ink-sm justify-center"
              staggerFrom="last"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '-120%' }}
              staggerDuration={0.02}
              splitLevelClassName="overflow-hidden pb-0.5"
              transition={{ type: 'spring', damping: 28, stiffness: 360 }}
              rotationInterval={2200}
              splitBy="characters"
              auto
              loop
            />
          )}

          {typeof progressPercent === 'number' && progressPercent > 0 && (
            <div className="w-60 sm:w-72 space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-ink-primary/15 dark:bg-paper/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-ink-primary dark:bg-paper transition-all duration-500 ease-out"
                  style={{ width: `${Math.min(100, Math.max(5, progressPercent))}%` }}
                />
              </div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-ink-muted dark:text-paper/45 uppercase">
                {Math.min(100, Math.round(progressPercent))}% CONCLUÍDO
              </p>
            </div>
          )}

          {subtitle && (
            <p className="text-xs text-ink-secondary dark:text-paper/60 font-normal leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default IdeaSparkLoader;
