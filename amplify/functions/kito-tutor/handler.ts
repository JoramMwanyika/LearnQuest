import {
  BedrockRuntimeClient,
  ConverseCommand,
  type Message,
} from '@aws-sdk/client-bedrock-runtime';

interface AppSyncIdentity {
  sub?: string;
  username?: string;
}

interface AppSyncEvent {
  info?: { fieldName?: string };
  arguments?: Record<string, unknown>;
  identity?: AppSyncIdentity;
  // Also supports direct API Gateway / Function URL JSON bodies
  body?: string | null;
}

interface IncomingHistoryItem {
  role?: string;
  content?: string;
  interrupted?: boolean;
}

const REGION = process.env.BEDROCK_REGION || process.env.AWS_REGION || 'eu-north-1';
const MODEL_ID = process.env.BEDROCK_MODEL_ID || 'eu.anthropic.claude-sonnet-4-5-20250929-v1:0';
const FALLBACK_MODEL_ID = process.env.BEDROCK_FALLBACK_MODEL_ID || 'eu.amazon.nova-pro-v1:0';
const MODEL_CANDIDATES = [...new Set([MODEL_ID, FALLBACK_MODEL_ID, 'eu.amazon.nova-lite-v1:0'].filter(Boolean))];
const MAX_TOKENS = 280; // Explicitly bounded for fast voice replies & healthy Bedrock quota
const MAX_HISTORY_TURNS = 12;
const MAX_MSG_CHARS = 1200;
const MAX_CALLS_PER_HOUR = Math.max(1, Number(process.env.KITO_MAX_CALLS_PER_HOUR ?? 30));
const MAX_CALLS_PER_DAY = Math.max(1, Number(process.env.KITO_MAX_CALLS_PER_DAY ?? 120));
const GUARDRAIL_ID = process.env.BEDROCK_GUARDRAIL_ID || '';
const GUARDRAIL_VERSION = process.env.BEDROCK_GUARDRAIL_VERSION || 'DRAFT';

const userRateBuckets = new Map<string, number[]>();

export function checkKitoRateLimit(userKey: string, now = Date.now()): { allowed: boolean; reason?: string } {
  const dayAgo = now - 24 * 60 * 60 * 1000;
  const hourAgo = now - 60 * 60 * 1000;
  const recent = (userRateBuckets.get(userKey) ?? []).filter(ts => ts > dayAgo);
  const lastHour = recent.filter(ts => ts > hourAgo);
  if (lastHour.length >= MAX_CALLS_PER_HOUR) {
    userRateBuckets.set(userKey, recent);
    return { allowed: false, reason: `Hourly tutor limit reached (${MAX_CALLS_PER_HOUR}/hour). Try again soon!` };
  }
  if (recent.length >= MAX_CALLS_PER_DAY) {
    userRateBuckets.set(userKey, recent);
    return { allowed: false, reason: `Daily tutor limit reached (${MAX_CALLS_PER_DAY}/day). Come back tomorrow!` };
  }
  recent.push(now);
  userRateBuckets.set(userKey, recent);
  return { allowed: true };
}

const bedrock = new BedrockRuntimeClient({
  region: REGION,
  maxAttempts: 5,
  retryMode: 'adaptive',
});

function sanitizeText(value: unknown, maxLen = MAX_MSG_CHARS): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Ensures the message list obeys Bedrock Converse API rules:
 * non-empty text blocks, strictly alternating user/assistant roles, starting with user.
 */
function buildConverseMessages(
  history: IncomingHistoryItem[],
  userMessage: string
): Message[] {
  const cleaned: Message[] = [];

  for (const item of history.slice(-MAX_HISTORY_TURNS)) {
    const text = sanitizeText(item.content);
    if (!text) continue;
    const role: 'user' | 'assistant' = item.role === 'assistant' ? 'assistant' : 'user';
    const contentText = item.interrupted && role === 'assistant'
      ? `${text} [interrupted by student]`
      : text;

    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === role) {
      // Merge consecutive same-role entries so roles always alternate cleanly
      const prevText = prev.content?.[0]?.text ?? '';
      prev.content = [{ text: `${prevText}\n${contentText}`.slice(0, MAX_MSG_CHARS * 2) }];
    } else {
      cleaned.push({ role, content: [{ text: contentText }] });
    }
  }

  // Bedrock Converse requires the first message to be from the user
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
    lines.push(`Current game context: ${subjectName}${islandName ? ` · ${islandName}` : ''}${lessonTitle ? ` · "${lessonTitle}"` : ''}. Mention it only when relevant.`);
  }
  if (questionText) {
    lines.push(`Active quiz question on screen (don't spoil the answer unless asked directly): ${questionText}`);
  }
  if (wasInterrupted) {
    lines.push(`The student just interrupted you mid-sentence. Acknowledge it casually and naturally in a few words, then pivot right to what they just said.`);
  }

  return lines.join('\n');
}

