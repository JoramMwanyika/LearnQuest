import type Phaser from 'phaser';

/**
 * Shared contract between the island scene and per-island art renderers.
 * A renderer only draws; it never changes layout, collisions, collectibles or gameplay.
 * Layout data (platforms, ladders ...) always comes from the scene's existing island design.
 */
export interface ArtPlatform { x: number; y: number; w: number; h: number; kind: string }
export interface ArtLadder { x: number; topY: number; bottomY: number; style?: string }
export interface ArtBouncePad { x: number; y: number; kind: string }
export interface ArtMovingPlatform { x: number; y: number; w: number; dx: number; dy: number; kind: string }

export interface ArtLayout {
  platforms: ArtPlatform[];
  ladders: ArtLadder[];
  bouncePads: ArtBouncePad[];
  movingPlatforms: ArtMovingPlatform[];
  coins: [number, number][];
  stars: [number, number][];
  npcPos: { x: number; y: number };
  chestPos: { x: number; y: number };
  landmarkPos: { x: number; y: number };
  trees: { x: number; y: number; kind: string }[];
}

export interface ArtStop {
  id: string;
  x: number;
  gateX?: number;
}

export interface IslandArtContext {
  scene: Phaser.Scene;
  layout: ArtLayout;
  worldW: number;
  worldH: number;
  trailGroundY: number;
  stops: ArtStop[];
  reducedMotion: boolean;
}

export interface IslandArt {
  readonly id: string;
  /** Sky, distant hills, sea and foreground layers. */
  paintParallax(ctx: IslandArtContext): void;
  /** Main building, platforms, ladders, bounce pads, trees and landmark. */
  paintTerrain(ctx: IslandArtContext): void;
  /** Expedition-trail bridge, stone gates and props (x 1840 onwards). */
  paintTrail(ctx: IslandArtContext): void;
  /** Fills the container of a moving platform with themed art. */
  paintMovingPlatform(scene: Phaser.Scene, container: Phaser.GameObjects.Container, def: ArtMovingPlatform): void;
  /** Creates the sliding door image for a quest gate; the scene animates it open. */
  createGateDoor(scene: Phaser.Scene, gateX: number, groundY: number): Phaser.GameObjects.Image;
}
