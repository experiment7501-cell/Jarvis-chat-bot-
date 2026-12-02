import React, { useEffect, useMemo } from 'react';
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
  type Variants,
} from 'motion/react';
import { X } from 'lucide-react';
import { haptics } from '../lib/haptics';

export interface OriginRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxHeightClass?: string;
  variant?: 'sheet' | 'water';
  originRect?: OriginRect | null;
}

const waterListVariants: Variants = {
  hidden: {
    opacity: 1,
  },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0,
      staggerChildren: 0.015,
    },
  },
  exit: {
    opacity: 1,
    transition: {
      staggerChildren: 0,
    },
  },
};

const waterItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 8,
    scale: 0.985,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.22,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.985,
    transition: {
      duration: 0.14,
      ease: [0.32, 0.72, 0, 1],
    },
  },
};

const waterGroupVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 8,
    scale: 0.985,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.22,
      ease: [0.16, 1, 0.3, 1],
      staggerChildren: 0.012,
      delayChildren: 0,
    },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.985,
    transition: {
      duration: 0.14,
      ease: [0.32, 0.72, 0, 1],
    },
  },
};

export const WaterStaggerGroup: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div variants={waterGroupVariants} className={`transform-gpu ${className || ''}`}>
      {children}
    </motion.div>
  );
};

export const WaterStaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div variants={waterItemVariants} className={`transform-gpu ${className || ''}`}>
      {children}
    </motion.div>
  );
};

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  headerAction,
  footer,
  children,
  maxHeightClass = 'max-h-[86dvh]',
  variant = 'sheet',
  originRect = null,
}) => {
  const dragControls = useDragControls();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        haptics.light();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 95 || info.velocity.y > 450) {
      haptics.light();
      onClose();
    }
  };

  // Compute exact displacement vector from the sheet's resting center to the Settings button center
  const dropletVector = useMemo(() => {
    if (typeof window === 'undefined') return { dx: 140, dy: -260 };
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isDesktop = vw >= 640;

    // Approximate resting center of the sheet in viewport coordinates
    const sheetCenterX = vw / 2;
    const sheetCenterY = isDesktop ? vh / 2 : vh * 0.56;

    const btnCenterX = originRect ? originRect.x + originRect.width / 2 : vw - 36;
    const btnCenterY = originRect ? originRect.y + originRect.height / 2 : 28;

    return {
      dx: Math.round((btnCenterX - sheetCenterX) * 0.42),
      dy: Math.round((btnCenterY - sheetCenterY) * 0.42),
    };
  }, [originRect]);

  const isWater = variant === 'water';

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className={`fixed inset-0 z-[90] flex justify-center ${
            isWater
              ? 'items-end sm:items-center p-2.5 sm:p-4'
              : 'items-end sm:items-center sm:p-4'
          }`}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
            }}
            exit={{
              opacity: 0,
              transition: {
                duration: 0.16,
                ease: [0.32, 0.72, 0, 1],
              },
            }}
            onClick={() => {
              haptics.light();
              onClose();
            }}
            className={`absolute inset-0 ${
              isWater ? 'water-backdrop' : 'bg-[#1F1B18]/40 backdrop-blur-sm'
            }`}
          />

          {/* Modal Surface: Pure GPU Transform + Opacity (Zero Blur/BorderRadius Re-rasterization Jitter) */}
          <motion.div
            initial={
              isWater && !prefersReduced
                ? {
                    x: dropletVector.dx,
                    y: dropletVector.dy,
                    scale: 0.88,
                    opacity: 0,
                  }
                : prefersReduced
                  ? { opacity: 0 }
                  : { y: '100%', opacity: 0.96 }
            }
            animate={
              isWater && !prefersReduced
                ? {
                    x: 0,
                    y: 0,
                    scale: 1,
                    opacity: 1,
                    transition: {
                      type: 'spring',
                      stiffness: 460,
                      damping: 36,
                      mass: 0.72,
                    },
                  }
                : prefersReduced
                  ? { opacity: 1, transition: { duration: 0.14 } }
                  : {
                      y: 0,
                      opacity: 1,
                      transition: { type: 'spring', damping: 36, stiffness: 460, mass: 0.72 },
                    }
            }
            exit={
              isWater && !prefersReduced
                ? {
                    x: dropletVector.dx * 0.65,
                    y: dropletVector.dy * 0.65,
                    scale: 0.9,
                    opacity: 0,
                    transition: {
                      duration: 0.18,
                      ease: [0.32, 0.72, 0, 1],
                    },
                  }
                : prefersReduced
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : {
                      y: '100%',
                      opacity: 0.96,
                      transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] },
                    }
            }
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.55 }}
            onDragEnd={handleDragEnd}
            className={`relative w-full sm:max-w-lg flex flex-col overflow-hidden transform-gpu ${maxHeightClass} ${
              isWater
                ? 'water-glass-sheet rounded-[28px]'
                : 'cotton-canvas clay-card rounded-t-3xl sm:rounded-3xl'
            }`}
          >
            {/* Subtle Liquid Specular Sheen Sweep on Water Variant */}
            {isWater && !prefersReduced && <div className="water-glass-sheen" aria-hidden="true" />}

            {/* Drag Handle + Header (Swipe Down Zone) */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="touch-none select-none shrink-0 relative z-10"
            >
              <div className="w-full flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing">
                <div
                  className={`w-10 h-1.5 rounded-full ${
                    isWater ? 'bg-[#1F1B18]/18' : 'bg-[#1F1B18]/15'
                  }`}
                />
              </div>

              <div className="px-5 pt-2 pb-4 border-b border-[#1F1B18]/[0.08] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-display font-semibold text-[#1F1B18] truncate">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-xs text-[#6B6259] truncate mt-0.5">{subtitle}</p>
                  )}
                </div>
                <div
                  className="flex items-center gap-1 shrink-0"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {headerAction}
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      onClose();
                    }}
                    aria-label={`Close ${title}`}
                    className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft flex items-center justify-center text-[#5A5148]"
                  >
                    <X size={19} />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Content with Coordinated Fluid Cascade */}
            <div className="flex-1 overflow-y-auto px-5 py-4 custom-scrollbar relative z-10">
              {isWater && !prefersReduced ? (
                <motion.div
                  variants={waterListVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="space-y-4"
                >
                  {children}
                </motion.div>
              ) : (
                children
              )}
            </div>

            {/* Pinned Safe-Area Footer */}
            {footer && (
              <div
                className="px-5 pt-3 border-t border-[#1F1B18]/[0.08] bg-[#F6F2EA]/85 backdrop-blur-md shrink-0 relative z-10"
                style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 1rem)' }}
              >
                {footer}
              </div>
            )}
            {!footer && (
              <div
                className="shrink-0"
                style={{ height: 'env(safe-area-inset-bottom, 0px)' }}
              />
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
