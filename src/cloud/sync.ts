import {
  db,
  getLocalStats,
  loadInventory,
  loadUserProfile,
  saveInventory,
  saveIslandQuestProgress,
  saveUserProfile,
} from '../offline/db';
import type { Language, LocalUserProfile, SubjectId } from '../types';
import { getGen3Client, getGen3Session } from './gen3Client';

/**
 * Syncs the learner's profile with the Amplify Gen 3 Postgres `student_profiles` table
 * (protected by RLS via `(select auth.uid()) = owner_id`).
 * Dexie stays the offline source of truth on the device.
 */
export async function syncUserProfileWithCloud(
  preferRemote = false
): Promise<LocalUserProfile | null> {
  const local = await loadUserProfile();
  if (typeof navigator !== 'undefined' && !navigator.onLine) return local;

  const client = getGen3Client();
  if (!client) return local;

  const { user } = await getGen3Session();
  if (!user) return local;

  const authEmail = user.email;

  try {
    const stats = await getLocalStats();
    const { data: remoteRows, error } = await client
      .from('student_profiles')
      .select('owner_id, display_name, grade, preferred_language, total_xp')
      .limit(1);

    if (error) {
      console.warn('[Sync] student_profiles read failed:', error.code, error.message);
      return local;
    }

    const remote = remoteRows?.[0] as
      | {
          display_name: string;
          grade: number;
          preferred_language: string;
          total_xp: number;
        }
      | undefined;

    // On fresh sign-in, never overwrite the cloud profile with local defaults.
    if (remote && (preferRemote || !local)) {
      return saveUserProfile({
        displayName: remote.display_name,
        email: authEmail,
        cloudLinked: true,
        grade: remote.grade,
        preferredLanguage: (remote.preferred_language === 'sw' ? 'sw' : 'en') as Language,
        avatar: local?.avatar || '🧑🏽‍🎓',
      });
    }

    if (local) {
      const merged = await saveUserProfile({
        ...local,
        email: local.email ?? authEmail,
        cloudLinked: true,
      });

      const { error: upsertErr } = await client.from('student_profiles').upsert(
        {
          owner_id: user.id,
          display_name: merged.displayName,
          grade: merged.grade,
          preferred_language: merged.preferredLanguage,
          total_xp: Math.max(remote?.total_xp ?? 0, stats.xp),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'owner_id' }
      );
      if (upsertErr) {
        console.warn('[Sync] student_profiles upsert failed:', upsertErr.code, upsertErr.message);
      }
      return merged;
    }

    if (authEmail) {
      const fallbackName = user.name || authEmail.split('@')[0] || 'Explorer';
      const created = await saveUserProfile({
        displayName: fallbackName,
        email: authEmail,
        cloudLinked: true,
        grade: 7,
        preferredLanguage: 'en',
        avatar: '🧑🏽‍🎓',
      });
      await client.from('student_profiles').upsert(
        {
          owner_id: user.id,
          display_name: created.displayName,
          grade: created.grade,
          preferred_language: created.preferredLanguage,
          total_xp: stats.xp,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'owner_id' }
      );
      return created;
    }
  } catch {
    // Keep local Dexie profile intact if sync fails
  }

  return local;
}

/**
 * Syncs offline progress events, player inventory, island progress, and mastery
 * with the Amplify Gen 3 Postgres tables (idempotent upserts keyed by owner_id + natural key).
 */
