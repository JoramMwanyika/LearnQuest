import { a, defineData, type ClientSchema } from '@aws-amplify/backend';
import { validateCombat } from '../functions/validate-combat/resource';
import { kitoTutor } from '../functions/kito-tutor/resource';

const schema = a.schema({
  StudentProfile: a.model({
    displayName: a.string().required(),
    grade: a.integer().required(),
    preferredLanguage: a.string().required(),
    totalXp: a.integer().default(0),
  }).authorization(allow => [allow.owner()]),

  Player: a.model({
    displayName: a.string().required(),
    grade: a.integer().required(),
    xp: a.integer().default(0),
    level: a.integer().default(1),
    gems: a.integer().default(0),
    stars: a.integer().default(0),
    equippedWeaponId: a.string().default('wooden-sword'),
    equippedShieldId: a.string().default('wisdom-shield'),
    shieldLevel: a.integer().default(1),
  }).authorization(allow => [allow.owner()]),

  ProgressEvent: a.model({
    eventId: a.string().required(),
    subjectId: a.string().required(),
    islandId: a.string().required(),
    lessonId: a.string(),
    xpEarned: a.integer().required(),
    score: a.integer(),
    completedAt: a.datetime().required(),
    clientSequence: a.integer(),
  }).authorization(allow => [allow.owner()]),

  CurriculumTopic: a.model({
    topicId: a.string().required(),
    title: a.string().required(),
    grade: a.integer().required(),
    subjectId: a.string().required(),
    strand: a.string().required(),
    learningObjective: a.string().required(),
    language: a.string().required(),
    content: a.json(),
    version: a.string().required(),
    published: a.boolean().default(false),
  }).authorization(allow => [allow.authenticated().to(['read']), allow.groups(['admin']).to(['create', 'update', 'delete'])]),

  LearningObjective: a.model({
    objectiveId: a.string().required(),
    subjectId: a.string().required(),
    islandId: a.string().required(),
    grade: a.integer().required(),
    topic: a.string().required(),
    strand: a.string().required(),
    statement: a.string().required(),
  }).authorization(allow => [allow.authenticated().to(['read']), allow.groups(['admin']).to(['create', 'update', 'delete'])]),

  CurriculumQuestion: a.model({
    questionId: a.string().required(),
    grade: a.integer().required(),
    subjectId: a.string().required(),
    islandId: a.string().required(),
    topic: a.string().required(),
    objectiveId: a.string().required(),
    difficulty: a.integer().required(),
    questionText: a.string().required(),
    options: a.string().array().required(),
    correctAnswer: a.integer().required(),
    explanation: a.string().required(),
    hint: a.string().required(),
    masteryClassification: a.string().required(),
  }).authorization(allow => [
    allow.authenticated().to(['read']),
    allow.groups(['admin']).to(['create', 'update', 'delete']),
  ]),

  Enemy: a.model({
    enemyId: a.string().required(),
    classId: a.string().required(),
    name: a.string().required(),
    subjectId: a.string().required(),
    islandId: a.string().required(),
    maxHp: a.integer().required(),
    attack: a.integer().required(),
    shieldHp: a.integer().default(0),
    rewardXp: a.integer().required(),
    rewardGems: a.integer().required(),
  }).authorization(allow => [allow.authenticated().to(['read']), allow.groups(['admin']).to(['create', 'update', 'delete'])]),

  BattleStage: a.model({
    stageId: a.string().required(),
    subjectId: a.string().required(),
    islandId: a.string().required(),
    stageOrder: a.integer().required(),
    enemyIds: a.string().array(),
    bossId: a.string(),
    requiredXp: a.integer().default(0),
  }).authorization(allow => [allow.authenticated().to(['read']), allow.groups(['admin']).to(['create', 'update', 'delete'])]),

  Boss: a.model({
    bossId: a.string().required(),
    name: a.string().required(),
    title: a.string().required(),
    subjectId: a.string().required(),
    islandId: a.string().required(),
    maxHp: a.integer().required(),
    attack: a.integer().required(),
    rewardXp: a.integer().required(),
    rewardGems: a.integer().required(),
    weaponDropId: a.string(),
    relicDropId: a.string(),
  }).authorization(allow => [allow.authenticated().to(['read']), allow.groups(['admin']).to(['create', 'update', 'delete'])]),

  Weapon: a.model({
    weaponId: a.string().required(),
    name: a.string().required(),
    subjectId: a.string().required(),
    tier: a.integer().required(),
    kind: a.string().required(),
    baseDamage: a.integer().required(),
    critBonus: a.integer().required(),
    specialName: a.string().required(),
    unlockCostGems: a.integer().required(),
  }).authorization(allow => [allow.authenticated().to(['read']), allow.groups(['admin']).to(['create', 'update', 'delete'])]),

  PlayerInventory: a.model({
    itemId: a.string().required(),
    itemType: a.string().required(), // weapon | shield | relic | badge
    itemLevel: a.integer().default(1),
    equipped: a.boolean().default(false),
    unlockedAt: a.datetime().required(),
  }).authorization(allow => [allow.owner()]),

  BattleSession: a.model({
    sessionId: a.string().required(),
    subjectId: a.string().required(),
    islandId: a.string().required(),
    opponentId: a.string().required(),
    isBoss: a.boolean().default(false),
    victory: a.boolean().required(),
    damageDealt: a.integer().default(0),
    maxCombo: a.integer().default(0),
    xpEarned: a.integer().default(0),
    gemsEarned: a.integer().default(0),
    completedAt: a.datetime().required(),
  }).authorization(allow => [allow.owner()]),

  BattleEvent: a.model({
    eventId: a.string().required(),
    sessionId: a.string().required(),
    questionId: a.string().required(),
    objectiveId: a.string().required(),
    difficulty: a.integer().required(),
    attempts: a.integer().required(),
    correct: a.boolean().required(),
    hintUsed: a.boolean().default(false),
    timeSpentMs: a.integer().default(0),
    createdAt: a.datetime().required(),
  }).authorization(allow => [allow.owner()]),

  StudentMastery: a.model({
    objectiveId: a.string().required(),
    subjectId: a.string().required(),
    islandId: a.string().required(),
    topic: a.string().required(),
    masteryScore: a.integer().default(0),
    highestDifficulty: a.integer().default(1),
    hintsUsed: a.integer().default(0),
    misconceptions: a.string().array(),
    status: a.string().default('developing'),
    bossDefeated: a.boolean().default(false),
    lastPracticedAt: a.datetime().required(),
  }).authorization(allow => [allow.owner()]),

  IslandProgress: a.model({
    islandId: a.string().required(),
    subjectId: a.string().required(),
    starsEarned: a.integer().default(0),
    bossDefeated: a.boolean().default(false),
    completedAt: a.datetime(),
  }).authorization(allow => [allow.owner()]),

  RewardTransaction: a.model({
    transactionId: a.string().required(),
    sessionId: a.string().required(),
    xpDelta: a.integer().required(),
    gemsDelta: a.integer().required(),
    starsDelta: a.integer().default(0),
    unlockedItemId: a.string(),
    createdAt: a.datetime().required(),
  }).authorization(allow => [allow.owner()]),

  MissionAttempt: a.model({
    attemptId: a.string().required(),
    missionId: a.string().required(),
    topicId: a.string().required(),
    grade: a.integer().required(),
    difficulty: a.integer().required(),
    score: a.integer().required(),
    hintsUsed: a.integer().default(0),
    completedAt: a.datetime().required(),
  }).authorization(allow => [allow.owner()]),

  StudentProgress: a.model({
    topicId: a.string().required(),
    subjectId: a.string().required(),
    grade: a.integer().required(),
    mastery: a.integer().default(0),
    completedMissionIds: a.string().array(),
    lastActivityAt: a.datetime(),
  }).authorization(allow => [allow.owner()]),

  LearningRecommendation: a.model({
    recommendationId: a.string().required(),
    topicId: a.string().required(),
    missionId: a.string().required(),
    reason: a.string().required(),
    difficulty: a.integer().required(),
    createdAt: a.datetime().required(),
    completed: a.boolean().default(false),
  }).authorization(allow => [allow.owner()]),

  LessonPackage: a.model({
    packageId: a.string().required(),
    title: a.string().required(),
    grade: a.integer().required(),
    subjectId: a.string().required(),
    language: a.string().required(),
    version: a.string().required(),
    manifestUrl: a.url(),
  }).authorization(allow => [allow.authenticated().to(['read']), allow.groups(['admin']).to(['create', 'update', 'delete'])]),

  validateCombatAnswer: a.query()
    .arguments({
      sessionId: a.string().required(),
      questionId: a.string().required(),
      selectedOption: a.integer().required(),
      subjectId: a.string().required(),
      islandId: a.string().required(),
      hintUsed: a.boolean(),
      attempts: a.integer(),
    })
    .returns(a.json())
    .handler(a.handler.function(validateCombat))
    .authorization(allow => [allow.authenticated()]),

  processCombatReward: a.mutation()
    .arguments({
      transactionId: a.string().required(),
      sessionId: a.string().required(),
      subjectId: a.string().required(),
      islandId: a.string().required(),
      isBoss: a.boolean().required(),
      grade: a.integer().required(),
      correctCount: a.integer().required(),
      totalQuestions: a.integer().required(),
      maxCombo: a.integer().required(),
    })
    .returns(a.json())
    .handler(a.handler.function(validateCombat))
    .authorization(allow => [allow.authenticated()]),

  askKitoTutor: a.query()
    .arguments({
      userMessage: a.string().required(),
      language: a.string(),
      grade: a.integer(),
      subjectName: a.string(),
      islandName: a.string(),
      lessonTitle: a.string(),
      questionText: a.string(),
      wasInterrupted: a.boolean(),
      messagesJson: a.string(),
    })
    .returns(a.json())
    .handler(a.handler.function(kitoTutor))
    .authorization(allow => [allow.authenticated()]),
}).authorization(allow => [allow.resource(validateCombat), allow.resource(kitoTutor)]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
