import React from 'react';
import { AutoHeight } from '@animate-ui/react/primitives/effects/auto-height';
import { AnimatePresence, motion } from 'motion/react';
import {
  blur,
  transition as motionTransition,
  useTempoTransition,
  ReducedMotionConfig,
} from '@animate-ui/react/utils/motion';

export interface RunaAutoHeightProps {
  children: React.ReactNode;
  deps?: React.DependencyList;
  className?: string;
}

export const RunaAutoHeight: React.FC<RunaAutoHeightProps> = ({
  children,
  deps = [],
  className = '',
}) => {
  return (
    <AutoHeight deps={deps} className={className}>
      {children}
    </AutoHeight>
  );
};

export interface RunaDisclosurePanelProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

export const RunaDisclosurePanel: React.FC<RunaDisclosurePanelProps> = ({
  open,
  children,
  className = '',
}) => {
  const disclosure = useTempoTransition(motionTransition.disclosure);

  return (
    <ReducedMotionConfig>
      <AutoHeight deps={[open]} className={className}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="panel"
              initial={{ opacity: 0, filter: blur.disclosure }}
              animate={{
                opacity: 1,
                filter: 'blur(0px)',
                transition: disclosure,
              }}
              exit={{
                opacity: 0,
                filter: blur.disclosure,
                transition: { ...disclosure, duration: 0.18 },
              }}
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </AutoHeight>
    </ReducedMotionConfig>
  );
};
