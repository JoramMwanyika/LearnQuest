import { describe, expect, it } from 'vitest';
import { subjects } from '../../content';
import {
  buildQuestPackFromPool,
  matchesExactShortAnswer,
} from '../discoveryHarbourQuest';
import { RATIO_REEF_TIER_POOLS } from '../mathsGateQuests';

describe('PART 1 bug fixes', () => {
  it('matches typed short-problem answers strictly after trimming spaces and units', () => {
    expect(matchesExactShortAnswer('5', ['5', '5 cm'])).toBe(true);
    expect(matchesExactShortAnswer('  5 cm  ', ['5'])).toBe(true);
    expect(matchesExactShortAnswer('KSh 400', ['400', 'KSh 400'])).toBe(true);
    expect(matchesExactShortAnswer('154 cm²', ['154'])).toBe(true);
    expect(matchesExactShortAnswer('12345', ['5'])).toBe(false);
    expect(matchesExactShortAnswer('not 5', ['5'])).toBe(false);
    expect(matchesExactShortAnswer('50', ['5'])).toBe(false);
    expect(matchesExactShortAnswer('   ', ['5'])).toBe(false);
  });

  it('has NO duplicate option in rrg-gb1 across all 3 tiers', () => {
    for (const tier of ['gentle', 'standard', 'challenge'] as const) {
      const item = RATIO_REEF_TIER_POOLS[tier].find(q => q.id.endsWith('-gb1'));
      expect(item).toBeDefined();
      expect(new Set((item!.options ?? []).map(o => o.trim().toLowerCase())).size).toBe(3);
    }
  });

  it('places Mathematics first on the subject screen', () => {
    expect(subjects[0].id).toBe('maths');
  });

  it('excludes previously seen question IDs when building crate retry pool', () => {
    const pack1 = buildQuestPackFromPool('maths', 'fraction-falls', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 1,
    });
    const crate1Ids = pack1!.checkpoints['final-crate'].map(q => q.id);
    const pack2 = buildQuestPackFromPool('maths', 'fraction-falls', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 2,
      excludeCrateIds: crate1Ids,
    });
    const retryIds = pack2!.retryPool.map(q => q.id);
    for (const id of retryIds) {
      expect(crate1Ids.includes(id), `Expected retry to exclude ${id}`).toBe(false);
    }
  });
});
