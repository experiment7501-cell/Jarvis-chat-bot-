import React, { useState } from 'react';
import { Brain, Plus, Trash2, Check } from 'lucide-react';
import type { MemoryCategory, MemoryItem } from '../types';
import { MEMORY_CATEGORY_LABELS } from '../lib/memoryBank';
import { haptics } from '../lib/haptics';

interface MemoryBankCardProps {
  memories: MemoryItem[];
  onAddMemory: (category: MemoryCategory, content: string, importance: number) => void;
  onDeleteMemory: (id: string) => void;
  onClearAll: () => void;
}

const CATEGORIES: Array<{ id: 'all' | MemoryCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'user_profile', label: 'Profile' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'habits_routines', label: 'Habits' },
  { id: 'facts', label: 'Facts' },
  { id: 'corrections', label: 'Corrections' },
];

export const MemoryBankCard: React.FC<MemoryBankCardProps> = ({
  memories,
  onAddMemory,
  onDeleteMemory,
  onClearAll,
}) => {
  const [filter, setFilter] = useState<'all' | MemoryCategory>('all');
  const [isAdding, setIsAdding] = useState(false);
  const [newCategory, setNewCategory] = useState<MemoryCategory>('preferences');
  const [newContent, setNewContent] = useState('');
  const [newImportance, setNewImportance] = useState(4);
  const [confirmClear, setConfirmClear] = useState(false);

  const visibleMemories =
    filter === 'all' ? memories : memories.filter((m) => m.category === filter);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newContent.trim();
    if (!clean) return;
    haptics.success();
    onAddMemory(newCategory, clean, newImportance);
    setNewContent('');
    setIsAdding(false);
  };

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#C94B30] shrink-0">
            <Brain size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18]">Memory Bank</p>
            <p className="text-xs text-[#6B6259] mt-0.5">
              {memories.length} saved {memories.length === 1 ? 'memory' : 'memories'} · Local &amp; offline
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            haptics.light();
            setIsAdding((v) => !v);
          }}
          className="min-h-[38px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#1F1B18] flex items-center gap-1.5 shrink-0"
        >
          <Plus size={14} />
          <span>{isAdding ? 'Close' : 'Add'}</span>
        </button>
      </div>

      {/* Inline Add Memory Form */}
      {isAdding && (
        <form onSubmit={handleAddSubmit} className="rounded-2xl clay-inset p-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
              aria-label="Memory category"
              className="min-h-[40px] rounded-xl bg-[#FCFBF8] border border-[#1F1B18]/10 px-2.5 text-xs font-medium text-[#1F1B18] outline-none"
            >
              <option value="user_profile">User Profile</option>
              <option value="preferences">Preferences</option>
              <option value="habits_routines">Habits &amp; Routines</option>
              <option value="facts">Facts</option>
              <option value="corrections">Corrections</option>
            </select>

            <select
              value={newImportance}
              onChange={(e) => setNewImportance(Number(e.target.value))}
              aria-label="Memory importance"
              className="min-h-[40px] rounded-xl bg-[#FCFBF8] border border-[#1F1B18]/10 px-2.5 text-xs font-medium text-[#1F1B18] outline-none"
            >
              <option value={5}>Priority 5 · Core</option>
              <option value={4}>Priority 4 · High</option>
              <option value={3}>Priority 3 · Normal</option>
              <option value={2}>Priority 2 · Low</option>
              <option value={1}>Priority 1 · Note</option>
            </select>
          </div>

          <input
            type="text"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="e.g., Prefers concise Hinglish replies without long intros"
            maxLength={220}
            className="w-full min-h-[42px] rounded-xl bg-[#FCFBF8] border border-[#1F1B18]/10 px-3 text-xs text-[#1F1B18] placeholder-[#8A8075] outline-none"
          />

          <button
            type="submit"
            disabled={!newContent.trim()}
            className="w-full min-h-[40px] rounded-xl clay-btn-primary text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Check size={14} />
            <span>Save to Memory Bank</span>
          </button>
        </form>
      )}

      {/* Interactive Category Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
        {CATEGORIES.map((cat) => {
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                haptics.light();
                setFilter(cat.id);
              }}
              className={`min-h-[34px] px-2.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'clay-btn-teal text-white'
                  : 'bg-[#EDE7DC]/70 text-[#5E544B] hover:text-[#1F1B18]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Memory Items List */}
      {visibleMemories.length === 0 ? (
        <div className="rounded-2xl clay-inset px-3.5 py-4 text-center text-xs text-[#6B6259]">
          No memories saved in this category yet.
        </div>
      ) : (
        <div className="max-h-52 overflow-y-auto space-y-2 pr-0.5 custom-scrollbar">
          {visibleMemories.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl clay-surface-soft px-3.5 py-2.5 flex items-start justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-[#6B6259] font-medium">
                  <span>{MEMORY_CATEGORY_LABELS[item.category]}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">P{item.importance}/5</span>
                </p>
                <p className="text-xs text-[#1F1B18] leading-relaxed mt-0.5 break-words">
                  {item.content}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  onDeleteMemory(item.id);
                }}
                aria-label="Delete memory"
                className="min-h-[36px] min-w-[36px] rounded-xl text-[#8A8075] hover:text-[#B93232] hover:bg-[#C93B3B]/10 flex items-center justify-center shrink-0 transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Footer Clear Action */}
      {memories.length > 0 && (
        <div className="pt-1 flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#7D7369]">
            Auto-injected into Chat, Voice Call &amp; Camera
          </span>
          {confirmClear ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[34px] px-2.5 rounded-xl clay-btn-soft text-[11px] font-medium text-[#5A5148]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="min-h-[34px] px-2.5 rounded-xl clay-btn-danger text-[11px] font-semibold"
              >
                Confirm Clear
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setConfirmClear(true);
              }}
              className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-medium text-[#8E2A1C] hover:bg-[#C93B3B]/10 transition-colors"
            >
              Clear All
            </button>
          )}
        </div>
      )}
    </div>
  );
};
