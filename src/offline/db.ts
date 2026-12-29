import Dexie, { type Table } from 'dexie';
import type { LocalLesson } from '../curriculum';
import type {
  IslandQuestProgress,
  LocalUserProfile,
  PlayerInventoryState,
  PostBattleSummary,
  StudentMasteryRecord,
  SubjectId,
} from '../types';
import {
  createDefaultAdaptiveProfile,
  type AdaptiveProfile,
} from '../learning/adaptive';

export interface LocalProgress {
  eventId: string;
  subjectId: string;
  islandId: string;
  lessonId: string;
  xpEarned: number;
  score: number;
  completedAt: string;
  synced: boolean;
}

export interface StoredInventoryRow {
  id: 'player';
  state: PlayerInventoryState;
  updatedAt: string;
}

export interface StoredBattleSession {
  sessionId: string;
  summary: PostBattleSummary;
  synced: boolean;
  serverValidated?: boolean;
}

export interface StoredBattleEvent {
  eventId: string;
  sessionId: string;
  questionId: string;
  objectiveId: string;
  difficulty: number;
  attempts: number;
  correct: boolean;
  hintUsed: boolean;
  timeSpentMs: number;
  createdAt: string;
  synced: boolean;
}

export const DEFAULT_INVENTORY: PlayerInventoryState = {
  gems: 25,
  stars: 0,
  ownedWeaponIds: ['wooden-sword', 'basic-staff', 'basic-bow'],
  equippedWeaponId: 'wooden-sword',
  weaponLevels: { 'wooden-sword': 1, 'basic-staff': 1, 'basic-bow': 1 },
  shieldLevel: 1,
  equippedShieldId: 'wisdom-shield',
  ownedRelicIds: [],
  earnedBadges: [],
  achievements: [],
};

export interface SeenQuestionRow {
  key: string;
  islandId: string;
  tier: string;
  questionId: string;
  seenAt: string;
}

export interface StoredDailyMathsBatch {
  batchDate: string;
  curriculumVersion: string;
  islandId: string;
  questionsJson: string;
  downloadedAt: string;
}

class LearnQuestDB extends Dexie {
  progress!: Table<LocalProgress, string>;
  settings!: Table<{ key: string; value: string }, string>;
  lessons!: Table<LocalLesson, string>;
  inventory!: Table<StoredInventoryRow, string>;
  mastery!: Table<StudentMasteryRecord, string>;
  battleSessions!: Table<StoredBattleSession, string>;
  battleEvents!: Table<StoredBattleEvent, string>;
  userProfile!: Table<LocalUserProfile, string>;
  questProgress!: Table<IslandQuestProgress, string>;
  adaptiveProfiles!: Table<AdaptiveProfile, string>;
  adaptiveRecordedKeys!: Table<{ key: string; subjectId: string; questAttemptId: string; recordedAt: string }, string>;
  seenQuestions!: Table<SeenQuestionRow, string>;
  dailyMathsBatches!: Table<StoredDailyMathsBatch, string>;

