import type { MemoryCategory, MemoryItem } from '../types';

const STORAGE_MEMORY_BANK_KEY = 'jarvis_memory_bank_v1';
const MAX_MEMORIES = 120;

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
  user_profile: 'User Profile',
  preferences: 'Preferences',
  habits_routines: 'Habits & Routines',
  facts: 'Facts',
  corrections: 'Corrections',
};

const VALID_CATEGORIES = new Set<MemoryCategory>([
  'user_profile',
  'preferences',
  'habits_routines',
  'facts',
  'corrections',
]);

function createMemoryId(): string {
  return `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getDefaultSeedMemories(): MemoryItem[] {
  const now = Date.now();
  return [
    {
      id: 'mem-seed-user-name',
      category: 'user_profile',
      content: 'User name is Rupam sir. Always address him respectfully and warmly as Rupam Sir or Sir.',
      importance: 5,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function loadMemories(): MemoryItem[] {
  if (typeof window === 'undefined') return getDefaultSeedMemories();
  try {
    const raw = localStorage.getItem(STORAGE_MEMORY_BANK_KEY);
    if (!raw) {
      const seed = getDefaultSeedMemories();
      localStorage.setItem(STORAGE_MEMORY_BANK_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return getDefaultSeedMemories();
    const cleaned: MemoryItem[] = parsed
      .filter(
        (m): m is MemoryItem =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          VALID_CATEGORIES.has(m.category) &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .map((m) => ({
        ...m,
        content: m.content.trim(),
        importance: Math.min(5, Math.max(1, Number(m.importance) || 3)),
        createdAt: Number(m.createdAt) || Date.now(),
        updatedAt: Number(m.updatedAt) || Date.now(),
      }));
    return cleaned;
  } catch {
    return getDefaultSeedMemories();
  }
}

export function saveMemories(memories: MemoryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_MEMORY_BANK_KEY, JSON.stringify(memories.slice(0, MAX_MEMORIES)));
  } catch {
    // Ignore storage quota errors
  }
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function tokenOverlapRatio(a: string, b: string): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let common = 0;
  for (const w of ta) {
    if (tb.has(w)) common += 1;
  }
  return common / Math.min(ta.size, tb.size);
}

export interface LearnedMemoryCandidate {
  category: MemoryCategory;
  content: string;
  importance?: number;
  replacesTopic?: string;
}

export function addManualMemory(
  existing: MemoryItem[],
  category: MemoryCategory,
  content: string,
  importance = 4
): MemoryItem[] {
  const clean = content.trim();
  if (!clean) return existing;
  const now = Date.now();
  const nextItem: MemoryItem = {
    id: createMemoryId(),
    category,
    content: clean,
    importance: Math.min(5, Math.max(1, Math.round(importance))),
    createdAt: now,
    updatedAt: now,
  };
  const updated = [nextItem, ...existing].slice(0, MAX_MEMORIES);
  saveMemories(updated);
  return updated;
}

export function deleteMemoryById(existing: MemoryItem[], id: string): MemoryItem[] {
  const updated = existing.filter((m) => m.id !== id);
  saveMemories(updated);
  return updated;
}

export function clearMemoryBank(): MemoryItem[] {
  saveMemories([]);
  return [];
}

/**
 * Merges newly extracted memories into the existing bank without duplicates.
 * Updates existing matching preferences/facts if the user changed their mind.
 */
export function mergeLearnedMemories(
  existing: MemoryItem[],
  candidates: LearnedMemoryCandidate[]
): { memories: MemoryItem[]; changedCount: number } {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return { memories: existing, changedCount: 0 };
  }

  let next = [...existing];
  let changedCount = 0;
  const now = Date.now();

  for (const cand of candidates) {
    if (!cand || typeof cand.content !== 'string') continue;
    const cleanContent = cand.content.trim().slice(0, 240);
    if (cleanContent.length < 4) continue;
    const category: MemoryCategory = VALID_CATEGORIES.has(cand.category) ? cand.category : 'facts';
    const importance = Math.min(5, Math.max(1, Math.round(Number(cand.importance) || 3)));
    const normalizedNew = cleanContent.toLowerCase();

    // Check exact or high-overlap match within same category (or topic hint)
    const matchIdx = next.findIndex((item) => {
      if (item.content.toLowerCase() === normalizedNew) return true;
      if (item.category === category && tokenOverlapRatio(item.content, cleanContent) >= 0.62) {
        return true;
      }
      if (
        cand.replacesTopic &&
        item.category === category &&
        tokenOverlapRatio(item.content, cand.replacesTopic) >= 0.5
      ) {
        return true;
      }
      return false;
    });

    if (matchIdx !== -1) {
      const current = next[matchIdx];
      if (current.content.toLowerCase() !== normalizedNew || importance > current.importance) {
        next[matchIdx] = {
          ...current,
          category,
          content: cleanContent,
          importance: Math.max(current.importance, importance),
          updatedAt: now,
        };
        changedCount += 1;
      }
    } else {
      next = [
        {
          id: createMemoryId(),
          category,
          content: cleanContent,
          importance,
          createdAt: now,
          updatedAt: now,
        },
        ...next,
      ];
      changedCount += 1;
    }
  }

  if (changedCount > 0) {
    next = next
      .sort((a, b) => b.importance - a.importance || b.updatedAt - a.updatedAt)
      .slice(0, MAX_MEMORIES);
    saveMemories(next);
  }

  return { memories: next, changedCount };
}

/**
 * Formats the top importance- and relevance-ranked persistent memories for injection
 * into every Gemini system instruction (Chat, Live Voice Call, and Live Camera).
 */
export function buildMemoryPromptBlock(
  memories: MemoryItem[],
  queryText = '',
  maxItems = 12
): string {
  if (!memories || memories.length === 0) return '';

  const queryTokens = tokenize(queryText);

  const scored = memories.map((m) => {
    let relevance = 0;
    if (queryTokens.size > 0) {
      const mTokens = tokenize(m.content);
      for (const t of queryTokens) {
        if (mTokens.has(t)) relevance += 1.4;
      }
    }
    // Always prioritize user_profile and corrections
    const categoryBoost =
      m.category === 'user_profile'
        ? 3.0
        : m.category === 'corrections'
          ? 2.2
          : m.category === 'preferences'
            ? 1.2
            : 0.6;
    const score = m.importance * 1.5 + categoryBoost + relevance;
    return { item: m, score };
  });

  const top = scored
    .sort((a, b) => b.score - a.score || b.item.updatedAt - a.item.updatedAt)
    .slice(0, maxItems)
    .map((s) => s.item);

  return top
    .map((m) => `- [${MEMORY_CATEGORY_LABELS[m.category]}] (importance ${m.importance}/5): ${m.content}`)
    .join('\n');
}

const STORAGE_LEARNING_THROTTLE_KEY = 'jarvis_learning_throttle_v1';
const LEARNING_MIN_TURN_INTERVAL = 5;

interface LearningThrottleState {
  turnCount: number;
  lastLearnedTurn: number;
}

function loadThrottleState(): LearningThrottleState {
  if (typeof window === 'undefined') return { turnCount: 0, lastLearnedTurn: 0 };
  try {
    const raw = localStorage.getItem(STORAGE_LEARNING_THROTTLE_KEY);
    if (!raw) return { turnCount: 0, lastLearnedTurn: 0 };
    const parsed = JSON.parse(raw) as Partial<LearningThrottleState>;
    return {
      turnCount: Math.max(0, Number(parsed.turnCount) || 0),
      lastLearnedTurn: Math.max(0, Number(parsed.lastLearnedTurn) || 0),
    };
  } catch {
    return { turnCount: 0, lastLearnedTurn: 0 };
  }
}

function saveThrottleState(state: LearningThrottleState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_LEARNING_THROTTLE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

/**
 * Quota-smart trigger deciding when to run the lightweight background Gemini
 * self-learning extraction loop after a conversation turn.
 */
export function shouldTriggerSmartLearning(userText: string): boolean {
  const text = userText.trim().toLowerCase();
  if (text.length < 8) return false;

  // Explicit remember / preference / correction / personal fact cues (English + Hinglish + Benglish)
  const triggerPattern =
    /\b(remember|yaad rakh|yaad rakhna|note kar|save this|don'?t forget|bhoolna mat|i prefer|prefer|pasand|like to|love to|hate|dislike|my name|mera naam|call me|mujhe .* bol|i am a|i work|my job|my birthday|i live|my city|every day|every morning|every night|routine|habit|roz|hamesha|always|never|actually|no,|wrong|galat|nahi,|stop doing|don'?t say|from now on|aaj se|ab se|correct yourself|bhai|benglish|hinglish|english only|hindi only)\b/i;

  return triggerPattern.test(text);
}

/**
 * Increments the user turn counter and returns whether background self-learning
 * is permitted on this turn (explicit personal fact/correction cue AND at most
 * once every 5 user turns).
 */
export function evaluateThrottledLearningTurn(userText: string): boolean {
  const state = loadThrottleState();
  const nextTurn = state.turnCount + 1;
  saveThrottleState({ ...state, turnCount: nextTurn });

  if (!shouldTriggerSmartLearning(userText)) {
    return false;
  }

  const turnsSinceLastLearn =
    state.lastLearnedTurn === 0 ? LEARNING_MIN_TURN_INTERVAL : nextTurn - state.lastLearnedTurn;

  if (turnsSinceLastLearn < LEARNING_MIN_TURN_INTERVAL) {
    return false;
  }

  saveThrottleState({ turnCount: nextTurn, lastLearnedTurn: nextTurn });
  return true;
}
