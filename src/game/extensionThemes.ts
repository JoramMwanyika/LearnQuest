import type { QuestCheckpointId, SubjectId } from '../types';

export type ExtensionSceneryKind =
  | 'palm'
  | 'baobab'
  | 'crystal'
  | 'pine'
  | 'pillar'
  | 'bamboo'
  | 'lantern-post'
  | 'cactus'
  | 'windmill'
  | 'coral';

export type ExtensionPathStyle =
  | 'stepping-stones'
  | 'boardwalk'
  | 'mosaic'
  | 'sandstone'
  | 'crystal-bridge'
  | 'bamboo-deck';

export interface IslandExtensionTheme {
  id: string;
  turfColor: number;
  turfHighlight: number;
  cliffColor: number;
  pathColor: number;
  pathStyle: ExtensionPathStyle;
  scenery: ExtensionSceneryKind;
  moteColor: number;
  gateColor: number;
  gateTrim: number;
  horizonTint: number;
  accentProps: string[];
  stopColors: Record<QuestCheckpointId, number>;
  stopEmojis: Record<QuestCheckpointId, string>;
}

const SUBJECT_THEMES: Record<SubjectId, IslandExtensionTheme> = {
  science: {
    id: 'science-harbour',
    turfColor: 0x2fa84f,
    turfHighlight: 0x56d672,
    cliffColor: 0x7c5a3d,
    pathColor: 0xe6d4ae,
    pathStyle: 'boardwalk',
    scenery: 'windmill',
    moteColor: 0xfef08a,
    gateColor: 0x7c2d12,
    gateTrim: 0xfcd34d,
    horizonTint: 0x0ea5e9,
    accentProps: ['⚡', '🔬', '💡', '🔋'],
    stopColors: { 'trail-gate': 0xf59e0b, 'puzzle-ruins': 0x0ea5e9, 'guardian-bridge': 0xef4444, 'final-crate': 0xa855f7 },
    stopEmojis: { 'trail-gate': '🏮', 'puzzle-ruins': '🧩', 'guardian-bridge': '⚡', 'final-crate': '🧰' },
  },
  maths: {
    id: 'maths-citadel',
    turfColor: 0x4f46e5,
    turfHighlight: 0x818cf8,
    cliffColor: 0x3730a3,
    pathColor: 0xc7d2fe,
    pathStyle: 'mosaic',
    scenery: 'crystal',
    moteColor: 0x67e8f9,
    gateColor: 0x312e81,
    gateTrim: 0x38bdf8,
    horizonTint: 0x6366f1,
    accentProps: ['📐', '🔢', '🔷', '🧮'],
    stopColors: { 'trail-gate': 0x38bdf8, 'puzzle-ruins': 0x818cf8, 'guardian-bridge': 0xc084fc, 'final-crate': 0xfacc15 },
    stopEmojis: { 'trail-gate': '🔷', 'puzzle-ruins': '📐', 'guardian-bridge': '🧮', 'final-crate': '💎' },
  },
  english: {
    id: 'english-grove',
    turfColor: 0x16a34a,
    turfHighlight: 0x86efac,
    cliffColor: 0x5c4033,
    pathColor: 0xfde68a,
    pathStyle: 'stepping-stones',
    scenery: 'pine',
    moteColor: 0xfef9c3,
    gateColor: 0x14532d,
    gateTrim: 0xfde047,
    horizonTint: 0x22c55e,
    accentProps: ['📖', '🪶', '📜', '🦉'],
    stopColors: { 'trail-gate': 0x22c55e, 'puzzle-ruins': 0x06b6d4, 'guardian-bridge': 0xd97706, 'final-crate': 0xec4899 },
    stopEmojis: { 'trail-gate': '📖', 'puzzle-ruins': '🪶', 'guardian-bridge': '📜', 'final-crate': '👑' },
  },
  kiswahili: {
    id: 'kiswahili-coast',
    turfColor: 0xea580c,
    turfHighlight: 0xfdba74,
    cliffColor: 0x9a3412,
    pathColor: 0xfef3c7,
    pathStyle: 'sandstone',
    scenery: 'baobab',
    moteColor: 0xfde047,
    gateColor: 0x7c2d12,
    gateTrim: 0xfbbf24,
    horizonTint: 0xf97316,
    accentProps: ['🥁', '🌴', '⛵', '🎵'],
    stopColors: { 'trail-gate': 0xf97316, 'puzzle-ruins': 0xeab308, 'guardian-bridge': 0xdc2626, 'final-crate': 0x14b8a6 },
    stopEmojis: { 'trail-gate': '🥁', 'puzzle-ruins': '🌴', 'guardian-bridge': '🦁', 'final-crate': '🎁' },
  },
  social: {
    id: 'social-heritage',
    turfColor: 0x0d9488,
    turfHighlight: 0x5eead4,
    cliffColor: 0x785a3a,
    pathColor: 0xedd6b5,
    pathStyle: 'sandstone',
    scenery: 'pillar',
    moteColor: 0x99f6e4,
    gateColor: 0x134e4a,
    gateTrim: 0xfcd34d,
    horizonTint: 0x14b8a6,
    accentProps: ['🧭', '🏛️', '🌍', '⛵'],
    stopColors: { 'trail-gate': 0x14b8a6, 'puzzle-ruins': 0xd97706, 'guardian-bridge': 0x0284c7, 'final-crate': 0xf59e0b },
    stopEmojis: { 'trail-gate': '🧭', 'puzzle-ruins': '🏛️', 'guardian-bridge': '🗿', 'final-crate': '🗺️' },
  },
  agriculture: {
    id: 'agri-garden',
    turfColor: 0x65a30d,
    turfHighlight: 0xbef264,
    cliffColor: 0x713f12,
    pathColor: 0xe7d3a8,
    pathStyle: 'stepping-stones',
    scenery: 'bamboo',
    moteColor: 0xd9f99d,
    gateColor: 0x365314,
    gateTrim: 0xfde047,
    horizonTint: 0x84cc16,
    accentProps: ['🌱', '🌽', '💧', '🌻'],
    stopColors: { 'trail-gate': 0x84cc16, 'puzzle-ruins': 0x0ea5e9, 'guardian-bridge': 0xd97706, 'final-crate': 0x16a34a },
    stopEmojis: { 'trail-gate': '🌱', 'puzzle-ruins': '💧', 'guardian-bridge': '🌾', 'final-crate': '🧺' },
  },
  pretech: {
    id: 'pretech-forge',
    turfColor: 0x475569,
    turfHighlight: 0x94a3b8,
    cliffColor: 0x1e293b,
    pathColor: 0xe2e8f0,
    pathStyle: 'crystal-bridge',
    scenery: 'lantern-post',
    moteColor: 0x38bdf8,
    gateColor: 0x0f172a,
    gateTrim: 0xf59e0b,
    horizonTint: 0x0284c7,
    accentProps: ['⚙️', '🔧', '🛠️', '🔩'],
    stopColors: { 'trail-gate': 0x38bdf8, 'puzzle-ruins': 0xf59e0b, 'guardian-bridge': 0xef4444, 'final-crate': 0x22c55e },
    stopEmojis: { 'trail-gate': '🔧', 'puzzle-ruins': '⚙️', 'guardian-bridge': '🛠️', 'final-crate': '📦' },
  },
  creative: {
    id: 'creative-stage',
    turfColor: 0xc026d3,
    turfHighlight: 0xf0abfc,
    cliffColor: 0x581c87,
    pathColor: 0xfce7f3,
    pathStyle: 'mosaic',
    scenery: 'coral',
    moteColor: 0xf9a8d4,
    gateColor: 0x701a75,
    gateTrim: 0xfde047,
    horizonTint: 0xec4899,
    accentProps: ['🎨', '🎭', '🎵', '✨'],
    stopColors: { 'trail-gate': 0xec4899, 'puzzle-ruins': 0xa855f7, 'guardian-bridge': 0xf43f5e, 'final-crate': 0xfacc15 },
    stopEmojis: { 'trail-gate': '🎵', 'puzzle-ruins': '🎨', 'guardian-bridge': '🎭', 'final-crate': '🌟' },
  },
  health: {
    id: 'health-bay',
    turfColor: 0x059669,
    turfHighlight: 0x6ee7b7,
    cliffColor: 0x115e59,
    pathColor: 0xd1fae5,
    pathStyle: 'bamboo-deck',
    scenery: 'palm',
    moteColor: 0xa7f3d0,
    gateColor: 0x064e3b,
    gateTrim: 0x34d399,
    horizonTint: 0x10b981,
    accentProps: ['💚', '🏃', '🍎', '☀️'],
    stopColors: { 'trail-gate': 0x10b981, 'puzzle-ruins': 0x06b6d4, 'guardian-bridge': 0xf59e0b, 'final-crate': 0xec4899 },
    stopEmojis: { 'trail-gate': '💚', 'puzzle-ruins': '🍎', 'guardian-bridge': '🏃', 'final-crate': '🏅' },
  },
};

