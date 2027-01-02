import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { db, loadSeenQuestionIds } from '../../offline/db';
import {
  buildQuestPackFromPool,
  getTierPoolsForIsland,
  isValidCheckpointSequence,
  type QuestActivityItem,
} from '../discoveryHarbourQuest';
import { selectRemainingTierActivities } from '../adaptive';
import {
  QUEST_CHECKPOINTS,
  getQuestCheckpointsForIsland,
} from '../treasureQuest';

const MATHS_ISLANDS = [
  'number-dock',
  'fraction-falls',
  'shape-shore',
  'data-dunes',
  'ratio-reef',
  'algebra-atoll',
] as const;

describe('Gate structure selection rules', () => {
  it('returns 3/3/3/5 checkpoints for ALL islands (Maths, Discovery Harbour, and generic subjects)', () => {
    expect(QUEST_CHECKPOINTS.map(c => c.questionCount)).toEqual([3, 3, 3, 5]);
    expect(QUEST_CHECKPOINTS[0].tagEn).toBe('Light 3 lanterns');
    expect(QUEST_CHECKPOINTS[0].tagSw).toBe('Taa 3');

    const scienceCps = getQuestCheckpointsForIsland('harbour');
    expect(scienceCps.map(c => c.questionCount)).toEqual([3, 3, 3, 5]);

    for (const id of MATHS_ISLANDS) {
      const mathsCps = getQuestCheckpointsForIsland(id);
      expect(mathsCps.map(c => c.questionCount), id).toEqual([3, 3, 3, 5]);
      expect(mathsCps[0].tagEn, id).toBe('Light 3 lanterns');
      expect(mathsCps[0].tagSw, id).toBe('Taa 3');
    }

    // Discovery Harbour (science) enforces strict 3/3/3/5 gate separation with NO mcq in Puzzle Ruins
    const dhPack = buildQuestPackFromPool('science', 'harbour', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
    })!;
    expect(dhPack.checkpoints['trail-gate'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'mcq']);
    expect(dhPack.checkpoints['puzzle-ruins'].map(q => q.kind)).toEqual(['order', 'match', 'short-problem']);
    expect(dhPack.checkpoints['guardian-bridge']).toHaveLength(3);
    expect(dhPack.checkpoints['final-crate']).toHaveLength(5);

    // Generic non-Maths islands also get strict 3/3/3/5 gate separation
    const mkQ = (id: string, obj: string, topic: string, text: string, opts: string[], diff: 1 | 2 | 3) => ({
      questionId: id,
      grade: 7 as const,
      subject: 'english' as const,
      islandId: 'grammar-cove',
      objectiveId: obj,
      topic,
      learningObjective: topic,
      difficulty: diff,
      difficultyLabel: 'Recall' as const,
      misconceptionTag: 'none',
      masteryClassification: 'foundational' as const,
      type: 'multiple-choice' as const,
      questionText: text,
      options: opts,
      correctAnswer: 0,
      hint: 'Check meaning',
      explanation: 'Definition match.',
      curriculumTag: 'test',
      reviewStatus: 'draft' as const,
    });
    const genericPack = buildQuestPackFromPool('english', 'grammar-cove', [
      mkQ('g1', 'o1', 'Nouns', 'A noun is a?', ['Naming word', 'Action word', 'Describing word'], 1),
      mkQ('g2', 'o2', 'Verbs', 'A verb is a?', ['Action word', 'Place', 'Number'], 2),
      mkQ('g3', 'o3', 'Adjectives', 'An adjective describes a?', ['Noun', 'Comma', 'Stop'], 3),
    ], { targetTier: 'standard', targetDifficulty: 2, reviewObjectiveIds: [] })!;
    expect(genericPack.checkpoints['trail-gate'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'mcq']);
    expect(genericPack.checkpoints['puzzle-ruins'].map(q => q.kind)).toEqual(['order', 'match', 'short-problem']);
    expect(genericPack.checkpoints['guardian-bridge']).toHaveLength(3);
    expect(genericPack.checkpoints['final-crate']).toHaveLength(5);

    // isValidCheckpointSequence rejects stale/mixed locks
    expect(isValidCheckpointSequence('puzzle-ruins', genericPack.checkpoints['puzzle-ruins'])).toBe(true);
    expect(isValidCheckpointSequence('puzzle-ruins', genericPack.checkpoints['trail-gate'])).toBe(false);
    expect(isValidCheckpointSequence('trail-gate', genericPack.checkpoints['trail-gate'])).toBe(true);
    expect(isValidCheckpointSequence('trail-gate', genericPack.checkpoints['final-crate'])).toBe(false);
  });

  it('never borrows from another gate or wrong activity type, and orders Puzzle Ruins as order -> match -> short-problem', () => {
    // shape-shore already has mcq, order, match, short-problem in its pools
    const seen = new Set<string>();
    const pools = getTierPoolsForIsland('maths', 'shape-shore')!;
    // Mark ALL trail-gate items as seen to prove trail-gate recycles from trail-gate instead of borrowing
    for (const item of pools.standard.filter(i => i.checkpointId === 'trail-gate')) {
      seen.add(item.id);
    }

    const pack = buildQuestPackFromPool('maths', 'shape-shore', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 7,
      seenQuestionIds: seen,
    })!;

    const tgIds = new Set(pools.standard.filter(i => i.checkpointId === 'trail-gate').map(i => i.id));
    expect(pack.checkpoints['trail-gate']).toHaveLength(3);
    for (const q of pack.checkpoints['trail-gate']) {
      expect(q.kind).toBe('mcq');
      expect(tgIds.has(q.id)).toBe(true);
    }

    expect(pack.checkpoints['puzzle-ruins'].map(q => q.kind)).toEqual([
      'order',
      'match',
      'short-problem',
    ]);
    expect(pack.checkpoints['guardian-bridge'].map(q => q.kind)).toEqual([
      'mcq',
      'mcq',
      'short-problem',
    ]);
    expect(pack.checkpoints['final-crate']).toHaveLength(5);
    const crateInteractive = pack.checkpoints['final-crate'].filter(q => q.kind !== 'mcq').length;
    expect(crateInteractive).toBeLessThanOrEqual(2);
  });

  it('allows daily Bedrock mcq items only into matching mcq gates, never Puzzle Ruins or short-problem slots', () => {
    const dailyRuinsAttempt: QuestActivityItem = {
      id: 'daily-bad-ruins',
      checkpointId: 'puzzle-ruins',
      kind: 'mcq',
      objectiveId: 'obj-daily',
      topic: 'Daily',
      topicSw: 'Kila siku',
      prompt: 'Daily test?',
      promptSw: 'Jaribio?',
      options: ['1', '2', '3'],
      optionsSw: ['1', '2', '3'],
      correctAnswer: 0,
      hint: 'hint',
      hintSw: 'dokezo',
      explanation: 'exp',
      explanationSw: 'maelezo',
      reviewStatus: 'draft-kicd-review',
      tier: 'standard',
    };
    const dailyBridgeMcq: QuestActivityItem = {
      ...dailyRuinsAttempt,
      id: 'daily-good-bridge',
      checkpointId: 'guardian-bridge',
    };

    const pack = buildQuestPackFromPool('maths', 'shape-shore', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 1,
      extraTierItems: [dailyRuinsAttempt, dailyBridgeMcq],
    })!;

    expect(pack.checkpoints['puzzle-ruins'].map(q => q.kind)).toEqual([
      'order',
      'match',
      'short-problem',
    ]);
    expect(pack.checkpoints['puzzle-ruins'].some(q => q.id === 'daily-bad-ruins')).toBe(false);
    expect(pack.checkpoints['guardian-bridge'].map(q => q.kind)).toEqual([
      'mcq',
      'mcq',
      'short-problem',
    ]);
    expect(pack.checkpoints['guardian-bridge'][2].id).not.toBe('daily-good-bridge');
  });

  it('keeps mid-gate tier-change replacements inside the same gate and activity kind', () => {
    const pools = getTierPoolsForIsland('maths', 'shape-shore')!;
    const swap = selectRemainingTierActivities({
      islandId: 'shape-shore',
      tierPools: pools,
      targetTier: 'gentle',
      objectiveId: 'obj-any',
      count: 2,
      excludeIds: [],
      checkpointId: 'puzzle-ruins',
      slotKinds: ['match', 'short-problem'],
    });
    expect(swap.adapted).toBe(true);
    expect(swap.activities.map(a => a.kind)).toEqual(['match', 'short-problem']);
    expect(swap.activities.every(a => a.checkpointId === 'puzzle-ruins')).toBe(true);
  });

  it('keeps retry pool strictly inside final-crate, same tier, and <=2 interactive', () => {
    const pools = getTierPoolsForIsland('maths', 'shape-shore')!;
    const crateIds = new Set(pools.standard.filter(i => i.checkpointId === 'final-crate').map(i => i.id));
    const pack = buildQuestPackFromPool('maths', 'shape-shore', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 5,
    })!;

    expect(pack.retryPool).toHaveLength(5);
    for (const q of pack.retryPool) {
      expect(crateIds.has(q.id)).toBe(true);
    }
    const interactive = pack.retryPool.filter(q => q.kind !== 'mcq').length;
    expect(interactive).toBeLessThanOrEqual(2);
  });

  it('Fraction Falls meets all minimum pool sizes and holds strict gate structure across 5 consecutive quests × 3 tiers', () => {
    const pools = getTierPoolsForIsland('maths', 'fraction-falls')!;
    for (const tier of ['gentle', 'standard', 'challenge'] as const) {
      const items = pools[tier];
      expect(items.filter(i => i.checkpointId === 'trail-gate' && i.kind === 'mcq').length, `${tier} tg mcq`).toBeGreaterThanOrEqual(9);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'order').length, `${tier} pr order`).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'match').length, `${tier} pr match`).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'short-problem').length, `${tier} pr short`).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'guardian-bridge' && i.kind === 'mcq').length, `${tier} gb mcq`).toBeGreaterThanOrEqual(6);
      expect(items.filter(i => i.checkpointId === 'guardian-bridge' && i.kind === 'short-problem').length, `${tier} gb short`).toBeGreaterThanOrEqual(3);
      const crate = items.filter(i => i.checkpointId === 'final-crate');
      expect(crate.length, `${tier} fc total`).toBeGreaterThanOrEqual(15);
      expect(crate.filter(i => i.kind === 'mcq').length, `${tier} fc mcq`).toBeGreaterThanOrEqual(11);

      const tgIds = new Set(items.filter(i => i.checkpointId === 'trail-gate').map(i => i.id));
      const prIds = new Set(items.filter(i => i.checkpointId === 'puzzle-ruins').map(i => i.id));
      const gbIds = new Set(items.filter(i => i.checkpointId === 'guardian-bridge').map(i => i.id));
      const fcIds = new Set(crate.map(i => i.id));

      const seen = new Set<string>();
      for (let run = 0; run < 5; run += 1) {
        const pack = buildQuestPackFromPool('maths', 'fraction-falls', [], {
          targetTier: tier,
          targetDifficulty: tier === 'gentle' ? 1 : tier === 'challenge' ? 4 : 2,
          reviewObjectiveIds: [],
          shuffleSeed: run,
          seenQuestionIds: seen,
        })!;
        expect(pack.checkpoints['trail-gate'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'mcq']);
        expect(pack.checkpoints['puzzle-ruins'].map(q => q.kind)).toEqual(['order', 'match', 'short-problem']);
        expect(pack.checkpoints['guardian-bridge'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'short-problem']);
        expect(pack.checkpoints['final-crate']).toHaveLength(5);
        expect(pack.checkpoints['final-crate'].filter(q => q.kind !== 'mcq').length).toBeLessThanOrEqual(2);

        for (const q of pack.checkpoints['trail-gate']) expect(tgIds.has(q.id)).toBe(true);
        for (const q of pack.checkpoints['puzzle-ruins']) expect(prIds.has(q.id)).toBe(true);
        for (const q of pack.checkpoints['guardian-bridge']) expect(gbIds.has(q.id)).toBe(true);
        for (const q of pack.checkpoints['final-crate']) expect(fcIds.has(q.id)).toBe(true);

        for (const q of [
          ...pack.checkpoints['trail-gate'],
          ...pack.checkpoints['puzzle-ruins'],
          ...pack.checkpoints['guardian-bridge'],
          ...pack.checkpoints['final-crate'],
        ]) {
          seen.add(q.id);
        }
      }
    }
  });

  it('Number Dock meets all gate minimums, 7-topic ladder (>=4/topic/tier), missing-number (>=4/tier), and 5-quest structure', () => {
    const pools = getTierPoolsForIsland('maths', 'number-dock')!;
    const requiredTopics = [
      'Place Value',
      'Words and Figures',
      'Rounding',
      'Factors and Primes',
      'Divisibility',
      'Order of Operations',
      'Sequences and LCM',
      'Missing-Number Sequence',
    ];
    for (const tier of ['gentle', 'standard', 'challenge'] as const) {
      const items = pools[tier];
      expect(items.filter(i => i.checkpointId === 'trail-gate' && i.kind === 'mcq').length, `${tier} tg mcq`).toBeGreaterThanOrEqual(9);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'order').length, `${tier} pr order`).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'match').length, `${tier} pr match`).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'short-problem').length, `${tier} pr short`).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'guardian-bridge' && i.kind === 'mcq').length, `${tier} gb mcq`).toBeGreaterThanOrEqual(6);
      expect(items.filter(i => i.checkpointId === 'guardian-bridge' && i.kind === 'short-problem').length, `${tier} gb short`).toBeGreaterThanOrEqual(3);
      const crate = items.filter(i => i.checkpointId === 'final-crate');
      expect(crate.length, `${tier} fc total`).toBeGreaterThanOrEqual(15);
      expect(crate.filter(i => i.kind === 'mcq').length, `${tier} fc mcq`).toBeGreaterThanOrEqual(11);

      for (const topic of requiredTopics) {
        const count = new Set(items.filter(i => i.topic === topic).map(i => i.prompt)).size;
        expect(count, `${tier} topic "${topic}" needs >=4 unique items`).toBeGreaterThanOrEqual(4);
      }

      const tgIds = new Set(items.filter(i => i.checkpointId === 'trail-gate').map(i => i.id));
      const prIds = new Set(items.filter(i => i.checkpointId === 'puzzle-ruins').map(i => i.id));
      const gbIds = new Set(items.filter(i => i.checkpointId === 'guardian-bridge').map(i => i.id));
      const fcIds = new Set(crate.map(i => i.id));

      const seen = new Set<string>();
      for (let run = 0; run < 5; run += 1) {
        const pack = buildQuestPackFromPool('maths', 'number-dock', [], {
          targetTier: tier,
          targetDifficulty: tier === 'gentle' ? 1 : tier === 'challenge' ? 4 : 2,
          reviewObjectiveIds: [],
          shuffleSeed: run,
          seenQuestionIds: seen,
        })!;
        expect(pack.checkpoints['trail-gate'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'mcq']);
        expect(pack.checkpoints['puzzle-ruins'].map(q => q.kind)).toEqual(['order', 'match', 'short-problem']);
        expect(pack.checkpoints['guardian-bridge'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'short-problem']);
        expect(pack.checkpoints['final-crate']).toHaveLength(5);
        expect(pack.checkpoints['final-crate'].filter(q => q.kind !== 'mcq').length).toBeLessThanOrEqual(2);
        // At most one item per topic inside one Treasure Crate
        const crateTopics = pack.checkpoints['final-crate'].map(q => q.topic);
        expect(new Set(crateTopics).size, `${tier} run ${run} crate topic diversity`).toBe(crateTopics.length);

        for (const q of pack.checkpoints['trail-gate']) expect(tgIds.has(q.id)).toBe(true);
        for (const q of pack.checkpoints['puzzle-ruins']) expect(prIds.has(q.id)).toBe(true);
        for (const q of pack.checkpoints['guardian-bridge']) expect(gbIds.has(q.id)).toBe(true);
        for (const q of pack.checkpoints['final-crate']) expect(fcIds.has(q.id)).toBe(true);

        for (const q of [
          ...pack.checkpoints['trail-gate'],
          ...pack.checkpoints['puzzle-ruins'],
          ...pack.checkpoints['guardian-bridge'],
          ...pack.checkpoints['final-crate'],
        ]) {
          seen.add(q.id);
        }
      }
    }
  });

  it('Shape Shore meets all gate minimums and 5-consecutive-quests structure across 3 tiers', () => {
    const pools = getTierPoolsForIsland('maths', 'shape-shore')!;
    for (const tier of ['gentle', 'standard', 'challenge'] as const) {
      const items = pools[tier];
      expect(items.filter(i => i.checkpointId === 'trail-gate' && i.kind === 'mcq').length).toBeGreaterThanOrEqual(9);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'order').length).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'match').length).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'short-problem').length).toBeGreaterThanOrEqual(3);
      expect(items.filter(i => i.checkpointId === 'guardian-bridge' && i.kind === 'mcq').length).toBeGreaterThanOrEqual(6);
      expect(items.filter(i => i.checkpointId === 'guardian-bridge' && i.kind === 'short-problem').length).toBeGreaterThanOrEqual(3);
      const crate = items.filter(i => i.checkpointId === 'final-crate');
      expect(crate.length).toBeGreaterThanOrEqual(15);
      expect(crate.filter(i => i.kind === 'mcq').length).toBeGreaterThanOrEqual(11);

      const seen = new Set<string>();
      for (let run = 0; run < 5; run += 1) {
        const pack = buildQuestPackFromPool('maths', 'shape-shore', [], {
          targetTier: tier,
          targetDifficulty: tier === 'gentle' ? 1 : tier === 'challenge' ? 4 : 2,
          reviewObjectiveIds: [],
          shuffleSeed: run,
          seenQuestionIds: seen,
        })!;
        expect(pack.checkpoints['trail-gate'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'mcq']);
        expect(pack.checkpoints['puzzle-ruins'].map(q => q.kind)).toEqual(['order', 'match', 'short-problem']);
        expect(pack.checkpoints['guardian-bridge'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'short-problem']);
        expect(pack.checkpoints['final-crate']).toHaveLength(5);
        expect(pack.checkpoints['final-crate'].filter(q => q.kind !== 'mcq').length).toBeLessThanOrEqual(2);
        for (const q of [...pack.checkpoints['trail-gate'], ...pack.checkpoints['puzzle-ruins'], ...pack.checkpoints['guardian-bridge'], ...pack.checkpoints['final-crate']]) {
          seen.add(q.id);
        }
      }
    }
  });

  it('Data Dunes, Ratio Reef, and Algebra Atoll meet all gate minimums and 5-consecutive-quests structure across 3 tiers', () => {
    for (const islandId of ['data-dunes', 'ratio-reef', 'algebra-atoll'] as const) {
      const pools = getTierPoolsForIsland('maths', islandId)!;
      for (const tier of ['gentle', 'standard', 'challenge'] as const) {
        const items = pools[tier];
        expect(items.filter(i => i.checkpointId === 'trail-gate' && i.kind === 'mcq').length, `${islandId}/${tier} tg mcq`).toBeGreaterThanOrEqual(9);
        expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'order').length, `${islandId}/${tier} pr order`).toBeGreaterThanOrEqual(3);
        expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'match').length, `${islandId}/${tier} pr match`).toBeGreaterThanOrEqual(3);
        expect(items.filter(i => i.checkpointId === 'puzzle-ruins' && i.kind === 'short-problem').length, `${islandId}/${tier} pr short`).toBeGreaterThanOrEqual(3);
        expect(items.filter(i => i.checkpointId === 'guardian-bridge' && i.kind === 'mcq').length, `${islandId}/${tier} gb mcq`).toBeGreaterThanOrEqual(6);
        expect(items.filter(i => i.checkpointId === 'guardian-bridge' && i.kind === 'short-problem').length, `${islandId}/${tier} gb short`).toBeGreaterThanOrEqual(3);
        const crate = items.filter(i => i.checkpointId === 'final-crate');
        expect(crate.length, `${islandId}/${tier} fc total`).toBeGreaterThanOrEqual(15);
        expect(crate.filter(i => i.kind === 'mcq').length, `${islandId}/${tier} fc mcq`).toBeGreaterThanOrEqual(11);

        const seen = new Set<string>();
        for (let run = 0; run < 5; run += 1) {
          const pack = buildQuestPackFromPool('maths', islandId, [], {
            targetTier: tier,
            targetDifficulty: tier === 'gentle' ? 1 : tier === 'challenge' ? 4 : 2,
            reviewObjectiveIds: [],
            shuffleSeed: run,
            seenQuestionIds: seen,
          })!;
          expect(pack.checkpoints['trail-gate'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'mcq']);
          expect(pack.checkpoints['puzzle-ruins'].map(q => q.kind)).toEqual(['order', 'match', 'short-problem']);
          expect(pack.checkpoints['guardian-bridge'].map(q => q.kind)).toEqual(['mcq', 'mcq', 'short-problem']);
          expect(pack.checkpoints['final-crate']).toHaveLength(5);
          expect(pack.checkpoints['final-crate'].filter(q => q.kind !== 'mcq').length).toBeLessThanOrEqual(2);
          for (const q of [...pack.checkpoints['trail-gate'], ...pack.checkpoints['puzzle-ruins'], ...pack.checkpoints['guardian-bridge'], ...pack.checkpoints['final-crate']]) {
            seen.add(q.id);
          }
        }
      }
    }
  });

  it('every item across all 6 Maths islands × 3 tiers has EN/SW text and every mcq wrong option has wrongOptionFeedback', () => {
    for (const islandId of MATHS_ISLANDS) {
      const pools = getTierPoolsForIsland('maths', islandId)!;
      for (const tier of ['gentle', 'standard', 'challenge'] as const) {
        for (const q of pools[tier]) {
          expect(q.prompt.trim().length, `${islandId}/${q.id} prompt`).toBeGreaterThan(0);
          expect(q.promptSw.trim().length, `${islandId}/${q.id} promptSw`).toBeGreaterThan(0);
          expect(q.hint.trim().length, `${islandId}/${q.id} hint`).toBeGreaterThan(0);
          expect(q.hintSw.trim().length, `${islandId}/${q.id} hintSw`).toBeGreaterThan(0);
          expect(q.explanation.trim().length, `${islandId}/${q.id} explanation`).toBeGreaterThan(0);
          expect(q.explanationSw.trim().length, `${islandId}/${q.id} explanationSw`).toBeGreaterThan(0);
          if (q.kind === 'mcq') {
            expect(q.options?.length, `${islandId}/${q.id} options`).toBeGreaterThanOrEqual(3);
            expect(q.optionsSw?.length, `${islandId}/${q.id} optionsSw`).toBe(q.options!.length);
            for (let i = 0; i < q.options!.length; i += 1) {
              if (i === q.correctAnswer) continue;
              const fb = q.wrongOptionFeedback?.[i];
              expect(fb?.misconceptionId, `${islandId}/${q.id} opt ${i} misconceptionId`).toBeTruthy();
              expect(fb?.explanation, `${islandId}/${q.id} opt ${i} explanation`).toBeTruthy();
              expect(fb?.explanationSw, `${islandId}/${q.id} opt ${i} explanationSw`).toBeTruthy();
            }
          }
        }
      }
    }
  });

  it('orders seen question IDs oldest-first by seenAt instead of alphabetically so recycling never repeats the same items', async () => {
    const islandId = 'test-seen-order';
    await db.seenQuestions.where('islandId').equals(islandId).delete();
    await db.seenQuestions.bulkPut([
      { key: `${islandId}:q-a`, islandId, tier: 'standard', questionId: 'q-a', seenAt: '2026-12-29T10:05:00.000Z' },
      { key: `${islandId}:q-b`, islandId, tier: 'standard', questionId: 'q-b', seenAt: '2026-12-29T10:01:00.000Z' },
      { key: `${islandId}:q-c`, islandId, tier: 'standard', questionId: 'q-c', seenAt: '2026-12-29T10:03:00.000Z' },
    ]);
    const ordered = [...(await loadSeenQuestionIds(islandId))];
    expect(ordered).toEqual(['q-b', 'q-c', 'q-a']);
  });

  it('has zero duplicate MCQ options in English or Kiswahili across all 6 Maths islands × 3 tiers', () => {
    const dupes: string[] = [];
    const islands = ['number-dock', 'fraction-falls', 'shape-shore', 'data-dunes', 'ratio-reef', 'algebra-atoll'];
    for (const islandId of islands) {
      const pools = getTierPoolsForIsland('maths', islandId)!;
      for (const tier of ['gentle', 'standard', 'challenge'] as const) {
        for (const item of pools[tier]) {
          if (item.kind !== 'mcq') continue;
          const normEn = (item.options ?? []).map(o => o.trim().toLowerCase());
          const normSw = (item.optionsSw ?? []).map(o => o.trim().toLowerCase());
          if (new Set(normEn).size !== normEn.length) {
            dupes.push(`${islandId}/${tier}/${item.id} EN: ${JSON.stringify(item.options)}`);
          }
          if (new Set(normSw).size !== normSw.length) {
            dupes.push(`${islandId}/${tier}/${item.id} SW: ${JSON.stringify(item.optionsSw)}`);
          }
        }
      }
    }
    expect(dupes).toEqual([]);
  });
});
