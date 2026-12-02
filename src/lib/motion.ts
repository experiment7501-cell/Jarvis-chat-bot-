import type { Transition } from 'motion/react';

/**
 * Calibrated studio motion curves & critically damped tactile springs
 * used across JARVIS OS for consistent 60/120fps GPU-composited motion
 * with zero startup delay and zero overshoot jitter.
 */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
export const EASE_FLUID = [0.22, 1, 0.36, 1] as const;
export const EASE_EXIT = [0.32, 0.72, 0, 1] as const;

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 38,
  mass: 0.68,
};

export const SPRING_SMOOTH: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 36,
  mass: 0.78,
};

export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 32,
  mass: 0.85,
};

export const TRANSITION_FAST: Transition = {
  duration: 0.14,
  ease: EASE_OUT_EXPO,
};

export const TRANSITION_FLUID: Transition = {
  duration: 0.22,
  ease: EASE_FLUID,
};
