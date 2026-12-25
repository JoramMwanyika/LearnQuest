import type { SubjectId } from '../types';

export type AdaptiveTier = 'gentle' | 'standard' | 'challenge';

export interface AdaptiveProfile {
  subjectId: SubjectId;
  abilityScore: number; // 0..100, starts at 50
  streak: number;
  recentAccuracy: boolean[]; // last 8 answers
  tier: AdaptiveTier;
  updatedAt: string;
}

const STORAGE_KEY = 'learnquest-adaptive-profiles';

function loadAll(): Record<string, AdaptiveProfile> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, AdaptiveProfile>) : {};
  } catch {
    return {};
  }
}

function saveAll(map: Record<string, AdaptiveProfile>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeTier(abilityScore: number): AdaptiveTier {
  if (abilityScore >= 72) return 'challenge';
  if (abilityScore <= 35) return 'gentle';
  return 'standard';
}

export function getAdaptiveProfile(subjectId: SubjectId): AdaptiveProfile {
  const all = loadAll();
  const existing = all[subjectId];
  if (existing) return existing;
  return {
    subjectId,
    abilityScore: 50,
    streak: 0,
    recentAccuracy: [],
    tier: 'standard',
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Updates the learner's adaptive ability score after an answer.
 * Brighter learners (fast streaks, high accuracy) smoothly unlock Challenge tier;
 * learners who struggle gently move to Gentle tier with extra scaffolding.
 */
export function recordAdaptiveOutcome(
  subjectId: SubjectId,
  correct: boolean,
  attemptsUsed = 1
): AdaptiveProfile {
  const prev = getAdaptiveProfile(subjectId);
  const recent = [...prev.recentAccuracy, correct].slice(-8);
  const nextStreak = correct ? prev.streak + 1 : 0;

  let delta = 0;
  if (correct) {
    delta = attemptsUsed === 1 ? 8 : 3;
    if (nextStreak >= 3) delta += 4;
  } else {
    delta = attemptsUsed >= 2 ? -9 : -4;
  }

  const nextScore = Math.max(10, Math.min(100, prev.abilityScore + delta));
  const next: AdaptiveProfile = {
    subjectId,
    abilityScore: nextScore,
    streak: nextStreak,
    recentAccuracy: recent,
    tier: computeTier(nextScore),
    updatedAt: new Date().toISOString(),
  };

  const all = loadAll();
  all[subjectId] = next;
  saveAll(all);
  return next;
}

export function getAdaptiveBadgeLabel(tier: AdaptiveTier, isSw = false): string {
  if (tier === 'challenge') return isSw ? '⚡ Kiwango cha Juu' : '⚡ Challenge Tier';
  if (tier === 'gentle') return isSw ? '🌱 Mwongozo Rahisi' : '🌱 Guided Tier';
  return isSw ? '🎯 Kiwango cha Kati' : '🎯 Standard Tier';
}