  constructor() {
    super('LearnQuestLocal');
    this.version(1).stores({
      progress: 'eventId, subjectId, islandId, synced, completedAt',
      settings: 'key',
    });
    this.version(2).stores({
      progress: 'eventId, subjectId, islandId, synced, completedAt',
      settings: 'key',
      lessons: 'id, subjectId, title',
    });
    this.version(3).stores({
      progress: 'eventId, subjectId, islandId, synced, completedAt',
      settings: 'key',
      lessons: 'id, subjectId, title',
    }).upgrade(async tx => {
      await tx.table('progress').clear();
      await tx.table('settings').clear();
    });
    this.version(4).stores({
      progress: 'eventId, subjectId, islandId, synced, completedAt',
      settings: 'key',
      lessons: 'id, subjectId, title',
      inventory: 'id',
      mastery: 'objectiveId, subjectId, islandId, status',
      battleSessions: 'sessionId, synced',
      battleEvents: 'eventId, sessionId, synced',
    });
    this.version(5).stores({
      progress: 'eventId, subjectId, islandId, synced, completedAt',
      settings: 'key',
      lessons: 'id, subjectId, title',
      inventory: 'id',
      mastery: 'objectiveId, subjectId, islandId, status',
      battleSessions: 'sessionId, synced',
      battleEvents: 'eventId, sessionId, synced',
      userProfile: 'id',
    });
    this.version(6).stores({
      progress: 'eventId, subjectId, islandId, synced, completedAt',
      settings: 'key',
      lessons: 'id, subjectId, title',
      inventory: 'id',
      mastery: 'objectiveId, subjectId, islandId, status',
      battleSessions: 'sessionId, synced',
      battleEvents: 'eventId, sessionId, synced',
      userProfile: 'id',
      questProgress: 'islandId, subjectId, crateOpened',
    });
    this.version(7).stores({
      progress: 'eventId, subjectId, islandId, synced, completedAt',
      settings: 'key',
      lessons: 'id, subjectId, title',
      inventory: 'id',
      mastery: 'objectiveId, subjectId, islandId, status',
      battleSessions: 'sessionId, synced',
      battleEvents: 'eventId, sessionId, synced',
      userProfile: 'id',
      questProgress: 'islandId, subjectId, crateOpened',
      adaptiveProfiles: 'subjectId',
      adaptiveRecordedKeys: 'key, subjectId, questAttemptId',
    });
    this.version(8).stores({
      progress: 'eventId, subjectId, islandId, synced, completedAt',
      settings: 'key',
      lessons: 'id, subjectId, title',
      inventory: 'id',
      mastery: 'objectiveId, subjectId, islandId, status',
      battleSessions: 'sessionId, synced',
      battleEvents: 'eventId, sessionId, synced',
      userProfile: 'id',
      questProgress: 'islandId, subjectId, crateOpened',
      adaptiveProfiles: 'subjectId',
      adaptiveRecordedKeys: 'key, subjectId, questAttemptId',
      seenQuestions: 'key, islandId, tier, seenAt',
      dailyMathsBatches: 'batchDate, islandId, downloadedAt',
    });
  }
}

export const db = new LearnQuestDB();

const LEGACY_ADAPTIVE_STORAGE_KEY = 'learnquest-adaptive-profiles';

/**
 * One-time safe migration from legacy localStorage adaptive profiles into Dexie v7.
 */
export async function migrateLegacyAdaptiveProfiles(): Promise<void> {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(LEGACY_ADAPTIVE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, Partial<AdaptiveProfile>>;
    for (const [key, val] of Object.entries(parsed)) {
      const subjectId = (val.subjectId ?? key) as SubjectId;
      const existing = await db.adaptiveProfiles.get(subjectId);
      if (existing) continue;
      const base = createDefaultAdaptiveProfile(subjectId);
      await db.adaptiveProfiles.put({
        ...base,
        abilityScore: typeof val.abilityScore === 'number' ? val.abilityScore : base.abilityScore,
        streak: typeof val.streak === 'number' ? val.streak : 0,
        firstTryStreak: typeof val.firstTryStreak === 'number' ? val.firstTryStreak : 0,
        recentAccuracy: Array.isArray(val.recentAccuracy) ? val.recentAccuracy : [],
        tier: val.tier === 'gentle' || val.tier === 'challenge' ? val.tier : 'standard',
        updatedAt: val.updatedAt ?? base.updatedAt,
        evidence: Array.isArray(val.evidence) ? val.evidence : [],
      });
    }
    window.localStorage.removeItem(LEGACY_ADAPTIVE_STORAGE_KEY);
  } catch {
    // Keep legacy data untouched if parsing fails
  }
}

export async function loadAdaptiveProfile(subjectId: SubjectId): Promise<AdaptiveProfile> {
  await migrateLegacyAdaptiveProfiles();
  const row = await db.adaptiveProfiles.get(subjectId);
  if (!row) return createDefaultAdaptiveProfile(subjectId);
  return {
    ...row,
    firstTryStreak: typeof row.firstTryStreak === 'number' ? row.firstTryStreak : 0,
    recentAccuracy: Array.isArray(row.recentAccuracy) ? row.recentAccuracy : [],
    evidence: Array.isArray(row.evidence) ? row.evidence : [],
  };
}

export async function loadAllAdaptiveProfiles(): Promise<Record<string, AdaptiveProfile>> {
  await migrateLegacyAdaptiveProfiles();
  const rows = await db.adaptiveProfiles.toArray();
  const map: Record<string, AdaptiveProfile> = {};
  for (const row of rows) {
    map[row.subjectId] = {
      ...row,
      firstTryStreak: typeof row.firstTryStreak === 'number' ? row.firstTryStreak : 0,
      recentAccuracy: Array.isArray(row.recentAccuracy) ? row.recentAccuracy : [],
      evidence: Array.isArray(row.evidence) ? row.evidence : [],
    };
  }
  return map;
}

