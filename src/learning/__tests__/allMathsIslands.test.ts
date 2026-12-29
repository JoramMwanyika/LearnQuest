import { describe, expect, it } from 'vitest';
import { isIslandAvailable } from '../../content';
import { expandedIslandSets } from '../../curriculum';
import { getIslandArt } from '../../game/island';
import { selectTierReplacementActivity } from '../adaptive';
import {
  buildQuestPackFromPool,
  getTierPoolsForIsland,
  restoreActivitiesByIds,
} from '../discoveryHarbourQuest';
import { FRACTION_FALLS_TIER_POOLS } from '../fractionFallsQuest';
import { NUMBER_DOCK_TIER_POOLS } from '../numberDockQuest';

const EXPECTED_ISLANDS = [
  { id: 'number-dock', xp: 0 },
  { id: 'fraction-falls', xp: 40 },
  { id: 'shape-shore', xp: 100 },
  { id: 'data-dunes', xp: 180 },
  { id: 'ratio-reef', xp: 260 },
  { id: 'algebra-atoll', xp: 340 },
];

describe('All 6 Grade 7 Mathematics islands: bespoke art, gate variety, and 3-tier adaptive engine', () => {
  it('opens all 6 islands, keeps exact requiredXp values, and registers bespoke IslandArt for every island', () => {
    for (const expected of EXPECTED_ISLANDS) {
      expect(isIslandAvailable(expected.id), expected.id).toBe(true);
      const island = expandedIslandSets.maths.find(i => i.id === expected.id);
      expect(island?.requiredXp, expected.id).toBe(expected.xp);
      expect(getIslandArt(expected.id), `Missing bespoke IslandArt for ${expected.id}`).not.toBeNull();
    }
  });

  it('serves authored Fraction Falls (>= 24/tier) and Number Dock tier pools', () => {
    expect(getTierPoolsForIsland('maths', 'fraction-falls')).toBe(FRACTION_FALLS_TIER_POOLS);
    expect(getTierPoolsForIsland('maths', 'number-dock')).toBe(NUMBER_DOCK_TIER_POOLS);
    for (const tier of ['gentle', 'standard', 'challenge'] as const) {
      expect(FRACTION_FALLS_TIER_POOLS[tier].length, `fraction-falls/${tier}`).toBeGreaterThanOrEqual(24);
    }
  });

  it('uses unseen questions first within the same gate and fills only the gap with the oldest seen ones from that gate', () => {
    const pool = FRACTION_FALLS_TIER_POOLS.standard;
    const crateItems = pool.filter(q => q.checkpointId === 'final-crate');
    // Mark all but 3 final-crate items as seen (oldest first)
    const seen = new Set(crateItems.slice(0, crateItems.length - 3).map(q => q.id));
    const pack = buildQuestPackFromPool('maths', 'fraction-falls', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 3,
      seenQuestionIds: seen,
    });
    const crateIds = pack!.checkpoints['final-crate'].map(q => q.id);
    const unseenCrateIds = crateItems.slice(crateItems.length - 3).map(q => q.id);
    for (const id of unseenCrateIds) {
      expect(crateIds).toContain(id);
    }
    // Gap of 2 is filled with the oldest seen items from the same gate
    const seenUsed = crateIds.filter(id => seen.has(id));
    expect(seenUsed.length).toBe(2);
    expect(seenUsed).toContain(crateItems[0].id);
  });

  it('gives shape-shore, data-dunes, ratio-reef, and algebra-atoll distinct per-gate formats across all 3 tiers', () => {
    for (const id of ['shape-shore', 'data-dunes', 'ratio-reef', 'algebra-atoll']) {
      const pools = getTierPoolsForIsland('maths', id);
      expect(pools, id).toBeDefined();

      for (const tier of ['gentle', 'standard', 'challenge'] as const) {
        const items = pools![tier];
        expect(items.length, `${id}/${tier} needs >= 24 (14 quest + 2x5 retries)`).toBeGreaterThanOrEqual(24);
        const kinds = new Set(items.map(i => i.kind));
        expect(kinds.has('mcq'), `${id}/${tier} mcq`).toBe(true);
        expect(kinds.has('order'), `${id}/${tier} order`).toBe(true);
        expect(kinds.has('match'), `${id}/${tier} match`).toBe(true);
        expect(kinds.has('short-problem'), `${id}/${tier} short-problem`).toBe(true);

        // Every wrong choice & every typed/ordering/matching item must have EN and SW hints
        for (const q of items) {
          expect(q.hint?.trim().length, `${q.id} hint`).toBeGreaterThan(0);
          expect(q.hintSw?.trim().length, `${q.id} hintSw`).toBeGreaterThan(0);
          if (q.kind === 'mcq' && q.options) {
            for (let oi = 0; oi < q.options.length; oi += 1) {
              if (oi === q.correctAnswer) continue;
              const fb = q.wrongOptionFeedback?.[oi];
              expect(fb?.explanation?.trim().length, `${q.id} opt ${oi} en hint`).toBeGreaterThan(0);
              expect(fb?.explanationSw?.trim().length, `${q.id} opt ${oi} sw hint`).toBeGreaterThan(0);
            }
          }
        }

        const gates = new Set(items.map(i => i.checkpointId));
        expect(gates.has('trail-gate')).toBe(true);
        expect(gates.has('puzzle-ruins')).toBe(true);
        expect(gates.has('guardian-bridge')).toBe(true);
        expect(gates.has('final-crate')).toBe(true);
      }

      const pack = buildQuestPackFromPool('maths', id, [], {
        targetTier: 'standard',
        targetDifficulty: 2,
        reviewObjectiveIds: [],
        shuffleSeed: 5,
      });
      expect(pack?.hasTierPools, id).toBe(true);
      const swap = selectTierReplacementActivity({
        islandId: id,
        tierPools: pack?.tierPools,
        targetTier: 'gentle',
        objectiveId: pools!.standard[0].objectiveId,
        excludeIds: [],
      });
      expect(swap.adapted, id).toBe(true);
      expect(swap.activity, id).not.toBeNull();
    }
  });

  it('restores exact checkpoint question IDs on reload even after step 0 is marked seen', () => {
    const initialPack = buildQuestPackFromPool('maths', 'fraction-falls', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 0,
      seenQuestionIds: new Set(),
    });
    const savedCheckpoint = initialPack!.checkpoints['trail-gate'];
    const lockedIds = savedCheckpoint.map(q => q.id);

    // Simulate reload after step 0 was answered & recorded in Dexie seenQuestions
    const seenAfterStep0 = new Set([lockedIds[0]]);
    const naiveRebuild = buildQuestPackFromPool('maths', 'fraction-falls', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 0,
      seenQuestionIds: seenAfterStep0,
    });
    // Without lockedCheckpointIds, rebuilding shifts the checkpoint questions
    expect(naiveRebuild!.checkpoints['trail-gate'].map(q => q.id)).not.toEqual(lockedIds);

    // With lockedCheckpointIds + restoreActivitiesByIds, reload restores the exact same sequence
    const restored = restoreActivitiesByIds(
      lockedIds,
      FRACTION_FALLS_TIER_POOLS.standard,
      'trail-gate',
      0
    );
    expect(restored).not.toBeNull();
    expect(restored!.map(q => q.id)).toEqual(lockedIds);
    expect(restored![1].id).toBe(savedCheckpoint[1].id);
    expect(restored![1].prompt).toBe(savedCheckpoint[1].prompt);
  });
});
