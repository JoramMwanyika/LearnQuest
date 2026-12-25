import Dexie, { type Table } from 'dexie';
import type { LocalLesson } from '../curriculum';
import type {
  IslandQuestProgress,
  LocalUserProfile,
  PlayerInventoryState,
  PostBattleSummary,
  StudentMasteryRecord,
} from '../types';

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
  }
}

export const db = new LearnQuestDB();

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
