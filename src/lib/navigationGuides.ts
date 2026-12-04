import type { NavigationGuide } from '../types';

export const STORAGE_NAVIGATION_GUIDES_KEY = 'jarvis_navigation_guides_v1';
const GUIDES_UPDATED_EVENT = 'jarvis:navigation-guides-updated';
const MAX_GUIDES = 80;

function createGuideId(): string {
  return `nav-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeStringList(items: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    if (typeof raw !== 'string') continue;
    const clean = raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f\u0980-\u09ff\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2)
  );
}

function tokenOverlap(a: string, b: string): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  for (const w of ta) {
    if (tb.has(w)) shared += 1;
  }
  return shared / Math.min(ta.size, tb.size);
}

function notifyGuidesUpdated(guides: NavigationGuide[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent<NavigationGuide[]>(GUIDES_UPDATED_EVENT, { detail: guides }));
  } catch {
    // ignore
  }
}

export function subscribeNavigationGuides(listener: (guides: NavigationGuide[]) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: Event) => {
    const custom = event as CustomEvent<NavigationGuide[]>;
    if (Array.isArray(custom.detail)) {
      listener(custom.detail);
    } else {
      listener(loadNavigationGuides());
    }
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_NAVIGATION_GUIDES_KEY) {
      listener(loadNavigationGuides());
    }
  };
  window.addEventListener(GUIDES_UPDATED_EVENT, handler);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(GUIDES_UPDATED_EVENT, handler);
    window.removeEventListener('storage', onStorage);
  };
}

export function loadNavigationGuides(): NavigationGuide[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_NAVIGATION_GUIDES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const cleaned: NavigationGuide[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const appName = typeof e.appName === 'string' ? e.appName.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
      const taskTitle =
        typeof e.taskTitle === 'string' ? e.taskTitle.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
      const steps = normalizeStringList(e.steps, 16, 220);
      if (!appName || !taskTitle || steps.length === 0) continue;

      cleaned.push({
        id: typeof e.id === 'string' && e.id.trim() ? e.id.trim() : createGuideId(),
        appName,
        taskTitle,
        triggerPhrases: normalizeStringList(e.triggerPhrases, 10, 80),
        steps,
        notes:
          typeof e.notes === 'string' && e.notes.trim()
            ? e.notes.replace(/\s+/g, ' ').trim().slice(0, 240)
            : undefined,
        usageCount: Math.max(0, Number(e.usageCount) || 0),
        createdAt: Number(e.createdAt) || Date.now(),
        updatedAt: Number(e.updatedAt) || Date.now(),
      });
    }
    return cleaned.slice(0, MAX_GUIDES);
  } catch {
    return [];
  }
}

export function saveNavigationGuides(guides: NavigationGuide[]): void {
  if (typeof window === 'undefined') return;
  const trimmed = guides.slice(0, MAX_GUIDES);
  try {
    window.localStorage.setItem(STORAGE_NAVIGATION_GUIDES_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore quota error
  }
  notifyGuidesUpdated(trimmed);
}

export interface UpsertNavigationGuideInput {
  appName: string;
  taskTitle: string;
  steps: string[];
  triggerPhrases?: string[];
  notes?: string;
}

export function upsertNavigationGuide(
  input: UpsertNavigationGuideInput
): { guide: NavigationGuide; updatedExisting: boolean; allGuides: NavigationGuide[] } {
  const existing = loadNavigationGuides();
  const appName = input.appName.replace(/\s+/g, ' ').trim().slice(0, 60) || 'Android';
  const taskTitle = input.taskTitle.replace(/\s+/g, ' ').trim().slice(0, 120);
  const steps = normalizeStringList(input.steps, 16, 220);
  const triggerPhrases = normalizeStringList(input.triggerPhrases || [], 10, 80);
  const notes = input.notes?.replace(/\s+/g, ' ').trim().slice(0, 240) || undefined;

  if (!taskTitle || steps.length === 0) {
    throw new Error('Both taskTitle and at least one navigation step are required.');
  }

  const now = Date.now();
  const appLower = appName.toLowerCase();
  const taskLower = taskTitle.toLowerCase();

  let matchIndex = -1;
  for (let i = 0; i < existing.length; i++) {
    const item = existing[i];
    const sameApp = item.appName.toLowerCase() === appLower;
    if (!sameApp) continue;
    if (
      item.taskTitle.toLowerCase() === taskLower ||
      tokenOverlap(item.taskTitle, taskTitle) >= 0.72
    ) {
      matchIndex = i;
      break;
    }
  }

  if (matchIndex >= 0) {
    const prev = existing[matchIndex];
    const mergedTriggers = normalizeStringList(
      [...prev.triggerPhrases, ...triggerPhrases],
      10,
      80
    );
    const updatedGuide: NavigationGuide = {
      ...prev,
      appName,
      taskTitle,
      steps,
      triggerPhrases: mergedTriggers,
      notes: notes ?? prev.notes,
      updatedAt: now,
    };
    const nextList = [
      updatedGuide,
      ...existing.filter((_, idx) => idx !== matchIndex),
    ].slice(0, MAX_GUIDES);
    saveNavigationGuides(nextList);
    return { guide: updatedGuide, updatedExisting: true, allGuides: nextList };
  }

  const createdGuide: NavigationGuide = {
    id: createGuideId(),
    appName,
    taskTitle,
    triggerPhrases,
    steps,
    notes,
    usageCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  const nextList = [createdGuide, ...existing].slice(0, MAX_GUIDES);
  saveNavigationGuides(nextList);
  return { guide: createdGuide, updatedExisting: false, allGuides: nextList };
}

export function updateNavigationGuideById(
  id: string,
  updates: {
    appName: string;
    taskTitle: string;
    steps: string[];
    triggerPhrases?: string[];
    notes?: string;
  }
): NavigationGuide[] {
  const existing = loadNavigationGuides();
  const appName = updates.appName.replace(/\s+/g, ' ').trim().slice(0, 60);
  const taskTitle = updates.taskTitle.replace(/\s+/g, ' ').trim().slice(0, 120);
  const steps = normalizeStringList(updates.steps, 16, 220);
  if (!appName || !taskTitle || steps.length === 0) return existing;

  const now = Date.now();
  const nextList = existing.map((g) =>
    g.id === id
      ? {
          ...g,
          appName,
          taskTitle,
          steps,
          triggerPhrases:
            updates.triggerPhrases !== undefined
              ? normalizeStringList(updates.triggerPhrases, 10, 80)
              : g.triggerPhrases,
          notes:
            updates.notes !== undefined
              ? updates.notes.replace(/\s+/g, ' ').trim().slice(0, 240) || undefined
              : g.notes,
          updatedAt: now,
        }
      : g
  );
  saveNavigationGuides(nextList);
  return nextList;
}

export function deleteNavigationGuideById(id: string): NavigationGuide[] {
  const nextList = loadNavigationGuides().filter((g) => g.id !== id);
  saveNavigationGuides(nextList);
  return nextList;
}

export function clearAllNavigationGuides(): NavigationGuide[] {
  saveNavigationGuides([]);
  return [];
}

export function searchNavigationGuides(
  guides: NavigationGuide[],
  query: string,
  appFilter?: string
): NavigationGuide[] {
  const cleanQuery = query.trim().toLowerCase();
  const cleanApp = (appFilter || '').trim().toLowerCase();
  const queryTokens = tokenize(cleanQuery);

  const scored = guides
    .filter((g) => !cleanApp || g.appName.toLowerCase().includes(cleanApp))
    .map((guide) => {
      let score = 0;
      const haystack = `${guide.appName} ${guide.taskTitle} ${guide.triggerPhrases.join(' ')} ${guide.steps.join(' ')} ${guide.notes || ''}`.toLowerCase();
      if (cleanQuery && haystack.includes(cleanQuery)) {
        score += 10;
      }
      if (cleanQuery && guide.appName.toLowerCase().includes(cleanQuery)) {
        score += 6;
      }
      for (const tok of queryTokens) {
        if (guide.appName.toLowerCase().includes(tok)) score += 3.5;
        if (guide.taskTitle.toLowerCase().includes(tok)) score += 3;
        if (guide.triggerPhrases.some((p) => p.toLowerCase().includes(tok))) score += 3.5;
        if (guide.steps.some((s) => s.toLowerCase().includes(tok))) score += 1.5;
      }
      // Slight recency + usage tie-breaker
      score += Math.min(2, guide.usageCount * 0.2);
      return { guide, score };
    })
    .sort((a, b) => b.score - a.score || b.guide.updatedAt - a.guide.updatedAt);

  if (!cleanQuery) {
    return scored.map((s) => s.guide);
  }
  return scored.filter((s) => s.score > 0).map((s) => s.guide);
}

/**
 * Formats learned navigation playbooks into a compact prompt block automatically injected into
 * Chat, Live Voice, and Live Vision so JARVIS remembers user-taught navigation across restarts.
 */
export function buildNavigationGuidesPromptBlock(
  guides: NavigationGuide[],
  query = '',
  maxGuides = 10
): string {
  if (!guides.length) return '';

  const selected: NavigationGuide[] = [];
  const seenIds = new Set<string>();

  if (query.trim()) {
    const matched = searchNavigationGuides(guides, query);
    for (const g of matched) {
      if (selected.length >= maxGuides) break;
      selected.push(g);
      seenIds.add(g.id);
    }
  }

  // Always include most recently taught / frequently used guides up to maxGuides
  const sortedByRecency = [...guides].sort(
    (a, b) => b.updatedAt - a.updatedAt || b.usageCount - a.usageCount
  );
  for (const g of sortedByRecency) {
    if (selected.length >= maxGuides) break;
    if (seenIds.has(g.id)) continue;
    selected.push(g);
    seenIds.add(g.id);
  }

  if (!selected.length) return '';

  const lines = selected.map((g, idx) => {
    const numberedSteps = g.steps.map((s, i) => `${i + 1}) ${s}`).join(' -> ');
    const triggerNote =
      g.triggerPhrases.length > 0 ? ` [Triggers: ${g.triggerPhrases.slice(0, 4).join(', ')}]` : '';
    const extraNote = g.notes ? ` (Note: ${g.notes})` : '';
    return `${idx + 1}. [${g.appName}] ${g.taskTitle}${triggerNote}: ${numberedSteps}${extraNote}`;
  });

  return [
    'PERMANENT LEARNED APP NAVIGATION PLAYBOOKS (User already taught you these paths — ALWAYS follow these exact steps automatically without asking to be guided again):',
    ...lines,
  ].join('\n');
}
