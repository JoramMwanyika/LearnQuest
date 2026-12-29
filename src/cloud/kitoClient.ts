import type { KitoMessage, KitoTutorContext } from '../ai/kitoConversation';
import { getGen3Session, isGen3Configured } from './gen3Client';

/**
 * Calls the Amplify Gen 3 `/api/kito` Hono server route backed by Amazon Bedrock.
 * Requires a signed-in Gen 3 session (sends Authorization: Bearer <access_token>).
 * Returns null cleanly when offline, signed out, unconfigured, or on any error
 * so Kito falls back seamlessly to the local offline brain/hints.
 */
export async function askKitoBedrock(params: {
  userText: string;
  history: KitoMessage[];
  context: KitoTutorContext;
  wasInterrupted: boolean;
  signal?: AbortSignal;
}): Promise<{
  reply: string | null;
  reason?: 'offline' | 'not-signed-in' | 'rate-limited' | 'error';
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { reply: null, reason: 'offline' };
  }
  if (params.signal?.aborted) return { reply: null };

  if (!isGen3Configured()) {
    return { reply: null, reason: 'error' };
  }

  const { user, accessToken } = await getGen3Session();
  if (!user || !accessToken) {
    console.info('[Kito] Not signed in to LearnQuest Cloud — using local fallback.');
    return { reply: null, reason: 'not-signed-in' };
  }

  try {
    const { context, history, userText, wasInterrupted } = params;
    const response = await fetch('/api/kito', {
      method: 'POST',
      signal: params.signal,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        userMessage: userText,
        language: context.language,
        grade: context.grade,
        subjectName: context.subjectName,
        islandName: context.island.name,
        lessonTitle: context.island.lessonTitle,
        questionText: context.activeQuestion?.questionText,
        wasInterrupted,
        messagesJson: JSON.stringify(
          history.slice(-12).map(m => ({
            role: m.role === 'kito' ? 'assistant' : 'user',
            content: m.text,
            interrupted: m.interrupted ?? false,
          }))
        ),
      }),
    });

    if (params.signal?.aborted) return { reply: null };

    if (!response.ok) {
      console.warn('[Kito] /api/kito returned status:', response.status);
      if (response.status === 401) return { reply: null, reason: 'not-signed-in' };
      if (response.status === 429) return { reply: null, reason: 'rate-limited' };
      return { reply: null, reason: 'error' };
    }

    const raw = (await response.json()) as {
      reply?: string;
      source?: string;
      error?: string;
    };

    if (typeof raw?.reply === 'string' && raw.reply.trim()) {
      return { reply: raw.reply.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim() };
    }
    return { reply: null, reason: 'error' };
  } catch (err) {
    if (params.signal?.aborted) return { reply: null };
    console.warn('[Kito] /api/kito call failed:', err);
    return { reply: null, reason: 'error' };
  }
}
