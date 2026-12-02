import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Cloud,
  Cpu,
  Download,
  RefreshCw,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { VoiceEngineType } from '../types';
import { haptics } from '../lib/haptics';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../lib/motion';
import {
  PIPER_VOICE_ID,
  checkPiperModelCached,
  downloadPiperVoiceModel,
  getPiperEngineSnapshot,
  removeCachedPiperVoiceModel,
  subscribePiperEngine,
  type PiperEngineSnapshot,
} from '../lib/piperTts';

interface VoiceEngineCardProps {
  selectedEngine: VoiceEngineType;
  onChangeEngine: (engine: VoiceEngineType) => void;
  onPreviewVoice?: (engine: VoiceEngineType) => void;
}

const ENGINE_OPTIONS: Array<{
  id: VoiceEngineType;
  title: string;
  subtitle: string;
  icon: typeof Cpu;
}> = [
  {
    id: 'piper',
    title: 'Offline Piper (hi_IN-pratham-medium)',
    subtitle: 'Default · Local ONNX neural voice · Zero API quota',
    icon: Cpu,
  },
  {
    id: 'browser',
    title: 'Browser Built-in Voice (speechSynthesis)',
    subtitle: 'Instant system voice · Zero download required',
    icon: Volume2,
  },
  {
    id: 'gemini',
    title: 'Gemini TTS (/api/tts)',
    subtitle: 'Cloud studio voice · Auto-fallback on rate limit',
    icon: Cloud,
  },
];

function formatMegabytes(bytes: number): string {
  const mb = Math.max(0, bytes) / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export const VoiceEngineCard: React.FC<VoiceEngineCardProps> = ({
  selectedEngine,
  onChangeEngine,
  onPreviewVoice,
}) => {
  const [piperState, setPiperState] = useState<PiperEngineSnapshot>(() =>
    getPiperEngineSnapshot()
  );

  useEffect(() => {
    const unsub = subscribePiperEngine(setPiperState);
    void checkPiperModelCached().then((isCached) => {
      if (!isCached && selectedEngine === 'piper') {
        void downloadPiperVoiceModel();
      }
    });
    return unsub;
  }, [selectedEngine]);

  const isDownloading = piperState.status === 'downloading';
  const isCached = piperState.status === 'cached';
  const isBusyTesting =
    selectedEngine === 'piper' && (isDownloading || piperState.isSynthesizing);

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">Voice Engine</h3>
          <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5">
            Offline Piper runs locally in your browser and automatically falls back to built-in speech while downloading
          </p>
        </div>

        {onPreviewVoice && (
          <motion.button
            type="button"
            disabled={isBusyTesting}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_SNAPPY}
            onClick={() => {
              haptics.light();
              onPreviewVoice(selectedEngine);
            }}
            className="min-h-[38px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-65"
          >
            {isBusyTesting ? (
              <>
                <RefreshCw size={13} className="text-[#2C6769] dark:text-[#63BEB9] animate-spin" />
                <span>
                  {isDownloading
                    ? `Caching ${piperState.progressPercent}%`
                    : 'Synthesizing...'}
                </span>
              </>
            ) : (
              <>
                <Volume2 size={13} className="text-[#2C6769] dark:text-[#63BEB9]" />
                <span>Test Voice</span>
              </>
            )}
          </motion.button>
        )}
      </div>

      {/* Three Voice Engine Options */}
      <div className="space-y-2" role="radiogroup" aria-label="Voice Engine">
        {ENGINE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = selectedEngine === opt.id;
          return (
            <motion.button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_SNAPPY}
              onClick={() => {
                haptics.light();
                onChangeEngine(opt.id);
                if (opt.id === 'piper' && !isCached && !isDownloading) {
                  void downloadPiperVoiceModel();
                }
              }}
              className={`w-full min-h-[60px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors ${
                isSelected ? 'clay-inset border border-[#2C6769]/25 dark:border-[#63BEB9]/35' : 'clay-btn-soft'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'clay-btn-teal text-white'
                      : 'clay-inset text-[#5A5148] dark:text-[#C9BEB0]'
                  }`}
                >
                  <Icon size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                    {opt.title}
                  </p>
                  <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate mt-0.5">
                    {opt.subtitle}
                  </p>
                </div>
              </div>

              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-[#2C6769] dark:bg-[#4BA3A0] text-white'
                    : 'border border-[#1F1B18]/20 dark:border-[#F4EEE6]/25 bg-transparent'
                }`}
              >
                {isSelected && <Check size={12} strokeWidth={2.6} />}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Offline Piper Model Cache & Progress Status Bar */}
      <div className="rounded-2xl clay-inset p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
            Model: {PIPER_VOICE_ID}
          </span>
          <span className="text-[#6B6259] dark:text-[#A89C8E] font-mono tabular-nums whitespace-nowrap shrink-0">
            {isCached
              ? `Cached offline · ${formatMegabytes(piperState.totalBytes)}`
              : isDownloading
                ? `${piperState.progressPercent}% · ${formatMegabytes(piperState.loadedBytes)} / ${formatMegabytes(piperState.totalBytes)}`
                : 'Not cached yet (~60.6 MB)'}
          </span>
        </div>

        {/* Animated Liquid Progress Bar while downloading */}
        <AnimatePresence initial={false}>
          {isDownloading && (
            <motion.div
              key="piper-progress"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              className="overflow-hidden"
            >
              <div className="w-full h-2.5 rounded-full bg-[#1F1B18]/10 dark:bg-[#F4EEE6]/12 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0.03 }}
                  animate={{ scaleX: Math.max(0.03, piperState.progressPercent / 100) }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="w-full h-full rounded-full clay-btn-teal origin-left will-change-transform"
                />
              </div>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] mt-1.5">
                Caching voice model in browser OPFS / IndexedDB. Replies use built-in voice until complete.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {piperState.errorMessage && !isDownloading && (
          <p className="text-[11px] text-[#C94B30] dark:text-[#F07A5B] leading-relaxed">
            {piperState.errorMessage} — Using built-in browser voice automatically.
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          {!isCached ? (
            <motion.button
              type="button"
              disabled={isDownloading}
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              onClick={() => {
                haptics.medium();
                void downloadPiperVoiceModel();
              }}
              className="w-full min-h-[42px] px-3.5 rounded-xl clay-btn-teal text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isDownloading ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Downloading {PIPER_VOICE_ID} ({piperState.progressPercent}%)...</span>
                </>
              ) : (
                <>
                  <Download size={14} />
                  <span>Download &amp; Cache Offline Voice</span>
                </>
              )}
            </motion.button>
          ) : (
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#2C6769] dark:text-[#63BEB9] font-medium">
                Ready for 100% offline speech synthesis
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  haptics.light();
                  void removeCachedPiperVoiceModel();
                }}
                aria-label="Remove cached Piper model"
                className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#6B6259] hover:text-[#C94B30] dark:text-[#A89C8E] dark:hover:text-[#F07A5B] flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Trash2 size={12} />
                <span>Clear Cache</span>
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
