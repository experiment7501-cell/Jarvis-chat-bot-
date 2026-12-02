import type { MemoryCategory, MemoryItem } from '../types';

const LEGACY_MEMORY_BANK_KEY = 'jarvis_memory_bank_v1';
const STORAGE_MEMORY_BANK_KEY = 'jarvis_memory_bank_v2';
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

export function loadMemories(): MemoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    // Cleanly remove any legacy pre-seeded storage key so new/existing sessions start personal-info free
    if (localStorage.getItem(LEGACY_MEMORY_BANK_KEY) !== null) {
      localStorage.removeItem(LEGACY_MEMORY_BANK_KEY);
    }

    const raw = localStorage.getItem(STORAGE_MEMORY_BANK_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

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
    return [];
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
  const clean = content.trim().slice(0, 240);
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

export function updateMemoryById(
  existing: MemoryItem[],
  id: string,
  updates: {
    category: MemoryCategory;
    content: string;
    importance: number;
  }
): MemoryItem[] {
  const clean = updates.content.trim().slice(0, 240);
  if (!clean) return existing;
  const safeCategory: MemoryCategory = VALID_CATEGORIES.has(updates.category)
    ? updates.category
    : 'facts';
  const safeImportance = Math.min(5, Math.max(1, Math.round(updates.importance)));
  const now = Date.now();

  const updated = existing.map((item) =>
    item.id === id
      ? {
          ...item,
          category: safeCategory,
          content: clean,
          importance: safeImportance,
          updatedAt: now,
        }
      : item
  );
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
 * Extracts a clean display name from saved user_profile memories (if the user
 * has introduced themselves or added their name in Memory Bank). Returns null
 * when no name is stored so JARVIS defaults respectfully to "Sir".
 */
export function extractUserNameFromMemories(memories: MemoryItem[]): string | null {
  const profileItems = memories.filter((m) => m.category === 'user_profile');
  const patterns = [
    /\b(?:user(?:'s|s)?\s+name\s+is|my\s+name\s+is|name\s*(?:is|:|-))\s+([A-Za-z][A-Za-z' -]{1,28})/i,
    /\b(?:call\s+(?:me|the\s+user|him|her)\s+)([A-Za-z][A-Za-z' -]{1,28})/i,
    /^(?:i'?m|i\s+am)\s+([A-Z][A-Za-z'-]{1,20}(?:\s+[A-Z][A-Za-z'-]{1,20})?)(?:\s*[.,!?]|$)/,
  ];
  const stopWords = new Set([
    'sir',
    'user',
    'boss',
    'bro',
    'friend',
    'jarvis',
    'assistant',
    'is',
    'the',
    'good',
    'fine',
    'ready',
    'back',
    'here',
    'tired',
    'busy',
    'happy',
    'working',
  ]);

  for (const item of profileItems) {
    for (const pat of patterns) {
      const m = item.content.match(pat);
      if (m?.[1]) {
        const raw = m[1]
          .split(/[.,;!?\n]/)[0]
          .replace(/\b(sir|ji|always|and|who|from)\b.*$/i, '')
          .trim();
        const firstPart = raw.split(/\s+/).slice(0, 2).join(' ').trim();
        if (firstPart.length >= 2 && !stopWords.has(firstPart.toLowerCase())) {
          return firstPart;
        }
      }
    }
  }
  return null;
}

const EXPLICIT_NAME_CUE_PATTERN =
  /\b(?:my\s+name\s+is|i'?m\s+called|call\s+me|you\s+can\s+call\s+me|mera\s+naam|amar\s+naam|mujhe\s+.+\s+bol(?:o|na)?|amake\s+.+\s+dak)\b/i;

/**
 * Detects explicit name introductions directly on the client so JARVIS remembers
 * the user's name immediately—even if background AI extraction is rate-limited.
 */
export function extractInstantNameCandidate(userText: string): LearnedMemoryCandidate | null {
  const clean = userText.trim();
  if (clean.length < 6 || clean.length > 220) return null;

  const patterns: Array<{ regex: RegExp; capitalizedOnly?: boolean }> = [
    {
      regex:
        /\b(?:my\s+name\s+is|mera\s+naam|amar\s+naam)\s+([A-Za-z][A-Za-z'-]{1,24}(?:\s+[A-Za-z][A-Za-z'-]{1,24})?)/i,
    },
    {
      regex:
        /\b(?:call\s+me|you\s+can\s+call\s+me)\s+([A-Za-z][A-Za-z'-]{1,24}(?:\s+[A-Za-z][A-Za-z'-]{1,24})?)/i,
    },
    {
      // Safe case-sensitive match for "I am Alex" / "Hi Jarvis, I'm Priya Sharma."
      regex:
        /(?:^|[,.!?]\s+)(?:I\s+am|I'm)\s+([A-Z][a-zA-Z'-]{1,20}(?:\s+[A-Z][a-zA-Z'-]{1,20})?)(?:\s*[.,!?]|$)/,
      capitalizedOnly: true,
    },
  ];
  const banned = new Set([
    'hai',
    'h',
    'is',
    'sir',
    'jarvis',
    'not',
    'back',
    'later',
    'now',
    'here',
    'there',
    'please',
    'bhai',
    'bro',
    'dude',
    'good',
    'great',
    'fine',
    'okay',
    'ok',
    'tired',
    'busy',
    'happy',
    'sad',
    'sorry',
    'ready',
    'working',
    'going',
    'doing',
    'looking',
    'trying',
    'using',
    'asking',
    'just',
    'very',
    'really',
    'from',
    'indian',
    'american',
  ]);

  for (const { regex } of patterns) {
    const match = clean.match(regex);
    if (!match?.[1]) continue;
    const cleanedWords = match[1]
      .replace(/\b(hai|hain|he|h|please|from|now|on|and|sir|ji)\b.*$/i, '')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !banned.has(w.toLowerCase()))
      .slice(0, 2);

    if (cleanedWords.length === 0) continue;
    const formattedName = cleanedWords
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    return {
      category: 'user_profile',
      content: `User's name is ${formattedName}. Address them warmly as ${formattedName}.`,
      importance: 5,
      replacesTopic: 'user name',
    };
  }
  return null;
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
      // Always replace older stored user name when a new name is provided
      if (
        category === 'user_profile' &&
        /\bname\b/i.test(cleanContent) &&
        item.category === 'user_profile' &&
        /\bname\b/i.test(item.content)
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
  if (text.length < 6) return false;

  // Explicit remember / preference / correction / personal fact cues (English + Hinglish + Benglish)
  const triggerPattern =
    /\b(remember|yaad rakh|yaad rakhna|note kar|save this|don'?t forget|bhoolna mat|i prefer|prefer|pasand|like to|love to|hate|dislike|my name|mera naam|amar naam|call me|mujhe .* bol|amake .* dak|i am a|i work|my job|my birthday|i live|my city|every day|every morning|every night|routine|habit|roz|hamesha|always|never|actually|no,|wrong|galat|nahi,|stop doing|don'?t say|from now on|aaj se|ab se|correct yourself|benglish|hinglish|english only|hindi only)\b/i;

  return triggerPattern.test(text);
}

/**
 * Increments the user turn counter and returns whether background self-learning
 * is permitted on this turn (explicit personal fact/correction cue AND at most
 * once every 5 user turns; explicit name introductions always pass immediately).
 */
export function evaluateThrottledLearningTurn(userText: string): boolean {
  const state = loadThrottleState();
  const nextTurn = state.turnCount + 1;
  saveThrottleState({ ...state, turnCount: nextTurn });

  if (EXPLICIT_NAME_CUE_PATTERN.test(userText)) {
    saveThrottleState({ turnCount: nextTurn, lastLearnedTurn: nextTurn });
    return true;
  }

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
