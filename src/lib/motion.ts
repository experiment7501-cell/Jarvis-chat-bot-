import type { Transition } from 'motion/react';

/**
 * Calibrated studio motion curves & critically damped tactile springs
 * used across JARVIS OS for consistent 60/120fps GPU-composited motion.
 */
export const EASE_OUT_EXPO = [0.19, 1, 0.22, 1] as const;
export const EASE_FLUID = [0.22, 1, 0.36, 1] as const;
export const EASE_EXIT = [0.4, 0, 0.2, 1] as const;

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 440,
  damping: 34,
  mass: 0.8,
};

export const SPRING_SMOOTH: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 32,
  mass: 0.9,
};

export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 240,
  damping: 28,
  mass: 1.0,
};

export const TRANSITION_FAST: Transition = {
  duration: 0.18,
  ease: EASE_OUT_EXPO,
};

export const TRANSITION_FLUID: Transition = {
  duration: 0.32,
  ease: EASE_FLUID,
};
