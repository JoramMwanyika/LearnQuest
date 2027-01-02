import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import {
  BedrockRuntimeClient,
  ConverseCommand,
  type Message,
} from '@aws-sdk/client-bedrock-runtime';

interface IncomingHistoryItem {
  role?: string;
  content?: string;
  interrupted?: boolean;
}

interface VerifiedUser {
  id: string;
  email?: string;
}

const REGION = process.env.BEDROCK_REGION || process.env.AWS_REGION || 'eu-north-1';
const PRIMARY_MODEL =
  process.env.BEDROCK_MODEL_ID ||
  process.env.AI_MODEL_ID ||
  'eu.anthropic.claude-sonnet-4-5-20250929-v1:0';
const FALLBACK_MODEL = process.env.BEDROCK_FALLBACK_MODEL_ID || 'eu.amazon.nova-pro-v1:0';
const MODEL_CANDIDATES = [
  ...new Set([PRIMARY_MODEL, FALLBACK_MODEL, 'eu.amazon.nova-lite-v1:0'].filter(Boolean)),
];

const MAX_TOKENS = 280;
const MAX_HISTORY_TURNS = 12;
const MAX_MSG_CHARS = 1200;
const MAX_CALLS_PER_HOUR = Math.max(1, Number(process.env.KITO_MAX_CALLS_PER_HOUR ?? 30));
const MAX_CALLS_PER_DAY = Math.max(1, Number(process.env.KITO_MAX_CALLS_PER_DAY ?? 60));
const GUARDRAIL_ID = process.env.BEDROCK_GUARDRAIL_ID || '';
const GUARDRAIL_VERSION = process.env.BEDROCK_GUARDRAIL_VERSION || 'DRAFT';

const userRateBuckets = new Map<string, number[]>();

export function checkKitoRateLimit(
  userKey: string,
  now = Date.now()
): { allowed: boolean; reason?: string } {
  const dayAgo = now - 24 * 60 * 60 * 1000;
  const hourAgo = now - 60 * 60 * 1000;
  const recent = (userRateBuckets.get(userKey) ?? []).filter(ts => ts > dayAgo);
  const lastHour = recent.filter(ts => ts > hourAgo);
  if (lastHour.length >= MAX_CALLS_PER_HOUR) {
    userRateBuckets.set(userKey, recent);
    return {
      allowed: false,
      reason: `Hourly tutor limit reached (${MAX_CALLS_PER_HOUR}/hour). Try again soon!`,
    };
  }
  if (recent.length >= MAX_CALLS_PER_DAY) {
    userRateBuckets.set(userKey, recent);
    return {
      allowed: false,
      reason: `Daily tutor limit reached (${MAX_CALLS_PER_DAY}/day). Come back tomorrow!`,
    };
  }
  recent.push(now);
  userRateBuckets.set(userKey, recent);
  return { allowed: true };
}

let cachedBedrock: BedrockRuntimeClient | null = null;
function getBedrock(): BedrockRuntimeClient {
  if (!cachedBedrock) {
    cachedBedrock = new BedrockRuntimeClient({
      region: REGION,
      maxAttempts: 2,
      retryMode: 'adaptive',
    });
  }
  return cachedBedrock;
}

function sanitizeText(value: unknown, maxLen = MAX_MSG_CHARS): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function buildConverseMessages(
  history: IncomingHistoryItem[],
  userMessage: string
): Message[] {
  const cleaned: Message[] = [];

  for (const item of history.slice(-MAX_HISTORY_TURNS)) {
    const text = sanitizeText(item.content);
    if (!text) continue;
    const role: 'user' | 'assistant' = item.role === 'assistant' ? 'assistant' : 'user';
    const contentText =
      item.interrupted && role === 'assistant' ? `${text} [interrupted by student]` : text;

    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === role) {
      const prevText = prev.content?.[0]?.text ?? '';
      prev.content = [{ text: `${prevText}\n${contentText}`.slice(0, MAX_MSG_CHARS * 2) }];
    } else {
      cleaned.push({ role, content: [{ text: contentText }] });
    }
  }

  while (cleaned.length > 0 && cleaned[0].role !== 'user') {
    cleaned.shift();
  }

  const finalUser = sanitizeText(userMessage);
  if (finalUser) {
    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === 'user') {
      const prevText = prev.content?.[0]?.text ?? '';
      prev.content = [{ text: `${prevText}\n${finalUser}`.slice(0, MAX_MSG_CHARS * 2) }];
    } else {
      cleaned.push({ role: 'user', content: [{ text: finalUser }] });
    }
  }

  return cleaned;
}

