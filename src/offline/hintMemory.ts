export type HintSignalReason = 'wrong-answer' | 'kito-help';

export interface HintSignalRecord {
  questionId: string;
  islandId: string;
  topic: string;
  topicSw?: string;
  prompt: string;
  kind: 'mcq' | 'order' | 'match' | 'short-problem';
  wrongCount: number;
  kitoHelpCount: number;
  misconceptionIds: string[];
  lastMissedAt: number;
  /** Timestamp of the last time Bedrock upgraded hints for this record. */
  lastUpgradedAt?: number;
}

export interface ImprovedHintPack {
  questionId: string;
  islandId: string;
  topic: string;
  en: string[];
  sw: string[];
  source: 'bedrock';
  generatedAt: number;
}

interface HintMemoryStore {
  signals: Record<string, HintSignalRecord>;
  cachedHints: Record<string, ImprovedHintPack>;
}

const STORAGE_KEY = 'learnquest_hint_memory_v1';
const MAX_SIGNALS = 120;
const MAX_SYNC_BATCH = 6;

let memoryFallback: HintMemoryStore = { signals: {}, cachedHints: {} };

function readStore(): HintMemoryStore {
  if (typeof window === 'undefined' || !window.localStorage) {
    return memoryFallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { signals: {}, cachedHints: {} };
    const parsed = JSON.parse(raw) as Partial<HintMemoryStore>;
    return {
      signals: parsed.signals && typeof parsed.signals === 'object' ? parsed.signals : {},
      cachedHints:
        parsed.cachedHints && typeof parsed.cachedHints === 'object' ? parsed.cachedHints : {},
    };
  } catch {
    return { signals: {}, cachedHints: {} };
  }
}

function writeStore(store: HintMemoryStore): void {
  // Trim oldest signal records if the log grows large
  const entries = Object.values(store.signals);
  if (entries.length > MAX_SIGNALS) {
    entries
      .sort((a, b) => a.lastMissedAt - b.lastMissedAt)
      .slice(0, entries.length - MAX_SIGNALS)
      .forEach(old => {
        delete store.signals[old.questionId];
      });
  }

  if (typeof window === 'undefined' || !window.localStorage) {
    memoryFallback = store;
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    memoryFallback = store;
  }
}

/**
 * Records an anonymous learning signal (wrong answer or Kito help request)
 * locally so Amazon Bedrock can craft better bilingual offline analogies
 * when the device reconnects. Zero learner identity is stored.
 */
export function recordHintSignal(params: {
  questionId: string;
  islandId: string;
  topic: string;
  topicSw?: string;
  prompt: string;
  kind: 'mcq' | 'order' | 'match' | 'short-problem';
  reason: HintSignalReason;
  misconceptionId?: string;
  now?: number;
}): HintSignalRecord {
  const store = readStore();
  const now = params.now ?? Date.now();
  const existing = store.signals[params.questionId];

  const misconceptionIds = new Set(existing?.misconceptionIds ?? []);
  if (params.misconceptionId?.trim()) {
    misconceptionIds.add(params.misconceptionId.trim());
  }

  const updated: HintSignalRecord = {
    questionId: params.questionId,
    islandId: params.islandId,
    topic: params.topic,
    topicSw: params.topicSw ?? existing?.topicSw,
    prompt: params.prompt.slice(0, 320),
    kind: params.kind,
    wrongCount: (existing?.wrongCount ?? 0) + (params.reason === 'wrong-answer' ? 1 : 0),
    kitoHelpCount: (existing?.kitoHelpCount ?? 0) + (params.reason === 'kito-help' ? 1 : 0),
    misconceptionIds: [...misconceptionIds].slice(0, 6),
    lastMissedAt: now,
    lastUpgradedAt: existing?.lastUpgradedAt,
  };

  store.signals[params.questionId] = updated;
  writeStore(store);
  return updated;
}

/**
 * Returns the highest-priority anonymous missed items that do NOT yet have
 * up-to-date Bedrock-upgraded hints (i.e. never upgraded, or missed again
 * after the previous upgrade).
 */
export function getPendingHintSyncItems(limit = MAX_SYNC_BATCH): HintSignalRecord[] {
  const store = readStore();
  return Object.values(store.signals)
    .filter(s => !s.lastUpgradedAt || s.lastMissedAt > s.lastUpgradedAt)
    .sort((a, b) => {
      const scoreA = a.wrongCount * 2 + a.kitoHelpCount;
      const scoreB = b.wrongCount * 2 + b.kitoHelpCount;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.lastMissedAt - a.lastMissedAt;
    })
    .slice(0, Math.max(1, Math.min(limit, MAX_SYNC_BATCH)));
}

/**
 * Saves validated Bedrock-generated bilingual offline hint packs locally and
 * marks their source signals as upgraded.
 */
export function saveImprovedHintPacks(packs: ImprovedHintPack[], now = Date.now()): number {
  if (!packs.length) return 0;
  const store = readStore();
  let saved = 0;

  for (const pack of packs) {
    const en = pack.en.map(s => s.trim()).filter(Boolean).slice(0, 4);
    const sw = pack.sw.map(s => s.trim()).filter(Boolean).slice(0, 4);
    if (!pack.questionId || (en.length === 0 && sw.length === 0)) continue;

    store.cachedHints[pack.questionId] = {
      questionId: pack.questionId,
      islandId: pack.islandId,
      topic: pack.topic,
      en,
      sw,
      source: 'bedrock',
      generatedAt: pack.generatedAt || now,
    };

    if (store.signals[pack.questionId]) {
      store.signals[pack.questionId].lastUpgradedAt = now;
    }
    saved += 1;
  }

  writeStore(store);
  return saved;
}

/**
 * Looks up Bedrock-upgraded offline hints first by exact `questionId`,
 * falling back to the most recent upgraded pack on the same island + topic.
 */
export function getImprovedHintPack(
  questionId: string | undefined,
  islandId: string,
  topic: string | undefined
): ImprovedHintPack | null {
  const store = readStore();
  if (questionId && store.cachedHints[questionId]) {
    return store.cachedHints[questionId];
  }

  if (topic?.trim()) {
    const cleanTopic = topic.trim().toLowerCase();
    const topicMatch = Object.values(store.cachedHints)
      .filter(h => h.islandId === islandId && h.topic.trim().toLowerCase() === cleanTopic)
      .sort((a, b) => b.generatedAt - a.generatedAt)[0];
    if (topicMatch) return topicMatch;
  }

  return null;
}

export function clearHintMemoryForTests(): void {
  memoryFallback = { signals: {}, cachedHints: {} };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export function getHintMemoryStats(): {
  recordedMistakes: number;
  pendingSyncCount: number;
  upgradedHintPacks: number;
} {
  const store = readStore();
  return {
    recordedMistakes: Object.keys(store.signals).length,
    pendingSyncCount: getPendingHintSyncItems(MAX_SYNC_BATCH).length,
    upgradedHintPacks: Object.keys(store.cachedHints).length,
  };
}
