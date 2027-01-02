import { getGen3Session, isGen3Configured } from './gen3Client';
import {
  getPendingHintSyncItems,
  saveImprovedHintPacks,
  type ImprovedHintPack,
} from '../offline/hintMemory';

let syncInFlight = false;

/**
 * When online and signed in, sends up to 6 anonymous missed-question signals
 * (zero learner name/email/ID) to `POST /api/kito/improve-hints`.
 * Amazon Bedrock returns upgraded bilingual Kenyan analogies & step-by-step
 * hints that are cached locally so Kito's OFFLINE mode gets smarter over time.
 */
export async function syncImprovedOfflineHints(grade = 7): Promise<{
  synced: number;
  reason?: 'offline' | 'not-signed-in' | 'nothing-pending' | 'busy' | 'error';
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, reason: 'offline' };
  }
  if (!isGen3Configured()) {
    return { synced: 0, reason: 'not-signed-in' };
  }
  if (syncInFlight) {
    return { synced: 0, reason: 'busy' };
  }

  const pending = getPendingHintSyncItems(6);
  if (pending.length === 0) {
    return { synced: 0, reason: 'nothing-pending' };
  }

  syncInFlight = true;
  try {
    const { user, accessToken } = await getGen3Session();
    if (!user || !accessToken) {
      return { synced: 0, reason: 'not-signed-in' };
    }

    const res = await fetch('/api/kito/improve-hints', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        grade,
        items: pending.map(p => ({
          questionId: p.questionId,
          islandId: p.islandId,
          topic: p.topic,
          topicSw: p.topicSw,
          prompt: p.prompt,
          kind: p.kind,
          wrongCount: p.wrongCount,
          kitoHelpCount: p.kitoHelpCount,
          misconceptionIds: p.misconceptionIds,
        })),
      }),
    });

    if (!res.ok) {
      return { synced: 0, reason: 'error' };
    }

    const data = (await res.json()) as { hints?: ImprovedHintPack[] };
    const packs = Array.isArray(data?.hints) ? data.hints : [];
    const saved = saveImprovedHintPacks(packs);
    return { synced: saved };
  } catch {
    return { synced: 0, reason: 'error' };
  } finally {
    syncInFlight = false;
  }
}