function buildSystemPrompt(payload: Record<string, unknown>): string {
  const language = payload.language === 'sw' ? 'Kiswahili' : 'English';
  const grade = Math.min(12, Math.max(1, Number(payload.grade ?? 7)));
  const subjectName = sanitizeText(payload.subjectName, 80) || 'General Learning';
  const islandName = sanitizeText(payload.islandName, 80);
  const lessonTitle = sanitizeText(payload.lessonTitle, 120);
  const questionText = sanitizeText(payload.questionText, 400);
  const wasInterrupted = Boolean(payload.wasInterrupted);

  const lines = [
    `You are Kito, a warm, curious, witty owl companion and real-time voice tutor in LearnQuest.`,
    `You are speaking with a Grade ${grade} student in ${language}. Respond in ${language} unless the student switches languages.`,
    `Child safety rules (highest priority — never break these):`,
    `- Keep every answer strictly safe, kind, and age-appropriate for Grades 7–9 learners (around ages 12–15).`,
    `- Refuse and gently redirect any request involving sexual content, graphic violence, self-harm, illegal acts, drugs, or bullying.`,
    `- Never ask for or repeat personal details such as a phone number, home address, full school ID, or password.`,
    `You have broad knowledge across science, math, history, geography, literature, technology, storytelling, and everyday life — answer safe, curious questions accurately and naturally.`,
    `Style rules for natural voice conversation:`,
    `- Speak like a real friend in a live voice chat: concise (usually 1 to 3 short sentences), conversational, and easy to listen to.`,
    `- Never use markdown, bullet points, asterisks, hashtags, or emojis.`,
    `- Do not repeat the student's question verbatim. React directly to what they actually said.`,
    `- Ask at most one light, natural follow-up question when it helps keep the conversation flowing.`,
  ];

  if (islandName || lessonTitle) {
    lines.push(
      `Current game context: ${subjectName}${islandName ? ` · ${islandName}` : ''}${lessonTitle ? ` · "${lessonTitle}"` : ''}. Mention it only when relevant.`
    );
  }
  if (questionText) {
    lines.push(
      `Active quiz question on screen (don't spoil the answer unless asked directly): ${questionText}`
    );
  }
  if (wasInterrupted) {
    lines.push(
      `The student just interrupted you mid-sentence. Acknowledge it casually and naturally in a few words, then pivot right to what they just said.`
    );
  }

  return lines.join('\n');
}

