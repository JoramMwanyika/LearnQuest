import type {
  CurriculumQuestion,
  Island,
  IslandQuestProgress,
  Language,
  QuestCheckpointId,
  SubjectId,
} from '../types';

export interface QuestCheckpointDef {
  id: QuestCheckpointId;
  order: number;
  emoji: string;
  titleEn: string;
  titleSw: string;
  tagEn: string;
  tagSw: string;
  questionCount: number;
}

export const QUEST_CHECKPOINTS: QuestCheckpointDef[] = [
  {
    id: 'trail-gate',
    order: 0,
    emoji: '🏮',
    titleEn: 'Trail Gate',
    titleSw: 'Lango la Njia',
    tagEn: 'Light 3 lanterns',
    tagSw: 'Taa 3',
    questionCount: 3,
  },
  {
    id: 'puzzle-ruins',
    order: 1,
    emoji: '🧩',
    titleEn: 'Puzzle Ruins',
    titleSw: 'Magofu ya Fumbo',
    tagEn: '3 interactive puzzles',
    tagSw: 'Mafumbo 3',
    questionCount: 3,
  },
  {
    id: 'guardian-bridge',
    order: 2,
    emoji: '🛡️',
    titleEn: 'Guardian Bridge',
    titleSw: 'Daraja la Mlinzi',
    tagEn: 'Defeat the guardian',
    tagSw: 'Mshinde mlinzi',
    questionCount: 3,
  },
  {
    id: 'final-crate',
    order: 3,
    emoji: '🧰',
    titleEn: 'Treasure Crate',
    titleSw: 'Sanduku la Hazina',
    tagEn: '4/5 opens it',
    tagSw: '4/5 kufungua',
    questionCount: 5,
  },
];

export const CHECKPOINT_ORDER: QuestCheckpointId[] = [
  'trail-gate',
  'puzzle-ruins',
  'guardian-bridge',
  'final-crate',
];

const MATHS_ISLAND_IDS = new Set([
  'number-dock',
  'fraction-falls',
  'shape-shore',
  'data-dunes',
  'ratio-reef',
  'algebra-atoll',
]);

/**
 * Returns checkpoint definitions adjusted for Grade 7 Mathematics islands (3/3/3/5)
 * while leaving all other subjects unchanged (4/4/5/5).
 */
export function getQuestCheckpointsForIsland(islandId: string): QuestCheckpointDef[] {
  if (!MATHS_ISLAND_IDS.has(islandId)) return QUEST_CHECKPOINTS;
  return QUEST_CHECKPOINTS.map(cp => {
    if (cp.id === 'trail-gate') {
      return {
        ...cp,
        tagEn: 'Light 3 lanterns',
        tagSw: 'Taa 3',
        questionCount: 3,
      };
    }
    if (cp.id === 'puzzle-ruins') {
      return { ...cp, questionCount: 3 };
    }
    if (cp.id === 'guardian-bridge') {
      return { ...cp, questionCount: 3 };
    }
    return { ...cp, questionCount: 5 };
  });
}

