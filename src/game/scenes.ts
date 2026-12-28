import Phaser from 'phaser';
import { isIslandAvailable } from '../content';
import {
  WORLD_MAP_ISLAND_ART_OVERRIDES,
  drawStylisedIsland,
  getWorldMapIslandCoords,
} from './worldMapArt';
import {
  EXPLORER_SPRITE_SHEET_URL,
  ensureExplorerAnimations,
  getIslandArt,
  playExplorerAnim,
  type IslandArt,
} from './island';
import { prefersReducedMotion } from './island/canvasArt';
import type { Island, Language, PlayerInventoryState, QuestCheckpointId, StudentMasteryRecord, SubjectId } from '../types';
import type { RewardGrantOutput } from './combat/RewardSystem';
import { createBossForIsland } from './combat/BossController';
import { getEnemyRosterForIsland } from './combat/EnemyCombat';
import { EnemyEntity } from './entities/Enemy';
import { getUniqueExtensionTheme, type ExtensionSceneryKind } from './extensionThemes';

export interface InteractPrompt {
  kind: 'dock' | 'npc' | 'chest' | 'boat' | 'enemy' | 'boss';
  label: string;
  island?: Island;
}

export interface WorldMapData {
  subject: SubjectId;
  islands: Island[];
  xp: number;
  grade: number;
  language: Language;
  completedIds: string[];
  boatIsland: string;
  inventory: PlayerInventoryState;
  masteryRecords: StudentMasteryRecord[];
  unlockedFightIds: string[];
  questCompletedByIsland?: Record<string, QuestCheckpointId[]>;
  initialMode?: 'sailing' | 'island';
  onIslandSelected: (island: Island) => void;
  onCheckpointReached?: (island: Island, checkpointId: QuestCheckpointId) => void;
  onLockedGateHit?: (island: Island, checkpointId: QuestCheckpointId) => void;
  onHiddenGameTrigger?: (gameId: 'word-scramble' | 'memory-match') => void;
  onChallengeRequired?: (island: Island, targetAction: 'battle-enemy' | 'battle-boss') => void;
  onModeChange?: (mode: 'sailing' | 'island', island: Island) => void;
  onSailIslandChange?: (island: Island) => void;
  onNearInteractable?: (prompt: InteractPrompt | null) => void;
  onCollectibleChange?: (collected: number, total: number, bonusGems: number, message?: string) => void;
  onPositionUpdate?: (nx: number, ny: number) => void;
  onBattleStateChange?: (active: boolean, opponentName?: string, isBoss?: boolean) => void;
  onBattleCompleted?: (result: RewardGrantOutput) => void;
  onSpeak?: (text: string) => void;
}

export interface MissionSceneData {
  title: string;
  emoji: string;
  subject: string;
}

interface PlatformBox {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'dock' | 'cliff' | 'bridge' | 'ledge' | 'stone' | 'crate' | 'deck' | 'crystal' | 'log';
  hasVines?: boolean;
}

interface LadderBox {
  x: number;
  topY: number;
  bottomY: number;
  style?: 'wood' | 'rope' | 'iron';
}

interface BouncePadBox {
  x: number;
  y: number;
  power: number;
  kind: 'mushroom' | 'geyser' | 'lotus';
}

interface MovingPlatformDef {
  x: number;
  y: number;
  w: number;
  dx: number;
  dy: number;
  speed: number;
  kind: 'raft' | 'lift' | 'crate';
}

interface CritterDef {
  x: number;
  y: number;
  range: number;
  speed: number;
  kind: 'urchin' | 'crab';
}

interface IslandDesign {
  buildStyle: 'tropical-ladders' | 'shipwreck-crates' | 'waterfall-rafts' | 'volcanic-crystal';
  skyTop: number;
  skyBottom: number;
  seaTop: number;
  seaBottom: number;
  farHill: number;
  midHill: number;
  cliffColor: number;
  grassBody: number;
  grassTop: number;
  platforms: PlatformBox[];
  ladders: LadderBox[];
  bouncePads: BouncePadBox[];
  movingPlatforms: MovingPlatformDef[];
  critters: CritterDef[];
  coins: [number, number][];
  stars: [number, number][];
  npcPos: { x: number; y: number };
  chestPos: { x: number; y: number };
  landmarkPos: { x: number; y: number };
  waterfalls: { x: number; y: number; w: number; h: number }[];
  trees: { x: number; y: number; kind: 'palm' | 'baobab' | 'mushroom' | 'crystal' }[];
  hasVolcano?: boolean;
  hasFloatingCastles?: boolean;
  hasStoneArch?: boolean;
  hasGlowFireflies?: boolean;
  hasShipwreckWall?: boolean;
}

function getSubjectBiome(subject: SubjectId, islandIndex: number) {
  const palettes: Record<SubjectId, { skyTop: number; skyBottom: number; seaTop: number; seaBottom: number; farHill: number; midHill: number; cliff: number; grassBody: number; grassTop: number }[]> = {
    science: [
      { skyTop: 0x1e88e5, skyBottom: 0xa6f0ff, seaTop: 0x1fc5de, seaBottom: 0x076ca6, farHill: 0x5fb2c7, midHill: 0x3eb370, cliff: 0x7a4829, grassBody: 0x45b850, grassTop: 0x8ef065 },
      { skyTop: 0x3b8fd4, skyBottom: 0xdcf7f5, seaTop: 0x3ebec4, seaBottom: 0x166b85, farHill: 0x6eaeb8, midHill: 0x4c9e84, cliff: 0x754e38, grassBody: 0x48a878, grassTop: 0x8ae096 },
      { skyTop: 0x1c99c9, skyBottom: 0xc2f9e4, seaTop: 0x22d1d1, seaBottom: 0x09748f, farHill: 0x52b59e, midHill: 0x32a35d, cliff: 0x705136, grassBody: 0x37a151, grassTop: 0x8be673 },
      { skyTop: 0x243b8c, skyBottom: 0xf7a45c, seaTop: 0x1896bd, seaBottom: 0x074673, farHill: 0x526294, midHill: 0x3c8568, cliff: 0x4b4252, grassBody: 0x3f8f66, grassTop: 0x7ad696 },
      { skyTop: 0x0f7aa8, skyBottom: 0x9bf5d8, seaTop: 0x18b5c9, seaBottom: 0x065578, farHill: 0x439eb0, midHill: 0x2a8f63, cliff: 0x5e4736, grassBody: 0x329c5a, grassTop: 0x74e38c },
      { skyTop: 0x2e2a78, skyBottom: 0xffc68a, seaTop: 0x2299c7, seaBottom: 0x0a497a, farHill: 0x675b9e, midHill: 0x3b8c73, cliff: 0x543c4d, grassBody: 0x3f966f, grassTop: 0x8ae0a5 },
    ],
    maths: [
      { skyTop: 0x2e8ae6, skyBottom: 0xbef0ff, seaTop: 0x24c1df, seaBottom: 0x0a6da8, farHill: 0x769ed4, midHill: 0x54b57c, cliff: 0x855432, grassBody: 0x54bd58, grassTop: 0xa0eb70 },
      { skyTop: 0x5076e6, skyBottom: 0xd8e8ff, seaTop: 0x38b4d9, seaBottom: 0x145d94, farHill: 0x8086cc, midHill: 0x4cb08a, cliff: 0x7c503a, grassBody: 0x48b07a, grassTop: 0x8ee398 },
      { skyTop: 0x4567d4, skyBottom: 0xfce0a2, seaTop: 0x1eb0d4, seaBottom: 0x0a568c, farHill: 0x7a73b5, midHill: 0x57a368, cliff: 0x8c6038, grassBody: 0x5bb558, grassTop: 0xa8e66c },
      { skyTop: 0x2d3282, skyBottom: 0xf29f66, seaTop: 0x1b92c2, seaBottom: 0x094173, farHill: 0x625294, midHill: 0x458870, cliff: 0x4e4359, grassBody: 0x4aa360, grassTop: 0x97de78 },
      { skyTop: 0x3d5cd1, skyBottom: 0xc2e6ff, seaTop: 0x22aacc, seaBottom: 0x0a578f, farHill: 0x6c87c4, midHill: 0x47a37e, cliff: 0x734a30, grassBody: 0x46ad6a, grassTop: 0x92e685 },
      { skyTop: 0x51389c, skyBottom: 0xffd79c, seaTop: 0x1e9cc4, seaBottom: 0x094878, farHill: 0x7c6aa8, midHill: 0x4e9669, cliff: 0x664642, grassBody: 0x52ab5e, grassTop: 0xa3e378 },
    ],
    english: [
      { skyTop: 0x2c9be6, skyBottom: 0xc9f7e8, seaTop: 0x22cad6, seaBottom: 0x0b7999, farHill: 0x69c2b2, midHill: 0x4bbd6d, cliff: 0x825333, grassBody: 0x4fc457, grassTop: 0x9df073 },
      { skyTop: 0x3293db, skyBottom: 0xc2f2dc, seaTop: 0x33bdc7, seaBottom: 0x146d87, farHill: 0x5cb59e, midHill: 0x3aa359, cliff: 0x754a2e, grassBody: 0x40ab4c, grassTop: 0x8be067 },
      { skyTop: 0x429be3, skyBottom: 0xfff0c4, seaTop: 0x27c4d6, seaBottom: 0x0b7699, farHill: 0x73b0b8, midHill: 0x52b86a, cliff: 0x885b38, grassBody: 0x5bc45e, grassTop: 0xaae874 },
      { skyTop: 0x2e4396, skyBottom: 0xffbc82, seaTop: 0x1ca3c7, seaBottom: 0x0a527a, farHill: 0x646ca3, midHill: 0x459469, cliff: 0x524554, grassBody: 0x48a85c, grassTop: 0x94de7a },
      { skyTop: 0x2482c9, skyBottom: 0xd4fff0, seaTop: 0x20bfd1, seaBottom: 0x096685, farHill: 0x5bb8a5, midHill: 0x389c5e, cliff: 0x6e472d, grassBody: 0x3da853, grassTop: 0x88e372 },
      { skyTop: 0x3a5eb0, skyBottom: 0xffe4b3, seaTop: 0x21acc9, seaBottom: 0x0a5a80, farHill: 0x7284b5, midHill: 0x4ca66d, cliff: 0x6b4b3e, grassBody: 0x4eb360, grassTop: 0x9be37d },
    ],
    kiswahili: [
      { skyTop: 0x2d9be6, skyBottom: 0xffe2a6, seaTop: 0x20c4d9, seaBottom: 0x0875a3, farHill: 0x80b5b0, midHill: 0x5eb862, cliff: 0x8f572d, grassBody: 0x64bf4d, grassTop: 0xb6e868 },
      { skyTop: 0x3695d6, skyBottom: 0xfad89d, seaTop: 0x31b8c9, seaBottom: 0x13678a, farHill: 0x73a89c, midHill: 0x4aa350, cliff: 0x804b27, grassBody: 0x51ab44, grassTop: 0x9ede62 },
      { skyTop: 0x428ad4, skyBottom: 0xffce85, seaTop: 0x1cb2cc, seaBottom: 0x08618c, farHill: 0x7d94ab, midHill: 0x54a85a, cliff: 0x8f542b, grassBody: 0x5cb34d, grassTop: 0xade36b },
      { skyTop: 0x3c3178, skyBottom: 0xff935c, seaTop: 0x1996bf, seaBottom: 0x084673, farHill: 0x755787, midHill: 0x4a8f5e, cliff: 0x593e3a, grassBody: 0x4ea353, grassTop: 0x99d96f },
      { skyTop: 0x248bc7, skyBottom: 0xffecba, seaTop: 0x22bdd4, seaBottom: 0x096b96, farHill: 0x76ad9d, midHill: 0x52ad59, cliff: 0x854f29, grassBody: 0x59b549, grassTop: 0xaae667 },
      { skyTop: 0x4a438f, skyBottom: 0xffb275, seaTop: 0x1ba3cc, seaBottom: 0x084e7a, farHill: 0x7c6896, midHill: 0x4d995c, cliff: 0x6b4534, grassBody: 0x54ab51, grassTop: 0xa1de6b },
    ],
    social: [
      { skyTop: 0x2893e0, skyBottom: 0xc0f0ff, seaTop: 0x1ec2d6, seaBottom: 0x076fa1, farHill: 0x67b5c4, midHill: 0x4cb078, cliff: 0x8f6240, grassBody: 0x54ba64, grassTop: 0x9de677 },
      { skyTop: 0x3989d9, skyBottom: 0xd6ecff, seaTop: 0x32b5c9, seaBottom: 0x13638c, farHill: 0x75a6bd, midHill: 0x48a173, cliff: 0x825b40, grassBody: 0x4cad68, grassTop: 0x90de7e },
      { skyTop: 0x2894cc, skyBottom: 0xffe0b0, seaTop: 0x21bed4, seaBottom: 0x086d94, farHill: 0x6aa6b0, midHill: 0x4eab6b, cliff: 0x8c603c, grassBody: 0x57b55e, grassTop: 0xa2e374 },
      { skyTop: 0x1e448a, skyBottom: 0x94deff, seaTop: 0x179fc4, seaBottom: 0x064878, farHill: 0x527aa6, midHill: 0x3b8f74, cliff: 0x4d4a5c, grassBody: 0x45a36b, grassTop: 0x8cd982 },
      { skyTop: 0x227ec4, skyBottom: 0xcef5ff, seaTop: 0x1fb3cf, seaBottom: 0x075f8c, farHill: 0x5fa6b5, midHill: 0x43a66f, cliff: 0x7d5538, grassBody: 0x4db05e, grassTop: 0x95e077 },
      { skyTop: 0x293b85, skyBottom: 0xffcf99, seaTop: 0x1b9ec4, seaBottom: 0x074b78, farHill: 0x5d6fa1, midHill: 0x40946d, cliff: 0x5e494f, grassBody: 0x4aa865, grassTop: 0x91db7d },
    ],
    agriculture: [
      { skyTop: 0x2a9c6e, skyBottom: 0xd9ffdb, seaTop: 0x1fc4b9, seaBottom: 0x08757d, farHill: 0x63b888, midHill: 0x42a854, cliff: 0x7d4c25, grassBody: 0x4ec44d, grassTop: 0xa3f26b },
      { skyTop: 0x3b96c4, skyBottom: 0xf7f3ba, seaTop: 0x29c2c9, seaBottom: 0x0b738f, farHill: 0x70ba99, midHill: 0x4da84c, cliff: 0x87562e, grassBody: 0x5bb849, grassTop: 0xb4eb6c },
      { skyTop: 0x268cbd, skyBottom: 0xd4fad6, seaTop: 0x1fb8c4, seaBottom: 0x086780, farHill: 0x59ab8f, midHill: 0x389c4d, cliff: 0x6e4322, grassBody: 0x44ad48, grassTop: 0x93e366 },
      { skyTop: 0x2d4f73, skyBottom: 0xffd28a, seaTop: 0x1ca3b8, seaBottom: 0x074d6e, farHill: 0x578079, midHill: 0x3d8c4f, cliff: 0x593d2b, grassBody: 0x499c4a, grassTop: 0x96d968 },
    ],
    pretech: [
      { skyTop: 0x236bb8, skyBottom: 0xc2ebff, seaTop: 0x1ab5d9, seaBottom: 0x085a8f, farHill: 0x678fb8, midHill: 0x469682, cliff: 0x5e504b, grassBody: 0x4ca874, grassTop: 0x8ae09c },
      { skyTop: 0x3759b0, skyBottom: 0xe3e8ff, seaTop: 0x28a6cf, seaBottom: 0x0f4e82, farHill: 0x727eb3, midHill: 0x4d8e8c, cliff: 0x544a54, grassBody: 0x489c78, grassTop: 0x85d49f },
      { skyTop: 0x1c79ad, skyBottom: 0xdbf5ff, seaTop: 0x1cbcd1, seaBottom: 0x076287, farHill: 0x5a97ad, midHill: 0x3b9676, cliff: 0x665648, grassBody: 0x45a36a, grassTop: 0x8ce08e },
      { skyTop: 0x222c6b, skyBottom: 0xffae6b, seaTop: 0x1792bf, seaBottom: 0x07426b, farHill: 0x52578a, midHill: 0x3b7a73, cliff: 0x474152, grassBody: 0x428f6c, grassTop: 0x7fd193 },
    ],
    creative: [
      { skyTop: 0x5a4fc9, skyBottom: 0xffcfe8, seaTop: 0x2bc4db, seaBottom: 0x116ba8, farHill: 0x9080c9, midHill: 0x5ab885, cliff: 0x824c57, grassBody: 0x5bc273, grassTop: 0xa6f28d },
      { skyTop: 0x3d8ee0, skyBottom: 0xffebd1, seaTop: 0x2cc9d6, seaBottom: 0x0e6fa1, farHill: 0x8a92d1, midHill: 0x54b572, cliff: 0x8a5842, grassBody: 0x59bd63, grassTop: 0xa8ed79 },
      { skyTop: 0x7a42b8, skyBottom: 0xffe0c9, seaTop: 0x29b6d4, seaBottom: 0x135a96, farHill: 0x9675ba, midHill: 0x51ab82, cliff: 0x754552, grassBody: 0x50b370, grassTop: 0x9ce386 },
      { skyTop: 0x2d297a, skyBottom: 0xff8ea6, seaTop: 0x219bc7, seaBottom: 0x0a487d, farHill: 0x70569c, midHill: 0x46947a, cliff: 0x523c52, grassBody: 0x489e6d, grassTop: 0x8fd689 },
    ],
    health: [
      { skyTop: 0x1c96b8, skyBottom: 0xd6fff2, seaTop: 0x22d1cf, seaBottom: 0x08758f, farHill: 0x5eb8b8, midHill: 0x3db87a, cliff: 0x7a5138, grassBody: 0x45bf6c, grassTop: 0x8ef290 },
      { skyTop: 0x2c8fd6, skyBottom: 0xe3faff, seaTop: 0x2bc2d6, seaBottom: 0x0d6b99, farHill: 0x6cb0c7, midHill: 0x46ad83, cliff: 0x734e3b, grassBody: 0x47b575, grassTop: 0x8ce899 },
      { skyTop: 0x20a39e, skyBottom: 0xe8ffd1, seaTop: 0x25c9bd, seaBottom: 0x08737d, farHill: 0x62ba9f, midHill: 0x40ab68, cliff: 0x785436, grassBody: 0x4ab55f, grassTop: 0x9ae87d },
      { skyTop: 0x204785, skyBottom: 0xffc49c, seaTop: 0x1ba1c4, seaBottom: 0x074d75, farHill: 0x53759e, midHill: 0x3c9678, cliff: 0x524652, grassBody: 0x43a36d, grassTop: 0x88db8c },
    ],
  };
  const list = palettes[subject] ?? palettes.science;
  return list[islandIndex % list.length];
}