export async function saveAdaptiveProfile(profile: AdaptiveProfile): Promise<void> {
  await db.adaptiveProfiles.put(profile);
}

/**
 * Checks whether an adaptive outcome key (`questAttemptId:checkpointId:activityId`)
 * was already recorded in Dexie. If not, stores it and returns `true`.
 */
export async function claimAdaptiveRecordKey(
  key: string,
  subjectId: SubjectId,
  questAttemptId: string
): Promise<boolean> {
  return db.transaction('rw', db.adaptiveRecordedKeys, async () => {
    const existing = await db.adaptiveRecordedKeys.get(key);
    if (existing) return false;
    await db.adaptiveRecordedKeys.put({
      key,
      subjectId,
      questAttemptId,
      recordedAt: new Date().toISOString(),
    });
    return true;
  });
}

export async function hasAdaptiveRecordKey(key: string): Promise<boolean> {
  return Boolean(await db.adaptiveRecordedKeys.get(key));
}

export async function loadSeenQuestionIds(islandId: string): Promise<Set<string>> {
  const rows = await db.seenQuestions.where('islandId').equals(islandId).toArray();
  // Sort oldest -> newest by seenAt so recycling always picks the least-recently-seen items
  // instead of repeating alphabetically-first primary keys.
  rows.sort((a, b) => a.seenAt.localeCompare(b.seenAt));
  return new Set(rows.map(r => r.questionId));
}

export async function markQuestionSeen(
  islandId: string,
  tier: string,
  questionId: string
): Promise<void> {
  await db.seenQuestions.put({
    key: `${islandId}:${questionId}`,
    islandId,
    tier,
    questionId,
    seenAt: new Date().toISOString(),
  });
}

export async function clearSeenQuestionsForIsland(
  islandId: string,
  tier?: string
): Promise<void> {
  if (tier) {
    const keys = await db.seenQuestions
      .where('islandId')
      .equals(islandId)
      .filter(row => row.tier === tier)
      .primaryKeys();
    await db.seenQuestions.bulkDelete(keys);
    return;
  }
  await db.seenQuestions.where('islandId').equals(islandId).delete();
}

export async function saveDailyMathsBatch(batch: StoredDailyMathsBatch): Promise<void> {
  await db.dailyMathsBatches.put(batch);
}

export async function loadLatestDailyMathsBatch(
  islandId?: string
): Promise<StoredDailyMathsBatch | null> {
  const rows = islandId
    ? await db.dailyMathsBatches.where('islandId').equals(islandId).toArray()
    : await db.dailyMathsBatches.toArray();
  if (rows.length === 0) return null;
  rows.sort((a, b) => b.batchDate.localeCompare(a.batchDate));
  return rows[0];
}

export async function loadAllQuestProgress(): Promise<Record<string, IslandQuestProgress>> {
  const rows = await db.questProgress.toArray();
  const map: Record<string, IslandQuestProgress> = {};
  for (const row of rows) {
    map[row.islandId] = row;
  }
  return map;
}

export async function loadIslandQuestProgress(islandId: string): Promise<IslandQuestProgress | null> {
  return (await db.questProgress.get(islandId)) ?? null;
}

export async function saveIslandQuestProgress(progress: IslandQuestProgress): Promise<void> {
  await db.questProgress.put({ ...progress, updatedAt: new Date().toISOString() });
}

export async function loadUserProfile(): Promise<LocalUserProfile | null> {
  const profile = await db.userProfile.get('current');
  return profile ?? null;
}

export async function saveUserProfile(
  input: Omit<LocalUserProfile, 'id' | 'createdAt' | 'updatedAt'> & {
    createdAt?: string;
  }
): Promise<LocalUserProfile> {
  const existing = await db.userProfile.get('current');
  const now = new Date().toISOString();
  const profile: LocalUserProfile = {
    id: 'current',
    displayName: input.displayName.trim(),
    email: input.email?.trim() || existing?.email || undefined,
    cloudLinked: input.cloudLinked ?? existing?.cloudLinked ?? false,
    grade: input.grade,
    preferredLanguage: input.preferredLanguage,
    avatar: input.avatar || '🧑🏽‍🎓',
    schoolOrTown: input.schoolOrTown?.trim() || undefined,
    createdAt: existing?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
  };
  await db.userProfile.put(profile);
  return profile;
}

