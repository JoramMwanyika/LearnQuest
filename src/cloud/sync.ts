import { generateClient } from 'aws-amplify/data';
import { fetchUserAttributes, getCurrentUser } from 'aws-amplify/auth';
import type { Schema } from '../../amplify/data/resource';
import { db, getLocalStats, loadUserProfile, saveUserProfile } from '../offline/db';
import type { Language, LocalUserProfile } from '../types';

let dataClient: ReturnType<typeof generateClient<Schema>> | null = null;

function getClient() {
  if (!dataClient) {
    dataClient = generateClient<Schema>();
  }
  return dataClient;
}

export async function syncUserProfileWithCloud(): Promise<LocalUserProfile | null> {
  const local = await loadUserProfile();
  if (!navigator.onLine) return local;

  try {
    await getCurrentUser();
  } catch {
    return local;
  }

  const client = getClient();
  let authEmail: string | undefined;
  try {
    const attrs = await fetchUserAttributes();
    authEmail = attrs.email;
  } catch {
    // Attributes optional
  }

  try {
    const stats = await getLocalStats();
    const listRes = await client.models.StudentProfile.list();
    const remote = listRes.data?.[0];

    if (local) {
      const merged = await saveUserProfile({
        ...local,
        email: local.email ?? authEmail,
        cloudLinked: true,
      });

      if (remote) {
        await client.models.StudentProfile.update({
          id: remote.id,
          displayName: merged.displayName,
          grade: merged.grade,
          preferredLanguage: merged.preferredLanguage,
          totalXp: Math.max(remote.totalXp ?? 0, stats.xp),
        });
      } else {
        await client.models.StudentProfile.create({
          displayName: merged.displayName,
          grade: merged.grade,
          preferredLanguage: merged.preferredLanguage,
          totalXp: stats.xp,
        });
      }
      return merged;
    }

    if (remote) {
      const restored = await saveUserProfile({
        displayName: remote.displayName,
        email: authEmail,
        cloudLinked: true,
        grade: remote.grade,
        preferredLanguage: (remote.preferredLanguage === 'sw' ? 'sw' : 'en') as Language,
        avatar: '🧑🏽‍🎓',
      });
      return restored;
    }

    if (authEmail) {
      const fallbackName = authEmail.split('@')[0] || 'Explorer';
      const created = await saveUserProfile({
        displayName: fallbackName,
        email: authEmail,
        cloudLinked: true,
        grade: 7,
        preferredLanguage: 'en',
        avatar: '🧑🏽‍🎓',
      });
      await client.models.StudentProfile.create({
        displayName: created.displayName,
        grade: created.grade,
        preferredLanguage: created.preferredLanguage,
        totalXp: stats.xp,
      });
      return created;
    }
  } catch {
    // Keep local profile intact if cloud profile sync fails
  }

  return local;
}

