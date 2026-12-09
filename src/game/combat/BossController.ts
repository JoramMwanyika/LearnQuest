import type { BossDef, BossPhaseDef, DifficultyTier, SubjectId } from '../../types';

const SUBJECT_BOSS_NAMES: Record<SubjectId, { name: string; title: string; accent: number; weaponDropId: string; shieldUpgradeId: string; relicDropId: string }> = {
  science: {
    name: 'Circuit Master',
    title: 'Dungeon Master of Voltage',
    accent: 0x0ea5e9,
    weaponDropId: 'spark-sword',
    shieldUpgradeId: 'energy-shield',
    relicDropId: 'circuit-relic',
  },
  maths: {
    name: 'Ratio Colossus',
    title: 'Dungeon Master of Equations',
    accent: 0x9333ea,
    weaponDropId: 'crystal-staff',
    shieldUpgradeId: 'geometry-shield',
    relicDropId: 'equation-relic',
  },
  english: {
    name: 'Syntax Sphinx',
    title: 'Dungeon Master of Stories',
    accent: 0x16a34a,
    weaponDropId: 'wisdom-bow',
    shieldUpgradeId: 'language-shield',
    relicDropId: 'grammar-relic',
  },
  kiswahili: {
    name: 'Sultani wa Sarufi',
    title: 'Bingwa wa Ushairi na Lugha',
    accent: 0xea580c,
    weaponDropId: 'wisdom-bow',
    shieldUpgradeId: 'language-shield',
    relicDropId: 'ushairi-relic',
  },
  social: {
    name: 'Compass Titan',
    title: 'Dungeon Master of Horizons',
    accent: 0x0891b2,
    weaponDropId: 'spark-sword',
    shieldUpgradeId: 'energy-shield',
    relicDropId: 'compass-relic',
  },
  agriculture: {
    name: 'Harvest Golem',
    title: 'Dungeon Master of the Terraces',
    accent: 0x65a30d,
    weaponDropId: 'wooden-sword',
    shieldUpgradeId: 'wisdom-shield',
    relicDropId: 'harvest-relic',
  },
  pretech: {
    name: 'Forge Automaton',
    title: 'Dungeon Master of Mechanisms',
    accent: 0xd97706,
    weaponDropId: 'forge-hammer',
    shieldUpgradeId: 'geometry-shield',
    relicDropId: 'blueprint-relic',
  },
  creative: {
    name: 'Muse Phantom',
    title: 'Dungeon Master of Chroma',
    accent: 0xdb2777,
    weaponDropId: 'wisdom-bow',
    shieldUpgradeId: 'language-shield',
    relicDropId: 'muse-relic',
  },
  health: {
    name: 'Vitality Warden',
    title: 'Dungeon Master of Balance',
    accent: 0x059669,
    weaponDropId: 'spark-sword',
    shieldUpgradeId: 'energy-shield',
    relicDropId: 'vitality-relic',
  },
};