function getIslandDesign(subject: SubjectId, islandIndex: number): IslandDesign {
  const b = getSubjectBiome(subject, islandIndex);
  // Offset build order per subject so even Island 1 differs across subjects!
  const styleCycle: IslandDesign['buildStyle'][] = ['tropical-ladders', 'shipwreck-crates', 'waterfall-rafts', 'volcanic-crystal'];
  const shiftMap: Record<SubjectId, number> = {
    science: 0,
    maths: 1,
    english: 2,
    kiswahili: 3,
    social: 1,
    agriculture: 0,
    pretech: 3,
    creative: 2,
    health: 1,
  };
  const subjShift = shiftMap[subject] ?? 0;
  const style = styleCycle[(islandIndex + subjShift) % 4];
  const isAdvancedTier = islandIndex >= 4;

  if (style === 'tropical-ladders') {
    // Inspired by tropical platformer: floating vine-islands, climbable ladders, rope suspension bridge, log platforms, stump over water, mushroom bounce!
    return {
      ...b,
      buildStyle: style,
      cliffColor: b.cliff,
      platforms: [
        { x: 60, y: 492, w: 205, h: 32, kind: 'dock' },
        { x: 250, y: 472, w: 300, h: 165, kind: 'cliff' },
        { x: 325, y: 342, w: 225, h: 28, kind: 'ledge', hasVines: true },
        { x: 400, y: 215, w: 215, h: 28, kind: 'ledge', hasVines: true },
        { x: 615, y: 218, w: 210, h: 20, kind: 'bridge' },
        { x: 825, y: 215, w: 245, h: 28, kind: 'ledge', hasVines: true },
        { x: 730, y: 342, w: 235, h: 28, kind: 'ledge', hasVines: true },
        { x: 610, y: 486, w: 92, h: 20, kind: 'log' },
        { x: 775, y: 468, w: 88, h: 20, kind: 'log' },
        { x: 960, y: 452, w: 210, h: 185, kind: 'cliff' },
        { x: 1170, y: 372, w: 590, h: 265, kind: 'cliff' },
        { x: 1475, y: 255, w: 220, h: 28, kind: 'ledge', hasVines: true },
      ],
      ladders: [
        { x: 440, topY: 215, bottomY: 342, style: 'wood' },
        { x: 840, topY: 215, bottomY: 342, style: 'wood' },
        { x: 1215, topY: 372, bottomY: 452, style: 'wood' },
        { x: 1525, topY: 255, bottomY: 372, style: 'wood' },
      ],
      bouncePads: [
        { x: 515, y: 472, power: -660, kind: 'mushroom' },
        { x: 1055, y: 452, power: -620, kind: 'mushroom' },
      ],
      movingPlatforms: [],
      critters: [
        { x: 935, y: 215, range: 65, speed: 60, kind: 'crab' },
      ],
      coins: [
        [375, 305], [475, 178], [720, 172], [935, 178],
        [655, 444], [820, 424], [1060, 405], [1585, 215],
      ],
      stars: [[510, 172], [855, 298], [1635, 212]],
      npcPos: { x: 1320, y: 372 },
      landmarkPos: { x: 1495, y: 372 },
      chestPos: { x: 1650, y: 255 },
      waterfalls: [{ x: 1110, y: 388, w: 32, h: 112 }],
      trees: [
        { x: 285, y: 472, kind: isAdvancedTier ? 'baobab' : 'palm' },
        { x: 1260, y: 372, kind: isAdvancedTier ? 'baobab' : 'palm' },
        { x: 1680, y: 372, kind: 'palm' },
      ],
      hasStoneArch: !isAdvancedTier,
      hasFloatingCastles: isAdvancedTier,
      hasGlowFireflies: isAdvancedTier,
    };
  }

  if (style === 'shipwreck-crates') {
    // Inspired by shipwreck & floating crates: bobbing crates over underwater coral/fish, towering ship hull with porthole windows, coiled ropes, anchors, patrolling sea-urchins!
    return {
      ...b,
      buildStyle: style,
      cliffColor: b.cliff,
      hasShipwreckWall: true,
      platforms: [
        { x: 60, y: 492, w: 330, h: 32, kind: 'dock' },
        { x: 435, y: 478, w: 120, h: 48, kind: 'crate' },
        { x: 605, y: 454, w: 130, h: 72, kind: 'crate' },
        { x: 785, y: 462, w: 960, h: 30, kind: 'deck' },
        { x: 865, y: 364, w: 410, h: 24, kind: 'deck' },
        { x: 1345, y: 364, w: 360, h: 24, kind: 'deck' },
        { x: 1020, y: 266, w: 620, h: 24, kind: 'deck' },
      ],
      ladders: [
        { x: 925, topY: 364, bottomY: 462, style: 'rope' },
        { x: 1465, topY: 364, bottomY: 462, style: 'rope' },
        { x: 1185, topY: 266, bottomY: 364, style: 'rope' },
      ],
      bouncePads: [
        { x: 670, y: 454, power: -600, kind: 'mushroom' },
      ],
      movingPlatforms: [
        { x: 1290, y: 320, w: 95, dx: 0, dy: 55, speed: 1.4, kind: 'crate' },
      ],
      critters: [
        { x: 1040, y: 462, range: 140, speed: 80, kind: 'urchin' },
        { x: 1120, y: 364, range: 110, speed: 70, kind: 'urchin' },
        { x: 1520, y: 364, range: 90, speed: 75, kind: 'crab' },
      ],
      coins: [
        [495, 434], [670, 410], [880, 420], [1160, 420],
        [990, 322], [1510, 322], [1120, 224], [1420, 224],
      ],
      stars: [[495, 426], [1070, 320], [1545, 222]],
      npcPos: { x: 1280, y: 266 },
      landmarkPos: { x: 1455, y: 266 },
      chestPos: { x: 1640, y: 462 },
      waterfalls: [],
      trees: [
        { x: 255, y: 492, kind: 'palm' },
      ],
      hasFloatingCastles: true,
      hasGlowFireflies: isAdvancedTier,
      hasVolcano: isAdvancedTier,
    };
  }

  if (style === 'waterfall-rafts') {
    // Waterfall Canyon: moving horizontal sky-raft, vertical waterwheel lift, secret lower waterfall grotto, lotus bounce pads!
    return {
      ...b,
      buildStyle: style,
      cliffColor: b.cliff,
      hasGlowFireflies: true,
      hasFloatingCastles: true,
      platforms: [
        { x: 60, y: 492, w: 200, h: 32, kind: 'dock' },
        { x: 245, y: 468, w: 260, h: 170, kind: 'cliff' },
        { x: 495, y: 396, w: 225, h: 240, kind: 'cliff' },
        { x: 765, y: 492, w: 330, h: 145, kind: 'stone' },
        { x: 1175, y: 376, w: 615, h: 262, kind: 'cliff' },
        { x: 1320, y: 262, w: 240, h: 26, kind: 'ledge', hasVines: true },
      ],
      ladders: [
        { x: 1365, topY: 262, bottomY: 376, style: 'wood' },
      ],
      bouncePads: [
        { x: 430, y: 468, power: -640, kind: 'lotus' },
        { x: 840, y: 492, power: -690, kind: 'lotus' },
      ],
      movingPlatforms: [
        { x: 760, y: 372, w: 135, dx: 155, dy: 0, speed: 1.15, kind: 'raft' },
        { x: 1095, y: 410, w: 85, dx: 0, dy: 72, speed: 1.5, kind: 'lift' },
      ],
      critters: [
        { x: 930, y: 492, range: 85, speed: 68, kind: 'crab' },
      ],
      coins: [
        [365, 426], [605, 356], [855, 326], [1005, 326],
        [890, 448], [1260, 332], [1425, 222], [1510, 222],
      ],
      stars: [[605, 344], [935, 310], [1460, 218]],
      npcPos: { x: 1295, y: 376 },
      landmarkPos: { x: 1525, y: 376 },
      chestPos: { x: 1025, y: 492 },
      waterfalls: [
        { x: 790, y: 220, w: 48, h: 278 },
        { x: 1030, y: 245, w: 42, h: 252 },
      ],
      trees: [
        { x: 310, y: 468, kind: 'baobab' },
        { x: 640, y: 396, kind: 'palm' },
        { x: 1690, y: 376, kind: 'baobab' },
      ],
    };
  }

  // Build 3: Volcanic Crystal Citadel & Steaming Geysers
  return {
    ...b,
    buildStyle: style,
    cliffColor: b.cliff,
    hasVolcano: true,
    hasFloatingCastles: true,
    hasGlowFireflies: true,
    platforms: [
      { x: 60, y: 492, w: 200, h: 32, kind: 'dock' },
      { x: 245, y: 472, w: 250, h: 168, kind: 'stone' },
      { x: 485, y: 405, w: 205, h: 235, kind: 'stone' },
      { x: 715, y: 322, w: 245, h: 22, kind: 'crystal' },
      { x: 985, y: 268, w: 215, h: 24, kind: 'crystal' },
      { x: 1225, y: 328, w: 585, h: 310, kind: 'stone' },
      { x: 1355, y: 228, w: 215, h: 24, kind: 'crystal' },
    ],
    ladders: [
      { x: 545, topY: 405, bottomY: 472, style: 'iron' },
      { x: 1410, topY: 228, bottomY: 328, style: 'iron' },
    ],
    bouncePads: [
      { x: 645, y: 405, power: -690, kind: 'geyser' },
      { x: 1140, y: 328, power: -650, kind: 'geyser' },
    ],
    movingPlatforms: [
      { x: 945, y: 385, w: 120, dx: 95, dy: 0, speed: 1.25, kind: 'raft' },
    ],
    critters: [
      { x: 830, y: 322, range: 70, speed: 72, kind: 'urchin' },
      { x: 1620, y: 328, range: 85, speed: 68, kind: 'crab' },
    ],
    coins: [
      [365, 428], [585, 362], [790, 278], [910, 278],
      [1085, 224], [1295, 286], [1465, 186], [1530, 186],
    ],
    stars: [[590, 355], [1090, 222], [1495, 184]],
    npcPos: { x: 1335, y: 328 },
    landmarkPos: { x: 1545, y: 328 },
    chestPos: { x: 1715, y: 328 },
    waterfalls: [{ x: 960, y: 240, w: 38, h: 262 }],
    trees: [
      { x: 310, y: 472, kind: 'crystal' },
      { x: 1275, y: 328, kind: 'crystal' },
      { x: 1690, y: 328, kind: 'crystal' },
    ],
  };
}

function makeCanvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  draw(tex.context);
  tex.refresh();
}

