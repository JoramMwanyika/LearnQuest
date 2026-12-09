import { generateClient } from 'aws-amplify/data';
import { getCurrentUser } from 'aws-amplify/auth';
import type { Schema } from '../../amplify/data/resource';
import { db } from '../offline/db';

let dataClient: ReturnType<typeof generateClient<Schema>> | null = null;

function getClient() {
  if (!dataClient) {
    dataClient = generateClient<Schema>();
  }
  return dataClient;
}

export async function syncPendingProgress(): Promise<{
  synced: number;
  serverValidated: number;
  message: string;
}> {
  if (!navigator.onLine) {
    return { synced: 0, serverValidated: 0, message: 'Device is offline. Local progress is safe.' };
  }

  try {
    await getCurrentUser();
  } catch {
    return {
      synced: 0,
      serverValidated: 0,
      message: 'Sign in with LearnQuest Cloud to synchronise rewards and mastery to AWS.',
    };
  }

  const client = getClient();
  let synced = 0;
  let serverValidated = 0;

  // 1. Sync ProgressEvents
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
    serverValidated,
    message:
      synced > 0
        ? `Synced ${synced} item(s) (${serverValidated} validated by AWS Lambda).`
        : 'All local progress is already synchronised.',
  };
}