export async function syncPendingProgress(): Promise<{
  synced: number;
  restored: number;
  serverValidated: number;
  profile: LocalUserProfile | null;
  message: string;
}> {
  if (!navigator.onLine) {
    return {
      synced: 0,
      restored: 0,
      serverValidated: 0,
      profile: await loadUserProfile(),
      message: 'Device is offline. Local progress is safe.',
    };
  }

  try {
    await getCurrentUser();
  } catch {
    return {
      synced: 0,
      restored: 0,
      serverValidated: 0,
      profile: await loadUserProfile(),
      message: 'Sign in with LearnQuest Cloud to synchronise rewards and progress to AWS.',
    };
  }

  const client = getClient();
  let synced = 0;
  let restored = 0;
  let serverValidated = 0;

  // 0. Sync StudentProfile and restore if signing in on a new device
  const syncedProfile = await syncUserProfileWithCloud();

  // 1. Push local ProgressEvents
  const pendingProgress = await db.progress.filter(e => !e.synced).toArray();
  for (const event of pendingProgress) {
    try {
      const existing = await client.models.ProgressEvent.list({
        filter: { eventId: { eq: event.eventId } },
      });
      if (existing.data.length > 0) {
        await db.progress.update(event.eventId, { synced: true });
        continue;
      }
      const res = await client.models.ProgressEvent.create({
        eventId: event.eventId,
        subjectId: event.subjectId,
        islandId: event.islandId,
        lessonId: event.lessonId,
        xpEarned: event.xpEarned,
        score: event.score,
        completedAt: event.completedAt,
      });
      if (!res.errors?.length) {
        await db.progress.update(event.eventId, { synced: true });
        synced += 1;
      }
    } catch {
      // Keep locally for retry
    }
  }

  // 1b. Pull remote ProgressEvents so signing in on a new device restores progress
  try {
    const remoteProgress = await client.models.ProgressEvent.list();
    for (const item of remoteProgress.data ?? []) {
      const existing = await db.progress.get(item.eventId);
      if (!existing) {
        await db.progress.put({
          eventId: item.eventId,
          subjectId: item.subjectId,
          islandId: item.islandId,
          lessonId: item.lessonId ?? item.islandId,
          xpEarned: item.xpEarned,
          score: item.score ?? 100,
          completedAt: item.completedAt,
          synced: true,
        });
        restored += 1;
      }
    }
  } catch {
    // Ignore pull failures and preserve local state
  }

  // 2. Sync BattleSessions & trigger authoritative Lambda reward validation
  const pendingSessions = await db.battleSessions.filter(s => !s.synced).toArray();
  for (const row of pendingSessions) {
    try {
      const s = row.summary;
      const correctCount = s.attempts.filter(a => a.correct).length;
      const rewardRes = await client.mutations.processCombatReward({
        transactionId: `tx-${s.sessionId}`,
        sessionId: s.sessionId,
        subjectId: s.subjectId,
        islandId: s.islandId,
        isBoss: s.isBoss,
        grade: 7,
        correctCount,
        totalQuestions: Math.max(1, s.attempts.length),
        maxCombo: s.maxCombo,
      });

      let validatedXp = s.xpEarned;
      let validatedGems = s.gemsEarned;
      if (typeof rewardRes.data === 'string') {
        try {
          const parsed = JSON.parse(rewardRes.data) as { xpGranted?: number; gemsGranted?: number };
          if (typeof parsed.xpGranted === 'number') validatedXp = parsed.xpGranted;
          if (typeof parsed.gemsGranted === 'number') validatedGems = parsed.gemsGranted;
        } catch {
          // ignore parse errors
        }
      }

      const createSession = await client.models.BattleSession.create({
        sessionId: s.sessionId,
        subjectId: s.subjectId,
        islandId: s.islandId,
        opponentId: s.enemyName,
        isBoss: s.isBoss,
        victory: s.victory,
        damageDealt: s.damageDealt,
        maxCombo: s.maxCombo,
        xpEarned: validatedXp,
        gemsEarned: validatedGems,
        completedAt: s.completedAt,
      });
      if (!createSession.errors?.length) {
        await db.battleSessions.update(s.sessionId, { synced: true, serverValidated: true });
        synced += 1;
        serverValidated += 1;
      }
    } catch {
      // Retain offline
    }
  }

  // 3. Sync BattleEvents & StudentMastery
  const pendingEvents = await db.battleEvents.filter(e => !e.synced).toArray();
  for (const ev of pendingEvents) {
    try {
      const res = await client.models.BattleEvent.create({
        eventId: ev.eventId,
        sessionId: ev.sessionId,
        questionId: ev.questionId,
        objectiveId: ev.objectiveId,
        difficulty: ev.difficulty,
        attempts: ev.attempts,
        correct: ev.correct,
        hintUsed: ev.hintUsed,
        timeSpentMs: ev.timeSpentMs,
        createdAt: ev.createdAt,
      });
      if (!res.errors?.length) {
        await db.battleEvents.update(ev.eventId, { synced: true });
      }
    } catch {
      // retry next online sync
    }
  }

  const masteryList = await db.mastery.toArray();
  for (const rec of masteryList) {
    try {
      await client.models.StudentMastery.create({
        objectiveId: rec.objectiveId,
        subjectId: rec.subjectId,
        islandId: rec.islandId,
        topic: rec.topic,
        masteryScore: rec.masteryScore,
        highestDifficulty: rec.highestDifficulty,
        hintsUsed: rec.hintsUsed,
        misconceptions: rec.misconceptions,
        status: rec.status,
        bossDefeated: rec.bossDefeated,
        lastPracticedAt: rec.lastPracticedAt,
      });
    } catch {
      // retry next sync
    }
  }

  return {
    synced,
    restored,
    serverValidated,
    profile: syncedProfile,
    message:
      synced > 0 || restored > 0
        ? `Synced ${synced} item(s) and restored ${restored} cloud record(s).`
        : 'All local progress is already synchronised.',
  };
}