export function createBossForIsland(
  subjectId: SubjectId,
  islandId: string,
  islandName: string,
  islandIndex: number
): BossDef {
  const cfg = SUBJECT_BOSS_NAMES[subjectId] ?? SUBJECT_BOSS_NAMES.science;
  const scale = 1 + islandIndex * 0.18;
  const maxHp = Math.round(180 * scale);

  const phases: BossPhaseDef[] = [
    {
      phase: 1,
      title: `Phase 1: Weaken ${cfg.name}`,
      mechanic: 'weaken',
      hpThresholdPct: 100,
      requiredDifficulty: 1,
      shieldAmount: 0,
      telegraphText: `Identify core ${islandName} concepts to expose ${cfg.name}'s weak spot!`,
      kitoWarning: `Watch out, Alex! ${cfg.name} is powering up. Answer accurately to strike first!`,
    },
    {
      phase: 2,
      title: `Phase 2: Break the Boss Barrier`,
      mechanic: 'shield-break',
      hpThresholdPct: 72,
      requiredDifficulty: 2,
      shieldAmount: Math.round(55 * scale),
      telegraphText: `${cfg.name} raises an Arcane Shield! Explain the concept to disable it!`,
      kitoWarning: `Boss barrier active! Understanding the rule weakens the shield fast!`,
    },
    {
      phase: 3,
      title: `Phase 3: Charge Mastery Burst`,
      mechanic: 'charge-burst',
      hpThresholdPct: 42,
      requiredDifficulty: 3,
      shieldAmount: 0,
      telegraphText: `Solve an Application challenge to charge your weapon's finishing strike!`,
      kitoWarning: `${cfg.name} is preparing a heavy shockwave — stay sharp or raise Wisdom Shield!`,
    },
    {
      phase: 4,
      title: `Final Phase: Mastery Finisher!`,
      mechanic: 'finisher',
      hpThresholdPct: 20,
      requiredDifficulty: 4,
      shieldAmount: 0,
      telegraphText: `Complete the Mastery Challenge to unleash your heroic finishing move!`,
      kitoWarning: `Now! Answer this Mastery challenge to defeat ${cfg.name} once and for all!`,
    },
  ];

  return {
    id: `boss-${subjectId}-${islandId}`,
    name: islandIndex === 0 ? cfg.name : `${cfg.name} Mk.${islandIndex + 1}`,
    title: `${cfg.title} · ${islandName}`,
    subjectId,
    islandId,
    maxHp,
    attack: Math.round(22 * scale),
    rewardXp: 85 + islandIndex * 15,
    rewardGems: 35 + islandIndex * 5,
    rewardStars: 3,
    weaponDropId: cfg.weaponDropId,
    shieldUpgradeId: cfg.shieldUpgradeId,
    relicDropId: cfg.relicDropId,
    phases,
    accentColor: cfg.accent,
  };
}

export class BossController {
  readonly def: BossDef;
  hp: number;
  maxHp: number;
  shieldHp = 0;
  maxShieldHp = 0;
  currentPhaseIndex = 0;
  finisherReady = false;

  constructor(def: BossDef) {
    this.def = def;
    this.hp = def.maxHp;
    this.maxHp = def.maxHp;
    const p1 = def.phases[0];
    this.shieldHp = p1.shieldAmount;
    this.maxShieldHp = p1.shieldAmount;
  }

  get currentPhase(): BossPhaseDef {
    return this.def.phases[this.currentPhaseIndex] ?? this.def.phases[0];
  }

  getDifficultyForCurrentPhase(): DifficultyTier {
    return this.currentPhase.requiredDifficulty;
  }

  applyDamage(hpDamage: number, shieldDamage: number, isFinisher = false): {
    shieldBroken: boolean;
    phaseChanged: boolean;
    newPhase?: BossPhaseDef;
    defeated: boolean;
  } {
    const hadShield = this.shieldHp > 0;
    this.shieldHp = Math.max(0, this.shieldHp - shieldDamage);
    const shieldBroken = hadShield && this.shieldHp === 0;

    if (isFinisher) {
      this.hp = 0;
      return { shieldBroken, phaseChanged: false, defeated: true };
    }

    this.hp = Math.max(0, this.hp - hpDamage);

    // Ensure Phase 4 finisher triggers cleanly when boss drops low
    const pct = (this.hp / this.maxHp) * 100;
    let phaseChanged = false;
    let newPhase: BossPhaseDef | undefined;

    while (
      this.currentPhaseIndex + 1 < this.def.phases.length &&
      pct <= this.def.phases[this.currentPhaseIndex + 1].hpThresholdPct
    ) {
      this.currentPhaseIndex += 1;
      phaseChanged = true;
      newPhase = this.def.phases[this.currentPhaseIndex];
      if (newPhase.shieldAmount > 0) {
        this.shieldHp = newPhase.shieldAmount;
        this.maxShieldHp = newPhase.shieldAmount;
      }
      if (newPhase.mechanic === 'finisher') {
        this.finisherReady = true;
        // Keep at least 12 HP so the final curriculum finisher lands dramatically
        if (this.hp === 0) this.hp = 12;
      }
    }

    return {
      shieldBroken,
      phaseChanged,
      newPhase,
      defeated: this.hp <= 0,
    };
  }
}
