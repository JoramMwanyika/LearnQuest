import { describe, expect, it } from 'vitest';
import {
  buildQuestPackFromPool,
  getTierPoolsForIsland,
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
  it('returns 3/3/3/5 checkpoints for Maths islands without altering other subjects (4/4/5/5)', () => {
    // Non-Maths default untouched
    expect(QUEST_CHECKPOINTS.map(c => c.questionCount)).toEqual([4, 4, 5, 5]);
    expect(QUEST_CHECKPOINTS[0].tagEn).toBe('Light 4 lanterns');
    expect(QUEST_CHECKPOINTS[0].tagSw).toBe('Taa 4');

    const scienceCps = getQuestCheckpointsForIsland('harbour');
    expect(scienceCps.map(c => c.questionCount)).toEqual([4, 4, 5, 5]);

    for (const id of MATHS_ISLANDS) {
      const mathsCps = getQuestCheckpointsForIsland(id);
      expect(mathsCps.map(c => c.questionCount), id).toEqual([3, 3, 3, 5]);
      expect(mathsCps[0].tagEn, id).toBe('Light 3 lanterns');
      expect(mathsCps[0].tagSw, id).toBe('Taa 3');
    }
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
});