export function createInitialQuestProgress(
  subjectId: SubjectId,
  islandId: string
): IslandQuestProgress {
  return {
    islandId,
    subjectId,
    completedCheckpoints: [],
    currentCheckpoint: 'trail-gate',
    checkpointStep: 0,
    checkpointCorrect: 0,
    guardianShieldBroken: false,
    guardianCombo: 0,
    crateMissedTopics: [],
    requeuedTopics: [],
    questAttemptId: `att-${subjectId}-${islandId}-1`,
    crateTransactionId: `crate-${subjectId}-${islandId}`,
    crateOpened: false,
    effortPoints: 0,
    retriesCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function getNextCheckpoint(current: QuestCheckpointId): QuestCheckpointId | null {
  const idx = CHECKPOINT_ORDER.indexOf(current);
  if (idx < 0 || idx >= CHECKPOINT_ORDER.length - 1) return null;
  return CHECKPOINT_ORDER[idx + 1];
}

export function isCheckpointUnlocked(
  progress: IslandQuestProgress,
  checkpointId: QuestCheckpointId
): boolean {
  const idx = CHECKPOINT_ORDER.indexOf(checkpointId);
  if (idx <= 0) return true;
  const prevId = CHECKPOINT_ORDER[idx - 1];
  return (
    progress.completedCheckpoints.includes(prevId) ||
    progress.completedCheckpoints.includes(checkpointId) ||
    progress.crateOpened
  );
}

export interface GuardianInfo {
  name: string;
  emoji: string;
  maxHp: number;
}

const GUARDIAN_BY_SUBJECT: Record<SubjectId, { emoji: string; titles: string[] }> = {
  science: { emoji: '⚡', titles: ['Circuit Warden', 'Lab Sentinel', 'Spark Keeper'] },
  maths: { emoji: '🔢', titles: ['Abacus Golem', 'Number Knight', 'Ratio Sentinel'] },
  english: { emoji: '📜', titles: ['Quill Guardian', 'Story Keeper', 'Word Warden'] },
  kiswahili: { emoji: '🥁', titles: ['Mlinzi wa Maneno', 'Ngoma Mlinzi', 'Hekima Mlinzi'] },
  social: { emoji: '🧭', titles: ['Compass Warden', 'Heritage Keeper', 'Map Sentinel'] },
  agriculture: { emoji: '🌱', titles: ['Harvest Warden', 'Soil Keeper', 'Seed Sentinel'] },
  pretech: { emoji: '⚙️', titles: ['Gear Golem', 'Blueprint Keeper', 'Forge Warden'] },
  creative: { emoji: '🎨', titles: ['Echo Keeper', 'Rhythm Warden', 'Brush Sentinel'] },
  health: { emoji: '💚', titles: ['Vitality Keeper', 'Balance Warden', 'Pulse Sentinel'] },
};

export function getGuardianForIsland(subjectId: SubjectId, island: Island, hp: number): GuardianInfo {
  const meta = GUARDIAN_BY_SUBJECT[subjectId] ?? GUARDIAN_BY_SUBJECT.science;
  const idx = Math.abs(
    island.id.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  ) % meta.titles.length;
  return {
    name: meta.titles[idx],
    emoji: meta.emoji,
    maxHp: Math.max(1, hp),
  };
}

export interface CrateLoot {
  xp: number;
  gems: number;
  badgeName: string;
  badgeEmoji: string;
  collectibleLabel: string;
}

const SUBJECT_BADGE_EMOJI: Record<SubjectId, string> = {
  science: '🔬',
  maths: '📐',
  english: '📖',
  kiswahili: '🥁',
  social: '🌍',
  agriculture: '🌾',
  pretech: '🛠️',
  creative: '🎭',
  health: '🏅',
};

export function getCrateLootForIsland(
  subjectId: SubjectId,
  island: Island,
  grade: number,
  effortPoints = 0
): CrateLoot {
  const baseXp = 60 + (grade - 7) * 10;
  const effortBonusXp = Math.min(25, Math.floor(effortPoints / 2) * 5);
  const baseGems = 20;
  const effortBonusGems = Math.min(15, Math.floor(effortPoints / 3) * 5);
  return {
    xp: baseXp + effortBonusXp,
    gems: baseGems + effortBonusGems,
    badgeName: `${island.name} Key`,
    badgeEmoji: SUBJECT_BADGE_EMOJI[subjectId] ?? '🏆',
    collectibleLabel: `${island.emoji} ${island.name} Relic`,
  };
}

export function getCheckpointLabel(cp: QuestCheckpointDef, language: Language): string {
  return language === 'sw' ? cp.titleSw : cp.titleEn;
}

export function getCheckpointTag(cp: QuestCheckpointDef, language: Language): string {
  return language === 'sw' ? cp.tagSw : cp.tagEn;
}

/**
 * Splits or pads a question pool into a balanced set for a given checkpoint so
 * Trail Gate gets easier warm-ups, Puzzle Ruins gets a thinking/application prompt,
 * Guardian Bridge powers attacks, and Final Crate tests a mix.
 */
export function getQuestionsForCheckpoint(
  pool: CurriculumQuestion[],
  checkpointId: QuestCheckpointId
): CurriculumQuestion[] {
  if (pool.length === 0) return [];
  const def = QUEST_CHECKPOINTS.find(c => c.id === checkpointId) ?? QUEST_CHECKPOINTS[0];
  const needed = def.questionCount;

  const sortedByDiff = [...pool].sort((a, b) => a.difficulty - b.difficulty);
  let ordered: CurriculumQuestion[];

  if (checkpointId === 'trail-gate') {
    ordered = sortedByDiff;
  } else if (checkpointId === 'puzzle-ruins') {
    ordered = [...pool].sort((a, b) => {
      const score = (q: CurriculumQuestion) => (q.difficulty === 3 ? 0 : q.difficulty === 2 ? 1 : 2);
      return score(a) - score(b);
    });
  } else if (checkpointId === 'guardian-bridge') {
    ordered = [...pool].sort((a, b) => b.difficulty - a.difficulty);
  } else {
    // final-crate: mixed across difficulties (easiest + hardest first)
    const first = sortedByDiff[0];
    const last = sortedByDiff[sortedByDiff.length - 1];
    const rest = sortedByDiff.filter(q => q !== first && q !== last);
    ordered = [first, last, ...rest].filter(Boolean);
  }

  const out: CurriculumQuestion[] = [];
  for (let i = 0; i < needed; i += 1) {
    out.push(ordered[i % ordered.length]);
  }
  return out;
}

export interface OrderingPuzzle {
  promptEn: string;
  promptSw: string;
  steps: string[]; // in correct order
}

const SUBJECT_ORDER_PUZZLES: Partial<Record<SubjectId, OrderingPuzzle>> = {
  science: {
    promptEn: 'Put the steps to investigate a question in order:',
    promptSw: 'Panga hatua za uchunguzi wa kisayansi kwa mpangilio sahihi:',
    steps: [
      'Ask a question & predict',
      'Run a fair test',
      'Record observations',
      'Explain your conclusion',
    ],
  },
  maths: {
    promptEn: 'Order the steps to solve a two-step problem:',
    promptSw: 'Panga hatua za kutatua fumbo la hesabu:',
    steps: [
      'Read what is asked',
      'Identify known numbers',
      'Compute step by step',
      'Check if the answer makes sense',
    ],
  },
  english: {
    promptEn: 'Put the steps for writing a strong paragraph in order:',
    promptSw: 'Panga hatua za kuandika aya nzuri:',
    steps: [
      'Write a clear topic sentence',
      'Add supporting evidence',
      'Explain why it matters',
      'Review and polish',
    ],
  },
  kiswahili: {
    promptEn: 'Order the steps to read a passage carefully:',
    promptSw: 'Panga hatua za kusoma ufahamu kwa umakini:',
    steps: [
      'Soma kichwa cha habari',
      'Soma kifungu chote',
      'Tambua wazo kuu',
      'Jibu maswali kwa ushahidi',
    ],
  },
  social: {
    promptEn: 'Order the steps to make a fair community decision:',
    promptSw: 'Panga hatua za kufanya uamuzi wa haki katika jamii:',
    steps: [
      'Listen to everyone’s view',
      'Gather reliable facts',
      'Compare options fairly',
      'Agree on a shared plan',
    ],
  },
};

export function getOrderingPuzzleForIsland(
  subjectId: SubjectId,
  island: Island
): OrderingPuzzle {
  const base = SUBJECT_ORDER_PUZZLES[subjectId];
  if (base) return base;
  return {
    promptEn: `Put your learning steps for “${island.lessonTitle}” in order:`,
    promptSw: `Panga hatua za kujifunza “${island.lessonTitle}”:`,
    steps: [
      'Spot the main idea',
      'Connect it to a clue',
      'Try an example',
      'Check your understanding',
    ],
  };
}
