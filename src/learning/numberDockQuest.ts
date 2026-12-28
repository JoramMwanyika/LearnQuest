import type { QuestActivityItem } from './discoveryHarbourQuest';
import type { AdaptiveTier } from './adaptive';
import {
  CURRICULUM_VERSION_2021,
  GENERATED_NUMBER_DOCK_TIER_POOLS,
} from './generators/numberDockGenerator';

/**
 * Number Dock (Grade 7 Mathematics — KICD 2021 DRAFT)
 * Strand 1.0: Numbers
 *   - 1.1 Whole Numbers (place value, total value, symbols, words, rounding,
 *     even/odd/prime, combined operations, number sequences)
 *   - 1.2 Factors (divisibility tests 2–11, prime factorisation, GCD & LCM,
 *     real-life GCD & LCM applications)
 *
 * Served from deterministic parametric code generators (120 distinct bilingual
 * items per tier = 360 total) so every answer is calculated in code and every
 * item carries curriculumVersion: 'kicd-2021-draft'.
 */
export const NUMBER_DOCK_CURRICULUM_VERSION = CURRICULUM_VERSION_2021;

export const NUMBER_DOCK_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> =
  GENERATED_NUMBER_DOCK_TIER_POOLS;
