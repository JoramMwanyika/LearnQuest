import type { DifficultyTier, EnemyClassId, EnemyDef, SubjectId } from '../../types';

interface SubjectEnemyTheme {
  goblin: string;
  guardian: string;
  beast: string;
  minion: string;
  accent: number;
}

const SUBJECT_ENEMY_THEMES: Record<SubjectId, SubjectEnemyTheme> = {
  science: {
    goblin: 'Circuit Goblin',
    guardian: 'Energy Guardian',
    beast: 'Voltage Beast',
    minion: 'Lab Sentinels',
    accent: 0x38bdf8,
  },
  maths: {
    goblin: 'Fraction Gremlin',
    guardian: 'Ratio Guardian',
    beast: 'Knowledge Beast',
    minion: 'Dungeon Minion',
    accent: 0xa855f7,
  },
  english: {
    goblin: 'Misprint Imp',
    guardian: 'Grammar Guardian',
    beast: 'Riddle Beast',
    minion: 'Vault Scribe',
    accent: 0x22c55e,
  },
  kiswahili: {
    goblin: 'Kivuli cha Maneno',
    guardian: 'Mlinzi wa Sarufi',
    beast: 'Mnyama wa Ngano',
    minion: 'Askari wa Pwani',
    accent: 0xf97316,
  },
  social: {
    goblin: 'Compass Imp',
    guardian: 'Harbour Sentinel',
    beast: 'Monsoon Beast',
    minion: 'Gate Warden',
    accent: 0x06b6d4,
  },
  agriculture: {
    goblin: 'Weeviling Imp',
    guardian: 'Terrace Guardian',
    beast: 'Drought Beast',
    minion: 'Granary Minion',
    accent: 0x65a30d,
  },
  pretech: {
    goblin: 'Rusted Gremlin',
    guardian: 'Gear Guardian',
    beast: 'Torque Beast',
    minion: 'Foundry Minion',
    accent: 0xea580c,
  },
  creative: {
    goblin: 'Static Sprite',
    guardian: 'Chroma Guardian',
    beast: 'Discord Beast',
    minion: 'Stage Sentinel',
    accent: 0xec4899,
  },
  health: {
    goblin: 'Sluggish Germ',
    guardian: 'Immunity Guardian',
    beast: 'Fatigue Beast',
    minion: 'Shadow Minion',
    accent: 0x10b981,
  },
};

export function createEnemyForIsland(
  subjectId: SubjectId,
  islandId: string,
  islandIndex: number,
  classId: EnemyClassId
): EnemyDef {
  const theme = SUBJECT_ENEMY_THEMES[subjectId] ?? SUBJECT_ENEMY_THEMES.science;
  const tierScale = 1 + islandIndex * 0.16;

  if (classId === 'circuit-goblin') {
    return {
      id: `${subjectId}-${islandId}-goblin`,
      classId,
      name: theme.goblin,
      title: 'Scout Skirmisher',
      subjectId,
      islandId,
      maxHp: Math.round(72 * tierScale),
      attack: Math.round(14 * tierScale),
      preferredDifficulties: [1, 2],
      attackCooldownMs: 2200,
      patrolSpeed: 72,
      chaseSpeed: 118,
      detectRadius: 210,
      rewardXp: 25 + islandIndex * 5,
      rewardGems: 8,
      spriteKey: 'enemy-goblin',
      accentColor: theme.accent,
    };
  }

  if (classId === 'energy-guardian') {
    return {
      id: `${subjectId}-${islandId}-guardian`,
      classId,
      name: theme.guardian,
      title: 'Shielded Defender',
      subjectId,
      islandId,
      maxHp: Math.round(88 * tierScale),
      attack: Math.round(17 * tierScale),
      hasShield: true,
      shieldHp: Math.round(45 * tierScale),
      preferredDifficulties: [3, 2, 3],
      attackCooldownMs: 2500,
      patrolSpeed: 58,
      chaseSpeed: 98,
      detectRadius: 220,
      rewardXp: 35 + islandIndex * 6,
      rewardGems: 12,
      spriteKey: 'enemy-guardian',
      accentColor: theme.accent,
    };
  }

  if (classId === 'knowledge-beast') {
    return {
      id: `${subjectId}-${islandId}-beast`,
      classId,
      name: theme.beast,
      title: 'Multi-Phase Challenger',
      subjectId,
      islandId,
      maxHp: Math.round(108 * tierScale),
      attack: Math.round(20 * tierScale),
      preferredDifficulties: [2, 3, 4],
      attackCooldownMs: 2100,
      patrolSpeed: 82,
      chaseSpeed: 130,
      detectRadius: 240,
      rewardXp: 42 + islandIndex * 8,
      rewardGems: 15,
      spriteKey: 'enemy-beast',
      accentColor: theme.accent,
    };
  }

  return {
    id: `${subjectId}-${islandId}-minion`,
    classId: 'dungeon-minion',
    name: theme.minion,
    title: 'Boss Gate Keeper',
    subjectId,
    islandId,
    maxHp: Math.round(98 * tierScale),
    attack: Math.round(19 * tierScale),
    hasShield: true,
    shieldHp: Math.round(35 * tierScale),
    preferredDifficulties: [3, 4],
    attackCooldownMs: 2000,
    patrolSpeed: 64,
    chaseSpeed: 112,
    detectRadius: 230,
    rewardXp: 40 + islandIndex * 8,
    rewardGems: 14,
    spriteKey: 'enemy-minion',
    accentColor: theme.accent,
  };
}

export function getEnemyRosterForIsland(
  subjectId: SubjectId,
  islandId: string,
  islandIndex: number
): EnemyDef[] {
  return [
    createEnemyForIsland(subjectId, islandId, islandIndex, 'circuit-goblin'),
    createEnemyForIsland(subjectId, islandId, islandIndex, 'energy-guardian'),
    createEnemyForIsland(subjectId, islandId, islandIndex, islandIndex >= 2 ? 'knowledge-beast' : 'dungeon-minion'),
  ];
}

export class EnemyCombat {
  readonly def: EnemyDef;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  turnCount = 0;

  constructor(def: EnemyDef) {
    this.def = def;
    this.maxHp = def.maxHp;
    this.hp = def.maxHp;
    this.maxShieldHp = def.shieldHp ?? 0;
    this.shieldHp = def.shieldHp ?? 0;
  }

  applyDamage(hpDamage: number, shieldDamage: number): { shieldBroken: boolean; defeated: boolean } {
    const hadShield = this.shieldHp > 0;
    this.shieldHp = Math.max(0, this.shieldHp - shieldDamage);
    this.hp = Math.max(0, this.hp - hpDamage);
    return {
      shieldBroken: hadShield && this.shieldHp === 0,
      defeated: this.hp <= 0,
    };
  }

  nextQuestionDifficulty(): DifficultyTier {
    const seq = this.def.preferredDifficulties;
    return seq[this.turnCount % seq.length] ?? 1;
  }
}