export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  create() {
    makeCanvasTex(this, 'cloud', 150, 76, ctx => {
      const grad = ctx.createLinearGradient(0, 10, 0, 72);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#dff4ff');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(40, 44, 22, 0, Math.PI * 2);
      ctx.arc(72, 32, 28, 0, Math.PI * 2);
      ctx.arc(108, 42, 23, 0, Math.PI * 2);
      ctx.roundRect(26, 38, 96, 28, 14);
      ctx.fill();
    });

    makeCanvasTex(this, 'sparkle', 24, 24, ctx => {
      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.moveTo(12, 0); ctx.lineTo(15, 9); ctx.lineTo(24, 12); ctx.lineTo(15, 15);
      ctx.lineTo(12, 24); ctx.lineTo(9, 15); ctx.lineTo(0, 12); ctx.lineTo(9, 9);
      ctx.closePath();
      ctx.fill();
    });

    makeCanvasTex(this, 'coin-gold', 28, 28, ctx => {
      const g = ctx.createRadialGradient(11, 10, 2, 14, 14, 12);
      g.addColorStop(0, '#fff7a8');
      g.addColorStop(0.55, '#ffd026');
      g.addColorStop(1, '#c97208');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#7c4004';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(14, 14, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5bd';
      ctx.fillRect(12, 8, 4, 12);
    });

    makeCanvasTex(this, 'critter-urchin', 44, 44, ctx => {
      ctx.fillStyle = '#7d3eb8';
      ctx.strokeStyle = '#3d1566';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(22 + Math.cos(a - 0.25) * 10, 22 + Math.sin(a - 0.25) * 10);
        ctx.lineTo(22 + Math.cos(a) * 20, 22 + Math.sin(a) * 20);
        ctx.lineTo(22 + Math.cos(a + 0.25) * 10, 22 + Math.sin(a + 0.25) * 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(22, 22, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(18, 20, 3.5, 0, Math.PI * 2);
      ctx.arc(26, 20, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b092e';
      ctx.beginPath();
      ctx.arc(18, 20, 1.7, 0, Math.PI * 2);
      ctx.arc(26, 20, 1.7, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvasTex(this, 'critter-crab', 50, 38, ctx => {
      ctx.fillStyle = '#f26a52';
      ctx.strokeStyle = '#822719';
      ctx.lineWidth = 2;
      // Claws
      ctx.beginPath();
      ctx.arc(10, 14, 6, 0, Math.PI * 2);
      ctx.arc(40, 14, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Shell
      ctx.beginPath();
      ctx.ellipse(25, 22, 16, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(20, 16, 3.5, 0, Math.PI * 2);
      ctx.arc(30, 16, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f0b08';
      ctx.beginPath();
      ctx.arc(20, 16, 1.6, 0, Math.PI * 2);
      ctx.arc(30, 16, 1.6, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvasTex(this, 'boat-ship', 128, 112, ctx => {
      ctx.fillStyle = 'rgba(4, 48, 84, 0.28)';
      ctx.beginPath();
      ctx.ellipse(64, 96, 52, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#5c2c0e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(64, 14); ctx.lineTo(64, 78);
      ctx.stroke();

      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.moveTo(66, 14); ctx.lineTo(92, 21); ctx.lineTo(66, 28);
      ctx.closePath();
      ctx.fill();

      const sailGrad = ctx.createLinearGradient(34, 22, 92, 70);
      sailGrad.addColorStop(0, '#fff9e6');
      sailGrad.addColorStop(1, '#f0d098');
      ctx.fillStyle = sailGrad;
      ctx.strokeStyle = '#754119';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(30, 68);
      ctx.quadraticCurveTo(36, 36, 62, 24);
      ctx.lineTo(96, 64);
      ctx.quadraticCurveTo(64, 72, 30, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#c87e28';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(62, 51, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e59a28';
      ctx.beginPath();
      ctx.moveTo(62, 42); ctx.lineTo(64, 49); ctx.lineTo(71, 51); ctx.lineTo(64, 53);
      ctx.lineTo(62, 60); ctx.lineTo(60, 53); ctx.lineTo(53, 51); ctx.lineTo(60, 49);
      ctx.closePath();
      ctx.fill();

      const hullGrad = ctx.createLinearGradient(0, 68, 0, 96);
      hullGrad.addColorStop(0, '#b86830');
      hullGrad.addColorStop(0.55, '#8a4417');
      hullGrad.addColorStop(1, '#58280b');
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = '#3f1b05';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(14, 72);
      ctx.lineTo(114, 72);
      ctx.quadraticCurveTo(104, 96, 86, 96);
      ctx.lineTo(36, 96);
      ctx.quadraticCurveTo(20, 96, 14, 72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#f5c249';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(18, 76); ctx.lineTo(108, 76);
      ctx.stroke();

      ctx.fillStyle = '#ffe57f';
      ctx.beginPath();
      ctx.arc(106, 68, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e03e2d';
      ctx.beginPath();
      ctx.arc(44, 67, 7, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#7c4829';
      ctx.beginPath();
      ctx.arc(44, 58, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f120b';
      ctx.beginPath();
      ctx.arc(43, 54, 6.5, Math.PI, 0);
      ctx.fill();
    });

    makeCanvasTex(this, 'kito-sprite', 100, 92, ctx => {
      ctx.fillStyle = '#1992f0';
      ctx.strokeStyle = '#0a4a82';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(42, 54); ctx.quadraticCurveTo(18, 58, 8, 72);
      ctx.quadraticCurveTo(24, 74, 42, 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#9c5624';
      ctx.strokeStyle = '#472108';
      ctx.beginPath();
      ctx.ellipse(24, 52, 16, 9, -0.35, 0, Math.PI * 2);
      ctx.ellipse(76, 52, 16, 9, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#b4682b';
      ctx.beginPath();
      ctx.ellipse(50, 58, 20, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.ellipse(50, 62, 13, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#be7132';
      ctx.beginPath();
      ctx.arc(50, 34, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff7e2';
      ctx.beginPath();
      ctx.ellipse(42, 36, 9, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(58, 36, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1c0f06';
      ctx.beginPath();
      ctx.arc(42, 36, 5.2, 0, Math.PI * 2);
      ctx.arc(58, 36, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(40, 34, 2, 0, Math.PI * 2);
      ctx.arc(56, 34, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9c1a';
      ctx.beginPath();
      ctx.moveTo(46, 39); ctx.lineTo(54, 39); ctx.lineTo(50, 47);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#4ad2ff';
      ctx.strokeStyle = '#572a0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(41, 18, 9, 6.5, 0, 0, Math.PI * 2);
      ctx.ellipse(59, 18, 9, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1a95f5';
      ctx.beginPath();
      ctx.roundRect(35, 50, 30, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#ffd54a';
      ctx.beginPath();
      ctx.arc(50, 60, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvasTex(this, 'alex-sprite', 76, 104, ctx => {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(38, 98, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e67e22';
      ctx.strokeStyle = '#6c3408';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(14, 46, 14, 24, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1f579c';
      ctx.beginPath();
      ctx.roundRect(26, 70, 10, 20, 4);
      ctx.roundRect(40, 70, 10, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.roundRect(24, 87, 14, 9, 4);
      ctx.roundRect(39, 87, 15, 9, 4);
      ctx.fill();
      ctx.stroke();

      const jacket = ctx.createLinearGradient(0, 44, 0, 74);
      jacket.addColorStop(0, '#ff5947');
      jacket.addColorStop(1, '#c92a1d');
      ctx.fillStyle = jacket;
      ctx.beginPath();
      ctx.roundRect(23, 44, 29, 28, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8b5332';
      ctx.beginPath();
      ctx.arc(38, 28, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1f120c';
      ctx.beginPath();
      ctx.arc(33, 14, 9, 0, Math.PI * 2);
      ctx.arc(43, 14, 8.5, 0, Math.PI * 2);
      ctx.arc(25, 20, 7, 0, Math.PI * 2);
      ctx.arc(49, 19, 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1f120c';
      ctx.beginPath();
      ctx.arc(34, 29, 2.3, 0, Math.PI * 2);
      ctx.arc(45, 29, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(40, 34, 5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    });

    makeCanvasTex(this, 'npc-mentor', 80, 108, ctx => {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(40, 102, 19, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#362314';
      ctx.lineWidth = 2.5;
      ctx.fillStyle = '#4e5d6c';
      ctx.beginPath();
      ctx.roundRect(28, 76, 10, 22, 4);
      ctx.roundRect(43, 76, 10, 22, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.roundRect(23, 44, 34, 36, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2589e6';
      ctx.beginPath();
      ctx.moveTo(40, 46); ctx.lineTo(44, 58); ctx.lineTo(40, 64); ctx.lineTo(36, 58);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#734226';
      ctx.beginPath();
      ctx.arc(40, 28, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#231610';
      ctx.beginPath();
      ctx.arc(40, 16, 14, Math.PI, 0);
      ctx.fill();

      ctx.fillStyle = '#53d3ff';
      ctx.beginPath();
      ctx.arc(34, 18, 5, 0, Math.PI * 2);
      ctx.arc(46, 18, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(40, 33, 5, 0, Math.PI);
      ctx.fill();
    });

    makeCanvasTex(this, 'chest-closed', 68, 60, ctx => {
      ctx.fillStyle = 'rgba(255, 220, 90, 0.35)';
      ctx.beginPath();
      ctx.ellipse(34, 34, 32, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      const wood = ctx.createLinearGradient(0, 16, 0, 54);
      wood.addColorStop(0, '#c6732b');
      wood.addColorStop(1, '#7a3c10');
      ctx.fillStyle = wood;
      ctx.strokeStyle = '#ffd449';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(10, 18, 48, 34, 9);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ffdf6b';
      ctx.beginPath();
      ctx.moveTo(10, 33); ctx.lineTo(58, 33);
      ctx.stroke();

      ctx.fillStyle = '#ffe57f';
      ctx.beginPath();
      ctx.roundRect(29, 28, 10, 12, 3);
      ctx.fill();
    });

    makeCanvasTex(this, 'chest-open', 68, 60, ctx => {
      ctx.fillStyle = 'rgba(255, 232, 112, 0.45)';
      ctx.beginPath();
      ctx.ellipse(34, 32, 32, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7a3c10';
      ctx.strokeStyle = '#ffd449';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(10, 28, 48, 24, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd845';
      ctx.beginPath();
      ctx.arc(24, 28, 7, 0, Math.PI * 2);
      ctx.arc(42, 28, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c46bff';
      ctx.beginPath();
      ctx.arc(34, 25, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    // RPG Combat Enemies & Dungeon Master Sprites
    makeCanvasTex(this, 'enemy-goblin', 72, 72, ctx => {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(36, 40, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(20, 24); ctx.lineTo(14, 10); ctx.lineTo(28, 18); ctx.closePath(); ctx.fill();
      ctx.moveTo(52, 24); ctx.lineTo(58, 10); ctx.lineTo(44, 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(28, 36, 5, 0, Math.PI * 2); ctx.arc(44, 36, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath(); ctx.arc(28, 37, 2.5, 0, Math.PI * 2); ctx.arc(44, 37, 2.5, 0, Math.PI * 2); ctx.fill();
    });

    makeCanvasTex(this, 'enemy-guardian', 78, 82, ctx => {
      ctx.fillStyle = '#6366f1';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(14, 16, 50, 54, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(22, 30, 34, 10);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(26, 48, 26, 8);
    });

    makeCanvasTex(this, 'enemy-beast', 84, 80, ctx => {
      ctx.fillStyle = '#9333ea';
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(42, 44, 28, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(31, 38, 6, 0, Math.PI * 2);
      ctx.arc(53, 38, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(30, 54, 24, 5);
    });

    makeCanvasTex(this, 'enemy-minion', 76, 80, ctx => {
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(16, 18, 44, 50, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(30, 38, 5, 0, Math.PI * 2); ctx.arc(46, 38, 5, 0, Math.PI * 2); ctx.fill();
    });

    makeCanvasTex(this, 'boss-master', 110, 114, ctx => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(22, 26, 66, 72, 18);
      ctx.fill();
      ctx.stroke();
      // Crown
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(28, 26); ctx.lineTo(36, 8); ctx.lineTo(48, 22); ctx.lineTo(55, 6);
      ctx.lineTo(62, 22); ctx.lineTo(74, 8); ctx.lineTo(82, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing Eyes
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(42, 52, 7, 0, Math.PI * 2); ctx.arc(68, 52, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(36, 72, 38, 12);
    });

    makeCanvasTex(this, 'star-gem', 52, 52, ctx => {
      const glow = ctx.createRadialGradient(26, 26, 4, 26, 26, 25);
      glow.addColorStop(0, 'rgba(255, 246, 150, 0.95)');
      glow.addColorStop(1, 'rgba(255, 212, 70, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 52, 52);

      ctx.fillStyle = '#ffd538';
      ctx.strokeStyle = '#994f08';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 16 : 7;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = 26 + Math.cos(a) * r;
        const y = 26 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // 4 Distinct Archipelago Island Silhouettes
    makeCanvasTex(this, 'island-style-0', 270, 195, ctx => {
      ctx.fillStyle = 'rgba(220, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(135, 142, 122, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      const rock = ctx.createLinearGradient(0, 100, 0, 166);
      rock.addColorStop(0, '#a66b43'); rock.addColorStop(1, '#5e3820');
      ctx.fillStyle = rock;
      ctx.beginPath();
      ctx.ellipse(135, 130, 104, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6d58e';
      ctx.beginPath();
      ctx.ellipse(135, 114, 110, 35, 0, 0, Math.PI * 2);
      ctx.fill();
      const grass = ctx.createLinearGradient(0, 56, 0, 124);
      grass.addColorStop(0, '#9be86b'); grass.addColorStop(1, '#3faa54');
      ctx.fillStyle = grass;
      ctx.beginPath();
      ctx.ellipse(135, 96, 102, 35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9c5a27';
      ctx.strokeStyle = '#4e270b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(18, 124, 52, 16, 4);
      ctx.fill();
      ctx.stroke();
    });

    makeCanvasTex(this, 'island-style-1', 280, 195, ctx => {
      ctx.fillStyle = 'rgba(205, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.ellipse(140, 142, 126, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#875434';
      ctx.beginPath();
      ctx.ellipse(92, 126, 62, 32, 0, 0, Math.PI * 2);
      ctx.ellipse(192, 124, 62, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2cf88';
      ctx.beginPath();
      ctx.ellipse(92, 112, 66, 30, 0, 0, Math.PI * 2);
      ctx.ellipse(192, 110, 66, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4bc268';
      ctx.beginPath();
      ctx.ellipse(92, 96, 60, 28, 0, 0, Math.PI * 2);
      ctx.ellipse(192, 92, 62, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a6612b';
      ctx.strokeStyle = '#4e270b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(126, 94, 34, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#73ecff';
      ctx.beginPath();
      ctx.roundRect(212, 92, 14, 42, 5);
      ctx.fill();
      ctx.fillStyle = '#9c5a27';
      ctx.beginPath();
      ctx.roundRect(18, 124, 48, 15, 4);
      ctx.fill();
      ctx.stroke();
    });

    makeCanvasTex(this, 'island-style-2', 280, 200, ctx => {
      ctx.fillStyle = 'rgba(205, 255, 245, 0.45)';
      ctx.beginPath();
      ctx.ellipse(140, 148, 124, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#75492c';
      ctx.beginPath();
      ctx.ellipse(140, 124, 102, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3da352';
      ctx.beginPath();
      ctx.ellipse(140, 98, 104, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7de66a';
      ctx.beginPath();
      ctx.ellipse(140, 68, 74, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6be8ff';
      ctx.beginPath();
      ctx.roundRect(96, 86, 14, 52, 5);
      ctx.roundRect(172, 86, 15, 52, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(100, 90, 5, 44, 3);
      ctx.roundRect(176, 90, 5, 44, 3);
      ctx.fill();
      ctx.fillStyle = '#9c5a27';
      ctx.strokeStyle = '#4e270b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(20, 124, 50, 16, 4);
      ctx.fill();
      ctx.stroke();
    });

    makeCanvasTex(this, 'island-style-3', 280, 205, ctx => {
      ctx.fillStyle = 'rgba(205, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(140, 152, 124, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b422d';
      ctx.beginPath();
      ctx.ellipse(140, 126, 106, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4cb85e';
      ctx.beginPath();
      ctx.ellipse(140, 102, 102, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#735147';
      ctx.beginPath();
      ctx.moveTo(86, 96); ctx.lineTo(140, 22); ctx.lineTo(196, 96);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff8f3a';
      ctx.beginPath();
      ctx.arc(140, 24, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9c5a27';
      ctx.strokeStyle = '#4e270b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(18, 126, 52, 16, 4);
      ctx.fill();
      ctx.stroke();
    });

    this.game.events.emit('learnquest:assets-ready');
  }
}

interface IslandNodeRef {
  island: Island;
  x: number;
  y: number;
  dockX: number;
  dockY: number;
  container: Phaser.GameObjects.Container;
}

export class WorldMapScene extends Phaser.Scene {
  private world!: WorldMapData;
  private boat!: Phaser.GameObjects.Image;
  private kito!: Phaser.GameObjects.Image;
  private wakeTimer = 0;
  private islandNodes: IslandNodeRef[] = [];
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key; SPACE: Phaser.Input.Keyboard.Key; E: Phaser.Input.Keyboard.Key };
  private virtualInput = { left: false, right: false, up: false, down: false };
  private autoSailTarget: { x: number; y: number; island?: Island; autoAlight?: boolean } | null = null;
  private isTransitioning = false;
  private lastPromptKey = '';
  private nearestIslandId = '';

  private readonly worldW = 1920;
  private readonly worldH = 1200;

  constructor() { super('WorldMapScene'); }

  init(data: WorldMapData) {
    this.world = data;
    this.isTransitioning = false;
    this.autoSailTarget = null;
  }

  preload() {
    // Load any optional painted PNG island overrides configured in worldMapArt.ts
    for (const [id, src] of Object.entries(WORLD_MAP_ISLAND_ART_OVERRIDES)) {
      if (!src) continue;
      const key = `wm-island-${id}`;
      if (!this.textures.exists(key)) {
        this.load.image(key, src);
      }
    }
  }

  create() {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    const fitZoomFor = (w: number, h: number) =>
      Math.min(1, Math.max(0.54, Math.min(h / 690, w / 1180)));
    this.cameras.main.setZoom(fitZoomFor(this.scale.width, this.scale.height));
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      this.cameras.main.setZoom(fitZoomFor(gameSize.width, gameSize.height));
    });

    this.paintBackdrop(reducedMotion);
    this.buildIslands(reducedMotion);

    const startNode = this.islandNodes.find(n => n.island.id === this.world.boatIsland) ?? this.islandNodes[0];
    const bx = startNode ? startNode.dockX - 46 : 380;
    const by = startNode ? startNode.dockY + 18 : 780;

    this.boat = this.add.image(bx, by, 'boat-ship').setDepth(12).setScale(0.96);
    if (!reducedMotion) {
      this.tweens.add({
        targets: this.boat,
        angle: { from: -2.2, to: 2.2 },
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    this.kito = this.add.image(bx - 55, by - 68, 'kito-sprite').setDepth(14).setScale(0.84);

    // Center view across the central archipelago so Fraction Falls stays clear of the top banner
    this.cameras.main.centerOn(bx + 180, by - 85);
    this.cameras.main.startFollow(this.boat, true, 0.08, 0.08);
    this.cameras.main.setFollowOffset(-120, 48);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isTransitioning) return;
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const nearIsland = this.islandNodes.find(n => Phaser.Math.Distance.Between(wp.x, wp.y, n.x, n.y) < 135);
      if (nearIsland) return;
      this.autoSailTarget = {
        x: Phaser.Math.Clamp(wp.x, 90, this.worldW - 90),
        y: Phaser.Math.Clamp(wp.y, 170, this.worldH - 90),
      };
    });

    if (this.input.keyboard) {
      this.input.keyboard.enabled = true;
      this.input.keyboard.resetKeys();
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey('W'),
        A: this.input.keyboard.addKey('A'),
        S: this.input.keyboard.addKey('S'),
        D: this.input.keyboard.addKey('D'),
        SPACE: this.input.keyboard.addKey('SPACE'),
        E: this.input.keyboard.addKey('E'),
      };
      if (typeof document !== 'undefined' && document.activeElement instanceof HTMLButtonElement) {
        document.activeElement.blur();
      }
    }

    const onInput = (input: { left: boolean; right: boolean; up: boolean; down: boolean }) => {
      this.virtualInput = input;
      if (input.left || input.right || input.up || input.down) {
        this.autoSailTarget = null;
      }
    };
    const onAction = (action: string) => {
      if (action === 'interact' || action === 'dock') this.tryDockNearest();
      if (action === 'kito') this.kitoSwoop();
    };
    const onFlyTo = (payload: { islandId: string; autoAlight?: boolean }) => {
      this.flyToIsland(payload.islandId, payload.autoAlight);
    };

    this.game.events.on('world:update', this.handleWorldUpdate, this);
    this.game.events.on('ctrl:input', onInput, this);
    this.game.events.on('ctrl:action', onAction, this);
    this.game.events.on('world:flyTo', onFlyTo, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('world:update', this.handleWorldUpdate, this);
      this.game.events.off('ctrl:input', onInput, this);
      this.game.events.off('ctrl:action', onAction, this);
      this.game.events.off('world:flyTo', onFlyTo, this);
    });

    if (this.world.initialMode === 'island' && startNode) {
      const idx = this.islandNodes.indexOf(startNode);
      this.time.delayedCall(60, () => this.alightOnIsland(startNode.island, Math.max(0, idx), true));
    } else if (startNode) {
      this.world.onModeChange?.('sailing', startNode.island);
    }
  }

  private paintBackdrop(reducedMotion = false) {
    const bg = this.add.graphics().setDepth(0);
    // Warm sunlit sky band transitioning into multi-depth coastal ocean
    bg.fillGradientStyle(0x4cb8f7, 0x4cb8f7, 0x9ef1ff, 0x9ef1ff, 1);
    bg.fillRect(0, 0, this.worldW, 195);
    // Shallow sunlit sea -> mid turquoise -> deeper ocean
    bg.fillGradientStyle(0x28c7df, 0x1cb2d1, 0x0b6aa1, 0x084d80, 1);
    bg.fillRect(0, 185, this.worldW, this.worldH - 185);

    // Subtle upper-left sunlight sheen across the water
    const sunWash = this.add.graphics().setDepth(0);
    sunWash.fillStyle(0xbef9ff, 0.16);
    sunWash.fillEllipse(240, 290, 760, 420);
    sunWash.fillStyle(0x7beeff, 0.1);
    sunWash.fillEllipse(940, 620, 820, 480);

    // Layered organic wave-crest highlights
    const waves = this.add.graphics().setDepth(1);
    for (let y = 230; y < this.worldH; y += 58) {
      waves.lineStyle(2, 0xc9faff, 0.12 + ((y % 116) === 0 ? 0.04 : 0));
      for (let x = ((y * 13) % 140); x < this.worldW; x += 210) {
        const w = 52 + ((x + y) % 44);
        waves.beginPath();
        waves.moveTo(x, y);
        waves.lineTo(x + w * 0.5, y - 5);
        waves.lineTo(x + w, y);
        waves.strokePath();
      }
    }

    // Soft drifting clouds & gentle water shadows
    const cloudCoords = [
      [280, 92, 1.05],
      [760, 76, 1.15],
      [1260, 108, 1.0],
      [1660, 82, 1.12],
      [560, 320, 0.72],
      [1380, 920, 0.85],
    ];
    cloudCoords.forEach(([cx, cy, sc], i) => {
      const c = this.add.image(cx, cy, 'cloud').setAlpha(cy > 200 ? 0.22 : 0.8).setScale(sc).setDepth(cy > 200 ? 2 : 1);
      if (!reducedMotion) {
        this.tweens.add({
          targets: c,
          x: cx + (i % 2 ? -42 : 42),
          duration: 11000 + i * 1200,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });

    // Specular water sparkles (gentle twinkle)
    for (let i = 0; i < 16; i++) {
      const sx = 120 + ((i * 127) % (this.worldW - 240));
      const sy = 250 + ((i * 179) % (this.worldH - 340));
      const s = this.add.image(sx, sy, 'sparkle').setAlpha(0.42).setScale(0.5).setDepth(2);
      if (!reducedMotion) {
        this.tweens.add({
          targets: s,
          alpha: 0.1,
          scale: 0.28,
          duration: 1500 + (i % 4) * 280,
          yoyo: true,
          repeat: -1,
        });
      }
    }
  }

  private drawSubjectTopper(container: Phaser.GameObjects.Container, idx: number) {
    const g = this.add.graphics();
    const s = this.world.subject;
    if (s === 'science') {
      if (idx === 0) {
        g.fillStyle(0xd92b2b, 1); g.fillRoundedRect(-14, -76, 28, 42, 6);
        g.fillStyle(0xffffff, 1); g.fillRect(-13, -60, 26, 11);
        g.fillStyle(0xffe066, 1); g.fillCircle(0, -82, 10);
      } else if (idx === 1) {
        g.fillStyle(0x1f82db, 1); g.fillCircle(0, -48, 20);
        g.fillStyle(0x88f5ff, 1); g.fillCircle(0, -72, 9);
      } else if (idx === 2) {
        g.fillStyle(0x74e8ff, 0.88); g.fillRoundedRect(-24, -64, 48, 28, 8);
        g.fillStyle(0x37a846, 1); g.fillCircle(-8, -50, 9); g.fillCircle(10, -52, 8);
      } else {
        g.fillStyle(0xd8e8f5, 1); g.fillRoundedRect(-20, -58, 40, 22, 6);
        g.fillStyle(0x2084e6, 1); g.fillCircle(0, -64, 18);
        g.fillStyle(0xffffff, 1); g.fillRect(24, -76, 4, 34);
      }
    } else if (s === 'maths') {
      const colors = [0xf5b82e, 0x9b59b6, 0x2ecc71, 0xf39c12];
      g.fillStyle(colors[idx % 4], 1);
      g.fillRoundedRect(-22, -64, 44, 30, 5);
      g.fillStyle(0xd96b12, 1);
      g.fillTriangle(-24, -64, 0, -90, 24, -64);
    } else if (s === 'english') {
      g.fillStyle(0xfff4cf, 1);
      g.lineStyle(2, 0xc98a2b, 1);
      g.fillRoundedRect(-26, -64, 24, 24, 4);
      g.strokeRoundedRect(-26, -64, 24, 24, 4);
      g.fillRoundedRect(2, -64, 24, 24, 4);
      g.strokeRoundedRect(2, -64, 24, 24, 4);
    } else if (s === 'kiswahili') {
      g.fillStyle(0xd8b27c, 1);
      g.fillRoundedRect(-20, -60, 40, 26, 5);
      g.fillStyle(idx % 2 === 0 ? 0xe89524 : 0x3ca64b, 1);
      g.fillTriangle(-25, -60, 0, -86, 25, -60);
    } else if (s === 'agriculture') {
      g.fillStyle(0x74d158, 1); g.fillRoundedRect(-22, -62, 44, 28, 8);
      g.fillStyle(0xb8f590, 0.8); g.fillRoundedRect(-18, -58, 36, 20, 6);
      g.fillStyle(0x288f42, 1); g.fillCircle(-6, -48, 7); g.fillCircle(8, -50, 6);
    } else if (s === 'pretech') {
      g.fillStyle(0xd99b26, 1); g.fillCircle(0, -56, 17);
      g.fillStyle(0x4f6478, 1); g.fillCircle(0, -56, 8);
      g.fillStyle(0xffe066, 1); g.fillRect(-20, -59, 40, 6); g.fillRect(-3, -76, 6, 40);
    } else if (s === 'creative') {
      g.fillStyle(0xf26b8a, 1); g.fillEllipse(0, -56, 42, 28);
      g.fillStyle(0xffe042, 1); g.fillCircle(-10, -58, 5);
      g.fillStyle(0x42c2ff, 1); g.fillCircle(4, -60, 5);
      g.fillStyle(0x69e073, 1); g.fillCircle(12, -50, 5);
    } else if (s === 'health') {
      g.fillStyle(0xffffff, 1); g.fillRoundedRect(-18, -72, 36, 34, 8);
      g.fillStyle(0xe63946, 1); g.fillRect(-10, -58, 20, 6); g.fillRect(-3, -65, 6, 20);
    } else {
      g.fillStyle(0x1f87d6, 1);
      g.fillCircle(0, -64, 18);
      g.fillStyle(0x69d16b, 1);
      g.fillEllipse(-6, -66, 10, 14);
      g.fillEllipse(8, -60, 8, 10);
    }
    container.add(g);
  }

  private buildIslands(reducedMotion = false) {
    this.islandNodes.forEach(n => n.container.destroy());
    this.islandNodes = [];

    const coords = getWorldMapIslandCoords(this.world.islands.length);

    // Smooth curved quadratic Bézier sailing routes (clockwise, zero crossings)
    const routeG = this.add.graphics().setDepth(3);
    const centerX = 960;
    const centerY = 635;
    coords.slice(0, -1).forEach((p, idx) => {
      const n = coords[idx + 1];
      const sx = p.x - 104;
      const sy = p.y + 38;
      const ex = n.x - 104;
      const ey = n.y + 38;
      const midX = (sx + ex) / 2;
      const midY = (sy + ey) / 2;
      // Bow outward gently away from the central lagoon for graceful curved paths
      const dx = midX - centerX;
      const dy = midY - centerY;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ctrlX = midX + (dx / len) * 58;
      const ctrlY = midY + (dy / len) * 58;

      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(sx, sy),
        new Phaser.Math.Vector2(ctrlX, ctrlY),
        new Phaser.Math.Vector2(ex, ey)
      );

      // Soft translucent wake ribbon
      routeG.lineStyle(8, 0x06385f, 0.2);
      curve.draw(routeG, 28);
      // Pearl dashed nautical dots
      curve.getSpacedPoints(12).forEach((pt, dotIdx) => {
        if (dotIdx === 0 || dotIdx === 12) return;
        routeG.fillStyle(0xffe991, 0.88).fillCircle(pt.x, pt.y, dotIdx % 2 === 0 ? 4.8 : 3.2);
      });
    });

    this.world.islands.forEach((island, i) => {
      const pt = coords[i % coords.length];
      const comingSoon = !isIslandAvailable(island.id);
      const locked = comingSoon || (island.requiredXp > this.world.xp && island.requiredXp !== 0);
      const isCurrent = island.id === this.world.boatIsland;
      const completed = this.world.completedIds.includes(island.id);
      const isSw = this.world.language === 'sw';
      const container = this.add.container(pt.x, pt.y).setDepth(6);

      // Render painted PNG override if registered, otherwise crisp stylised procedural art
      const pngKey = `wm-island-${island.id}`;
      if (WORLD_MAP_ISLAND_ART_OVERRIDES[island.id] && this.textures.exists(pngKey)) {
        const png = this.add.image(0, -18, pngKey).setDisplaySize(270, 202);
        if (locked) png.setAlpha(0.76);
        container.add(png);
      } else {
        drawStylisedIsland({
          scene: this,
          container,
          islandId: island.id,
          subject: this.world.subject,
          index: i,
          reducedMotion,
          muted: locked,
        });
      }

      if (!locked) {
        const dockGlow = this.add.circle(-104, 38, isCurrent ? 22 : 16, 0xffdf68, isCurrent ? 0.7 : 0.45);
        container.add(dockGlow);
        if (!reducedMotion) {
          this.tweens.add({
            targets: dockGlow,
            scale: isCurrent ? 1.65 : 1.38,
            alpha: 0.14,
            duration: isCurrent ? 950 : 1300,
            yoyo: true,
            repeat: -1,
          });
        }
      } else {
        // Subtle atmospheric veil & carved stone lock badge
        const lockBg = this.add.circle(0, -4, 22, 0x263a4a, 0.92).setStrokeStyle(3, 0xd4e2ec);
        const lockTxt = this.add.text(0, -4, '🔒', { fontSize: '19px' }).setOrigin(0.5);
        container.add([lockBg, lockTxt]);
      }

      // Island number badge
      const numBadge = this.add.circle(
        -74,
        -56,
        18,
        completed ? 0x2ba84a : isCurrent ? 0xf59e0b : locked ? 0x5c7385 : 0x1b7fe0
      ).setStrokeStyle(3, isCurrent ? 0xfff5b8 : 0xffe06b);
      const numText = this.add.text(-74, -56, `${i + 1}`, {
        fontFamily: 'Fredoka, sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#ffffff',
      }).setOrigin(0.5);

      // Parchment island name banner + status line
      const bannerW = Math.max(166, island.name.length * 10);
      const banner = this.add.rectangle(0, 72, bannerW, locked ? 42 : 34, locked ? 0xe8edf2 : 0xfff4d6, 0.97)
        .setStrokeStyle(2.5, isCurrent ? 0xe59b14 : locked ? 0x6c8092 : 0xa36124);
      const title = this.add.text(0, locked ? 63 : 72, island.name, {
        fontFamily: 'Fredoka, sans-serif', fontSize: '14px', fontStyle: 'bold', color: locked ? '#2a3d4f' : '#3c1e07',
      }).setOrigin(0.5);
      container.add([numBadge, numText, banner, title]);

      if (comingSoon) {
        const soonTxt = this.add.text(0, 81, isSw ? 'Inakuja hivi karibuni' : 'Coming soon', {
          fontFamily: 'Nunito, sans-serif', fontSize: '11.5px', fontStyle: 'bold', color: '#4d6073',
        }).setOrigin(0.5);
        container.add(soonTxt);
      } else if (locked) {
        const req = this.add.text(
          0,
          81,
          isSw ? `Inafunguka kwa ⭐ ${island.requiredXp} XP` : `Unlocks at ⭐ ${island.requiredXp} XP`,
          {
            fontFamily: 'Nunito, sans-serif', fontSize: '11.5px', fontStyle: 'bold', color: '#9c4e0c',
          }
        ).setOrigin(0.5);
        container.add(req);
      } else {
        const stars = this.add.text(0, 48, completed ? '★ ★ ★' : '★ ☆ ☆', {
          fontFamily: 'sans-serif', fontSize: '16px', color: '#ffd845', stroke: '#6c3906', strokeThickness: 4,
        }).setOrigin(0.5);
        container.add(stars);
      }

      container.setSize(260, 200);
      container.setInteractive(new Phaser.Geom.Rectangle(-130, -100, 260, 200), Phaser.Geom.Rectangle.Contains);
      container.on('pointerover', () => {
        this.input.setDefaultCursor('pointer');
        if (!reducedMotion) {
          this.tweens.add({ targets: container, scale: 1.055, duration: 150, ease: 'Quad.easeOut' });
        }
      });
      container.on('pointerout', () => {
        this.input.setDefaultCursor('default');
        if (!reducedMotion) {
          this.tweens.add({ targets: container, scale: 1, duration: 150, ease: 'Quad.easeOut' });
        }
      });
      container.on('pointerdown', () => {
        this.flyToIsland(island.id, true);
      });

      this.islandNodes.push({
        island,
        x: pt.x,
        y: pt.y,
        dockX: pt.x - 104,
        dockY: pt.y + 38,
        container,
      });
    });
  }

  private flyToIsland(islandId: string, autoAlight = false) {
    if (this.isTransitioning) return;
    const node = this.islandNodes.find(n => n.island.id === islandId);
    if (!node) return;
    const locked = node.island.requiredXp > this.world.xp && node.island.requiredXp !== 0;

    this.autoSailTarget = {
      x: node.dockX - 38,
      y: node.dockY + 14,
      island: node.island,
      autoAlight: autoAlight && !locked,
    };
    if (locked) {
      this.world.onIslandSelected(node.island);
    }
  }

  private tryDockNearest() {
    if (this.isTransitioning) return;
    const near = this.findNearestIsland(165);
    if (!near) return;
    const locked = near.island.requiredXp > this.world.xp && near.island.requiredXp !== 0;
    if (locked) {
      this.cameras.main.shake(120, 0.004);
      this.world.onIslandSelected(near.island);
      return;
    }
    const idx = this.islandNodes.indexOf(near);
    this.alightOnIsland(near.island, Math.max(0, idx), false);
  }

  private alightOnIsland(island: Island, islandIndex: number, instant = false) {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    const node = this.islandNodes.find(n => n.island.id === island.id);
    this.cameras.main.stopFollow();

    if (instant || !node) {
      this.scene.start('IslandExploreScene', { world: this.world, island, islandIndex });
      return;
    }

    this.cameras.main.pan(node.x, node.y, 650, 'Cubic.easeInOut');
    this.cameras.main.zoomTo(2.35, 650, 'Cubic.easeInOut');
    this.time.delayedCall(640, () => {
      this.scene.start('IslandExploreScene', { world: this.world, island, islandIndex });
    });
  }

  private kitoSwoop() {
    this.tweens.add({
      targets: this.kito,
      y: this.kito.y - 24,
      angle: { from: -8, to: 8 },
      duration: 340,
      yoyo: true,
      repeat: 1,
    });
  }

  private findNearestIsland(maxDist: number): IslandNodeRef | null {
    let best: IslandNodeRef | null = null;
    let bestD = maxDist;
    for (const n of this.islandNodes) {
      const d = Phaser.Math.Distance.Between(this.boat.x, this.boat.y, n.dockX, n.dockY);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  private handleWorldUpdate(data: WorldMapData) {
    this.world = data;
    this.buildIslands();
  }

  update(time: number, delta: number) {
    if (this.isTransitioning) return;
    const dt = delta / 1000;
    const speed = 290;

    let vx = 0;
    let vy = 0;
    if (this.cursors?.left.isDown || this.wasd?.A.isDown || this.virtualInput.left) vx -= 1;
    if (this.cursors?.right.isDown || this.wasd?.D.isDown || this.virtualInput.right) vx += 1;
    if (this.cursors?.up.isDown || this.wasd?.W.isDown || this.virtualInput.up) vy -= 1;
    if (this.cursors?.down.isDown || this.wasd?.S.isDown || this.virtualInput.down) vy += 1;

    if (vx !== 0 || vy !== 0) {
      this.autoSailTarget = null;
      const len = Math.hypot(vx, vy);
      vx = (vx / len) * speed;
      vy = (vy / len) * speed;
    } else if (this.autoSailTarget) {
      const dx = this.autoSailTarget.x - this.boat.x;
      const dy = this.autoSailTarget.y - this.boat.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 18) {
        const reached = this.autoSailTarget;
        this.autoSailTarget = null;
        if (reached.autoAlight && reached.island) {
          const idx = Math.max(0, this.islandNodes.findIndex(n => n.island.id === reached.island!.id));
          this.alightOnIsland(reached.island, idx, false);
          return;
        }
      } else {
        vx = (dx / dist) * (speed * 1.15);
        vy = (dy / dist) * (speed * 1.15);
      }
    }

    if (vx !== 0 || vy !== 0) {
      this.boat.x = Phaser.Math.Clamp(this.boat.x + vx * dt, 70, this.worldW - 70);
      this.boat.y = Phaser.Math.Clamp(this.boat.y + vy * dt, 225, this.worldH - 70);
      this.boat.setFlipX(vx < -8);
      this.boat.setAngle(Phaser.Math.Clamp(vx * 0.02, -6, 6));

      this.wakeTimer += delta;
      if (this.wakeTimer > 95) {
        this.wakeTimer = 0;
        const wake = this.add.circle(this.boat.x, this.boat.y + 34, 8, 0xe8ffff, 0.55).setDepth(5);
        this.tweens.add({ targets: wake, scale: 2.6, alpha: 0, duration: 600, onComplete: () => wake.destroy() });
      }
    } else {
      this.boat.setAngle(Math.sin(time / 500) * 2.5);
    }

    const targetKx = this.boat.x + (this.boat.flipX ? 58 : -58);
    const targetKy = this.boat.y - 68 + Math.sin(time / 420) * 8;
    this.kito.x = Phaser.Math.Linear(this.kito.x, targetKx, 0.08);
    this.kito.y = Phaser.Math.Linear(this.kito.y, targetKy, 0.08);
    this.kito.setFlipX(this.boat.flipX);

    if (this.wasd && (Phaser.Input.Keyboard.JustDown(this.wasd.SPACE) || Phaser.Input.Keyboard.JustDown(this.wasd.E))) {
      this.tryDockNearest();
    }

    this.world.onPositionUpdate?.(this.boat.x / this.worldW, this.boat.y / this.worldH);

    const near = this.findNearestIsland(165);
    const promptKey = near ? near.island.id : 'none';
    if (promptKey !== this.lastPromptKey) {
      this.lastPromptKey = promptKey;
      if (near) {
        if (this.nearestIslandId !== near.island.id) {
          this.nearestIslandId = near.island.id;
          this.world.onSailIslandChange?.(near.island);
        }
        const locked = near.island.requiredXp > this.world.xp && near.island.requiredXp !== 0;
        const isSw = this.world.language === 'sw';
        this.world.onNearInteractable?.({
          kind: 'dock',
          label: locked
            ? isSw
              ? `Imefungwa (${near.island.requiredXp} XP)`
              : `Locked (${near.island.requiredXp} XP)`
            : isSw
              ? `Shuka ${near.island.name}`
              : `Alight at ${near.island.name}`,
          island: near.island,
        });
      } else {
        this.world.onNearInteractable?.(null);
      }
    }
  }
}

interface MovingPlatformRuntime {
  def: MovingPlatformDef;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  visual: Phaser.GameObjects.Container;
}

interface CritterRuntime {
  originX: number;
  range: number;
  speed: number;
  dir: number;
  sprite: Phaser.GameObjects.Image;
}

export class IslandExploreScene extends Phaser.Scene {
  private world!: WorldMapData;
  private island!: Island;
  private islandIndex = 0;
  private design!: IslandDesign;
  private alex!: Phaser.GameObjects.Sprite;
  private alexShadow!: Phaser.GameObjects.Ellipse;
  private islandArt: IslandArt | null = null;
  private reducedMotion = false;
  private kito!: Phaser.GameObjects.Image;
  private npc!: Phaser.GameObjects.Image;
  private questMark!: Phaser.GameObjects.Text;
  private chest!: Phaser.GameObjects.Image;
  private chestOpened = false;
  private wasOnGround = false;
  private questStops: {
    id: QuestCheckpointId;
    x: number;
    gateX?: number;
    gateVisual?: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image;
    gateOpened?: boolean;
    badge: Phaser.GameObjects.Text;
    marker: Phaser.GameObjects.Arc;
    label: string;
  }[] = [];
  private autoStopCooldown = 0;
  private lastAutoStopId: QuestCheckpointId | null = null;
  private restoredLayer?: Phaser.GameObjects.Container;
  private restoredKey = '';
  private collectibles: { sprite: Phaser.GameObjects.Image; collected: boolean }[] = [];
  private coinSprites: { sprite: Phaser.GameObjects.Image; collected: boolean }[] = [];
  private movingRuntimes: MovingPlatformRuntime[] = [];
  private critterRuntimes: CritterRuntime[] = [];
  private combatEnemies: EnemyEntity[] = [];
  private defeatedEnemyIds: string[] = [];
  private bossGate?: { x: number; y: number; ring: Phaser.GameObjects.Arc; badge: Phaser.GameObjects.Text };
  private vx = 0;
  private vy = 0;
  private onGround = false;
  private onLadder = false;
  private knockbackTimer = 0;
  private virtualInput = { left: false, right: false, up: false, down: false };
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key; SPACE: Phaser.Input.Keyboard.Key; E: Phaser.Input.Keyboard.Key };
  private lastPromptKey = '';
  private isLeaving = false;

  private readonly worldW = 3380;
  private readonly worldH = 680;
  private readonly dockX = 160;
  private readonly trailGroundY = 472;

  constructor() { super('IslandExploreScene'); }

  init(data: { world: WorldMapData; island: Island; islandIndex?: number; defeatedEnemyIds?: string[] }) {
    this.world = data.world;
    this.island = data.island;
    const resolved = data.islandIndex ?? Math.max(0, this.world.islands.findIndex(i => i.id === this.island.id));
    this.islandIndex = resolved;
    this.design = getIslandDesign(this.world.subject, resolved);
    this.chestOpened = false;
    this.collectibles = [];
    this.coinSprites = [];
    this.movingRuntimes = [];
    this.critterRuntimes = [];
    this.combatEnemies = [];
    this.defeatedEnemyIds = [...(data.defeatedEnemyIds ?? [])];
    this.bossGate = undefined;
    this.isLeaving = false;
    this.onLadder = false;
    this.knockbackTimer = 0;
    this.questStops = [];
    this.autoStopCooldown = 0;
    this.lastAutoStopId = null;
    this.wasOnGround = false;
    this.restoredLayer = undefined;
    this.restoredKey = '';
  }

  preload() {
    if (EXPLORER_SPRITE_SHEET_URL && !this.textures.exists('explorer-custom-sheet')) {
      this.load.spritesheet('explorer-custom-sheet', EXPLORER_SPRITE_SHEET_URL, {
        frameWidth: 128,
        frameHeight: 160,
      });
    }
  }

  create() {
    this.reducedMotion = prefersReducedMotion();
    this.islandArt = getIslandArt(this.island.id);
    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.paintParallaxWorld();
    this.paintTerrainAndProps();
    this.buildExpeditionTrail();
    this.buildInteractiveEntities();

    const exp = ensureExplorerAnimations(this);
    this.alexShadow = this.add.ellipse(195, 474, 48, 13, 0x0b2540, 0.34).setDepth(8);
    this.alex = this.add.sprite(195, 430, exp.textureKey, 0).setDepth(9).setOrigin(0.5, 0.535);
    playExplorerAnim(this.alex, 'idle');
    this.kito = this.add.image(155, 290, 'kito-sprite').setDepth(10).setScale(0.95);

    this.cameras.main.startFollow(this.alex, true, 0.1, 0.1);
    const fitZoom = Math.min(1.04, Math.max(0.62, this.scale.height / 620));
    this.cameras.main.setZoom(Math.min(1.25, fitZoom * 1.18));
    this.cameras.main.zoomTo(fitZoom, 650, 'Cubic.easeOut');
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      const z = Math.min(1.04, Math.max(0.62, gameSize.height / 620));
      this.cameras.main.setZoom(z);
    });

    if (this.input.keyboard) {
      this.input.keyboard.enabled = true;
      this.input.keyboard.resetKeys();
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey('W'),
        A: this.input.keyboard.addKey('A'),
        S: this.input.keyboard.addKey('S'),
        D: this.input.keyboard.addKey('D'),
        SPACE: this.input.keyboard.addKey('SPACE'),
        E: this.input.keyboard.addKey('E'),
      };
      if (typeof document !== 'undefined' && document.activeElement instanceof HTMLButtonElement) {
        document.activeElement.blur();
      }
    }

    const onInput = (input: { left: boolean; right: boolean; up: boolean; down: boolean }) => {
      this.virtualInput = input;
    };
    const onAction = (action: string) => {
      if (action === 'jump') this.tryJump();
      if (action === 'interact') this.tryInteract();
      if (action === 'board') this.returnToArchipelago();
      if (action === 'kito') this.kitoHintFly();
    };
    const onFlyTo = (payload: { islandId: string; autoAlight?: boolean }) => {
      this.returnToArchipelago(payload.islandId, payload.autoAlight);
    };
    const onWorldUpdate = (data: WorldMapData) => {
      this.world = data;
      this.syncQuestGateVisuals();
    };

    this.game.events.on('ctrl:input', onInput, this);
    this.game.events.on('ctrl:action', onAction, this);
    this.game.events.on('world:flyTo', onFlyTo, this);
    this.game.events.on('world:update', onWorldUpdate, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('ctrl:input', onInput, this);
      this.game.events.off('ctrl:action', onAction, this);
      this.game.events.off('world:flyTo', onFlyTo, this);
      this.game.events.off('world:update', onWorldUpdate, this);
    });

    this.world.onModeChange?.('island', this.island);
    this.world.onCollectibleChange?.(0, this.collectibles.length, 0);
  }

  private getArtContext() {
    return {
      scene: this,
      layout: this.design,
      worldW: this.worldW,
      worldH: this.worldH,
      trailGroundY: this.trailGroundY,
      stops: [
        { id: 'trail-gate', x: 2040, gateX: 2170 },
        { id: 'puzzle-ruins', x: 2410, gateX: 2540 },
        { id: 'guardian-bridge', x: 2780, gateX: 2910 },
        { id: 'final-crate', x: 3150 },
      ],
      reducedMotion: this.reducedMotion,
    };
  }

  private paintParallaxWorld() {
    if (this.islandArt) {
      this.islandArt.paintParallax(this.getArtContext());
      return;
    }
    const d = this.design;

    // Depth 0: Sky + Sun + Underwater Gradient
    const skyG = this.add.graphics().setDepth(0).setScrollFactor(0);
    skyG.fillGradientStyle(d.skyTop, d.skyTop, d.skyBottom, d.skyBottom, 1);
    skyG.fillRect(0, 0, this.worldW, 515);
    skyG.fillGradientStyle(d.seaTop, d.seaTop, d.seaBottom, d.seaBottom, 1);
    skyG.fillRect(0, 510, this.worldW, 240);

    // Underwater sun-rays & reef floor
    skyG.fillStyle(0xffffff, 0.12);
    for (let rx = 120; rx < this.worldW; rx += 220) {
      skyG.fillTriangle(rx, 510, rx + 75, 510, rx + 15, 680);
    }
    skyG.fillStyle(0xfff5bd, 0.35);
    skyG.fillCircle(420, 140, 110);
    skyG.fillStyle(0xfff9db, 0.55);
    skyG.fillCircle(420, 140, 56);

    // Depth 1: Far Horizon (Volcano / Floating Sky Castles / Distant Ship)
    const farG = this.add.graphics().setDepth(1).setScrollFactor(0.18);
    if (d.hasVolcano) {
      farG.fillStyle(0x4b537a, 0.72);
      farG.fillTriangle(740, 510, 960, 145, 1180, 510);
      farG.fillStyle(0xff8a36, 0.85);
      farG.fillCircle(960, 152, 26);
      farG.fillStyle(0xffde6b, 0.6);
      farG.fillCircle(960, 142, 42);
    }
    if (d.hasFloatingCastles) {
      farG.fillStyle(0x6398b8, 0.58);
      farG.fillEllipse(1280, 210, 140, 56);
      farG.fillStyle(0x52bd74, 0.7);
      farG.fillEllipse(1280, 188, 136, 30);
      farG.fillStyle(0xf2e3c8, 0.75);
      farG.fillRoundedRect(1248, 136, 64, 46, 6);
      farG.fillStyle(0xd9564e, 0.8);
      farG.fillTriangle(1244, 136, 1280, 96, 1316, 136);
    }
    farG.fillStyle(d.farHill, 0.55);
    farG.fillEllipse(320, 508, 420, 140);
    farG.fillEllipse(1420, 508, 480, 155);

    // Depth 2: Midground Arches, Clouds, Underwater Fish
    const midG = this.add.graphics().setDepth(2).setScrollFactor(0.42);
    if (d.hasStoneArch) {
      midG.fillStyle(d.midHill, 0.58);
      midG.fillEllipse(580, 480, 240, 145);
      midG.fillStyle(d.skyBottom, 0.72);
      midG.fillEllipse(580, 500, 96, 78);
    }
    midG.fillStyle(d.midHill, 0.48);
    midG.fillEllipse(1060, 495, 340, 130);

    [[220, 90], [680, 76], [1160, 108], [1560, 82]].forEach(([cx, cy], i) => {
      const c = this.add.image(cx, cy, 'cloud').setAlpha(0.76).setScale(1.05).setDepth(2).setScrollFactor(0.32);
      this.tweens.add({ targets: c, x: cx + (i % 2 ? -24 : 24), duration: 8500, yoyo: true, repeat: -1 });
    });

    // Animated swimming fish below waterline!
    [340, 680, 1050, 1450].forEach((fx, i) => {
      const fish = this.add.text(fx, 575 + (i % 2) * 34, i % 2 === 0 ? '🐠' : '🐟', { fontSize: '22px' }).setDepth(2).setAlpha(0.75);
      this.tweens.add({ targets: fish, x: fx + 95, duration: 4200 + i * 500, yoyo: true, repeat: -1, onYoyo: () => fish.setFlipX(true), onRepeat: () => fish.setFlipX(false) });
    });

    // Shipwreck Interior Hull Wall & Portholes (Build 1!)
    if (d.hasShipwreckWall) {
      const hullG = this.add.graphics().setDepth(2);
      hullG.fillStyle(0x6e472d, 0.94);
      hullG.fillRoundedRect(790, 95, 1050, 585, 24);
      hullG.lineStyle(2, 0x4f301c, 0.7);
      for (let py = 120; py < 650; py += 38) {
        hullG.lineBetween(800, py, 1830, py);
      }
      // Porthole arched windows looking out to blue sky
      [960, 1260, 1560].forEach(wx => {
        hullG.fillStyle(0x4a2915, 1);
        hullG.fillRoundedRect(wx - 34, 145, 68, 86, { tl: 34, tr: 34, bl: 8, br: 8 });
        hullG.fillStyle(0x9ceeff, 0.92);
        hullG.fillRoundedRect(wx - 25, 154, 50, 68, { tl: 25, tr: 25, bl: 6, br: 6 });
        hullG.lineStyle(3, 0x5c341b, 1);
        hullG.lineBetween(wx, 154, wx, 222);
        hullG.lineBetween(wx - 25, 190, wx + 25, 190);
      });
      // Coiled rope & anchor decoration on hull wall
      hullG.lineStyle(5, 0xc79263, 1);
      hullG.strokeCircle(1080, 415, 22);
      hullG.strokeCircle(1080, 415, 14);
      this.add.text(905, 185, '⚓', { fontSize: '36px' }).setOrigin(0.5).setDepth(3);
      // Giant Hermit Crab Shell on West Pier
      hullG.fillStyle(0x8c6d5e, 1);
      hullG.fillTriangle(195, 492, 248, 395, 305, 492);
      hullG.fillStyle(0x3a2420, 1);
      hullG.fillEllipse(252, 472, 46, 36);
      hullG.fillStyle(0xff9c8a, 1);
      hullG.fillCircle(205, 476, 10);
      hullG.fillCircle(295, 476, 10);
    }

    // Foreground parallax silhouettes
    const fgG = this.add.graphics().setDepth(12).setScrollFactor(1.18);
    fgG.fillStyle(0x14572a, 0.55);
    [160, 620, 1140, 1680].forEach(fx => {
      fgG.fillEllipse(fx, 668, 120, 46);
      fgG.fillEllipse(fx + 35, 658, 70, 52);
    });

    if (d.hasGlowFireflies) {
      for (let i = 0; i < 14; i++) {
        const ff = this.add.image(280 + i * 115, 210 + ((i * 73) % 240), 'sparkle')
          .setDepth(11).setScale(0.45).setAlpha(0.75);
        this.tweens.add({ targets: ff, y: ff.y - 22, alpha: 0.15, duration: 1400 + (i % 5) * 260, yoyo: true, repeat: -1 });
      }
    }
  }

  private paintTerrainAndProps() {
    if (this.islandArt) {
      this.islandArt.paintTerrain(this.getArtContext());
      return;
    }
    const g = this.add.graphics().setDepth(3);
    const d = this.design;

    // Waterfalls
    d.waterfalls.forEach(wf => {
      g.fillStyle(0x5ae2ff, 0.85);
      g.fillRoundedRect(wf.x, wf.y, wf.w, wf.h, 8);
      g.fillStyle(0xffffff, 0.72);
      g.fillRoundedRect(wf.x + wf.w * 0.28, wf.y + 6, wf.w * 0.34, wf.h - 14, 4);
    });

    // Background trees / crystal spires
    d.trees.forEach(tr => {
      if (tr.kind === 'palm') {
        g.fillStyle(0x8c5124, 1);
        g.fillRoundedRect(tr.x - 8, tr.y - 115, 16, 115, 6);
        g.fillStyle(0x45b84b, 1);
        g.fillEllipse(tr.x - 26, tr.y - 118, 56, 20);
        g.fillEllipse(tr.x + 26, tr.y - 118, 56, 20);
        g.fillEllipse(tr.x, tr.y - 130, 46, 22);
      } else if (tr.kind === 'baobab') {
        g.fillStyle(0x8a5832, 1);
        g.fillRoundedRect(tr.x - 16, tr.y - 105, 32, 105, 8);
        g.fillStyle(0x3ba346, 1);
        g.fillEllipse(tr.x, tr.y - 122, 120, 52);
      } else if (tr.kind === 'crystal') {
        g.fillStyle(0x45e3ff, 0.86);
        g.fillTriangle(tr.x - 18, tr.y, tr.x - 4, tr.y - 84, tr.x + 10, tr.y);
        g.fillStyle(0xc85eff, 0.84);
        g.fillTriangle(tr.x + 4, tr.y, tr.x + 18, tr.y - 62, tr.x + 30, tr.y);
      }
    });

    // Platforms
    d.platforms.forEach(p => {
      if (p.kind === 'dock') {
        g.fillStyle(0x8e4f21, 1);
        g.fillRoundedRect(p.x, p.y, p.w, 22, 6);
        g.fillStyle(0x633311, 1);
        g.fillRect(p.x + 36, p.y + 22, 16, 80);
        g.fillRect(p.x + p.w - 58, p.y + 22, 16, 80);
      } else if (p.kind === 'bridge') {
        g.fillStyle(0xa8622a, 1);
        for (let bx = p.x + 2; bx < p.x + p.w - 4; bx += 22) {
          g.fillRoundedRect(bx, p.y, 18, 14, 3);
        }
        g.lineStyle(4, 0x6f3b14, 1);
        g.lineBetween(p.x, p.y - 26, p.x + p.w, p.y - 26);
        g.lineBetween(p.x, p.y - 26, p.x, p.y + 4);
        g.lineBetween(p.x + p.w, p.y - 26, p.x + p.w, p.y + 4);
      } else if (p.kind === 'crate') {
        g.fillStyle(0xc47e3c, 1);
        g.fillRoundedRect(p.x, p.y, p.w, p.h + 36, 6);
        g.lineStyle(3, 0x734117, 1);
        g.strokeRoundedRect(p.x, p.y, p.w, p.h + 36, 6);
        g.lineBetween(p.x + 6, p.y + 6, p.x + p.w - 6, p.y + p.h + 26);
        g.lineBetween(p.x + p.w - 6, p.y + 6, p.x + 6, p.y + p.h + 26);
        g.fillStyle(0xe8bd80, 1);
        g.fillRoundedRect(p.x - 4, p.y - 4, p.w + 8, 14, 4);
      } else if (p.kind === 'deck') {
        g.fillStyle(0xd9b384, 1);
        g.fillRoundedRect(p.x, p.y, p.w, p.h, 6);
        g.lineStyle(2, 0x8a5d34, 1);
        g.strokeRoundedRect(p.x, p.y, p.w, p.h, 6);
      } else if (p.kind === 'log') {
        g.fillStyle(0x9c5a27, 1);
        g.fillRoundedRect(p.x, p.y, p.w, 18, 8);
        g.lineStyle(2, 0x5c2e0e, 1);
        g.strokeRoundedRect(p.x, p.y, p.w, 18, 8);
      } else if (p.kind === 'crystal') {
        g.fillStyle(0x2899cc, 1);
        g.fillRoundedRect(p.x, p.y + 8, p.w, 18, 8);
        g.fillStyle(0x7ef2ff, 1);
        g.fillRoundedRect(p.x - 2, p.y, p.w + 4, 12, 6);
      } else if (p.kind === 'ledge') {
        g.fillStyle(d.cliffColor, 1);
        g.fillRoundedRect(p.x + 6, p.y + 10, p.w - 12, 22, 10);
        g.fillStyle(d.grassTop, 1);
        g.fillRoundedRect(p.x, p.y, p.w, 18, 9);
        if (p.hasVines) {
          g.lineStyle(3, 0x2e8f3b, 0.9);
          g.beginPath();
          g.arc(p.x + p.w * 0.35, p.y + 28, 18, 0.1 * Math.PI, 0.9 * Math.PI);
          g.strokePath();
          g.beginPath();
          g.arc(p.x + p.w * 0.72, p.y + 28, 15, 0.1 * Math.PI, 0.9 * Math.PI);
          g.strokePath();
        }
      } else if (p.kind === 'stone') {
        g.fillStyle(0x5b6a78, 1);
        g.fillRoundedRect(p.x, p.y + 10, p.w, p.h - 10, 14);
        g.fillStyle(0x8799a8, 1);
        g.fillRoundedRect(p.x - 4, p.y, p.w + 8, 20, 8);
        g.fillStyle(d.grassTop, 0.65);
        g.fillRoundedRect(p.x + 8, p.y, p.w - 16, 8, 4);
      } else {
        g.fillStyle(d.cliffColor, 1);
        g.fillRoundedRect(p.x, p.y + 16, p.w, p.h - 16, 22);
        g.fillStyle(d.grassBody, 1);
        g.fillRoundedRect(p.x - 8, p.y - 4, p.w + 16, 36, 16);
        g.fillStyle(d.grassTop, 1);
        g.fillRoundedRect(p.x, p.y - 4, p.w, 14, 10);
      }
    });

    // Climbable Ladders
    d.ladders.forEach(lad => {
      const col = lad.style === 'iron' ? 0xb4c8d9 : lad.style === 'rope' ? 0xd9a76a : 0x9c5a27;
      g.lineStyle(5, col, 1);
      g.lineBetween(lad.x - 14, lad.topY, lad.x - 14, lad.bottomY);
      g.lineBetween(lad.x + 14, lad.topY, lad.x + 14, lad.bottomY);
      for (let ry = lad.topY + 14; ry < lad.bottomY - 6; ry += 20) {
        g.lineBetween(lad.x - 14, ry, lad.x + 14, ry);
      }
    });

    // Bounce Pads (Mushroom / Lotus / Steaming Geyser)
    d.bouncePads.forEach(bp => {
      if (bp.kind === 'mushroom') {
        g.fillStyle(0xfff1d6, 1);
        g.fillRoundedRect(bp.x - 10, bp.y - 16, 20, 16, 4);
        g.fillStyle(0xe53935, 1);
        g.fillEllipse(bp.x, bp.y - 18, 44, 20);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(bp.x - 9, bp.y - 20, 4);
        g.fillCircle(bp.x + 8, bp.y - 18, 3.5);
      } else if (bp.kind === 'lotus') {
        g.fillStyle(0x3dc45a, 1);
        g.fillEllipse(bp.x, bp.y - 8, 48, 14);
        g.fillStyle(0xff80c4, 1);
        g.fillTriangle(bp.x - 12, bp.y - 10, bp.x, bp.y - 26, bp.x + 12, bp.y - 10);
      } else {
        g.fillStyle(0x63f0ff, 0.65);
        g.fillEllipse(bp.x, bp.y - 6, 44, 14);
        const jet = this.add.ellipse(bp.x, bp.y - 32, 22, 48, 0x9ef9ff, 0.42).setDepth(4);
        this.tweens.add({ targets: jet, scaleY: 1.35, alpha: 0.15, duration: 550, yoyo: true, repeat: -1 });
      }
    });

    this.drawSubjectLandmark(g, d.landmarkPos.x, d.landmarkPos.y);
  }

  private spawnDustPuff(x: number, y: number) {
    for (let i = 0; i < 4; i += 1) {
      const p = this.add.circle(x + Phaser.Math.Between(-14, 14), y, Phaser.Math.Between(3, 6), 0xfef3c7, 0.72).setDepth(8);
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-24, 24),
        y: p.y - Phaser.Math.Between(8, 22),
        alpha: 0,
        scale: 0.4,
        duration: 340,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private drawExtensionScenery(
    g: Phaser.GameObjects.Graphics,
    kind: ExtensionSceneryKind,
    tx: number,
    gy: number,
    idx: number
  ) {
    if (kind === 'palm') {
      g.fillStyle(0x8c5124, 1);
      g.fillRoundedRect(tx - 6, gy - 88, 12, 88, 5);
      g.fillStyle(0x2ea84e, 1);
      g.fillEllipse(tx - 24, gy - 88, 52, 16);
      g.fillEllipse(tx + 24, gy - 88, 52, 16);
      g.fillEllipse(tx, gy - 98, 44, 18);
    } else if (kind === 'baobab') {
      g.fillStyle(0x7c5132, 1);
      g.fillRoundedRect(tx - 16, gy - 82, 32, 82, 8);
      g.fillStyle(0x3a9d46, 1);
      g.fillEllipse(tx, gy - 98, 96, 40);
      g.fillStyle(0x6bd06c, 0.75);
      g.fillEllipse(tx - 16, gy - 104, 52, 20);
    } else if (kind === 'crystal') {
      g.fillStyle(idx % 2 === 0 ? 0x38bdf8 : 0xc084fc, 0.9);
      g.fillTriangle(tx - 16, gy, tx - 2, gy - 86, tx + 12, gy);
      g.fillStyle(0xe0f2fe, 0.72);
      g.fillTriangle(tx + 4, gy, tx + 18, gy - 58, tx + 30, gy);
    } else if (kind === 'pillar') {
      g.fillStyle(0xd6c7aa, 1);
      g.fillRect(tx - 14, gy - 88, 28, 88);
      g.fillStyle(0xb5a17e, 1);
      g.fillRoundedRect(tx - 20, gy - 98, 40, 14, 4);
      g.fillRoundedRect(tx - 20, gy - 12, 40, 12, 3);
    } else if (kind === 'bamboo') {
      g.fillStyle(0x65a30d, 1);
      g.fillRect(tx - 10, gy - 92, 6, 92);
      g.fillRect(tx + 2, gy - 78, 6, 78);
      g.fillStyle(0xbef264, 0.9);
      g.fillEllipse(tx - 8, gy - 92, 28, 12);
      g.fillEllipse(tx + 6, gy - 78, 24, 10);
    } else if (kind === 'windmill') {
      g.fillStyle(0xe2e8f0, 1);
      g.fillRect(tx - 4, gy - 102, 8, 102);
      const blade = this.add.text(tx, gy - 104, '✳️', { fontSize: '30px' }).setOrigin(0.5).setDepth(5);
      this.tweens.add({ targets: blade, angle: 360, duration: 5000 + idx * 400, repeat: -1 });
    } else if (kind === 'coral') {
      g.fillStyle(idx % 2 === 0 ? 0xf43f5e : 0xf472b6, 0.92);
      g.fillRoundedRect(tx - 6, gy - 58, 12, 58, 6);
      g.fillRoundedRect(tx - 22, gy - 44, 10, 32, 5);
      g.fillRoundedRect(tx + 12, gy - 50, 10, 38, 5);
    } else if (kind === 'lantern-post') {
      g.fillStyle(0x334155, 1);
      g.fillRect(tx - 4, gy - 96, 8, 96);
      g.fillStyle(0xfef08a, 0.95);
      g.fillCircle(tx, gy - 98, 12);
      g.fillStyle(0x38bdf8, 0.25);
      g.fillCircle(tx, gy - 98, 24);
    } else if (kind === 'cactus') {
      g.fillStyle(0x15803d, 1);
      g.fillRoundedRect(tx - 8, gy - 76, 16, 76, 7);
      g.fillRoundedRect(tx - 24, gy - 52, 16, 10, 5);
      g.fillRoundedRect(tx - 24, gy - 68, 10, 22, 5);
      g.fillRoundedRect(tx + 8, gy - 44, 16, 10, 5);
      g.fillRoundedRect(tx + 14, gy - 60, 10, 22, 5);
    } else {
      // pine
      g.fillStyle(0x6b4423, 1);
      g.fillRect(tx - 6, gy - 36, 12, 36);
      g.fillStyle(idx % 2 === 0 ? 0x166534 : 0x15803d, 1);
      g.fillTriangle(tx - 28, gy - 32, tx, gy - 104, tx + 28, gy - 32);
      g.fillStyle(0x22c55e, 0.85);
      g.fillTriangle(tx - 22, gy - 54, tx, gy - 116, tx + 22, gy - 54);
    }
  }

  private buildExpeditionTrail() {
    const gy = this.trailGroundY;
    const theme = getUniqueExtensionTheme(this.world.subject, this.island.id, this.islandIndex);
    if (this.islandArt) {
      this.islandArt.paintTrail(this.getArtContext());
    } else {
      const g = this.add.graphics().setDepth(4);

    // Unique terrace & surface colors per subject + island
    g.fillStyle(theme.cliffColor, 1);
    g.fillRect(1840, gy, 1520, 145);
    g.fillStyle(theme.turfColor, 1);
    g.fillRect(1840, gy - 8, 1520, 22);
    g.fillStyle(theme.turfHighlight, 1);
    g.fillRect(1840, gy - 8, 1520, 7);

    // Unique path style along the extension
    if (theme.pathStyle === 'boardwalk' || theme.pathStyle === 'bamboo-deck') {
      g.fillStyle(theme.pathColor, 0.94);
      g.fillRect(1865, gy - 2, 1425, 10);
      g.lineStyle(2, theme.cliffColor, 0.55);
      for (let sx = 1885; sx < 3290; sx += 28) {
        g.lineBetween(sx, gy - 2, sx, gy + 8);
      }
    } else if (theme.pathStyle === 'crystal-bridge') {
      g.fillStyle(theme.pathColor, 0.9);
      g.fillRoundedRect(1865, gy - 3, 1425, 12, 6);
      g.lineStyle(2, theme.moteColor, 0.75);
      g.strokeRoundedRect(1865, gy - 3, 1425, 12, 6);
    } else if (theme.pathStyle === 'mosaic') {
      for (let sx = 1875; sx < 3290; sx += 38) {
        g.fillStyle((sx / 38) % 2 === 0 ? theme.pathColor : theme.moteColor, 0.9);
        g.fillRect(sx, gy, 30, 9);
      }
    } else if (theme.pathStyle === 'sandstone') {
      for (let sx = 1875; sx < 3290; sx += 64) {
        g.fillStyle(theme.pathColor, 0.92);
        g.fillRoundedRect(sx, gy - 1, 52, 11, 3);
      }
    } else {
      for (let sx = 1880; sx < 3280; sx += 54) {
        g.fillStyle(theme.pathColor, 0.9);
        g.fillRoundedRect(sx, gy + 1, 34, 8, 4);
      }
    }

    // Unique background scenery silhouettes & themed props
    const sceneryPositions = [1940, 2240, 2595, 2970, 3270];
    sceneryPositions.forEach((tx, idx) => {
      this.drawExtensionScenery(g, theme.scenery, tx, gy - 4, idx + this.islandIndex);
    });

    // Unique accent emoji landmarks scattered along the trail
    theme.accentProps.forEach((emoji, i) => {
      const px = 1990 + i * 330 + ((this.islandIndex * 37) % 60);
      const prop = this.add.text(px, gy - 32, emoji, { fontSize: '20px' }).setOrigin(0.5).setDepth(5).setAlpha(0.88);
      this.tweens.add({ targets: prop, y: prop.y - 6, duration: 1600 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });

    // Floating themed ambient motes
    for (let mx = 1920; mx < 3300; mx += 110) {
      const mote = this.add.circle(mx, gy - Phaser.Math.Between(30, 155), 3.2, theme.moteColor, 0.7).setDepth(6);
      this.tweens.add({
        targets: mote,
        y: mote.y - 26,
        alpha: 0.2,
        duration: 2100 + (mx % 600),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    }

    const stopDefs: { id: QuestCheckpointId; x: number; gateX?: number; label: string }[] = [
      { id: 'trail-gate', x: 2040, gateX: 2170, label: 'Trail Gate' },
      { id: 'puzzle-ruins', x: 2410, gateX: 2540, label: 'Puzzle Ruins' },
      { id: 'guardian-bridge', x: 2780, gateX: 2910, label: 'Guardian Bridge' },
      { id: 'final-crate', x: 3150, label: 'Treasure Crate' },
    ];

    stopDefs.forEach(def => {
      const color = theme.stopColors[def.id];
      const emoji = theme.stopEmojis[def.id];

      const marker = this.add.circle(def.x, gy - 26, 28, color, 0.24)
        .setStrokeStyle(3.5, color, 0.95)
        .setDepth(6);
      this.tweens.add({ targets: marker, scale: 1.14, alpha: 0.45, duration: 950, yoyo: true, repeat: -1 });

      const badge = this.add.text(def.x, gy - 78, `${emoji} ${def.label}`, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#0f172a',
        padding: { x: 8, y: 4 },
      }).setOrigin(0.5).setDepth(8);

      marker.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.world.onCheckpointReached?.(this.island, def.id);
      });

      let gateVisual: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image | undefined;
      if (def.gateX) {
        gateVisual = this.islandArt
          ? this.islandArt.createGateDoor(this, def.gateX, gy)
          : this.add.rectangle(def.gateX, gy - 72, 22, 144, theme.gateColor, 0.96)
              .setStrokeStyle(3, theme.gateTrim)
              .setDepth(7);
      }

      this.questStops.push({
        id: def.id,
        x: def.x,
        gateX: def.gateX,
        gateVisual,
        gateOpened: false,
        badge,
        marker,
        label: def.label,
      });
    });

    this.syncQuestGateVisuals(true);
  }

  private syncQuestGateVisuals(instant = false) {
    const doneList = this.world.questCompletedByIsland?.[this.island.id] ?? [];
    for (const stop of this.questStops) {
      const isDone = doneList.includes(stop.id);
      stop.badge.setText(isDone ? `✅ ${stop.label}` : stop.label);
      if (stop.gateVisual && isDone && !stop.gateOpened) {
        stop.gateOpened = true;
        if (instant) {
          stop.gateVisual.y = this.trailGroundY - 210;
          stop.gateVisual.setAlpha(0.28);
        } else {
          this.cameras.main.shake(120, 0.004);
          this.tweens.add({
            targets: stop.gateVisual,
            y: this.trailGroundY - 210,
            alpha: 0.28,
            duration: 650,
            ease: 'Back.easeIn',
          });
        }
      }
    }
    this.syncIslandRestoration(doneList);
  }

  /**
   * Persistent island restoration: each cleared checkpoint visibly revives
   * a landmark along the island and stays that way on reload.
   */
  private syncIslandRestoration(doneList: QuestCheckpointId[]) {
    const key = [...doneList].sort().join(',');
    if (key === this.restoredKey && this.restoredLayer) return;
    this.restoredKey = key;
    if (this.restoredLayer) {
      this.restoredLayer.destroy(true);
    }
    const layer = this.add.container(0, 0).setDepth(7);
    const gy = this.trailGroundY;

    // 1. Trail Gate cleared -> glowing dock & trail lanterns light up
    if (doneList.includes('trail-gate')) {
      [260, 1980, 2100].forEach(lx => {
        const glow = this.add.circle(lx, gy - 54, 18, 0xfef08a, 0.36);
        const lamp = this.add.text(lx, gy - 54, '🏮', { fontSize: '20px' }).setOrigin(0.5);
        this.tweens.add({ targets: glow, scale: 1.25, alpha: 0.2, duration: 1100, yoyo: true, repeat: -1 });
        layer.add([glow, lamp]);
      });
    }

    // 2. Puzzle Ruins cleared -> lively harbour birds / butterflies return
    if (doneList.includes('puzzle-ruins')) {
      [2340, 2450, 2520].forEach((bx, i) => {
        const bird = this.add.text(bx, gy - 145 - i * 16, i % 2 === 0 ? '🕊️' : '🦋', { fontSize: '20px' }).setOrigin(0.5);
        this.tweens.add({
          targets: bird,
          x: bx + (i % 2 === 0 ? 70 : -55),
          y: bird.y - 18,
          duration: 2100 + i * 350,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        layer.add(bird);
      });
    }

    // 3. Guardian Bridge cleared -> sweeping golden lighthouse beacon beam
    if (doneList.includes('guardian-bridge')) {
      const beam = this.add.triangle(2820, gy - 120, 0, 0, 260, -52, 260, 52, 0xfef08a, 0.16).setOrigin(0, 0.5);
      this.tweens.add({ targets: beam, alpha: 0.28, angle: { from: -8, to: 8 }, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const tower = this.add.text(2820, gy - 118, '🗼', { fontSize: '36px' }).setOrigin(0.5);
      layer.add([beam, tower]);
    }

    // 4. Treasure Crate opened -> celebratory golden banner & sparkling stars
    if (doneList.includes('final-crate')) {
      [3090, 3150, 3210].forEach((sx, i) => {
        const star = this.add.text(sx, gy - 135 - (i === 1 ? 18 : 0), '✨', { fontSize: '22px' }).setOrigin(0.5);
        this.tweens.add({ targets: star, y: star.y - 14, alpha: 0.55, duration: 950 + i * 200, yoyo: true, repeat: -1 });
        layer.add(star);
      });
    }

    this.restoredLayer = layer;
  }

  private buildInteractiveEntities() {
    const d = this.design;

    // Moored sailboat on the left dock
    const mooredBoat = this.add.image(118, 502, 'boat-ship').setDepth(4).setScale(1.02);
    this.tweens.add({ targets: mooredBoat, y: 496, angle: { from: -2, to: 2 }, duration: 1700, yoyo: true, repeat: -1 });

    // Moving Platforms (wind rafts, lifts, floating crates)
    d.movingPlatforms.forEach(mp => {
      const visual = this.add.container(mp.x, mp.y).setDepth(5);
      if (this.islandArt) {
        this.islandArt.paintMovingPlatform(this, visual, mp);
      } else {
        const vg = this.add.graphics();
        vg.fillStyle(mp.kind === 'crate' ? 0xc47e3c : 0x9e5d28, 1);
        vg.fillRoundedRect(0, 0, mp.w, 18, 6);
        vg.lineStyle(2.5, 0x5c300f, 1);
        vg.strokeRoundedRect(0, 0, mp.w, 18, 6);
        visual.add(vg);
      }
      this.movingRuntimes.push({ def: mp, x: mp.x, y: mp.y, prevX: mp.x, prevY: mp.y, visual });
    });

    // Patrolling Critters (sea-urchins & crabs)
    d.critters.forEach(cr => {
      const tex = cr.kind === 'urchin' ? 'critter-urchin' : 'critter-crab';
      const sprite = this.add.image(cr.x, cr.y - 20, tex).setDepth(7);
      this.critterRuntimes.push({ originX: cr.x, range: cr.range, speed: cr.speed, dir: 1, sprite });
    });

    // Gold Coins
    d.coins.forEach(([cx, cy], i) => {
      const sprite = this.add.image(cx, cy, 'coin-gold').setDepth(6);
      this.tweens.add({ targets: sprite, y: cy - 6, duration: 750 + (i % 4) * 120, yoyo: true, repeat: -1 });
      this.coinSprites.push({ sprite, collected: false });
    });

    // 3 Mission Stars
    d.stars.forEach(([sx, sy], i) => {
      const sprite = this.add.image(sx, sy, 'star-gem').setDepth(7);
      this.tweens.add({ targets: sprite, y: sy - 10, duration: 950 + i * 160, yoyo: true, repeat: -1 });
      this.collectibles.push({ sprite, collected: false });
    });

    // NPC Mentor
    const { x: nx, y: ny } = d.npcPos;
    this.npc = this.add.image(nx, ny - 52, 'npc-mentor').setDepth(7).setScale(1.05);
    this.questMark = this.add.text(nx, ny - 122, '!', {
      fontFamily: 'Fredoka, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffd93d',
      backgroundColor: '#1b6ce0', padding: { x: 10, y: 2 }, stroke: '#0c3b7a', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: this.questMark, y: ny - 132, duration: 750, yoyo: true, repeat: -1 });

    // Treasure Chest
    const { x: cx, y: cy } = d.chestPos;
    this.chest = this.add.image(cx, cy - 28, 'chest-closed').setDepth(7).setScale(1.05);
    this.chest.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.openChest());
  }

  private drawSubjectLandmark(g: Phaser.GameObjects.Graphics, lx: number, ly: number) {
    const s = this.world.subject;
    const idx = this.islandIndex;

    if (s === 'science') {
      if (idx === 0) {
        g.fillStyle(0xf2e3c6, 1); g.fillRoundedRect(lx - 110, ly - 95, 130, 95, 10);
        g.fillStyle(0x7c4824, 1); g.fillTriangle(lx - 124, ly - 92, lx - 45, ly - 152, lx + 30, ly - 92);
        g.fillStyle(0x7d4218, 1); g.fillRoundedRect(lx - 65, ly - 56, 38, 56, { tl: 18, tr: 18, bl: 0, br: 0 });
        g.fillStyle(0x1f56a3, 1); g.fillRoundedRect(lx + 42, ly - 88, 66, 44, 6);
        g.fillStyle(0xffffff, 1); g.fillRect(lx - 16, ly - 230, 56, 155);
        g.fillStyle(0xe6392e, 1); g.fillRect(lx - 16, ly - 210, 56, 28); g.fillRect(lx - 16, ly - 150, 56, 28);
        g.fillStyle(0xffe97d, 1); g.fillCircle(lx + 12, ly - 252, 22);
        const beacon = this.add.circle(lx + 12, ly - 252, 36, 0xfff59e, 0.35).setDepth(3);
        this.tweens.add({ targets: beacon, scale: 1.35, alpha: 0.12, duration: 1200, yoyo: true, repeat: -1 });
        g.fillStyle(0xe6392e, 1); g.fillTriangle(lx - 22, ly - 266, lx + 12, ly - 304, lx + 46, ly - 266);
      } else if (idx === 1) {
        g.fillStyle(0xd9e8f5, 1); g.fillRoundedRect(lx - 75, ly - 90, 150, 90, 14);
        g.fillStyle(0x1c7be0, 1); g.fillCircle(lx, ly - 105, 52);
        const coil = this.add.circle(lx, ly - 178, 18, 0x7df8ff, 0.9).setDepth(4);
        this.tweens.add({ targets: coil, scale: 1.4, alpha: 0.35, duration: 750, yoyo: true, repeat: -1 });
        g.fillStyle(0x59738c, 1); g.fillRect(lx - 6, ly - 166, 12, 28);
      } else if (idx === 2) {
        g.fillStyle(0x9ff2ff, 0.72); g.fillEllipse(lx, ly - 62, 160, 140);
        g.lineStyle(4, 0xffffff, 0.85); g.strokeEllipse(lx, ly - 62, 160, 140);
        g.fillStyle(0x2fa34b, 1);
        g.fillCircle(lx - 30, ly - 38, 28); g.fillCircle(lx + 24, ly - 44, 34); g.fillCircle(lx, ly - 68, 30);
      } else {
        g.fillStyle(0xdbe6f2, 1); g.fillRoundedRect(lx - 74, ly - 80, 148, 80, 14);
        g.fillStyle(0x1470cc, 1); g.fillCircle(lx, ly - 85, 58);
        g.fillStyle(0x7094b8, 1); g.fillRoundedRect(lx + 22, ly - 148, 52, 16, 6);
        g.lineStyle(6, 0xf2f8ff, 1); g.lineBetween(lx - 96, ly, lx - 96, ly - 145);
        const blades = this.add.container(lx - 96, ly - 145).setDepth(4);
        const bg = this.add.graphics();
        bg.fillStyle(0xffffff, 1);
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI * 2) / 3;
          bg.fillTriangle(0, 0, Math.cos(ang - 0.14) * 44, Math.sin(ang - 0.14) * 44, Math.cos(ang + 0.14) * 44, Math.sin(ang + 0.14) * 44);
        }
        blades.add([bg, this.add.circle(0, 0, 6, 0x3ba0e6)]);
        this.tweens.add({ targets: blades, angle: 360, duration: 3600, repeat: -1 });
      }
      return;
    }

    if (s === 'maths') {
      const col = [0xf5b82e, 0x8e44ad, 0x2ecc71, 0xf39c12][idx % 4];
      g.fillStyle(col, 1); g.fillRoundedRect(lx - 68, ly - 115, 136, 115, 12);
      g.fillStyle(0xd96b12, 1); g.fillTriangle(lx - 76, ly - 115, lx, ly - 185, lx + 76, ly - 115);
      g.fillStyle(0x572a08, 1); g.fillRoundedRect(lx - 22, ly - 58, 44, 58, { tl: 22, tr: 22, bl: 0, br: 0 });
      this.add.text(lx, ly - 88, ['1 2 3', '½  ¾', '90°', '📊'][idx % 4], {
        fontFamily: 'Fredoka, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffffff', stroke: '#4d2105', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(4);
      return;
    }

    if (s === 'english') {
      g.fillStyle(0x3a924c, 1); g.fillRoundedRect(lx - 75, ly - 105, 150, 105, 12);
      g.fillStyle(0xfff4d4, 1);
      g.fillRoundedRect(lx - 58, ly - 88, 52, 46, 6);
      g.fillRoundedRect(lx + 6, ly - 88, 52, 46, 6);
      this.add.text(lx, ly - 135, ['A B C', 'STORY', 'WRITE', 'POETRY'][idx % 4], {
        fontFamily: 'Fredoka, sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#ffe66b', stroke: '#195424', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(4);
      return;
    }

    if (s === 'kiswahili') {
      g.fillStyle(0xd9b382, 1); g.fillRoundedRect(lx - 64, ly - 88, 128, 88, 10);
      g.fillStyle(0xe89c2e, 1); g.fillTriangle(lx - 78, ly - 86, lx, ly - 160, lx + 78, ly - 86);
      g.fillStyle(0x7c4a21, 1); g.fillRect(lx + 72, ly - 95, 20, 95);
      g.fillStyle(0x3ca34b, 1); g.fillEllipse(lx + 82, ly - 110, 95, 50);
      return;
    }

    if (s === 'agriculture') {
      // Greenhouse Conservatory + Raised Herb Beds
      g.fillStyle(0xa8f0ff, 0.72); g.fillRoundedRect(lx - 76, ly - 108, 152, 108, { tl: 44, tr: 44, bl: 4, br: 4 });
      g.lineStyle(4, 0x3b8c47, 1); g.strokeRoundedRect(lx - 76, ly - 108, 152, 108, { tl: 44, tr: 44, bl: 4, br: 4 });
      g.fillStyle(0x37a846, 1);
      g.fillCircle(lx - 35, ly - 32, 24); g.fillCircle(lx, ly - 46, 28); g.fillCircle(lx + 36, ly - 34, 22);
      g.fillStyle(0x8c5527, 1); g.fillRoundedRect(lx - 80, ly - 18, 160, 18, 4);
      return;
    }

    if (s === 'pretech') {
      // Workshop Foundry + Rotating Gear Clocktower
      g.fillStyle(0x64748b, 1); g.fillRoundedRect(lx - 70, ly - 110, 140, 110, 10);
      g.fillStyle(0x334155, 1); g.fillTriangle(lx - 78, ly - 110, lx, ly - 170, lx + 78, ly - 110);
      const gear = this.add.container(lx, ly - 64).setDepth(4);
      const gg = this.add.graphics();
      gg.fillStyle(0xf5b82e, 1); gg.fillCircle(0, 0, 26);
      for (let t = 0; t < 8; t++) {
        const a = (t * Math.PI) / 4;
        gg.fillCircle(Math.cos(a) * 28, Math.sin(a) * 28, 7);
      }
      gg.fillStyle(0x334155, 1); gg.fillCircle(0, 0, 11);
      gear.add(gg);
      this.tweens.add({ targets: gear, angle: 360, duration: 5000, repeat: -1 });
      return;
    }

    if (s === 'creative') {
      // Amphitheatre Arch + Sculpted Paint Palette
      g.fillStyle(0xf5c2e7, 1); g.fillRoundedRect(lx - 74, ly - 116, 148, 116, 16);
      g.fillStyle(0x7c3aed, 1); g.fillRoundedRect(lx - 42, ly - 88, 84, 88, { tl: 42, tr: 42, bl: 0, br: 0 });
      g.fillStyle(0xffe066, 1); g.fillCircle(lx - 46, ly - 134, 14);
      g.fillStyle(0x38bdf8, 1); g.fillCircle(lx, ly - 144, 16);
      g.fillStyle(0xf43f5e, 1); g.fillCircle(lx + 46, ly - 134, 14);
      return;
    }

    if (s === 'health') {
      // Wellness Clinic Pavilion + First-Aid Emblem
      g.fillStyle(0xf8fafc, 1); g.fillRoundedRect(lx - 72, ly - 102, 144, 102, 12);
      g.fillStyle(0x0ea5e9, 1); g.fillTriangle(lx - 82, ly - 100, lx, ly - 162, lx + 82, ly - 100);
      g.fillStyle(0xe63946, 1); g.fillRect(lx - 22, ly - 64, 44, 14); g.fillRect(lx - 7, ly - 79, 14, 44);
      return;
    }

    g.fillStyle(0xc8b294, 1);
    g.fillRoundedRect(lx - 82, ly - 122, 56, 122, 8);
    g.fillRoundedRect(lx - 20, ly - 92, 92, 92, 8);
    g.fillStyle(0x1f87d6, 1); g.fillCircle(lx + 28, ly - 132, 34);
    g.fillStyle(0x6bd46e, 1);
    g.fillEllipse(lx + 18, ly - 138, 18, 24);
    g.fillEllipse(lx + 38, ly - 126, 14, 18);
  }

  private tryJump() {
    if (this.onGround && !this.onLadder) {
      this.vy = -540;
      this.onGround = false;
    }
  }

  private openChest() {
    if (this.chestOpened) return;
    this.chestOpened = true;
    this.chest.setTexture('chest-open');
    const collected = this.collectibles.filter(c => c.collected).length;
    this.world.onCollectibleChange?.(collected, this.collectibles.length, 15, 'Treasure chest opened! +15 Bonus Gems!');
  }

  private tryInteract() {
    if (this.isLeaving) return;
    if (Math.abs(this.alex.x - this.design.npcPos.x) < 125 && Math.abs(this.alex.y - this.design.npcPos.y) < 140) {
      this.world.onIslandSelected(this.island);
      return;
    }
    if (!this.chestOpened && Math.abs(this.alex.x - this.design.chestPos.x) < 110 && Math.abs(this.alex.y - this.design.chestPos.y) < 120) {
      this.openChest();
      return;
    }
    if (Math.abs(this.alex.x - this.dockX) < 120) {
      this.returnToArchipelago();
    }
  }

  private returnToArchipelago(flyToId?: string, autoAlight?: boolean) {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.cameras.main.zoomTo(0.75, 450, 'Cubic.easeIn');
    this.time.delayedCall(420, () => {
      this.scene.start('WorldMapScene', { ...this.world, boatIsland: this.island.id, initialMode: 'sailing' });
      if (flyToId) {
        this.time.delayedCall(80, () => {
          this.game.events.emit('world:flyTo', { islandId: flyToId, autoAlight });
        });
      }
    });
  }

  private kitoHintFly() {
    this.tweens.add({
      targets: this.kito,
      x: this.design.npcPos.x - 70,
      y: this.design.npcPos.y - 190,
      duration: 650,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  }

  update(time: number, delta: number) {
    if (this.isLeaving) return;
    const dt = delta / 1000;
    const moveSpeed = 300;

    // 1. Advance Moving Platforms & Critters
    for (const mp of this.movingRuntimes) {
      mp.prevX = mp.x;
      mp.prevY = mp.y;
      const phase = Math.sin((time / 1000) * mp.def.speed);
      mp.x = mp.def.x + mp.def.dx * (0.5 + 0.5 * phase);
      mp.y = mp.def.y + mp.def.dy * (0.5 + 0.5 * phase);
      mp.visual.setPosition(mp.x, mp.y);
    }

    for (const cr of this.critterRuntimes) {
      cr.sprite.x += cr.dir * cr.speed * dt;
      if (cr.sprite.x > cr.originX + cr.range) { cr.dir = -1; cr.sprite.setFlipX(true); }
      if (cr.sprite.x < cr.originX - cr.range) { cr.dir = 1; cr.sprite.setFlipX(false); }
    }

    // 2. Player Controls (Keyboard + Virtual D-pad)
    if (this.knockbackTimer > 0) this.knockbackTimer -= dt;
    let move = 0;
    if (this.knockbackTimer <= 0) {
      if (this.cursors?.left.isDown || this.wasd?.A.isDown || this.virtualInput.left) move -= 1;
      if (this.cursors?.right.isDown || this.wasd?.D.isDown || this.virtualInput.right) move += 1;
      this.vx = move * moveSpeed;
    }

    if (move !== 0) {
      this.alex.setFlipX(move < 0);
    }
    this.alex.setAngle(0);
    this.alex.setScale(1, 1);

    const upHeld = Boolean(this.cursors?.up.isDown || this.wasd?.W.isDown || this.virtualInput.up);
    const downHeld = Boolean(this.cursors?.down.isDown || this.wasd?.S.isDown || this.virtualInput.down);

    // Check Ladder Overlap
    const ladder = this.design.ladders.find(
      l => Math.abs(this.alex.x - l.x) < 28 && this.alex.y + 44 >= l.topY - 8 && this.alex.y <= l.bottomY + 10
    );
    if (ladder && (upHeld || downHeld)) {
      this.onLadder = true;
    } else if (!ladder) {
      this.onLadder = false;
    }

    if (this.onLadder && ladder) {
      this.vy = upHeld ? -220 : downHeld ? 220 : 0;
      this.onGround = true;
      this.alex.x = Phaser.Math.Clamp(this.alex.x + this.vx * dt, 75, this.worldW - 85);
      this.alex.y = Phaser.Math.Clamp(this.alex.y + this.vy * dt, ladder.topY - 44, ladder.bottomY - 44);
    } else {
      if (upHeld || this.wasd?.SPACE.isDown) {
        this.tryJump();
      }
      const prevBottom = this.alex.y + 44;
      this.vy += 1250 * dt;
      this.alex.x = Phaser.Math.Clamp(this.alex.x + this.vx * dt, 75, this.worldW - 85);
      this.alex.y += this.vy * dt;

      this.onGround = false;
      const newBottom = this.alex.y + 44;

      // Static platforms
      for (const p of this.design.platforms) {
        if (this.alex.x >= p.x - 10 && this.alex.x <= p.x + p.w + 10) {
          if (this.vy >= 0 && prevBottom <= p.y + 18 && newBottom >= p.y) {
            this.alex.y = p.y - 44;
            this.vy = 0;
            this.onGround = true;
            break;
          }
        }
      }

      // Moving platforms
      if (!this.onGround && this.vy >= 0) {
        for (const mp of this.movingRuntimes) {
          if (this.alex.x >= mp.x - 10 && this.alex.x <= mp.x + mp.def.w + 10) {
            if (prevBottom <= mp.y + 18 && newBottom >= mp.y) {
              this.alex.y = mp.y - 44;
              this.alex.x += mp.x - mp.prevX;
              this.vy = 0;
              this.onGround = true;
              break;
            }
          }
        }
      }

      // Extended Expedition Trail ground platform
      if (!this.onGround && this.vy >= 0 && this.alex.x >= 1835 && this.alex.x <= 3360) {
        if (prevBottom <= this.trailGroundY + 20 && newBottom >= this.trailGroundY) {
          this.alex.y = this.trailGroundY - 44;
          this.vy = 0;
          this.onGround = true;
        }
      }

      // Landing dust puff + subtle squash
      if (this.onGround && !this.wasOnGround) {
        this.alex.setScale(1.16, 0.94);
        this.spawnDustPuff(this.alex.x, this.alex.y + 42);
      }
      this.wasOnGround = this.onGround;

      // Update grounded drop shadow beneath the player
      if (this.alexShadow) {
        const distFromGround = Math.max(0, this.trailGroundY - (this.alex.y + 44));
        const shadowScale = Phaser.Math.Clamp(1 - distFromGround / 280, 0.35, 1);
        this.alexShadow.setPosition(this.alex.x, this.onGround ? this.alex.y + 44 : Math.min(this.trailGroundY, this.alex.y + 52));
        this.alexShadow.setScale(shadowScale, shadowScale * 0.9);
        this.alexShadow.setAlpha(0.32 * shadowScale);
      }

      // Physical gates & automatic Treasure Quest stop triggers
      if (this.autoStopCooldown > 0) this.autoStopCooldown -= dt;
      const doneList = this.world.questCompletedByIsland?.[this.island.id] ?? [];
      for (const stop of this.questStops) {
        // Block walking past a closed gate until that checkpoint is cleared
        if (stop.gateX && !doneList.includes(stop.id) && this.alex.x > stop.gateX - 24) {
          this.alex.x = stop.gateX - 24;
          this.vx = -60;
          if (this.autoStopCooldown <= 0) {
            this.autoStopCooldown = 2.4;
            this.world.onLockedGateHit?.(this.island, stop.id);
          }
        }
        // Automatically open the stop's questions when the student walks right onto it
        if (
          Math.abs(this.alex.x - stop.x) < 42 &&
          this.alex.y > this.trailGroundY - 120 &&
          this.autoStopCooldown <= 0 &&
          this.lastAutoStopId !== stop.id &&
          !doneList.includes(stop.id)
        ) {
          this.lastAutoStopId = stop.id;
          this.autoStopCooldown = 3.2;
          this.world.onCheckpointReached?.(this.island, stop.id);
        }
        if (this.lastAutoStopId === stop.id && Math.abs(this.alex.x - stop.x) > 85) {
          this.lastAutoStopId = null;
        }
      }

      // Bounce Pads!
      for (const bp of this.design.bouncePads) {
        if (Math.abs(this.alex.x - bp.x) < 32 && Math.abs(newBottom - bp.y) < 26 && this.vy >= -80) {
          this.vy = bp.power;
          this.onGround = false;
        }
      }
    }

    // Drive expressive 6-state explorer animation
    if (this.onLadder) {
      playExplorerAnim(this.alex, 'climb');
    } else if (!this.onGround) {
      playExplorerAnim(this.alex, this.vy < 0 ? 'jump' : 'fall');
    } else if (Math.abs(move) > 0) {
      playExplorerAnim(this.alex, 'walk');
    } else {
      playExplorerAnim(this.alex, 'idle');
    }

    if (this.wasd && Phaser.Input.Keyboard.JustDown(this.wasd.E)) {
      this.tryInteract();
    }

    // Water rescue onto dock
    if (this.alex.y > 610) {
      this.alex.setPosition(this.dockX + 40, 420);
      this.vy = 0;
    }

    // Critter playful knockback
    if (this.knockbackTimer <= 0) {
      for (const cr of this.critterRuntimes) {
        if (Phaser.Math.Distance.Between(this.alex.x, this.alex.y, cr.sprite.x, cr.sprite.y) < 42) {
          this.knockbackTimer = 0.45;
          this.vy = -340;
          this.vx = this.alex.x < cr.sprite.x ? -220 : 220;
          this.cameras.main.shake(90, 0.004);
          break;
        }
      }
    }

    // Collect Gold Coins (+1 Gem each!)
    for (const c of this.coinSprites) {
      if (!c.collected && Phaser.Math.Distance.Between(this.alex.x, this.alex.y, c.sprite.x, c.sprite.y) < 46) {
        c.collected = true;
        this.tweens.add({ targets: c.sprite, y: c.sprite.y - 24, alpha: 0, duration: 220, onComplete: () => c.sprite.destroy() });
        const count = this.collectibles.filter(s => s.collected).length;
        this.world.onCollectibleChange?.(count, this.collectibles.length, 1);
      }
    }

    // Collect Mission Stars
    let collectedNow = false;
    for (const item of this.collectibles) {
      if (!item.collected && Phaser.Math.Distance.Between(this.alex.x, this.alex.y, item.sprite.x, item.sprite.y) < 58) {
        item.collected = true;
        collectedNow = true;
        this.tweens.add({ targets: item.sprite, scale: 1.6, alpha: 0, duration: 260, onComplete: () => item.sprite.destroy() });
      }
    }
    if (collectedNow) {
      const count = this.collectibles.filter(c => c.collected).length;
      this.world.onCollectibleChange?.(count, this.collectibles.length, 5, `Star component collected! (${count}/${this.collectibles.length})`);
    }

    this.kito.x = Phaser.Math.Linear(this.kito.x, this.alex.x + (this.alex.flipX ? 70 : -70), 0.06);
    this.kito.y = Phaser.Math.Linear(this.kito.y, this.alex.y - 115 + Math.sin(time / 420) * 9, 0.06);
    this.kito.setFlipX(this.alex.flipX);

    let nextPrompt: InteractPrompt | null = null;
    const isSw = this.world.language === 'sw';
    if (Math.abs(this.alex.x - this.design.npcPos.x) < 125 && Math.abs(this.alex.y - this.design.npcPos.y) < 140) {
      nextPrompt = { kind: 'npc', label: isSw ? 'Anza Changamoto (!)' : 'Start Challenges (!)', island: this.island };
    } else if (!this.chestOpened && Math.abs(this.alex.x - this.design.chestPos.x) < 110 && Math.abs(this.alex.y - this.design.chestPos.y) < 120) {
      nextPrompt = { kind: 'chest', label: isSw ? 'Fungua Sanduku' : 'Open Chest' };
    } else if (Math.abs(this.alex.x - this.dockX) < 120) {
      nextPrompt = { kind: 'boat', label: isSw ? 'Panda Mashua' : 'Board Sailboat' };
    }
    const promptKey = nextPrompt ? `${nextPrompt.kind}:${nextPrompt.label}` : 'none';
    if (promptKey !== this.lastPromptKey) {
      this.lastPromptKey = promptKey;
      this.world.onNearInteractable?.(nextPrompt);
    }
  }
}

export class MissionScene extends Phaser.Scene {
  private dataForMission!: MissionSceneData;
  constructor() { super('MissionScene'); }
  init(data: MissionSceneData) { this.dataForMission = data; }
  create() {
    const { width, height } = this.scale;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x174d70, 0x287e91, 0x0a3556, 0x0c526b, 1).fillRect(0, 0, width, height);
    for (let i = 0; i < 8; i++) {
      const bubble = this.add.circle(40 + i * 145, height - 18, 7 + (i % 3) * 5, 0xa7f4ed, .16);
      this.tweens.add({ targets: bubble, y: bubble.y - 80 - (i % 3) * 25, alpha: 0, duration: 2800 + i * 220, repeat: -1, delay: i * 250 });
    }
    this.add.image(width * .5, height * .76, 'island-style-0').setScale(0.75).setAlpha(.85);
    const mascot = this.add.text(width * .5, height * .45, this.dataForMission.emoji || '🧭', { fontSize: '58px' }).setOrigin(.5);
    this.tweens.add({ targets: mascot, y: mascot.y - 9, angle: { from: -4, to: 4 }, duration: 1700, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    this.add.text(width * .5, 18, this.dataForMission.title.toUpperCase(), { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#f9ffff', letterSpacing: 1.5 }).setOrigin(.5, 0);
    this.add.text(width * .5, height - 22, `${this.dataForMission.subject} • MISSION ZONE`, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '10px', color: '#c8f5f1', letterSpacing: 2 }).setOrigin(.5);
    this.game.events.on('kito:assist', this.flyKito, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off('kito:assist', this.flyKito, this));
  }

  private flyKito() {
    const { width, height } = this.scale;
    const owl = this.add.image(-45, height * .25, 'kito-sprite').setScale(0.65).setDepth(20);
    const bubble = this.add.text(width * .68, height * .12, 'Kito is here to help!', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#174a64', backgroundColor: '#fff5ce', padding: { x: 12, y: 9 }, stroke: '#ffffff', strokeThickness: 2 }).setDepth(21).setAlpha(0);
    this.tweens.add({
      targets: owl, x: width * .54, y: height * .2, duration: 750, ease: 'Cubic.easeOut',
      onComplete: () => {
        bubble.setAlpha(1);
        this.tweens.add({ targets: owl, y: owl.y - 8, duration: 480, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' });
        this.time.delayedCall(2100, () => {
          this.tweens.add({ targets: [owl, bubble], alpha: 0, x: width + 60, duration: 600, onComplete: () => { owl.destroy(); bubble.destroy(); } });
        });
      }
    });
  }
}
