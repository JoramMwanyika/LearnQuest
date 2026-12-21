import { generateClient } from 'aws-amplify/data';
import { getCurrentUser } from 'aws-amplify/auth';
import type { Schema } from '../../amplify/data/resource';
import type { KitoMessage, KitoTutorContext } from '../ai/kitoConversation';

let dataClient: ReturnType<typeof generateClient<Schema>> | null = null;

function getClient() {
  if (!dataClient) {
    dataClient = generateClient<Schema>();
  }
  return dataClient;
}

/**
 * Calls the Amplify Gen 2 `askKitoTutor` AppSync query backed by Amazon Bedrock (Claude).
 * Returns null if the user is offline, not signed in, or the backend hasn't been deployed yet,
 * so the caller can fall back seamlessly to the local brain.
 */
export async function askKitoBedrock(params: {
  userText: string;
  history: KitoMessage[];
  context: KitoTutorContext;
  wasInterrupted: boolean;
  signal?: AbortSignal;
}): Promise<{ reply: string | null; reason?: 'offline' | 'not-signed-in' | 'error' }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { reply: null, reason: 'offline' };
  }
  if (params.signal?.aborted) return { reply: null };

  try {
    await getCurrentUser();
  } catch {
    console.info('[Kito] Not signed in to LearnQuest Cloud — using local fallback.');
    return { reply: null, reason: 'not-signed-in' };
  }

  try {
    const client = getClient();
    const { context, history, userText, wasInterrupted } = params;
    const response = await client.queries.askKitoTutor({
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
    });

    if (params.signal?.aborted) return { reply: null };

    if (response?.errors?.length) {
      console.warn('[Kito] AppSync askKitoTutor errors:', response.errors);
      return { reply: null, reason: 'error' };
    }

    if (!response?.data) {
      return { reply: null, reason: 'error' };
    }

    const raw =
      typeof response.data === 'string'
        ? (JSON.parse(response.data) as { ok?: boolean; reply?: string; error?: string; message?: string })
        : (response.data as { ok?: boolean; reply?: string; error?: string; message?: string });

    if (raw?.ok && typeof raw.reply === 'string' && raw.reply.trim()) {
      return { reply: raw.reply.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim() };
    }
    console.warn('[Kito] Bedrock returned non-ok response:', raw);
    return { reply: null, reason: 'error' };
  } catch (err) {
    console.warn('[Kito] askKitoTutor call failed:', err);
    return { reply: null, reason: 'error' };
  }
}