export async function clearUserProfile(): Promise<void> {
  await db.userProfile.delete('current');
}

export async function saveProgress(event: Omit<LocalProgress, 'synced'>) {
  await db.progress.put({ ...event, synced: false });
}

export async function seedLocalLessons(lessons: LocalLesson[]) {
  await db.lessons.bulkPut(lessons);
}

export async function getLocalLesson(id: string) {
  return db.lessons.get(id);
}

export async function loadInventory(): Promise<PlayerInventoryState> {
  const row = await db.inventory.get('player');
  if (!row) return { ...DEFAULT_INVENTORY, weaponLevels: { ...DEFAULT_INVENTORY.weaponLevels } };
  return row.state;
}

export async function saveInventory(state: PlayerInventoryState): Promise<void> {
  await db.inventory.put({
    id: 'player',
    state,
    updatedAt: new Date().toISOString(),
  });
}

export async function loadAllMastery(): Promise<StudentMasteryRecord[]> {
  return db.mastery.toArray();
}

export async function saveMasteryRecord(record: StudentMasteryRecord): Promise<void> {
  await db.mastery.put(record);
}

export async function saveBattleResult(
  summary: PostBattleSummary,
  updatedInventory: PlayerInventoryState,
  updatedMastery: StudentMasteryRecord
): Promise<void> {
  await db.transaction(
    'rw',
    [db.progress, db.inventory, db.mastery, db.battleSessions, db.battleEvents],
    async () => {
      // Idempotent guard: ignore duplicate battle session writes
      const existing = await db.battleSessions.get(summary.sessionId);
      if (existing) return;

      await db.battleSessions.put({
        sessionId: summary.sessionId,
        summary,
        synced: false,
      });

      for (let i = 0; i < summary.attempts.length; i++) {
        const att = summary.attempts[i];
        await db.battleEvents.put({
          eventId: `${summary.sessionId}-${i}-${att.questionId}`,
          sessionId: summary.sessionId,
          questionId: att.questionId,
          objectiveId: att.objectiveId,
          difficulty: att.difficulty,
          attempts: att.attempts,
          correct: att.correct,
          hintUsed: att.hintUsed,
          timeSpentMs: att.timeSpentMs,
          createdAt: summary.completedAt,
          synced: false,
        });
      }

      if (summary.xpEarned > 0 || summary.victory) {
        await db.progress.put({
          eventId: `combat-${summary.sessionId}`,
          subjectId: summary.subjectId,
          islandId: summary.islandId,
          lessonId: summary.islandId,
          xpEarned: summary.xpEarned,
          score: summary.newMasteryScore,
          completedAt: summary.completedAt,
          synced: false,
        });
      }

      await db.inventory.put({
        id: 'player',
        state: updatedInventory,
        updatedAt: summary.completedAt,
      });

      await db.mastery.put(updatedMastery);
    }
  );
}

export async function loadBattleHistory(): Promise<PostBattleSummary[]> {
  const rows = await db.battleSessions.toArray();
  return rows.map(r => r.summary).sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

export async function resetLocalProgress() {
  await db.progress.clear();
  await db.settings.clear();
  await db.inventory.clear();
  await db.mastery.clear();
  await db.battleSessions.clear();
  await db.battleEvents.clear();
  await db.questProgress.clear();
  await db.adaptiveProfiles.clear();
  await db.adaptiveRecordedKeys.clear();
}

export async function getLocalStats() {
  const events = await db.progress.toArray();
  const pendingSessions = await db.battleSessions.filter(s => !s.synced).count();
  const bySubject: Record<string, string[]> = {};
  for (const item of events) {
    if (!bySubject[item.subjectId]) bySubject[item.subjectId] = [];
    if (!bySubject[item.subjectId].includes(item.islandId)) {
      bySubject[item.subjectId].push(item.islandId);
    }
  }
  return {
    xp: events.reduce((sum, item) => sum + item.xpEarned, 0),
    completed: events.length,
    pending: events.filter(item => !item.synced).length + pendingSessions,
    bySubject,
  };
}
