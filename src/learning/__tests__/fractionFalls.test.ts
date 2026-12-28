import { describe, expect, it } from 'vitest';
import { FRACTION_FALLS_TIER_POOLS } from '../fractionFallsQuest';
import {
  buildQuestPackFromPool,
  getCheckpointLength,
  shuffleActivityOptions,
} from '../discoveryHarbourQuest';
import { selectRemainingTierActivities } from '../adaptive';
import type { AdaptiveTier } from '../adaptive';

const TIERS: AdaptiveTier[] = ['gentle', 'standard', 'challenge'];

describe('Fraction Falls Content Quality & Phase 2 Invariants', () => {
  it('uses 3 / 3 / 3 / 5 quest lengths for Fraction Falls and Number Dock', () => {
    for (const id of ['fraction-falls', 'number-dock']) {
      expect(getCheckpointLength(id, 'trail-gate')).toBe(3);
      expect(getCheckpointLength(id, 'puzzle-ruins')).toBe(3);
      expect(getCheckpointLength(id, 'guardian-bridge')).toBe(3);
      expect(getCheckpointLength(id, 'final-crate')).toBe(5);
    }
  });

  it('has at least 14 distinct questions in every tier (42 total) with zero duplicate IDs or prompts', () => {
    const allIds = new Set<string>();
    const allPrompts = new Set<string>();

    for (const tier of TIERS) {
      const pool = FRACTION_FALLS_TIER_POOLS[tier];
      expect(pool.length, `Tier "${tier}" must have at least 14 questions`).toBeGreaterThanOrEqual(14);

      for (const item of pool) {
        expect(allIds.has(item.id), `Duplicate ID: ${item.id}`).toBe(false);
        allIds.add(item.id);

        const normPrompt = item.prompt.trim().toLowerCase();
        expect(allPrompts.has(normPrompt), `Duplicate prompt: ${item.prompt}`).toBe(false);
        allPrompts.add(normPrompt);
      }
    }
    expect(allIds.size).toBeGreaterThanOrEqual(42);
  });

  it('marks every Fraction Falls item as draft-kicd-review with full EN/SW translations and valid options', () => {
    for (const tier of TIERS) {
      for (const item of FRACTION_FALLS_TIER_POOLS[tier]) {
        expect(item.reviewStatus, `${item.id} reviewStatus`).toBe('draft-kicd-review');
        expect(item.topic.trim().length, `${item.id} topic`).toBeGreaterThan(2);
        expect(item.topicSw.trim().length, `${item.id} topicSw`).toBeGreaterThan(2);
        expect(item.prompt.trim().length, `${item.id} prompt`).toBeGreaterThan(8);
        expect(item.promptSw.trim().length, `${item.id} promptSw`).toBeGreaterThan(8);
        expect(item.hint.trim().length, `${item.id} hint`).toBeGreaterThan(5);
        expect(item.hintSw.trim().length, `${item.id} hintSw`).toBeGreaterThan(5);
        expect(item.explanation.trim().length, `${item.id} explanation`).toBeGreaterThan(5);
        expect(item.explanationSw.trim().length, `${item.id} explanationSw`).toBeGreaterThan(5);

        expect(Array.isArray(item.options), `${item.id} options`).toBe(true);
        expect(Array.isArray(item.optionsSw), `${item.id} optionsSw`).toBe(true);
        expect(item.options!.length, `${item.id} option count`).toBeGreaterThanOrEqual(3);
        expect(item.optionsSw!.length, `${item.id} optionsSw length`).toBe(item.options!.length);

        const uniqueEn = new Set(item.options!.map(o => o.trim().toLowerCase()));
        expect(uniqueEn.size, `${item.id} duplicate EN options`).toBe(item.options!.length);

        expect(typeof item.correctAnswer).toBe('number');
        expect(item.correctAnswer!).toBeGreaterThanOrEqual(0);
        expect(item.correctAnswer!).toBeLessThan(item.options!.length);
      }
    }
  });

  it('has a misconceptionId and short bilingual explanation for EVERY wrong option', () => {
    for (const tier of TIERS) {
      for (const item of FRACTION_FALLS_TIER_POOLS[tier]) {
        expect(item.wrongOptionFeedback, `${item.id} missing wrongOptionFeedback`).toBeDefined();
        for (let i = 0; i < item.options!.length; i += 1) {
          if (i === item.correctAnswer) continue;
          const fb = item.wrongOptionFeedback![i];
          expect(fb, `${item.id} wrong option index ${i} missing feedback`).toBeDefined();
          expect(fb.misconceptionId.trim().length, `${item.id}[${i}] misconceptionId`).toBeGreaterThan(3);
          expect(fb.explanation.trim().length, `${item.id}[${i}] explanation`).toBeGreaterThan(8);
          expect(fb.explanationSw.trim().length, `${item.id}[${i}] explanationSw`).toBeGreaterThan(8);
        }
      }
    }
  });

  it('keeps wrongOptionFeedback aligned with shuffled option indices', () => {
    const item = FRACTION_FALLS_TIER_POOLS.standard[0];
    for (let seed = 0; seed < 25; seed += 1) {
      const shuffled = shuffleActivityOptions(item, seed);
      for (let idx = 0; idx < shuffled.options!.length; idx += 1) {
        if (idx === shuffled.correctAnswer) {
          expect(shuffled.wrongOptionFeedback?.[idx]).toBeUndefined();
          continue;
        }
        const origIdx = item.options!.indexOf(shuffled.options![idx]);
        expect(shuffled.wrongOptionFeedback?.[idx]?.misconceptionId).toBe(
          item.wrongOptionFeedback?.[origIdx]?.misconceptionId
        );
      }
    }
  });

  it('never repeats a question within a single quest and crate retry never reuses failed crate questions', () => {
    for (const tier of TIERS) {
      const pack = buildQuestPackFromPool('maths', 'fraction-falls', [], {
        targetTier: tier,
        targetDifficulty: tier === 'gentle' ? 1 : tier === 'challenge' ? 3 : 2,
        reviewObjectiveIds: [],
        shuffleSeed: 5,
      })!;

      const questIds = [
        ...pack.checkpoints['trail-gate'],
        ...pack.checkpoints['puzzle-ruins'],
        ...pack.checkpoints['guardian-bridge'],
        ...pack.checkpoints['final-crate'],
      ].map(q => q.id);

      expect(questIds).toHaveLength(14);
      expect(new Set(questIds).size, `Repeated question in ${tier} quest`).toBe(14);

      const failedCrateIds = new Set(pack.checkpoints['final-crate'].map(q => q.id));
      expect(pack.retryPool).toHaveLength(5);
      for (const retryItem of pack.retryPool) {
        expect(
          failedCrateIds.has(retryItem.id),
          `Crate retry reused failed crate question ${retryItem.id} in tier ${tier}`
        ).toBe(false);
      }
    }
  });

  it('does not repeat already-answered IDs when tier changes mid-quest', () => {
    const startPack = buildQuestPackFromPool('maths', 'fraction-falls', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 1,
    })!;
    const answered = [startPack.checkpoints['trail-gate'][0].id];
    const swap = selectRemainingTierActivities({
      islandId: 'fraction-falls',
      tierPools: FRACTION_FALLS_TIER_POOLS,
      targetTier: 'gentle',
      objectiveId: startPack.checkpoints['trail-gate'][0].objectiveId,
      count: 2,
      excludeIds: answered,
    });
    expect(swap.adapted).toBe(true);
    expect(swap.activities).toHaveLength(2);
    const ids = swap.activities.map(q => q.id);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) {
      expect(answered).not.toContain(id);
    }
  });

  it('verifies calculated answers for key Fraction Falls arithmetic items', () => {
    const byId = new Map(
      TIERS.flatMap(t => FRACTION_FALLS_TIER_POOLS[t]).map(q => [q.id, q])
    );
    const correctOf = (id: string) => {
      const q = byId.get(id)!;
      return q.options![q.correctAnswer!];
    };

    // Gentle checks
    expect(correctOf('ff-g-2')).toBe(String(1 / 2));
    expect(correctOf('ff-g-7')).toBe(String(10 / 2));
    expect(correctOf('ff-g-11')).toBe(String(1 / 4));
    expect(correctOf('ff-g-13')).toBe(String(12 / 4));
    expect(correctOf('ff-g-14')).toBe(`${(1 / 4) * 100}%`);

    // Standard checks
    expect(correctOf('ff-s-5')).toBe(String((20 / 5) * 3));
    expect(correctOf('ff-s-8')).toBe(String(3 / 4));
    expect(correctOf('ff-s-9')).toBe(`${(3 / 5) * 100}%`);

    // Challenge checks
    const remSacks = 100 - (100 * 2) / 5;
    expect(correctOf('ff-c-5')).toBe(String(remSacks / 4));
    expect(correctOf('ff-c-6')).toBe(`${(5 / 8) * 100}%`);
    expect(correctOf('ff-c-8')).toBe(`KSh ${(600 / 5) * 3}`);
    expect(correctOf('ff-c-10')).toBe(String(4 / (2 / 3)));
    expect(correctOf('ff-c-14')).toBe(String((24 * 3) / 8 + 24 / 3));
  });
});
