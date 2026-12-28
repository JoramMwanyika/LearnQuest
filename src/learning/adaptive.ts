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
  abilityScore: number; // 0..100, starts at 50
  streak: number;
  recentAccuracy: boolean[];
  tier: AdaptiveTier;
  updatedAt: string;
  evidence: AdaptiveEvidence[];
}

export interface AdaptiveSummary {
  tier: AdaptiveTier;
  abilityScore: number;
  targetDifficulty: number;
  streak: number;
  recentAccuracyPct: number;
  totalAnswered: number;
  reviewObjectiveCount: number;
  autoHintOnFirstMiss: boolean;
}

const STORAGE_KEY = 'learnquest-adaptive-profiles';
const EVIDENCE_LIMIT = 48;

function loadAll(): Record<string, AdaptiveProfile> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<AdaptiveProfile>>;
    return Object.fromEntries(
      Object.entries(parsed).map(([key, value]) => [
        key,
        {
          subjectId: (value.subjectId ?? key) as SubjectId,
          abilityScore: typeof value.abilityScore === 'number' ? value.abilityScore : 50,
          streak: typeof value.streak === 'number' ? value.streak : 0,
          recentAccuracy: Array.isArray(value.recentAccuracy) ? value.recentAccuracy : [],
          tier: computeTier(typeof value.abilityScore === 'number' ? value.abilityScore : 50),
          updatedAt: value.updatedAt ?? new Date().toISOString(),
          evidence: Array.isArray(value.evidence) ? value.evidence : [],
        },
      ])
    ) as Record<string, AdaptiveProfile>;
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

export function getTargetDifficulty(abilityScore: number): number {
  if (abilityScore < 28) return 1;
  if (abilityScore < 48) return 2;
  if (abilityScore < 70) return 3;
  return 4;
}

export function getAdaptiveProfile(subjectId: SubjectId): AdaptiveProfile {
  const existing = loadAll()[subjectId];
  if (existing) {
    return {
      ...existing,
      evidence: existing.evidence ?? [],
      recentAccuracy: existing.recentAccuracy ?? [],
      tier: computeTier(existing.abilityScore),
    };
  }
  return {
    subjectId,
    abilityScore: 50,
    streak: 0,
    recentAccuracy: [],
    tier: 'standard',
    updatedAt: new Date().toISOString(),
    evidence: [],
  };
}

/**
 * Computes recency-weighted review priority for objectives the learner missed.
 * Recent misses weigh more heavily than older ones; subsequent correct answers
 * reduce an objective's review urgency.
 */
export function getReviewObjectiveIds(profile: AdaptiveProfile): string[] {
  const recentEvidence = profile.evidence.slice(-24);
  const scores = new Map<string, number>();

  recentEvidence.forEach((item, idx) => {
    if (!item.objectiveId || item.objectiveId === 'unknown') return;
    // Recency weight increases smoothly from 0.6 (oldest) to 1.4 (most recent)
    const recencyWeight = 0.6 + (idx / Math.max(1, recentEvidence.length - 1)) * 0.8;
    const prev = scores.get(item.objectiveId) ?? 0;

    if (!item.correct) {
      scores.set(item.objectiveId, prev + 1.2 * recencyWeight);
    } else if (item.attemptsUsed >= 2) {
      // Correct only after a hint/retry: gently lower urgency rather than clearing it
      scores.set(item.objectiveId, Math.max(0, prev - 0.35 * recencyWeight));
    } else if (prev > 0) {
      // Clean first-try answer clears urgency faster
      scores.set(item.objectiveId, Math.max(0, prev - 1.0 * recencyWeight));
    }
  });

  return [...scores.entries()]
    .filter(([, urgency]) => urgency > 0.25)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}

/**
 * Returns accuracy stats grouped by activity kind (`mcq`, `order`, `match`, `short-problem`)
 * so lessons can emphasize formats the learner needs more practice with.
 */
