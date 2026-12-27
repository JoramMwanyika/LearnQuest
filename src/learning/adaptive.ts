import type { SubjectId } from '../types';

export type AdaptiveTier = 'gentle' | 'standard' | 'challenge';
export type AdaptiveActivityKind = 'mcq' | 'order' | 'match' | 'short-problem';

export interface AdaptiveEvidence {
  objectiveId: string;
  topic: string;
  kind: AdaptiveActivityKind;
  difficulty: number;
  correct: boolean;
  attemptsUsed: number;
  answeredAt: string;
}

export interface AdaptiveProfile {
  subjectId: SubjectId;
  abilityScore: number;
  streak: number;
  recentAccuracy: boolean[];
  tier: AdaptiveTier;
  updatedAt: string;
  evidence: AdaptiveEvidence[];
}

const STORAGE_KEY = 'learnquest-adaptive-profiles';
const EVIDENCE_LIMIT = 48;

function loadAll(): Record<string, AdaptiveProfile> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<AdaptiveProfile>>;
    return Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, {
      ...value,
      evidence: Array.isArray(value.evidence) ? value.evidence : [],
      recentAccuracy: Array.isArray(value.recentAccuracy) ? value.recentAccuracy : [],
    }])) as Record<string, AdaptiveProfile>;
  } catch {
    return {};
  }
}

function saveAll(map: Record<string, AdaptiveProfile>): void {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch { /* Ignore storage quota errors. */ }
}

export function computeTier(abilityScore: number): AdaptiveTier {
  if (abilityScore >= 72) return 'challenge';
  if (abilityScore <= 35) return 'gentle';
  return 'standard';
}

export function getTargetDifficulty(abilityScore: number): number {
  if (abilityScore < 28) return 1;
  if (abilityScore < 48) return 2;
  if (abilityScore < 70) return 3;
  return 4;
}

export function getAdaptiveProfile(subjectId: SubjectId): AdaptiveProfile {
  const existing = loadAll()[subjectId];
  if (existing) return { ...existing, evidence: existing.evidence ?? [] };
  return { subjectId, abilityScore: 50, streak: 0, recentAccuracy: [], tier: 'standard', updatedAt: new Date().toISOString(), evidence: [] };
}

export function getReviewObjectiveIds(profile: AdaptiveProfile): string[] {
  const counts = new Map<string, number>();
  for (const item of profile.evidence.slice(-24)) {
    if (!item.correct) counts.set(item.objectiveId, (counts.get(item.objectiveId) ?? 0) + 1);
    else if (counts.has(item.objectiveId)) counts.set(item.objectiveId, Math.max(0, (counts.get(item.objectiveId) ?? 0) - 1));
  }
  return [...counts.entries()].filter(([, misses]) => misses > 0).sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

export function recordAdaptiveOutcome(
  subjectId: SubjectId,
  outcome: { correct: boolean; attemptsUsed?: number; difficulty?: number; objectiveId?: string; topic?: string; kind?: AdaptiveActivityKind }
): AdaptiveProfile {
  const prev = getAdaptiveProfile(subjectId);
  const attemptsUsed = Math.max(1, outcome.attemptsUsed ?? 1);
  const difficulty = Math.max(1, Math.min(4, outcome.difficulty ?? 2));
  const correct = outcome.correct;
  const recent = [...prev.recentAccuracy, correct].slice(-8);
  const streak = correct ? prev.streak + 1 : 0;

  // Score evidence relative to difficulty so a correct mastery item means more
  // than an easy recall item, while an incorrect mastery item is less punitive.
  const expected = 0.65 - (difficulty - 1) * 0.1;
  const observed = correct ? (attemptsUsed === 1 ? 1 : attemptsUsed === 2 ? 0.72 : 0.55) : 0;
  const confidence = Math.min(0.18, 0.06 + prev.evidence.length * 0.002);
  const delta = Math.round((observed - expected) * 24 * confidence / 0.12);
  const nextScore = Math.max(10, Math.min(100, prev.abilityScore + delta));
  const evidence: AdaptiveEvidence[] = [...prev.evidence, {
    objectiveId: outcome.objectiveId ?? 'unknown', topic: outcome.topic ?? '', kind: outcome.kind ?? 'mcq',
    difficulty, correct, attemptsUsed, answeredAt: new Date().toISOString(),
  }].slice(-EVIDENCE_LIMIT);
  const next: AdaptiveProfile = { subjectId, abilityScore: nextScore, streak, recentAccuracy: recent,
    tier: computeTier(nextScore), updatedAt: new Date().toISOString(), evidence };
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
