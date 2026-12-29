import type { SubjectId } from '../types';
import type { QuestActivityItem } from './discoveryHarbourQuest';

export type AdaptiveTier = 'gentle' | 'standard' | 'challenge';
export type AdaptiveActivityKind = 'mcq' | 'order' | 'match' | 'short-problem';

export interface AdaptiveEvidence {
  recordKey?: string;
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
  /** Descriptive telemetry only — NEVER overrides the tier state machine. */
  abilityScore: number;
  /** Total consecutive correct answers (first-try OR retry). */
  streak: number;
  /** Consecutive CLEAN first-try correct answers — drives tier promotions ONLY. */
  firstTryStreak: number;
  recentAccuracy: boolean[];
  /** Decided exclusively by the state machine. */
  tier: AdaptiveTier;
  updatedAt: string;
  evidence: AdaptiveEvidence[];
}

export interface AdaptiveSummary {
  tier: AdaptiveTier;
  abilityScore: number;
  targetDifficulty: number;
  streak: number;
  firstTryStreak: number;
  recentAccuracyPct: number;
  totalAnswered: number;
  reviewObjectiveCount: number;
  autoHintOnFirstMiss: boolean;
}

export const PROMOTE_TO_STANDARD_STREAK = 3;
export const PROMOTE_TO_CHALLENGE_STREAK = 5;
const EVIDENCE_LIMIT = 60;

/**
 * Pure state-machine transition rule.
 * Tier is decided ONLY by this function — `abilityScore` never overrides it:
 * - 2 wrong tries on one activity (`!correct` or `failedByTwoMistakes`) => immediately `gentle`.
 * - Any miss or retry-assisted answer resets `firstTryStreak` to 0.
 * - From `gentle`, 3 consecutive correct FIRST-TRY answers => `standard` (resets streak to 0).
 * - From `standard`, 5 consecutive correct FIRST-TRY answers => `challenge`.
 */
export function transitionAdaptiveTier(params: {
  currentTier: AdaptiveTier;
  currentFirstTryStreak: number;
  correct: boolean;
  attemptsUsed: number;
}): { nextTier: AdaptiveTier; nextFirstTryStreak: number; changed: boolean } {
  const { currentTier, currentFirstTryStreak, correct, attemptsUsed } = params;

  // Immediate drop to Guided on 2 wrong tries on one activity
  if (!correct && attemptsUsed >= 2) {
    return {
      nextTier: 'gentle',
      nextFirstTryStreak: 0,
      changed: currentTier !== 'gentle',
    };
  }

  // First wrong try or a retry-assisted correct answer breaks the first-try streak
  if (!correct || attemptsUsed > 1) {
    return {
      nextTier: currentTier,
      nextFirstTryStreak: 0,
      changed: false,
    };
  }

  // Clean first-try correct answer
  const nextStreak = currentFirstTryStreak + 1;
  if (currentTier === 'gentle' && nextStreak >= PROMOTE_TO_STANDARD_STREAK) {
    return { nextTier: 'standard', nextFirstTryStreak: 0, changed: true };
  }
  if (currentTier === 'standard' && nextStreak >= PROMOTE_TO_CHALLENGE_STREAK) {
    return { nextTier: 'challenge', nextFirstTryStreak: 0, changed: true };
  }

  return {
    nextTier: currentTier,
    nextFirstTryStreak: nextStreak,
    changed: false,
  };
}

/**
 * Builds the canonical once-only adaptive key tied to a quest attempt ID.
 * A page reload reuses the same `questAttemptId` (preventing duplicate recording),
 * while a retry generates a new `questAttemptId` (yielding fresh keys).
 */
export function makeAdaptiveRecordKey(
  questAttemptId: string,
  checkpointId: string,
  activityId: string
): string {
  return `${questAttemptId}:${checkpointId}:${activityId}`;
}

export function createQuestAttemptId(islandId: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `att-${islandId}-${Date.now()}-${rand}`;
}

export function createDefaultAdaptiveProfile(subjectId: SubjectId): AdaptiveProfile {
  return {
    subjectId,
    abilityScore: 50,
    streak: 0,
    firstTryStreak: 0,
    recentAccuracy: [],
    tier: 'standard',
    updatedAt: new Date().toISOString(),
    evidence: [],
  };
}

