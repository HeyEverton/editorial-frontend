import React from 'react';
import { motion } from 'motion/react';
import { CountingNumber, type CountingNumberProps } from '@animate-ui/react/primitives/texts/counting-number';
import { SlidingNumber, type SlidingNumberProps } from '@animate-ui/react/primitives/texts/sliding-number';
import {
  RotatingText,
  RotatingTextContainer,
} from '@animate-ui/react/primitives/texts/rotating';
import { MorphingText, type MorphingTextProps } from '@animate-ui/react/primitives/texts/morphing';

export const RunaCountingNumber: React.FC<CountingNumberProps> = ({
  className = '',
  inView = true,
  inViewOnce = true,
  ...props
}) => (
  <CountingNumber
    inView={inView}
    inViewOnce={inViewOnce}
    className={`tabular-nums ${className}`}
    {...props}
  />
);

export const RunaSlidingNumber: React.FC<SlidingNumberProps> = ({
  className = '',
  ...props
}) => <SlidingNumber className={`tabular-nums ${className}`} {...props} />;

export interface RunaRotatingTextProps {
  words: string[];
  duration?: number;
  className?: string;
  align?: 'start' | 'center' | 'end';
}

export const RunaRotatingText: React.FC<RunaRotatingTextProps> = ({
  words,
  duration = 2800,
  className = '',
  align = 'start',
}) => (
  <RotatingTextContainer
    text={words}
    duration={duration}
    align={align}
    style={{ display: 'inline-block', overflow: 'clip' }}
  >
    <RotatingText className={className} />
  </RotatingTextContainer>
);

export const RunaMorphingText: React.FC<MorphingTextProps> = ({
  className = '',
  ...props
}) => <MorphingText className={className} {...props} />;

export interface RunaAiMorphTextProps {
  text: string;
  previousText?: string | null;
  active?: boolean;
  className?: string;
}

/**
 * Aplica morphing de caracteres (@animate-ui/react MorphingText) quando um texto
 * acaba de ser melhorado pela IA. Para blocos curtos/médios faz morph completo;
 * para textos longos/multi-linha faz morph na abertura + reveal suave no restante
 * para preservar quebra de linha e layout editorial.
 */
export const RunaAiMorphText: React.FC<RunaAiMorphTextProps> = ({
  text,
  previousText,
  active = false,
  className = '',
}) => {
  if (!active || !previousText || previousText === text) {
    return <>{text}</>;
  }

  const isSingleLineShort =
    !text.includes('\n') &&
    !previousText.includes('\n') &&
    text.length <= 160 &&
    previousText.length <= 160;

  if (isSingleLineShort) {
    return (
      <MorphingText
        text={[previousText, text]}
        holdDelay={90}
        loop={false}
        className={`inline-block max-w-full ${className}`}
      />
    );
  }

  const prevFirstLine = previousText.split('\n')[0].slice(0, 110);
  const nextLines = text.split('\n');
  const nextFirstLine = nextLines[0];
  const restText = nextLines.slice(1).join('\n');

  return (
    <span className={className}>
      {nextFirstLine.length <= 120 ? (
        <MorphingText
          text={[prevFirstLine, nextFirstLine]}
          holdDelay={90}
          loop={false}
          className="inline-block max-w-full"
        />
      ) : (
        <motion.span
          key={nextFirstLine.slice(0, 40)}
          initial={{ opacity: 0.25, filter: 'blur(4px)', y: 3 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="inline"
        >
          {nextFirstLine}
        </motion.span>
      )}
      {restText ? (
        <motion.span
          key={restText.slice(0, 40)}
          initial={{ opacity: 0.2, filter: 'blur(4px)', y: 4 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="block mt-1"
        >
          {restText}
        </motion.span>
      ) : null}
    </span>
  );
};
