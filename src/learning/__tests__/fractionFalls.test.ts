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

function parseMathOptionValue(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/^KSh\s*/i, '')
    .replace(/\s*m$/i, '')
    .replace(/,/g, '')
    .trim();

  // Percentage
  if (cleaned.endsWith('%')) {
    const num = Number(cleaned.slice(0, -1));
    return Number.isFinite(num) ? num / 100 : null;
  }
  // Mixed number e.g. "2 1/3"
  const mixed = cleaned.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const denom = Number(mixed[3]);
    return denom !== 0 ? Number(mixed[1]) + Number(mixed[2]) / denom : null;
  }
  // Simple fraction e.g. "3/4"
  const frac = cleaned.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const denom = Number(frac[2]);
    return denom !== 0 ? Number(frac[1]) / denom : null;
  }
  // Plain decimal / integer
  if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return Number(cleaned);
  }
  return null;
}

describe('Fraction Falls Content Quality & Phase 2 Invariants', () => {
  it('uses 3 / 3 / 3 / 5 quest lengths for Fraction Falls and Number Dock', () => {
    for (const id of ['fraction-falls', 'number-dock']) {
      expect(getCheckpointLength(id, 'trail-gate')).toBe(3);
      expect(getCheckpointLength(id, 'puzzle-ruins')).toBe(3);
      expect(getCheckpointLength(id, 'guardian-bridge')).toBe(3);
      expect(getCheckpointLength(id, 'final-crate')).toBe(5);
    }
  });

  it('has 19 distinct questions in every tier (57 total) with zero duplicate IDs or prompts', () => {
    const allIds = new Set<string>();
    const allPrompts = new Set<string>();

    for (const tier of TIERS) {
      const pool = FRACTION_FALLS_TIER_POOLS[tier];
      expect(pool.length, `Tier "${tier}" must have 19 questions (14 quest + 5 retry)`).toBeGreaterThanOrEqual(19);

      for (const item of pool) {
        expect(allIds.has(item.id), `Duplicate ID: ${item.id}`).toBe(false);
        allIds.add(item.id);

        const normPrompt = item.prompt.trim().toLowerCase();
        expect(allPrompts.has(normPrompt), `Duplicate prompt: ${item.prompt}`).toBe(false);
        allPrompts.add(normPrompt);
      }
    }
    expect(allIds.size).toBeGreaterThanOrEqual(57);
  });

  it('has no two options with equal numeric value unless the question asks for simplest form', () => {
    for (const tier of TIERS) {
      for (const item of FRACTION_FALLS_TIER_POOLS[tier]) {
        if (/simplest form/i.test(item.prompt)) continue;
        const values: number[] = [];
        for (const opt of item.options ?? []) {
          const val = parseMathOptionValue(opt);
          if (val === null) continue;
          for (const prev of values) {
            expect(
              Math.abs(val - prev) < 1e-9,
              `${item.id} has equal-value options (${item.options?.join(', ')})`
            ).toBe(false);
          }
          values.push(val);
        }
      }
    }
  });

  it('does not contain flagged Kiswahili typos anywhere in Fraction Falls', () => {
    const blob = JSON.stringify(FRACTION_FALLS_TIER_POOLS);
    expect(blob).not.toContain('Umezdisha');
    expect(blob).not.toContain('Mitungi ina');
    expect(blob).not.toContain('zilizosawa');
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

        if (item.kind === 'mcq') {
          expect(Array.isArray(item.options), `${item.id} options`).toBe(true);
          expect(Array.isArray(item.optionsSw), `${item.id} optionsSw`).toBe(true);
          expect(item.options!.length, `${item.id} option count`).toBeGreaterThanOrEqual(3);
          expect(item.optionsSw!.length, `${item.id} optionsSw length`).toBe(item.options!.length);

          const uniqueEn = new Set(item.options!.map(o => o.trim().toLowerCase()));
          expect(uniqueEn.size, `${item.id} duplicate EN options`).toBe(item.options!.length);

          expect(typeof item.correctAnswer).toBe('number');
          expect(item.correctAnswer!).toBeGreaterThanOrEqual(0);
          expect(item.correctAnswer!).toBeLessThan(item.options!.length);
        } else if (item.kind === 'order') {
          expect(item.orderSteps!.length, `${item.id} orderSteps`).toBeGreaterThanOrEqual(3);
          expect(item.orderStepsSw!.length, `${item.id} orderStepsSw`).toBe(item.orderSteps!.length);
        } else if (item.kind === 'match') {
          expect(item.matchPairs!.length, `${item.id} matchPairs`).toBeGreaterThanOrEqual(3);
          for (const pair of item.matchPairs!) {
            expect(pair.left.trim().length).toBeGreaterThan(0);
            expect(pair.leftSw.trim().length).toBeGreaterThan(0);
            expect(pair.right.trim().length).toBeGreaterThan(0);
            expect(pair.rightSw.trim().length).toBeGreaterThan(0);
          }
        } else {
          expect(item.acceptedAnswers!.length, `${item.id} acceptedAnswers`).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });

  it('has a misconceptionId and short bilingual explanation for EVERY wrong option on mcq items', () => {
    for (const tier of TIERS) {
      for (const item of FRACTION_FALLS_TIER_POOLS[tier]) {
        if (item.kind !== 'mcq') continue;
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

  it('never repeats a question within a single quest and crate retry excludes ALL seen IDs (even across a second failure)', () => {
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
      const seenSet = new Set(questIds);
      expect(seenSet.size, `Repeated question in ${tier} quest`).toBe(14);

      // Retry #1 must exclude ALL 14 seen IDs in the quest, not just the 5 failed crate items
      expect(pack.retryPool).toHaveLength(5);
      for (const retryItem of pack.retryPool) {
        expect(
          seenSet.has(retryItem.id),
          `Crate retry reused already-seen question ${retryItem.id} in tier ${tier}`
        ).toBe(false);
      }
      expect(new Set(pack.retryPool.map(q => q.id)).size).toBe(5);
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

  it('contains zero squares or square-root (1.5) items anywhere in Fraction Falls', () => {
    for (const tier of TIERS) {
      for (const item of FRACTION_FALLS_TIER_POOLS[tier]) {
        expect(item.subStrand ?? '', item.id).not.toMatch(/1\.5|Square/i);
        expect(item.learningOutcome ?? '', item.id).not.toMatch(/^1\.5/);
        expect(item.prompt, item.id).not.toMatch(/square root|√|\bsquared\b|²/i);
        expect(item.promptSw, item.id).not.toMatch(/kipeuo|mraba|√|²/i);
      }
    }
  });
});
