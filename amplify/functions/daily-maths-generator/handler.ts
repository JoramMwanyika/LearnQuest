import {
  BedrockRuntimeClient,
  ConverseCommand,
} from '@aws-sdk/client-bedrock-runtime';
import {
  validateDailyMathsBatch,
  type DailyMathsQuestionCandidate,
} from './validator';

/**
 * Scheduled daily Amazon Bedrock maths batch generator.
 *
 * - Reuses the same Bedrock env vars as `kito-tutor`.
 * - Sends NO learner data to Bedrock.
 * - Never exposes AWS credentials to the frontend.
 * - Validates schema, curriculumVersion ('kicd-2021-draft'), allowed 2021 draft
 *   sub-strands, duplicates, and calculated arithmetic answers before publishing.
 * - Unverifiable or mismatched items are routed to `pending-review/`.
 * - Disable anytime by setting DAILY_GEN_ENABLED="false" on the Lambda.
 */
export interface DailyBatchEvent {
  islandId?: string;
  batchDate?: string;
  /** Optional injected candidates for local dry-run testing without calling Bedrock. */
  dryRunCandidates?: DailyMathsQuestionCandidate[];
}

function parseJsonArrayFromText(raw: string): DailyMathsQuestionCandidate[] {
  const start = raw.indexOf('[');
  const end = raw.lastIndexOf(']');
  if (start === -1 || end <= start) return [];
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1));
    return Array.isArray(parsed) ? (parsed as DailyMathsQuestionCandidate[]) : [];
  } catch {
    return [];
  }
}

async function putJsonToS3(bucketName: string, key: string, payload: unknown): Promise<void> {
  // Dynamically load AWS SDK S3 client provided by the AWS Lambda Node.js 22 runtime
  const pkgName = '@aws-sdk/client-s3';
  const s3Mod = (await import(/* @vite-ignore */ pkgName)) as {
    S3Client: new (cfg: Record<string, unknown>) => { send: (cmd: unknown) => Promise<unknown> };
    PutObjectCommand: new (input: Record<string, unknown>) => unknown;
  };
  const s3 = new s3Mod.S3Client({});
  await s3.send(
    new s3Mod.PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      ContentType: 'application/json',
      Body: JSON.stringify(payload, null, 2),
    })
  );
}

export async function handler(event: DailyBatchEvent = {}) {
  const enabled = (process.env.DAILY_GEN_ENABLED ?? 'true').toLowerCase() !== 'false';
  const region = process.env.BEDROCK_REGION || process.env.AWS_REGION || 'eu-north-1';
  const modelId = process.env.BEDROCK_MODEL_ID || 'eu.anthropic.claude-sonnet-4-5-20250929-v1:0';
  const fallbackModelId = process.env.BEDROCK_FALLBACK_MODEL_ID || 'eu.amazon.nova-pro-v1:0';
  const dailyLimit = Math.max(1, Math.min(100, Number(process.env.DAILY_BATCH_LIMIT ?? 30)));
  const bucketName = process.env.DAILY_BATCH_BUCKET_NAME ?? '';
  const batchDate = event.batchDate ?? new Date().toISOString().slice(0, 10);
  const islandId = event.islandId ?? 'number-dock';

  // Local dry-run mode (never calls AWS)
  if (Array.isArray(event.dryRunCandidates)) {
    const outcome = validateDailyMathsBatch(event.dryRunCandidates.slice(0, dailyLimit));
    return {
      mode: 'dry-run',
      batchDate,
      islandId,
      curriculumVersion: 'kicd-2021-draft',
      publishedCount: outcome.published.length,
      pendingReviewCount: outcome.pendingReview.length,
      rejectedCount: outcome.rejected.length,
      published: outcome.published,
      pendingReview: outcome.pendingReview,
      rejected: outcome.rejected,
    };
  }

  if (!enabled) {
    return {
      mode: 'disabled',
      batchDate,
      islandId,
      message: 'DAILY_GEN_ENABLED is false; skipping remote Bedrock generation.',
    };
  }

  const bedrock = new BedrockRuntimeClient({ region, maxAttempts: 3, retryMode: 'adaptive' });
  const candidatesToTry = [...new Set([modelId, fallbackModelId].filter(Boolean))];
  const systemPrompt =
    'You generate Grade 7 Kenyan Mathematics MCQ questions tagged strictly to KICD 2021 DRAFT. ' +
    'Return ONLY a JSON array. No markdown, no learner data. Include English and Kiswahili text, ' +
    'exact curriculumVersion "kicd-2021-draft", valid subStrand, verificationExpr, and expectedNumericAnswer.';
  const userPrompt =
    `Generate ${Math.min(dailyLimit, 12)} distinct Grade 7 Mathematics questions for island "${islandId}" ` +
    `(sub-strands "1.1 Whole Numbers" and "1.2 Factors"), spread across tiers gentle, standard, and challenge. ` +
    `Use Kenyan contexts and KSh. Every item must have unique options and a safe arithmetic verificationExpr.`;

  let rawText = '';
  let usedModel = '';
  for (const candidateModel of candidatesToTry) {
    try {
      const res = await bedrock.send(
        new ConverseCommand({
          modelId: candidateModel,
          system: [{ text: systemPrompt }],
          messages: [{ role: 'user', content: [{ text: userPrompt }] }],
          inferenceConfig: { maxTokens: 2000, temperature: 0.4 },
        })
      );
      rawText = res.output?.message?.content?.[0]?.text ?? '';
      if (rawText) {
        usedModel = candidateModel;
        break;
      }
    } catch {
      // Fall through to fallback model
    }
  }

  const parsed = parseJsonArrayFromText(rawText).slice(0, dailyLimit);
  const outcome = validateDailyMathsBatch(parsed);

  if (bucketName) {
    const publishedKey = `lesson-packages/maths/daily/${batchDate}.json`;
    const latestKey = `lesson-packages/maths/daily/latest.json`;
    const pendingKey = `lesson-packages/maths/pending-review/${batchDate}.json`;

    const publishedPayload = {
      batchDate,
      islandId,
      curriculumVersion: 'kicd-2021-draft',
      modelId: usedModel,
      questions: outcome.published,
    };
    if (outcome.published.length > 0) {
      await putJsonToS3(bucketName, publishedKey, publishedPayload);
      await putJsonToS3(bucketName, latestKey, publishedPayload);
    }
    if (outcome.pendingReview.length > 0) {
      await putJsonToS3(bucketName, pendingKey, {
        batchDate,
        islandId,
        pendingReview: outcome.pendingReview,
      });
    }
  }

  return {
    mode: 'live',
    batchDate,
    islandId,
    modelId: usedModel,
    publishedCount: outcome.published.length,
    pendingReviewCount: outcome.pendingReview.length,
    rejectedCount: outcome.rejected.length,
  };
}
