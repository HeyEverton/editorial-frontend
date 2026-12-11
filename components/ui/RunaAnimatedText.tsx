import React from 'react';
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
