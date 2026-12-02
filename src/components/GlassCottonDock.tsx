import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Mic, MessageSquare, Phone, Camera } from 'lucide-react';
import { haptics } from '../lib/haptics';

export type DockTabId = 'hub' | 'chat' | 'voice' | 'camera';

interface GlassCottonDockProps {
  activeTab: DockTabId;
  onSelectTab: (tab: DockTabId) => void;
}

const DOCK_ITEMS: Array<{
  id: DockTabId;
  label: string;
  icon: typeof Mic;
  iconStyle: 'primary' | 'teal' | 'espresso';
  activeLabelColor: string;
  idleLabelColor: string;
}> = [
  {
    id: 'hub',
    label: 'Voice',
    icon: Mic,
    iconStyle: 'primary',
    activeLabelColor: 'text-[#C94B30]',
    idleLabelColor: 'text-[#6B6259]',
  },
  {
    id: 'chat',
    label: 'Chat',
    icon: MessageSquare,
    iconStyle: 'primary',
    activeLabelColor: 'text-[#C94B30]',
    idleLabelColor: 'text-[#6B6259]',
  },
  {
    id: 'voice',
    label: 'Call',
    icon: Phone,
    iconStyle: 'teal',
    activeLabelColor: 'text-[#1F5A5C]',
    idleLabelColor: 'text-[#255C5E]',
  },
  {
    id: 'camera',
    label: 'Camera',
    icon: Camera,
    iconStyle: 'espresso',
    activeLabelColor: 'text-[#231E1A]',
    idleLabelColor: 'text-[#4B423A]',
  },
];

export const GlassCottonDock: React.FC<GlassCottonDockProps> = ({ activeTab, onSelectTab }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerActiveRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const didScrubRef = useRef(false);
  const suppressNextClickRef = useRef(false);

  const activeIndex = Math.max(
    0,
    DOCK_ITEMS.findIndex((item) => item.id === activeTab)
  );

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragProgress, setDragProgress] = useState<number | null>(null);

  const getProgressFromClientX = (clientX: number): { index: number; progress: number } => {
    const el = trackRef.current;
    if (!el) return { index: activeIndex, progress: activeIndex };
    const rect = el.getBoundingClientRect();
    const usableWidth = Math.max(1, rect.width - 12);
    const relativeX = Math.max(0, Math.min(usableWidth, clientX - rect.left - 6));
    const slotWidth = usableWidth / DOCK_ITEMS.length;
    const rawProgress = relativeX / slotWidth - 0.5;
    const clampedProgress = Math.max(0, Math.min(DOCK_ITEMS.length - 1, rawProgress));
    const clampedIndex = Math.max(
      0,
      Math.min(DOCK_ITEMS.length - 1, Math.floor(relativeX / slotWidth))
    );
    return { index: clampedIndex, progress: clampedProgress };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerActiveRef.current = true;
    pointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
    didScrubRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current) return;
    const dx = Math.abs(e.clientX - startXRef.current);
    if (!didScrubRef.current) {
      if (dx < 10) return;
      didScrubRef.current = true;
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }

    const { index, progress } = getProgressFromClientX(e.clientX);
    setDragProgress(progress);
    setDragIndex((prev) => {
      if (prev !== index) {
        haptics.light();
      }
      return index;
    });
  };

  const finishScrub = (commit: boolean, clientX?: number, currentTarget?: HTMLDivElement) => {
    if (!pointerActiveRef.current) return;
    pointerActiveRef.current = false;

    const capturedId = pointerIdRef.current;
    pointerIdRef.current = null;
    if (capturedId !== null && currentTarget) {
      try {
        if (currentTarget.hasPointerCapture?.(capturedId)) {
          currentTarget.releasePointerCapture(capturedId);
        }
      } catch {
        // ignore
      }
    }

    const wasScrubbing = didScrubRef.current;
    didScrubRef.current = false;

    if (wasScrubbing) {
      suppressNextClickRef.current = true;
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 120);
    }

    const finalIdx =
      commit && wasScrubbing
        ? dragIndex ?? (clientX !== undefined ? getProgressFromClientX(clientX).index : activeIndex)
        : null;

    setDragIndex(null);
    setDragProgress(null);

    if (finalIdx !== null) {
      const target = DOCK_ITEMS[finalIdx];
      if (target) {
        if (target.id === 'voice' || target.id === 'camera') {
          haptics.medium();
        } else {
          haptics.light();
        }
        onSelectTab(target.id);
      }
    }
  };

  const isScrubbing = dragProgress !== null;
  const visualIndex = dragIndex ?? activeIndex;
  const lensSlotOffset = isScrubbing ? dragProgress : visualIndex;

  return (
    <nav
      aria-label="Primary navigation"
      className="lg:hidden shrink-0 px-3 pt-1.5 pb-2 pb-safe z-30 bg-gradient-to-t from-[#F6F2EA] via-[#F6F2EA]/88 to-transparent"
    >
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishScrub(true, e.clientX, e.currentTarget)}
        onPointerCancel={(e) => finishScrub(false, undefined, e.currentTarget)}
        className="relative max-w-md mx-auto h-[78px] rounded-[26px] cotton-glass-dock p-1.5 grid grid-cols-4 items-center touch-pan-y select-none overflow-hidden"
      >
        {/* Sliding Liquid Glassmorphism Lens across all 4 icons */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-[21px] cotton-glass-lens"
          style={{ width: 'calc((100% - 12px) / 4)' }}
          animate={{
            x: `${lensSlotOffset * 100}%`,
            scaleX: isScrubbing ? 1.075 : 1,
            scaleY: isScrubbing ? 0.955 : 1,
          }}
          transition={
            isScrubbing
              ? { type: 'spring', stiffness: 820, damping: 44, mass: 0.42 }
              : { type: 'spring', stiffness: 380, damping: 30, mass: 0.76 }
          }
        />

        {DOCK_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          const isHighlighted = visualIndex === idx;
          const isPrimaryActive = item.iconStyle === 'primary' && isHighlighted;

          const iconClass =
            item.iconStyle === 'teal'
              ? 'cotton-icon-3d-teal'
              : item.iconStyle === 'espresso'
                ? 'cotton-icon-3d-espresso'
                : isPrimaryActive
                  ? 'cotton-icon-3d-active'
                  : 'cotton-icon-3d';

          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 520, damping: 30 }}
              onClick={() => {
                if (suppressNextClickRef.current) {
                  suppressNextClickRef.current = false;
                  return;
                }
                if (item.id === 'voice' || item.id === 'camera') {
                  haptics.medium();
                } else {
                  haptics.light();
                }
                onSelectTab(item.id);
              }}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className="relative z-10 h-full flex flex-col items-center justify-center gap-1 focus:outline-none"
            >
              <motion.span
                animate={{
                  scale: isHighlighted ? 1.08 : 0.95,
                  y: isHighlighted ? -2 : 0,
                }}
                transition={{ type: 'spring', stiffness: 460, damping: 28, mass: 0.72 }}
                className={`w-11 h-11 rounded-[16px] flex items-center justify-center ${iconClass}`}
              >
                <Icon size={19} strokeWidth={2.2} className="cotton-icon-glyph" />
              </motion.span>
              <span
                className={`text-[11px] font-semibold tracking-tight transition-colors duration-200 ${
                  isHighlighted ? item.activeLabelColor : item.idleLabelColor
                }`}
              >
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