export async function syncPendingProgress(
  options?: { preferRemoteProfile?: boolean }
): Promise<{
  synced: number;
  syncedCount: number;
  message: string;
  status: 'ok' | 'offline' | 'unauthenticated' | 'error';
  profile?: LocalUserProfile | null;
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, syncedCount: 0, message: 'Offline — progress saved locally.', status: 'offline' };
  }

  const client = getGen3Client();
  if (!client) {
    return { synced: 0, syncedCount: 0, message: 'Local mode — progress saved on this device.', status: 'offline' };
  }

  const { user } = await getGen3Session();
  if (!user) {
    return { synced: 0, syncedCount: 0, message: 'Sign in to sync progress with the cloud.', status: 'unauthenticated' };
  }

  try {
    const profile = await syncUserProfileWithCloud(Boolean(options?.preferRemoteProfile));
    const localStats = await getLocalStats();
    const localInv = await loadInventory();

    // 1. Player stats & equipped gear (single row per owner_id)
    const { data: remotePlayers } = await client
      .from('players')
      .select('xp, level, gems, stars, equipped_weapon_id, equipped_shield_id, shield_level')
      .limit(1);
    const rp = remotePlayers?.[0] as
      | {
          xp: number;
          level: number;
          gems: number;
          stars: number;
          equipped_weapon_id: string;
          equipped_shield_id: string;
          shield_level: number;
        }
      | undefined;

    if (rp && (rp.gems > localInv.gems || rp.shield_level > localInv.shieldLevel)) {
      await saveInventory({
        ...localInv,
        gems: Math.max(localInv.gems, rp.gems ?? 0),
        stars: Math.max(localInv.stars, rp.stars ?? 0),
        equippedWeaponId: rp.equipped_weapon_id || localInv.equippedWeaponId,
        equippedShieldId: rp.equipped_shield_id || localInv.equippedShieldId,
        shieldLevel: Math.max(localInv.shieldLevel, rp.shield_level ?? 1),
      });
    }

    const computedLevel = Math.max(1, Math.floor(localStats.xp / 100) + 1);
    await client.from('players').upsert(
      {
        owner_id: user.id,
        display_name: profile?.displayName ?? user.name ?? 'Explorer',
        grade: profile?.grade ?? 7,
        xp: Math.max(localStats.xp, rp?.xp ?? 0),
        level: Math.max(computedLevel, rp?.level ?? 1),
        gems: Math.max(localInv.gems, rp?.gems ?? 0),
        stars: Math.max(localInv.stars, rp?.stars ?? 0),
        equipped_weapon_id: localInv.equippedWeaponId,
        equipped_shield_id: localInv.equippedShieldId,
        shield_level: localInv.shieldLevel,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'owner_id' }
    );

    // 2. Push unsynced local progress events (idempotent via unique owner_id + event_id)
    const pending = await db.progress.filter(item => !item.synced).toArray();
    let syncedCount = 0;

    for (const item of pending) {
      const { error } = await client.from('progress_events').upsert(
        {
          owner_id: user.id,
          event_id: item.eventId,
          subject_id: item.subjectId,
          island_id: item.islandId,
          lesson_id: item.lessonId ?? null,
          xp_earned: item.xpEarned,
          score: item.score ?? null,
          completed_at: item.completedAt,
        },
        { onConflict: 'owner_id,event_id' }
      );
      if (!error) {
        await db.progress.update(item.eventId, { synced: true });
        syncedCount += 1;
      }
    }

    // 3. Pull remote progress events into Dexie for multi-device sync
    const { data: remoteProgress } = await client
      .from('progress_events')
      .select('event_id, subject_id, island_id, lesson_id, xp_earned, score, completed_at');

    for (const ev of (remoteProgress ?? []) as Array<{
      event_id: string;
      subject_id: string;
      island_id: string;
      lesson_id: string | null;
      xp_earned: number;
      score: number | null;
      completed_at: string;
    }>) {
      const exists = await db.progress.get(ev.event_id);
      if (!exists) {
        await db.progress.put({
          eventId: ev.event_id,
          subjectId: ev.subject_id as SubjectId,
          islandId: ev.island_id,
          lessonId: ev.lesson_id ?? ev.island_id,
          xpEarned: ev.xp_earned,
          score: ev.score ?? 100,
          completedAt: ev.completed_at,
          synced: true,
        });
      }
    }

    // 4. Push & restore island_progress (unique owner_id + island_id)
    const localQuests = await db.questProgress.toArray();
    for (const q of localQuests) {
      if (q.crateOpened || q.completedCheckpoints.length > 0) {
        await client.from('island_progress').upsert(
          {
            owner_id: user.id,
            island_id: q.islandId,
            subject_id: q.subjectId,
            stars_earned: Math.max(0, Math.min(3, q.completedCheckpoints.length)),
            boss_defeated: Boolean(q.crateOpened),
            completed_at: q.crateOpened ? q.updatedAt : null,
          },
          { onConflict: 'owner_id,island_id' }
        );
      }
    }

    const { data: remoteIslands } = await client
      .from('island_progress')
      .select('island_id, subject_id, stars_earned, boss_defeated, completed_at');

    for (const ri of (remoteIslands ?? []) as Array<{
      island_id: string;
      subject_id: string;
      stars_earned: number;
      boss_defeated: boolean;
      completed_at: string | null;
    }>) {
      const localQ = await db.questProgress.get(ri.island_id);
      if (!localQ && ri.boss_defeated) {
        await saveIslandQuestProgress({
          islandId: ri.island_id,
          subjectId: ri.subject_id as SubjectId,
          completedCheckpoints: ['trail-gate', 'puzzle-ruins', 'guardian-bridge', 'final-crate'],
          currentCheckpoint: 'final-crate',
          checkpointStep: 0,
          checkpointCorrect: 0,
          guardianShieldBroken: true,
          guardianCombo: 0,
          crateMissedTopics: [],
          crateTransactionId: `crate-${ri.subject_id}-${ri.island_id}`,
          crateOpened: true,
          effortPoints: 0,
          retriesCount: 0,
          updatedAt: ri.completed_at ?? new Date().toISOString(),
        });
      }
    }

    // 5. Upsert local mastery records (unique owner_id + objective_id — NO duplicate rows!)
    const masteryRows = await db.mastery.toArray();
    for (const m of masteryRows) {
      await client.from('student_mastery').upsert(
        {
          owner_id: user.id,
          objective_id: m.objectiveId,
          subject_id: m.subjectId,
          island_id: m.islandId,
          topic: m.topic,
          mastery_score: m.masteryScore,
          highest_difficulty: m.highestDifficulty,
          hints_used: m.hintsUsed,
          misconceptions: m.misconceptions ?? [],
          status: m.status,
          boss_defeated: Boolean(m.bossDefeated),
          last_practiced_at: m.lastPracticedAt,
        },
        { onConflict: 'owner_id,objective_id' }
      );
    }

    return {
      synced: syncedCount,
      syncedCount,
      message: syncedCount > 0 ? `Synced ${syncedCount} item(s) to cloud.` : 'Progress is up to date.',
      status: 'ok',
      profile,
    };
  } catch (err) {
    console.warn('[Sync] Gen 3 sync error:', err);
    return { synced: 0, syncedCount: 0, message: 'Cloud sync paused — progress stays safe locally.', status: 'error' };
  }
}