export function getActivityKindStats(
  profile: AdaptiveProfile
): Record<AdaptiveActivityKind, { attempted: number; correct: number; accuracyPct: number }> {
  const base: Record<AdaptiveActivityKind, { attempted: number; correct: number; accuracyPct: number }> = {
    mcq: { attempted: 0, correct: 0, accuracyPct: 0 },
    order: { attempted: 0, correct: 0, accuracyPct: 0 },
    match: { attempted: 0, correct: 0, accuracyPct: 0 },
    'short-problem': { attempted: 0, correct: 0, accuracyPct: 0 },
  };
  for (const item of profile.evidence) {
    const bucket = base[item.kind] ?? base.mcq;
    bucket.attempted += 1;
    if (item.correct) bucket.correct += 1;
  }
  for (const key of Object.keys(base) as AdaptiveActivityKind[]) {
    const b = base[key];
    b.accuracyPct = b.attempted > 0 ? Math.round((b.correct / b.attempted) * 100) : 0;
  }
  return base;
}

export function getAdaptiveSummary(profile: AdaptiveProfile): AdaptiveSummary {
  const recent = profile.recentAccuracy;
  const recentAccuracyPct =
    recent.length > 0
      ? Math.round((recent.filter(Boolean).length / recent.length) * 100)
      : 0;
  return {
    tier: profile.tier,
    abilityScore: profile.abilityScore,
    targetDifficulty: getTargetDifficulty(profile.abilityScore),
    streak: profile.streak,
    recentAccuracyPct,
    totalAnswered: profile.evidence.length,
    reviewObjectiveCount: getReviewObjectiveIds(profile).length,
    autoHintOnFirstMiss: profile.tier === 'gentle',
  };
}

/**
 * Records an answer outcome using difficulty-weighted Elo-style scoring.
 * A correct harder question raises ability more than an easy recall question;
 * a missed harder question lowers ability less than missing an easy question.
 */
export function recordAdaptiveOutcome(
  subjectId: SubjectId,
  outcome: {
    correct: boolean;
    attemptsUsed?: number;
    difficulty?: number;
    objectiveId?: string;
    topic?: string;
    kind?: AdaptiveActivityKind;
  }
): AdaptiveProfile {
  const prev = getAdaptiveProfile(subjectId);
  const attemptsUsed = Math.max(1, outcome.attemptsUsed ?? 1);
  const difficulty = Math.max(1, Math.min(4, outcome.difficulty ?? 2));
  const correct = outcome.correct;
  const recent = [...prev.recentAccuracy, correct].slice(-8);
  const streak = correct ? prev.streak + 1 : 0;

  const expected = 0.65 - (difficulty - 1) * 0.1;
  const observed = correct ? (attemptsUsed === 1 ? 1 : attemptsUsed === 2 ? 0.72 : 0.55) : 0;
  // Slightly faster responsiveness early on, stabilizing as more evidence is collected
  const confidence = Math.min(0.18, 0.08 + prev.evidence.length * 0.002);
  const streakBonus = correct && streak >= 3 ? 2 : 0;
  const delta = Math.round(((observed - expected) * 24 * confidence) / 0.12) + streakBonus;
  const nextScore = Math.max(10, Math.min(100, prev.abilityScore + delta));

  const evidence: AdaptiveEvidence[] = [
    ...prev.evidence,
    {
      objectiveId: outcome.objectiveId ?? 'unknown',
      topic: outcome.topic ?? '',
      kind: outcome.kind ?? 'mcq',
      difficulty,
      correct,
      attemptsUsed,
      answeredAt: new Date().toISOString(),
    },
  ].slice(-EVIDENCE_LIMIT);

  const next: AdaptiveProfile = {
    subjectId,
    abilityScore: nextScore,
    streak,
    recentAccuracy: recent,
    tier: computeTier(nextScore),
    updatedAt: new Date().toISOString(),
    evidence,
  };

  const all = loadAll();
  all[subjectId] = next;
  saveAll(all);
  return next;
}

export function getAdaptiveBadgeLabel(tier: AdaptiveTier, isSw = false): string {
  if (tier === 'challenge') return isSw ? 'Kiwango cha Juu' : 'Challenge Tier';
  if (tier === 'gentle') return isSw ? 'Mwongozo Rahisi' : 'Guided Tier';
  return isSw ? 'Kiwango cha Kati' : 'Standard Tier';
}
