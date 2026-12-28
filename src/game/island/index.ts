import type { IslandArt } from './types';
import { NUMBER_DOCK_ART } from './numberDockArt';
import { FRACTION_FALLS_ART } from './fractionFallsArt';
import { createThemedIslandArt } from './themedIslandArt';

const ISLAND_ART_REGISTRY: Partial<Record<string, IslandArt>> = {
  'number-dock': NUMBER_DOCK_ART,
  'fraction-falls': FRACTION_FALLS_ART,
  'shape-shore': createThemedIslandArt('shape-shore') ?? undefined,
  'data-dunes': createThemedIslandArt('data-dunes') ?? undefined,
  'ratio-reef': createThemedIslandArt('ratio-reef') ?? undefined,
  'algebra-atoll': createThemedIslandArt('algebra-atoll') ?? undefined,
};

/**
 * Returns the bespoke visual renderer for an island if implemented,
 * or null so the scene falls back seamlessly to the existing renderer.
 */
export function getIslandArt(islandId: string): IslandArt | null {
  return ISLAND_ART_REGISTRY[islandId] ?? null;
}

export type { IslandArt, IslandArtContext } from './types';
export {
  EXPLORER_SPRITE_SHEET_URL,
  ensureExplorerAnimations,
  playExplorerAnim,
} from './explorerCharacter';
export type { ExplorerAnimState } from './explorerCharacter';