export function getTargetDifficultyForTier(tier: AdaptiveTier): number {
  if (tier === 'gentle') return 1;
  if (tier === 'challenge') return 4;
  return 2;
}

/**
 * Applies an answer outcome to an AdaptiveProfile purely (no storage side effects).
 * Caller persists the returned profile and `recordKey` in Dexie.
 */
export function applyAdaptiveOutcome(
  prev: AdaptiveProfile,
  outcome: {
    correct: boolean;
    attemptsUsed?: number;
    difficulty?: number;
    objectiveId?: string;
    topic?: string;
    kind?: AdaptiveActivityKind;
    recordKey?: string;
  }
): { profile: AdaptiveProfile; tierChanged: boolean; duplicate: boolean } {
  const attemptsUsed = Math.max(1, outcome.attemptsUsed ?? 1);
  const difficulty = Math.max(1, Math.min(4, outcome.difficulty ?? 2));
  const correct = outcome.correct;

  if (outcome.recordKey && prev.evidence.some(e => e.recordKey === outcome.recordKey)) {
    return { profile: prev, tierChanged: false, duplicate: true };
  }

  const transition = transitionAdaptiveTier({
    currentTier: prev.tier,
    currentFirstTryStreak: prev.firstTryStreak ?? 0,
    correct,
    attemptsUsed,
  });

  // Descriptive ability score telemetry — NEVER used to decide `tier`.
  const expected = 0.65 - (difficulty - 1) * 0.1;
  const observed = correct ? (attemptsUsed === 1 ? 1 : attemptsUsed === 2 ? 0.72 : 0.55) : 0;
  const confidence = Math.min(0.18, 0.08 + prev.evidence.length * 0.002);
  const delta = Math.round(((observed - expected) * 24 * confidence) / 0.12);
  const nextScore = Math.max(10, Math.min(100, prev.abilityScore + delta));

  const recent = [...prev.recentAccuracy, correct].slice(-8);
  const streak = correct ? prev.streak + 1 : 0;
  const evidence: AdaptiveEvidence[] = [
    ...prev.evidence,
    {
      recordKey: outcome.recordKey,
      objectiveId: outcome.objectiveId ?? 'unknown',
      topic: outcome.topic ?? '',
      kind: outcome.kind ?? 'mcq',
      difficulty,
      correct,
      attemptsUsed,
      answeredAt: new Date().toISOString(),
    },
  ].slice(-EVIDENCE_LIMIT);

  return {
    tierChanged: transition.changed,
    duplicate: false,
    profile: {
      subjectId: prev.subjectId,
      abilityScore: nextScore,
      streak,
      firstTryStreak: transition.nextFirstTryStreak,
      recentAccuracy: recent,
      tier: transition.nextTier,
      updatedAt: new Date().toISOString(),
      evidence,
    },
  };
}

/**
 * Computes recency-weighted review priority for objectives the learner missed.
 */
export function getReviewObjectiveIds(profile: AdaptiveProfile): string[] {
  const recentEvidence = profile.evidence.slice(-24);
  const scores = new Map<string, number>();

  recentEvidence.forEach((item, idx) => {
    if (!item.objectiveId || item.objectiveId === 'unknown') return;
    const recencyWeight = 0.6 + (idx / Math.max(1, recentEvidence.length - 1)) * 0.8;
    const prev = scores.get(item.objectiveId) ?? 0;

    if (!item.correct) {
      scores.set(item.objectiveId, prev + 1.2 * recencyWeight);
    } else if (item.attemptsUsed >= 2) {
      scores.set(item.objectiveId, Math.max(0, prev - 0.35 * recencyWeight));
    } else if (prev > 0) {
      scores.set(item.objectiveId, Math.max(0, prev - 1.0 * recencyWeight));
    }
  });

  return [...scores.entries()]
    .filter(([, urgency]) => urgency > 0.25)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}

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
    targetDifficulty: getTargetDifficultyForTier(profile.tier),
    streak: profile.streak,
    firstTryStreak: profile.firstTryStreak ?? 0,
    recentAccuracyPct,
    totalAnswered: profile.evidence.length,
    reviewObjectiveCount: getReviewObjectiveIds(profile).length,
    autoHintOnFirstMiss: profile.tier === 'gentle',
  };
}

/**
 * Selects a distinct replacement activity from the requested tier pool,
 * preferring the same `objectiveId` and avoiding already-used IDs.
 * If no distinct tier pool is available for the island, logs a warning and
 * returns `null` rather than pretending to adapt.
 */
