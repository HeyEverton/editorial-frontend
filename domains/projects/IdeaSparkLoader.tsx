import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  RUNA_LOGO_VIEWBOX,
  RUNA_LOGO_RAYS,
  RUNA_LOGO_FILAMENT,
  RUNA_LOGO_CLOUD,
} from '../../assets/brand/logoPaths';
import { RunaMorphingText, RunaSlidingNumber } from '../../shared/ui/RunaAnimatedText';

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
  'CALIBRANDO DNA DE VOZ...',
  'AFINANDO GANCHOS DE 3 SEGUNDOS...',
  'LAPIDANDO LEGENDAS PERSUASIVAS...',
  'ORQUESTRANDO SEQUÊNCIA DE STORIES...',
  'POLINDO DIREÇÃO DE ARTE...',
  'REVISANDO HIERARQUIA EDITORIAL...',
];

const MICRO_STATUS_PHRASES = [
  'CALIBRANDO DNA DE VOZ DA MARCA...',
  'AFINANDO GANCHOS DE 3 SEGUNDOS...',
  'ESTRUTURANDO RETENÇÃO VISUAL...',
  'LAPIDANDO LEGENDAS PERSUASIVAS...',
  'ORQUESTRANDO SEQUÊNCIA DE STORIES...',
  'EQUILIBRANDO AUTORIDADE E CONVERSÃO...',
  'REVISANDO RITMO E HIERARQUIA EDITORIAL...',
  'POLINDO DIREÇÃO DE ARTE...',
];

const EDITORIAL_SUBTITLES = [
  'Sintetizando inteligência editorial em nanquim e papel...',
  'Eliminando clichês e calibrando cadência de leitura...',
  'Estruturando pautas prontas para apresentação ao cliente...',
  'Equilibrando retenção, autoridade e conversão em cada peça...',
  'Refinando a estética e o tom de voz para o seu posicionamento...',
];

/**
 * Loader oficial RUNA 2.0 ("Ateliê Papel & Nanquim"):
 * Ícone Nuvem-Lâmpada com raios de faísca animados + MorphingText dinâmico +
 * barra de progresso orgânica com SlidingNumber e brilho shimmer contínuo.
 */
export const IdeaSparkLoader: React.FC<IdeaSparkLoaderProps> = ({
  messages = DEFAULT_MESSAGES,
  subtitle,
  statusMessage = null,
  progressPercent = null,
  size = 84,
  compact = false,
  className = '',
}) => {
  const [displayPercent, setDisplayPercent] = useState<number>(
    typeof progressPercent === 'number' && progressPercent > 0 ? progressPercent : 8
  );
  const [phraseTick, setPhraseTick] = useState(0);
  const [subtitleIndex, setSubtitleIndex] = useState(0);

  // Sincroniza saltos reais vindos do SSE
  useEffect(() => {
    if (typeof progressPercent !== 'number') return;
    setDisplayPercent((prev) => Math.max(prev, Math.min(99, progressPercent)));
    // Quando chega marco real do SSE, volta imediatamente a mostrar a frase real
    setPhraseTick(0);
  }, [progressPercent, statusMessage]);

  // Micro-avanço suave contínuo para a barra nunca parecer congelada entre eventos SSE
  useEffect(() => {
    if (typeof progressPercent !== 'number' || progressPercent <= 0) return;
    const interval = window.setInterval(() => {
      setDisplayPercent((prev) => {
        const softCeiling = Math.min(96, Math.max(prev, progressPercent + 14));
        if (prev >= softCeiling) return prev;
        const step = prev < 45 ? 1.4 : prev < 75 ? 0.9 : 0.45;
        return Math.min(softCeiling, Math.round((prev + step) * 10) / 10);
      });
    }, 360);
    return () => window.clearInterval(interval);
  }, [progressPercent]);

  // Rotação contínua de frases para manter o texto sempre dinâmico
  useEffect(() => {
    if (compact) return;
    const id = window.setInterval(() => {
      setPhraseTick((t) => t + 1);
    }, 2000);
    return () => window.clearInterval(id);
  }, [compact]);

  // Rotação suave dos subtítulos de bastidor
  useEffect(() => {
    if (compact || subtitle) return;
    const id = window.setInterval(() => {
      setSubtitleIndex((i) => (i + 1) % EDITORIAL_SUBTITLES.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, [compact, subtitle]);

  const activeHeadline = useMemo(() => {
    const fallbackPool = messages.length > 0 ? messages : DEFAULT_MESSAGES;
    if (!statusMessage) {
      return fallbackPool[phraseTick % fallbackPool.length];
    }
    // Mostra o status real do SSE primeiro e alterna com micro-frases vivas enquanto espera o próximo marco
    if (phraseTick === 0 || phraseTick % 2 === 0) {
      return statusMessage;
    }
    return MICRO_STATUS_PHRASES[Math.floor(phraseTick / 2) % MICRO_STATUS_PHRASES.length];
  }, [messages, phraseTick, statusMessage]);

  const activeSubtitle = subtitle || EDITORIAL_SUBTITLES[subtitleIndex];
  const roundedPercent = Math.min(100, Math.max(5, Math.round(displayPercent)));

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
          {/* Raios de faísca superiores animados em sequência rítmica */}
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
        <div className="flex flex-col items-center gap-3.5 max-w-lg w-full">
          <p className="font-mono text-[10px] font-medium tracking-[0.28em] text-ink-muted dark:text-paper/45 uppercase">
            RUNA LABS · ATELIÊ EDITORIAL
          </p>

          {/* Placa principal com MorphingText (transformação letra a letra) */}
          <div className="px-4 py-2.5 min-h-[42px] flex items-center justify-center bg-ink-primary dark:bg-paper text-paper dark:text-ink-primary font-mono text-xs sm:text-sm uppercase tracking-[0.16em] font-semibold rounded-[10px] border-[1.5px] border-ink-primary dark:border-paper shadow-ink-sm text-center overflow-hidden">
            <RunaMorphingText text={activeHeadline} />
          </div>

          {typeof progressPercent === 'number' && progressPercent > 0 && (
            <div className="w-64 sm:w-80 space-y-2">
              <div className="relative h-2 w-full rounded-full bg-ink-primary/15 dark:bg-paper/15 overflow-hidden">
                <motion.div
                  className="relative h-full rounded-full bg-ink-primary dark:bg-paper overflow-hidden"
                  animate={{ width: `${roundedPercent}%` }}
                  transition={{ type: 'spring', stiffness: 110, damping: 22 }}
                >
                  {/* Brilho shimmer contínuo percorrendo a barra */}
                  <motion.div
                    className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-paper/45 dark:via-ink-primary/35 to-transparent"
                    animate={{ x: ['-100%', '260%'] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </motion.div>
              </div>
              <div className="flex items-center justify-center gap-1 font-mono text-[10px] tracking-[0.2em] text-ink-muted dark:text-paper/55 uppercase">
                <RunaSlidingNumber number={roundedPercent} />
                <span>% CONCLUÍDO</span>
              </div>
            </div>
          )}

          {/* Subtítulo dinâmico com fade + blur */}
          <div className="min-h-[20px] flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.p
                key={activeSubtitle}
                initial={{ opacity: 0, y: 5, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -5, filter: 'blur(4px)' }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="text-xs text-ink-secondary dark:text-paper/65 font-normal leading-relaxed"
              >
                {activeSubtitle}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
};

export default IdeaSparkLoader;
