import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyAdaptiveOutcome,
  createDefaultAdaptiveProfile,
  createQuestAttemptId,
  getAdaptiveBadgeLabel,
  makeAdaptiveRecordKey,
  PROMOTE_TO_CHALLENGE_STREAK,
  PROMOTE_TO_STANDARD_STREAK,
  selectTierReplacementActivity,
  transitionAdaptiveTier,
} from '../adaptive';
import { buildQuestPackFromPool, getTierPoolsForIsland } from '../discoveryHarbourQuest';
import { NUMBER_DOCK_TIER_POOLS } from '../numberDockQuest';
import {
  claimAdaptiveRecordKey,
  db,
  loadAdaptiveProfile,
  migrateLegacyAdaptiveProfiles,
  saveAdaptiveProfile,
} from '../../offline/db';

describe('Adaptive Tier State Machine', () => {
  it('drops immediately to gentle on 2 wrong tries and resets firstTryStreak', () => {
    const res = transitionAdaptiveTier({
      currentTier: 'challenge',
      currentFirstTryStreak: 4,
      correct: false,
      attemptsUsed: 2,
    });
    expect(res.nextTier).toBe('gentle');
    expect(res.nextFirstTryStreak).toBe(0);
    expect(res.changed).toBe(true);
  });

  it('requires 3 consecutive FIRST-TRY correct answers to promote gentle -> standard', () => {
    let tier: 'gentle' | 'standard' | 'challenge' = 'gentle';
    let streak = 0;

    for (let i = 1; i < PROMOTE_TO_STANDARD_STREAK; i += 1) {
      const r = transitionAdaptiveTier({
        currentTier: tier,
        currentFirstTryStreak: streak,
        correct: true,
        attemptsUsed: 1,
      });
      tier = r.nextTier;
      streak = r.nextFirstTryStreak;
      expect(tier).toBe('gentle');
    }

    const promo = transitionAdaptiveTier({
      currentTier: tier,
      currentFirstTryStreak: streak,
      correct: true,
      attemptsUsed: 1,
    });
    expect(promo.nextTier).toBe('standard');
    expect(promo.nextFirstTryStreak).toBe(0);
    expect(promo.changed).toBe(true);
  });

  it('requires 5 consecutive FIRST-TRY correct answers to promote standard -> challenge', () => {
    let tier: 'gentle' | 'standard' | 'challenge' = 'standard';
    let streak = 0;

    for (let i = 1; i < PROMOTE_TO_CHALLENGE_STREAK; i += 1) {
      const r = transitionAdaptiveTier({
        currentTier: tier,
        currentFirstTryStreak: streak,
        correct: true,
        attemptsUsed: 1,
      });
      tier = r.nextTier;
      streak = r.nextFirstTryStreak;
      expect(tier).toBe('standard');
    }

    const promo = transitionAdaptiveTier({
      currentTier: tier,
      currentFirstTryStreak: streak,
      correct: true,
      attemptsUsed: 1,
    });
    expect(promo.nextTier).toBe('challenge');
    expect(promo.changed).toBe(true);
  });

  it('resets firstTryStreak on retry-assisted correct answer (attemptsUsed > 1)', () => {
    const r = transitionAdaptiveTier({
      currentTier: 'standard',
      currentFirstTryStreak: 4,
      correct: true,
      attemptsUsed: 2,
    });
    expect(r.nextTier).toBe('standard');
    expect(r.nextFirstTryStreak).toBe(0);
    expect(r.changed).toBe(false);
  });

  it('never lets abilityScore override the state machine tier', () => {
    const prof = {
      ...createDefaultAdaptiveProfile('maths'),
      abilityScore: 99,
      tier: 'gentle' as const,
      firstTryStreak: 0,
    };
    // 1 first-try correct keeps tier at gentle even with abilityScore=99
    const { profile: afterOne } = applyAdaptiveOutcome(prof, {
      correct: true,
      attemptsUsed: 1,
      difficulty: 4,
      objectiveId: 'obj-math-patterns',
      kind: 'mcq',
    });
    expect(afterOne.tier).toBe('gentle');
    expect(afterOne.firstTryStreak).toBe(1);

    // 2 wrong tries drops to gentle even when abilityScore is 99
    const highProf = {
      ...createDefaultAdaptiveProfile('maths'),
      abilityScore: 99,
      tier: 'challenge' as const,
      firstTryStreak: 0,
    };
    const { profile: afterMiss } = applyAdaptiveOutcome(highProf, {
      correct: false,
      attemptsUsed: 2,
      difficulty: 1,
      objectiveId: 'obj-math-patterns',
      kind: 'match',
    });
    expect(afterMiss.tier).toBe('gentle');
  });

  it('treats 2 mistakes inside ordering or matching activities as a drop to gentle', () => {
    for (const kind of ['order', 'match'] as const) {
      const start = { ...createDefaultAdaptiveProfile('maths'), tier: 'standard' as const };
      const res = applyAdaptiveOutcome(start, {
        correct: false,
        attemptsUsed: 2,
        difficulty: 2,
        objectiveId: 'obj-math-equal-groups',
        kind,
        recordKey: `att-1:puzzle-ruins:${kind}-1`,
      });
      expect(res.profile.tier).toBe('gentle');
      expect(res.tierChanged).toBe(true);
    }
  });
});