export function selectTierReplacementActivity(params: {
  islandId: string;
  tierPools?: Record<AdaptiveTier, QuestActivityItem[]>;
  targetTier: AdaptiveTier;
  objectiveId: string;
  excludeIds: string[];
}): { activity: QuestActivityItem | null; adapted: boolean; reason?: string } {
  const res = selectRemainingTierActivities({ ...params, count: 1 });
  return {
    activity: res.activities[0] ?? null,
    adapted: res.adapted,
    reason: res.reason,
  };
}

/**
 * Selects `count` replacement activities for ALL remaining unanswered slots
 * when a learner's tier changes (drop OR promotion). Prefers items matching
 * `objectiveId` first, then avoids `excludeIds`. If no tier pool exists,
 * logs a warning and returns an empty array instead of pretending to adapt.
 */
export function selectRemainingTierActivities(params: {
  islandId: string;
  tierPools?: Record<AdaptiveTier, QuestActivityItem[]>;
  targetTier: AdaptiveTier;
  objectiveId: string;
  count: number;
  excludeIds: string[];
  checkpointId?: string;
  slotKinds?: AdaptiveActivityKind[];
}): { activities: QuestActivityItem[]; adapted: boolean; reason?: string } {
  const { islandId, tierPools, targetTier, objectiveId, count, excludeIds, checkpointId, slotKinds } = params;
  if (count <= 0) return { activities: [], adapted: true };
  if (!tierPools) {
    const reason = `Island "${islandId}" has no tier-distinct pool for "${targetTier}"`;
    console.warn(`[Adaptive] ${reason}`);
    return { activities: [], adapted: false, reason };
  }

  const pool = tierPools[targetTier] ?? [];
  if (pool.length === 0) {
    const reason = `Island "${islandId}" has an empty "${targetTier}" pool`;
    console.warn(`[Adaptive] ${reason}`);
    return { activities: [], adapted: false, reason };
  }

  const excludeSet = new Set(excludeIds);
  const pickedIds = new Set<string>();

  const prioritize = (list: QuestActivityItem[]) => [
    ...list.filter(item => item.objectiveId === objectiveId),
    ...list.filter(item => item.objectiveId !== objectiveId),
  ];

  // Strict per-slot selection when checkpointId or slotKinds are provided:
  // replacement items MUST stay in the same gate and activity kind.
  if (checkpointId || (slotKinds && slotKinds.length > 0)) {
    const activities: QuestActivityItem[] = [];
    for (let i = 0; i < count; i += 1) {
      const wantedKind = slotKinds?.[i];
      const strict = pool.filter(
        item =>
          (!checkpointId || item.checkpointId === checkpointId) &&
          (!wantedKind || item.kind === wantedKind)
      );
      if (strict.length === 0) {
        const reason = `Island "${islandId}" tier "${targetTier}" lacks "${checkpointId ?? '*'}:${wantedKind ?? '*'}"`;
        console.warn(`[Adaptive] ${reason}`);
        return { activities: [], adapted: false, reason };
      }
      const unused = strict.filter(item => !excludeSet.has(item.id) && !pickedIds.has(item.id));
      const fallback = strict.filter(item => !pickedIds.has(item.id));
      const chosen = prioritize(unused)[0] ?? prioritize(fallback)[0] ?? strict[i % strict.length];
      pickedIds.add(chosen.id);
      activities.push(chosen);
    }
    return { activities, adapted: true };
  }

  const unused = pool.filter(item => !excludeSet.has(item.id));
  const used = pool.filter(item => excludeSet.has(item.id));

  const ordered = [...prioritize(unused), ...prioritize(used)];
  const activities: QuestActivityItem[] = [];
  for (let i = 0; i < count; i += 1) {
    activities.push(ordered[i % ordered.length]);
  }
  return { activities, adapted: true };
}

export function getAdaptiveBadgeLabel(tier: AdaptiveTier, isSw = false): string {
  if (tier === 'challenge') return isSw ? 'Kiwango cha Juu' : 'Challenge Tier';
  if (tier === 'gentle') return isSw ? 'Mwongozo Rahisi' : 'Guided Tier';
  return isSw ? 'Kiwango cha Kati' : 'Standard Tier';
}