const SCENERY_ROTATION: ExtensionSceneryKind[] = [
  'palm',
  'baobab',
  'crystal',
  'pillar',
  'bamboo',
  'windmill',
  'coral',
  'lantern-post',
  'pine',
  'cactus',
];

const PATH_ROTATION: ExtensionPathStyle[] = [
  'boardwalk',
  'stepping-stones',
  'mosaic',
  'sandstone',
  'crystal-bridge',
  'bamboo-deck',
];

const COLOR_SHIFTS = [0x000000, 0x141812, -0x0c0e06, 0x08161a, 0x120a18, -0x101204];

/**
 * Generates a unique visual theme for EVERY island extension based on both
 * its subject and its island index (plus island ID hash so siblings never match).
 */
export function getUniqueExtensionTheme(
  subjectId: SubjectId,
  islandId: string,
  islandIndex: number
): IslandExtensionTheme {
  const base = SUBJECT_THEMES[subjectId] ?? SUBJECT_THEMES.science;
  const hash = Math.abs(
    islandId.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 0)
  );

  // Island 0 keeps the signature subject look; every subsequent island rotates scenery, path, and palette shift
  const shift = islandIndex === 0 ? 0 : COLOR_SHIFTS[(islandIndex + hash) % COLOR_SHIFTS.length];
  const scenery = islandIndex === 0 ? base.scenery : SCENERY_ROTATION[(hash + islandIndex * 3) % SCENERY_ROTATION.length];
  const pathStyle = islandIndex === 0 ? base.pathStyle : PATH_ROTATION[(hash + islandIndex * 2) % PATH_ROTATION.length];

  const nudgeColor = (col: number, delta: number) => {
    const r = Math.min(255, Math.max(0, ((col >> 16) & 255) + ((delta >> 16) & 31) - 12));
    const g = Math.min(255, Math.max(0, ((col >> 8) & 255) + ((delta >> 8) & 31) - 12));
    const b = Math.min(255, Math.max(0, (col & 255) + (delta & 31) - 12));
    return (r << 16) | (g << 8) | b;
  };

  return {
    ...base,
    id: `${base.id}-${islandId}`,
    turfColor: islandIndex === 0 ? base.turfColor : nudgeColor(base.turfColor, shift),
    cliffColor: islandIndex === 0 ? base.cliffColor : nudgeColor(base.cliffColor, shift),
    scenery,
    pathStyle,
  };
}
