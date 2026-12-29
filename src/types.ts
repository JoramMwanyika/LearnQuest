export type Language = 'en' | 'sw';

export interface LocalUserProfile {
  id: 'current';
  displayName: string;
  email?: string;
  cloudLinked?: boolean;
  grade: number;
  preferredLanguage: Language;
  avatar: string;
  schoolOrTown?: string;
  createdAt: string;
  updatedAt: string;
}

export type SubjectId =
  | 'science'
  | 'maths'
  | 'english'
  | 'kiswahili'
  | 'social'
  | 'agriculture'
  | 'pretech'
  | 'creative'
  | 'health';

export interface Island {
  id: string;
  name: string;
  subtitle: string;
  emoji: string;
  x: number;
  y: number;
  requiredXp: number;
  xpReward?: number;
  lessonTitle: string;
  lessonIntro: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export type DifficultyTier = 1 | 2 | 3 | 4;
export type DifficultyName = 'Recall' | 'Understanding' | 'Application' | 'Mastery';
export type LearningMode = 'study' | 'practice' | 'combat' | 'boss' | 'revision';

export type QuestCheckpointId = 'trail-gate' | 'puzzle-ruins' | 'guardian-bridge' | 'final-crate';

export interface IslandQuestProgress {
  islandId: string;
  subjectId: SubjectId;
  completedCheckpoints: QuestCheckpointId[];
  currentCheckpoint: QuestCheckpointId;
  /** Resume index inside the active checkpoint (saved after every answer) */
  checkpointStep?: number;
  /** Count of correct answers achieved inside the active checkpoint */
  checkpointCorrect?: number;
  /** Whether the Guardian Bridge halfway shield has already been broken */
  guardianShieldBroken?: boolean;
  /** Active combo streak during Guardian Bridge */
  guardianCombo?: number;
  /** Topics missed on Treasure Crate so the learner sees what to revise */
  crateMissedTopics?: string[];
  /** Topics to reinforce after 2 wrong attempts */
  requeuedTopics?: string[];
  /** Active attempt ID for once-only adaptive recording (same on reload, new on retry) */
  questAttemptId?: string;
  /** Persistent list of question IDs already seen in this island quest (survives reload & retries) */
  seenQuestionIds?: string[];
  /** Locked set of 5 crate retry question IDs so Retry does not shift on tap or reload */
  lockedRetryIds?: string[];
  /** Locked question IDs per active checkpoint so mid-checkpoint reloads always show the exact same question */
  lockedCheckpointIds?: Partial<Record<QuestCheckpointId, string[]>>;
  /** Idempotent transaction key for one-time crate reward grant */
  crateTransactionId?: string;
  crateOpened: boolean;
  effortPoints: number;
  retriesCount: number;
  rewardClaimedAt?: string;
  rewardBadge?: string;
  updatedAt: string;
}

export interface LearningObjective {
  objectiveId: string;
  subjectId: SubjectId;
  islandId: string;
  grade: number;
  topic: string;
  strand: string;
  statement: string;
  keywords: string[];
}

export interface CurriculumQuestion {
  questionId: string;
  grade: number;
  subject: SubjectId;
  islandId: string;
  topic: string;
  learningObjective: string;
  objectiveId: string;
  difficulty: DifficultyTier;
  difficultyLabel: DifficultyName;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  explanationSw?: string;
  hint: string;
  hintSw?: string;
  misconceptionTag: string;
  masteryClassification: 'foundational' | 'conceptual' | 'applied' | 'synthesis';
}

export type WeaponKind = 'sword' | 'staff' | 'bow' | 'hammer';

export interface WeaponDef {
  id: string;
  name: string;
  subjectId: SubjectId | 'universal';
  tier: 1 | 2 | 3;
  kind: WeaponKind;
  baseDamage: number;
  critBonus: number;
  energyCost: number;
  specialName: string;
  specialMultiplier: number;
  unlockCostGems: number;
  upgradeCostGems: number;
  requiredLevel: number;
  requiredIslandId?: string;
  colorHex: string;
  accentHex: string;
  description: string;
}

export interface ShieldDef {
  id: string;
  name: string;
  subjectId: SubjectId | 'universal';
  reductionPct: number;
  hitsAbsorbed: number;
  upgradeCostGems: number;
  description: string;
}

export interface RelicDef {
  id: string;
  name: string;
  subjectId: SubjectId;
  islandId: string;
  bonusAttack: number;
  bonusDefense: number;
  description: string;
}

export interface PlayerInventoryState {
  gems: number;
  stars: number;
  ownedWeaponIds: string[];
  equippedWeaponId: string;
  weaponLevels: Record<string, number>;
  shieldLevel: number;
  equippedShieldId: string;
  ownedRelicIds: string[];
  earnedBadges: string[];
  achievements: string[];
}

export interface PlayerCombatStats {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  xp: number;
  level: number;
  attackPower: number;
  defense: number;
  equippedWeaponId: string;
  weaponLevel: number;
  comboCount: number;
  maxCombo: number;
  specialCharge: number; // 0..100
  masteryScore: number; // 0..100 (separate from game level)
  shieldHitsRemaining: number;
  shieldReductionPct: number;
}

export type EnemyClassId = 'circuit-goblin' | 'energy-guardian' | 'knowledge-beast' | 'dungeon-minion';

export interface EnemyDef {
  id: string;
  classId: EnemyClassId;
  name: string;
  title: string;
  subjectId: SubjectId;
  islandId: string;
  maxHp: number;
  attack: number;
  hasShield?: boolean;
  shieldHp?: number;
  preferredDifficulties: DifficultyTier[];
  attackCooldownMs: number;
  patrolSpeed: number;
  chaseSpeed: number;
  detectRadius: number;
  rewardXp: number;
  rewardGems: number;
  spriteKey: string;
  accentColor: number;
}

export interface BossPhaseDef {
  phase: 1 | 2 | 3 | 4;
  title: string;
  mechanic: 'weaken' | 'shield-break' | 'charge-burst' | 'finisher';
  hpThresholdPct: number; // phase triggers below or at this threshold
  requiredDifficulty: DifficultyTier;
  shieldAmount: number;
  telegraphText: string;
  kitoWarning: string;
}

export interface BossDef {
  id: string;
  name: string;
  title: string;
  subjectId: SubjectId;
  islandId: string;
  maxHp: number;
  attack: number;
  rewardXp: number;
  rewardGems: number;
  rewardStars: number;
  weaponDropId?: string;
  relicDropId?: string;
  shieldUpgradeId?: string;
  phases: BossPhaseDef[];
  accentColor: number;
}

export interface StudentMasteryRecord {
  objectiveId: string;
  subjectId: SubjectId;
  islandId: string;
  topic: string;
  learningObjective: string;
  attempted: number;
  correct: number;
  incorrect: number;
  hintsUsed: number;
  totalTimeMs: number;
  highestDifficulty: DifficultyTier;
  misconceptions: string[];
  masteryScore: number; // 0..100
  status: 'needs-revision' | 'developing' | 'mastered';
  bossDefeated: boolean;
  lastPracticedAt: string;
}

export interface BattleQuestionAttempt {
  questionId: string;
  objectiveId: string;
  topic: string;
  difficulty: DifficultyTier;
  attempts: number;
  correct: boolean;
  hintUsed: boolean;
  timeSpentMs: number;
  misconception?: string;
}

export interface PostBattleSummary {
  sessionId: string;
  subjectId: SubjectId;
  islandId: string;
  islandName: string;
  enemyName: string;
  isBoss: boolean;
  victory: boolean;
  xpEarned: number;
  gemsEarned: number;
  starsEarned: number;
  newWeaponUnlocked?: string;
  newRelicUnlocked?: string;
  newBadgeUnlocked?: string;
  nextIslandUnlocked?: string;
  damageDealt: number;
  maxCombo: number;
  masteryDelta: number;
  newMasteryScore: number;
  conceptsLearned: string[];
  struggledTopics: string[];
  conceptsMastered: string[];
  recommendedRevision: string;
  attempts: BattleQuestionAttempt[];
  completedAt: string;
}
