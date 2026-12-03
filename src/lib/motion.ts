import type { Transition } from 'motion/react';

/**
 * Calibrated studio motion curves & critically-damped 120Hz springs
 * tuned for zero micro-oscillation, zero overshoot jitter, and crisp
 * GPU-composited native touch feel across Android WebView & desktop.
 */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
export const EASE_FLUID = [0.22, 1, 0.36, 1] as const;
export const EASE_EXIT = [0.32, 0.72, 0, 1] as const;

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 480,
  damping: 38,
  mass: 0.7,
  restDelta: 0.001,
  restSpeed: 0.01,
};

export const SPRING_SMOOTH: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 36,
  mass: 0.8,
  restDelta: 0.001,
  restSpeed: 0.01,
};

export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 32,
  mass: 0.85,
  restDelta: 0.001,
  restSpeed: 0.01,
};

export const TRANSITION_FAST: Transition = {
  duration: 0.14,
  ease: EASE_OUT_EXPO,
};

export const TRANSITION_FLUID: Transition = {
  duration: 0.2,
  ease: EASE_FLUID,
};