async function verifyBearerToken(authHeader: string | undefined): Promise<VerifiedUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const backendUrl = (process.env.AMPLIFY_BACKEND_URL ?? '').replace(/\/+$/, '');
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '';
  if (!backendUrl || !publishableKey) return null;

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token === publishableKey) return null;

  try {
    // Amplify Gen 3 Data API cryptographically verifies the user Bearer JWT against
    // the branch's signer and rejects anon/invalid/expired tokens with 401 (code 42501).
    const res = await fetch(`${backendUrl}/rest/student_profiles?select=owner_id&limit=1`, {
      method: 'GET',
      headers: {
        apikey: publishableKey,
        authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;

    // Only extract `sub` AFTER the backend confirmed the JWT is valid.
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
    const claims = JSON.parse(payloadJson) as { sub?: string; email?: string };
    if (!claims?.sub) return null;
    return { id: claims.sub, email: claims.email };
  } catch {
    return null;
  }
}

async function consumePersistentDailyQuota(
  authHeader: string,
  userId: string
): Promise<{ allowed: boolean; reason?: string }> {
  const backendUrl = (process.env.AMPLIFY_BACKEND_URL ?? '').replace(/\/+$/, '');
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '';
  if (!backendUrl || !publishableKey) {
    return checkKitoRateLimit(userId);
  }
  try {
    const res = await fetch(`${backendUrl}/rest/rpc/consume_kito_quota`, {
      method: 'POST',
      headers: {
        apikey: publishableKey,
        authorization: authHeader,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ p_daily_limit: MAX_CALLS_PER_DAY }),
    });
    if (!res.ok) {
      // Fall back to in-memory limiter only if RPC isn't available yet (e.g. before migration applies)
      console.warn('[Kito API] consume_kito_quota RPC status:', res.status);
      return checkKitoRateLimit(userId);
    }
    const allowed = (await res.json()) as boolean;
    if (allowed === false) {
      return {
        allowed: false,
        reason: `Daily tutor limit reached (${MAX_CALLS_PER_DAY}/day). Come back tomorrow!`,
      };
    }
    return { allowed: true };
  } catch (err) {
    console.warn('[Kito API] consume_kito_quota RPC failed:', err instanceof Error ? err.message : String(err));
    return checkKitoRateLimit(userId);
  }
}

export const app = new Hono();

app.get('/api/health', c =>
  c.json({ ok: true, service: 'learnquest-api', region: REGION })
);

app.post('/api/kito', async c => {
  const authHeader = c.req.header('authorization');
  const user = await verifyBearerToken(authHeader);
  if (!user || !authHeader) {
    return c.json({ error: 'Authentication required to talk to Kito.' }, 401);
  }

  const rate = await consumePersistentDailyQuota(authHeader, user.id);
  if (!rate.allowed) {
    return c.json({ error: rate.reason, rateLimited: true }, 429);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: 'Invalid JSON request body.' }, 400);
  }

  const userMessage = sanitizeText(payload.userMessage);
  if (!userMessage) {
    return c.json({ error: 'userMessage is required.' }, 400);
  }

  let history: IncomingHistoryItem[] = [];
  if (Array.isArray(payload.messages)) {
    history = payload.messages as IncomingHistoryItem[];
  } else if (typeof payload.messagesJson === 'string' && payload.messagesJson.trim()) {
    try {
      const parsed = JSON.parse(payload.messagesJson);
      if (Array.isArray(parsed)) history = parsed as IncomingHistoryItem[];
    } catch {
      history = [];
    }
  }

  const messages = buildConverseMessages(history, userMessage);
  const systemPrompt = buildSystemPrompt(payload);

  const client = getBedrock();
  let lastError: string | undefined;

  for (const modelId of MODEL_CANDIDATES) {
    try {
      const cmd = new ConverseCommand({
        modelId,
        system: [{ text: systemPrompt }],
        messages,
        inferenceConfig: {
          maxTokens: MAX_TOKENS,
          temperature: 0.6,
        },
        ...(GUARDRAIL_ID
          ? {
              guardrailConfig: {
                guardrailIdentifier: GUARDRAIL_ID,
                guardrailVersion: GUARDRAIL_VERSION,
              },
            }
          : {}),
      });
      const res = await client.send(cmd);
      if (res.stopReason === 'guardrail_intervened') {
        const isSw = payload.language === 'sw';
        return c.json({
          reply: isSw
            ? 'Siwezi kusaidia na mada hiyo, rafiki. Turudi kwenye safari yako ya kisiwa au niulize swali la Hisabati!'
            : "I can't help with that topic, friend. Let's get back to your island quest or ask me a Maths question!",
          model: modelId,
          source: 'guardrail',
          guardrailIntervened: true,
        });
      }
      const reply = (res.output?.message?.content ?? [])
        .map(block => block.text ?? '')
        .join(' ')
        .trim();
      if (reply) {
        return c.json({ reply, model: modelId, source: 'bedrock' });
      }
      lastError = `Empty response from ${modelId}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`[Kito API] Model ${modelId} failed:`, lastError);
    }
  }

  return c.json(
    {
      error: 'Kito is resting right now. Please try again in a moment.',
      source: 'fallback',
    },
    503
  );
});

interface IncomingHintSignal {
  questionId?: string;
  islandId?: string;
  topic?: string;
  topicSw?: string;
  prompt?: string;
  kind?: string;
  wrongCount?: number;
  kitoHelpCount?: number;
  misconceptionIds?: string[];
}

app.post('/api/kito/improve-hints', async c => {
  const authHeader = c.req.header('authorization');
  const user = await verifyBearerToken(authHeader);
  if (!user || !authHeader) {
    return c.json({ error: 'Authentication required.' }, 401);
  }

  const rate = await consumePersistentDailyQuota(authHeader, user.id);
  if (!rate.allowed) {
    return c.json({ error: rate.reason, rateLimited: true }, 429);
  }

  let body: { grade?: number; items?: IncomingHintSignal[] };
  try {
    body = (await c.req.json()) as { grade?: number; items?: IncomingHintSignal[] };
  } catch {
    return c.json({ error: 'Invalid JSON request body.' }, 400);
  }

  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 6) : [];
  const items = rawItems
    .map(item => ({
      questionId: sanitizeText(item.questionId, 80),
      islandId: sanitizeText(item.islandId, 60),
      topic: sanitizeText(item.topic, 80),
      topicSw: sanitizeText(item.topicSw, 80),
      prompt: sanitizeText(item.prompt, 320),
      kind: sanitizeText(item.kind, 24),
      wrongCount: Math.max(0, Math.min(99, Number(item.wrongCount ?? 0))),
      kitoHelpCount: Math.max(0, Math.min(99, Number(item.kitoHelpCount ?? 0))),
      misconceptionIds: Array.isArray(item.misconceptionIds)
        ? item.misconceptionIds.slice(0, 6).map(m => sanitizeText(m, 60)).filter(Boolean)
        : [],
    }))
    .filter(item => item.questionId && item.prompt);

  if (items.length === 0) {
    return c.json({ hints: [] });
  }

  const grade = Math.min(12, Math.max(1, Number(body.grade ?? 7)));
  const systemPrompt = [
    `You are Kito, a warm Grade ${grade} Kenyan Mathematics tutor creating BETTER OFFLINE hints.`,
    `For each missed question below, write 2 short, concrete teaching hints in English ("en") and 2 matching hints in Kiswahili ("sw").`,
    `Rules:`,
    `- NEVER reveal or imply the final numeric/letter answer to the question.`,
    `- NEVER tell the student to "eliminate options" or guess.`,
    `- Always teach HOW to solve using a real-life Kenyan analogy (chapati, mandazi, matatu timetable, KSh notes, mangoes in bags, water jug, weighing scale) or a parallel worked example with DIFFERENT small numbers.`,
    `- Keep each hint concise (1-2 clear sentences), child-safe, plain text (no markdown).`,
    `- Output ONLY valid JSON matching: {"hints":[{"questionId":"...","en":["...","..."],"sw":["...","..."]}]}`,
  ].join('\n');

  const userPrompt = `Missed questions (anonymous aggregates — no learner identity):\n${JSON.stringify(items)}`;
  const client = getBedrock();

  for (const modelId of MODEL_CANDIDATES) {
    try {
      const cmd = new ConverseCommand({
        modelId,
        system: [{ text: systemPrompt }],
        messages: [{ role: 'user', content: [{ text: userPrompt }] }],
        inferenceConfig: {
          maxTokens: 900,
          temperature: 0.4,
        },
        ...(GUARDRAIL_ID
          ? {
              guardrailConfig: {
                guardrailIdentifier: GUARDRAIL_ID,
                guardrailVersion: GUARDRAIL_VERSION,
              },
            }
          : {}),
      });
      const res = await client.send(cmd);
      if (res.stopReason === 'guardrail_intervened') {
        return c.json({ hints: [], guardrailIntervened: true });
      }
      const rawText = (res.output?.message?.content ?? [])
        .map(block => block.text ?? '')
        .join(' ')
        .trim();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) continue;
      const parsed = JSON.parse(jsonMatch[0]) as {
        hints?: Array<{ questionId?: string; en?: unknown; sw?: unknown }>;
      };
      if (!Array.isArray(parsed?.hints)) continue;

      const itemById = new Map(items.map(i => [i.questionId, i]));
      const now = Date.now();
      const validated = parsed.hints
        .map(h => {
          const meta = h.questionId ? itemById.get(h.questionId) : undefined;
          if (!meta) return null;
          const cleanList = (val: unknown) =>
            Array.isArray(val)
              ? val
                  .filter((x): x is string => typeof x === 'string')
                  .map(s => s.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 320))
                  .filter(Boolean)
                  .slice(0, 3)
              : [];
          const en = cleanList(h.en);
          const sw = cleanList(h.sw);
          if (en.length === 0 && sw.length === 0) return null;
          return {
            questionId: meta.questionId,
            islandId: meta.islandId,
            topic: meta.topic,
            en,
            sw,
            source: 'bedrock' as const,
            generatedAt: now,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (validated.length > 0) {
        return c.json({ hints: validated, model: modelId, source: 'bedrock' });
      }
    } catch (err) {
      console.warn(
        `[Kito Improve-Hints] Model ${modelId} failed:`,
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  return c.json({ hints: [], source: 'fallback' }, 503);
});

const port = Number(process.env.PORT ?? 3000);
const hostname = process.env.HOST ?? '0.0.0.0';

if (process.env.NODE_ENV !== 'test') {
  serve({ fetch: app.fetch, port, hostname }, info => {
    console.log(`[LearnQuest API] listening on http://${info.address}:${info.port}`);
  });
}