function parseIncomingPayload(event: AppSyncEvent): Record<string, unknown> {
  if (event.arguments && Object.keys(event.arguments).length > 0) {
    return event.arguments;
  }
  if (typeof event.body === 'string' && event.body.trim()) {
    try {
      return JSON.parse(event.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

export const handler = async (event: AppSyncEvent) => {
  const payload = parseIncomingPayload(event);
  const userMessage = sanitizeText(payload.userMessage);
  const isHttp = typeof event.body === 'string' && !event.info?.fieldName;

  const formatResponse = (statusCode: number, data: Record<string, unknown>) =>
    isHttp
      ? {
          statusCode,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
          body: JSON.stringify(data),
        }
      : JSON.stringify(data);

  if (!userMessage) {
    return formatResponse(400, { ok: false, error: 'EMPTY_MESSAGE' });
  }

  const userKey = event.identity?.sub ?? event.identity?.username ?? 'anonymous';
  const rate = checkKitoRateLimit(userKey);
  if (!rate.allowed) {
    return formatResponse(429, {
      ok: false,
      error: 'RATE_LIMITED',
      message: rate.reason,
    });
  }

  let history: IncomingHistoryItem[] = [];
  if (Array.isArray(payload.messages)) {
    history = payload.messages as IncomingHistoryItem[];
  } else if (typeof payload.messagesJson === 'string') {
    try {
      const parsed = JSON.parse(payload.messagesJson);
      if (Array.isArray(parsed)) history = parsed as IncomingHistoryItem[];
    } catch {
      history = [];
    }
  }

  const messages = buildConverseMessages(history, userMessage);
  if (messages.length === 0) {
    return formatResponse(400, { ok: false, error: 'NO_VALID_MESSAGES' });
  }

  const systemPrompt = buildSystemPrompt(payload);
  let lastErrorName = 'BedrockError';
  let lastErrorMessage = 'Bedrock invocation failed';

  for (const candidateModelId of MODEL_CANDIDATES) {
    try {
      const response = await bedrock.send(
        new ConverseCommand({
          modelId: candidateModelId,
          system: [{ text: systemPrompt }],
          messages,
          inferenceConfig: {
            maxTokens: MAX_TOKENS,
            temperature: 0.72,
          },
          ...(GUARDRAIL_ID
            ? {
                guardrailConfig: {
                  guardrailIdentifier: GUARDRAIL_ID,
                  guardrailVersion: GUARDRAIL_VERSION,
                },
              }
            : {}),
        })
      );

      const rawReply =
        response.output?.message?.content
          ?.map(block => block.text ?? '')
          .join(' ') ?? '';

      const reply = rawReply
        .replace(/[*_`#]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (!reply) {
        lastErrorName = 'EMPTY_MODEL_RESPONSE';
        continue;
      }

      return formatResponse(200, {
        ok: true,
        reply,
        modelId: candidateModelId,
        usage: response.usage,
      });
    } catch (err) {
      lastErrorMessage = err instanceof Error ? err.message : String(err);
      lastErrorName = err instanceof Error ? err.name : 'BedrockError';
      console.warn(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          service: 'learnquest-kito-tutor',
          level: 'WARN',
          event: 'BedrockCandidateFailed',
          errorName: lastErrorName,
          modelId: candidateModelId,
          region: REGION,
          studentSub: event.identity?.sub ?? event.identity?.username ?? 'anonymous',
          message: lastErrorMessage,
        })
      );
    }
  }

  return formatResponse(500, {
    ok: false,
    error: lastErrorName,
    message: lastErrorMessage,
  });
};