describe('Number Dock Tier-Distinct Question Selection', () => {
  it('serves DIFFERENT questions to struggling (gentle) vs strong (challenge) learners', () => {
    const strugglingPack = buildQuestPackFromPool('maths', 'number-dock', [], {
      targetTier: 'gentle',
      targetDifficulty: 1,
      reviewObjectiveIds: [],
    });
    const strongPack = buildQuestPackFromPool('maths', 'number-dock', [], {
      targetTier: 'challenge',
      targetDifficulty: 4,
      reviewObjectiveIds: [],
    });

    expect(strugglingPack?.hasTierPools).toBe(true);
    expect(strongPack?.hasTierPools).toBe(true);

    const strugglingIds = strugglingPack!.checkpoints['trail-gate'].map(q => q.id);
    const strongIds = strongPack!.checkpoints['trail-gate'].map(q => q.id);

    // Quest lengths remain 4 / 4 / 5 / 5
    expect(strugglingPack!.checkpoints['trail-gate']).toHaveLength(4);
    expect(strugglingPack!.checkpoints['puzzle-ruins']).toHaveLength(4);
    expect(strugglingPack!.checkpoints['guardian-bridge']).toHaveLength(5);
    expect(strugglingPack!.checkpoints['final-crate']).toHaveLength(5);

    // Zero overlap between Guided and Challenge pools
    for (const id of strugglingIds) {
      expect(strongIds).not.toContain(id);
    }
  });

  it('replaces the next unanswered question with an easier same-skill item when dropping to gentle', () => {
    const tierPools = getTierPoolsForIsland('maths', 'number-dock');
    const swap = selectTierReplacementActivity({
      islandId: 'number-dock',
      tierPools,
      targetTier: 'gentle',
      objectiveId: 'obj-math-patterns',
      excludeIds: ['nd-s-1'],
    });
    expect(swap.adapted).toBe(true);
    expect(swap.activity).not.toBeNull();
    expect(swap.activity?.objectiveId).toBe('obj-math-patterns');
    expect(NUMBER_DOCK_TIER_POOLS.gentle.some(q => q.id === swap.activity?.id)).toBe(true);
  });

  it('logs a warning and does not pretend to adapt when an island lacks tier pools', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const swap = selectTierReplacementActivity({
      islandId: 'unknown-island',
      tierPools: undefined,
      targetTier: 'gentle',
      objectiveId: 'obj-x',
      excludeIds: [],
    });
    expect(swap.adapted).toBe(false);
    expect(swap.activity).toBeNull();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('provides English and Kiswahili text for every Number Dock tier item', () => {
    for (const tier of ['gentle', 'standard', 'challenge'] as const) {
      for (const item of NUMBER_DOCK_TIER_POOLS[tier]) {
        expect(item.prompt.length).toBeGreaterThan(5);
        expect(item.promptSw.length).toBeGreaterThan(5);
        expect(item.hint.length).toBeGreaterThan(3);
        expect(item.hintSw.length).toBeGreaterThan(3);
        expect(item.explanation.length).toBeGreaterThan(3);
        expect(item.explanationSw.length).toBeGreaterThan(3);
        expect(item.options?.length).toBeGreaterThanOrEqual(3);
        expect(item.optionsSw?.length).toBe(item.options?.length);
      }
    }
  });

  it('returns plain badge labels without abilityScore', () => {
    expect(getAdaptiveBadgeLabel('gentle', false)).toBe('Guided Tier');
    expect(getAdaptiveBadgeLabel('standard', false)).toBe('Standard Tier');
    expect(getAdaptiveBadgeLabel('challenge', false)).toBe('Challenge Tier');
    expect(getAdaptiveBadgeLabel('gentle', true)).toBe('Mwongozo Rahisi');
  });
});

describe('Dexie Persistence, Once-Only Keys & Migration', () => {
  beforeEach(async () => {
    await db.adaptiveProfiles.clear();
    await db.adaptiveRecordedKeys.clear();
  });

  it('blocks duplicate key on reload (same questAttemptId) and allows fresh key on retry (new questAttemptId)', async () => {
    const attempt1 = createQuestAttemptId('number-dock');
    const key1 = makeAdaptiveRecordKey(attempt1, 'trail-gate', 'nd-s-1');

    // First claim succeeds
    expect(await claimAdaptiveRecordKey(key1, 'maths', attempt1)).toBe(true);
    // Simulated reload with same questAttemptId -> blocked
    expect(await claimAdaptiveRecordKey(key1, 'maths', attempt1)).toBe(false);

    // Retry generates a new questAttemptId -> fresh key succeeds
    const attempt2 = createQuestAttemptId('number-dock');
    const key2 = makeAdaptiveRecordKey(attempt2, 'trail-gate', 'nd-s-1');
    expect(attempt2).not.toBe(attempt1);
    expect(await claimAdaptiveRecordKey(key2, 'maths', attempt2)).toBe(true);
  });

  it('saves and reloads adaptive profile from Dexie', async () => {
    const initial = createDefaultAdaptiveProfile('maths');
    const { profile } = applyAdaptiveOutcome(initial, {
      correct: false,
      attemptsUsed: 2,
      difficulty: 2,
      objectiveId: 'obj-math-patterns',
      recordKey: 'att-a:trail-gate:nd-s-1',
    });
    await saveAdaptiveProfile(profile);
    const reloaded = await loadAdaptiveProfile('maths');
    expect(reloaded.tier).toBe('gentle');
    expect(reloaded.firstTryStreak).toBe(0);
    expect(reloaded.evidence).toHaveLength(1);
  });

  it('migrates legacy localStorage adaptive profile into Dexie v7', async () => {
    const memStore = new Map<string, string>();
    const fakeLocalStorage = {
      getItem: (k: string) => memStore.get(k) ?? null,
      setItem: (k: string, v: string) => { memStore.set(k, v); },
      removeItem: (k: string) => { memStore.delete(k); },
    };
    const origWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { localStorage: fakeLocalStorage };

    fakeLocalStorage.setItem(
      'learnquest-adaptive-profiles',
      JSON.stringify({
        maths: {
          subjectId: 'maths',
          abilityScore: 68,
          streak: 2,
          tier: 'gentle',
          recentAccuracy: [true, false],
          evidence: [],
        },
      })
    );

    try {
      await migrateLegacyAdaptiveProfiles();
      const migrated = await db.adaptiveProfiles.get('maths');
      expect(migrated?.tier).toBe('gentle');
      expect(migrated?.abilityScore).toBe(68);
      expect(fakeLocalStorage.getItem('learnquest-adaptive-profiles')).toBeNull();
    } finally {
      (globalThis as { window?: unknown }).window = origWindow;
    }
  });
});
