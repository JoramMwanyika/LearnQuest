import type { QuestActivityItem } from './discoveryHarbourQuest';
import type { AdaptiveTier } from './adaptive';
import {
  CURRICULUM_VERSION_2021,
  GENERATED_NUMBER_DOCK_TIER_POOLS,
} from './generators/numberDockGenerator';
import { NUMBER_DOCK_GATE_EXTENSIONS } from './generators/numberDockGateExtensions';

/**
 * Number Dock (Grade 7 Mathematics — KICD 2021 DRAFT)
 * Strand 1.0: Numbers
 *   - 1.1 Whole Numbers (place value, total value, symbols, words, rounding,
 *     even/odd/prime, combined operations, number sequences)
 *   - 1.2 Factors (divisibility tests 2–11, prime factorisation, GCD & LCM,
 *     real-life GCD & LCM applications)
 *
 * Combines deterministic parametric code generators with the 4-gate interactive
 * extensions (order, match, short-problem, 7-topic ladder, missing-number sequences).
 */
export const NUMBER_DOCK_CURRICULUM_VERSION = CURRICULUM_VERSION_2021;

function mergeNumberDockTier(
  base: QuestActivityItem[],
  extensions: QuestActivityItem[]
): QuestActivityItem[] {
  // Move legacy puzzle-ruins MCQ items to final-crate so puzzle-ruins stays strictly order/match/short-problem.
  const normalizedBase = base.map(item =>
    item.checkpointId === 'puzzle-ruins' && item.kind === 'mcq'
      ? { ...item, checkpointId: 'final-crate' as const }
      : item
  );
  return [...normalizedBase, ...extensions];
}

export const NUMBER_DOCK_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: mergeNumberDockTier(
    GENERATED_NUMBER_DOCK_TIER_POOLS.gentle,
    NUMBER_DOCK_GATE_EXTENSIONS.gentle
  ),
  standard: mergeNumberDockTier(
    GENERATED_NUMBER_DOCK_TIER_POOLS.standard,
    NUMBER_DOCK_GATE_EXTENSIONS.standard
  ),
  challenge: mergeNumberDockTier(
    GENERATED_NUMBER_DOCK_TIER_POOLS.challenge,
    NUMBER_DOCK_GATE_EXTENSIONS.challenge
  ),
};
