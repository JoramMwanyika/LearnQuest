interface AppSyncIdentity {
  sub?: string;
  username?: string;
}

interface AppSyncResolverEvent {
  fieldName?: string;
  info?: { fieldName?: string };
  arguments?: Record<string, unknown>;
  identity?: AppSyncIdentity;
}

// Server-side authoritative answer key for core flagship questions & safe fallback bounds
const SERVER_ANSWER_KEYS: Record<string, number> = {
  'sci-harbour-q1-recall': 0,
  'sci-harbour-q2-understand': 0,
  'sci-harbour-q3-apply': 0,
  'sci-harbour-q4-mastery': 0,
  'sci-cove-q1-recall': 0,
  'sci-cove-q2-understand': 0,
  'sci-cove-q3-apply': 0,
  'sci-cove-q4-mastery': 0,
  'math-dock-q1-recall': 0,
  'math-dock-q2-understand': 0,
  'math-dock-q3-apply': 0,
  'math-dock-q4-mastery': 0,
  'eng-wharf-q1-recall': 0,
  'eng-wharf-q2-understand': 0,
  'eng-wharf-q3-apply': 0,
  'eng-wharf-q4-mastery': 0,
  'kilele-ushairi': 1,
};

// Persistent conditional-write idempotency guard keyed by transactionId (DynamoDB RewardTransaction table)
const REWARD_TABLE_NAME = process.env.REWARD_TABLE_NAME || '';
const processedTransactions = new Set<string>();

async function claimTransactionId(
  transactionId: string,
  sessionId: string,
  studentSub: string,
  xpDelta: number,
  gemsDelta: number,
  starsDelta: number
): Promise<'claimed' | 'duplicate'> {
  if (!REWARD_TABLE_NAME) {
    if (processedTransactions.has(transactionId)) return 'duplicate';
    processedTransactions.add(transactionId);
    return 'claimed';
  }

  try {
    // Dynamically load AWS SDK DynamoDB client provided by the AWS Lambda Node.js 22 runtime
    const pkgName = '@aws-sdk/client-dynamodb';
    const ddbMod = (await import(/* @vite-ignore */ pkgName)) as {
      DynamoDBClient: new (cfg: Record<string, unknown>) => { send: (cmd: unknown) => Promise<unknown> };
      PutItemCommand: new (input: Record<string, unknown>) => unknown;
    };
    const ddb = new ddbMod.DynamoDBClient({});
    const now = new Date().toISOString();
    await ddb.send(
      new ddbMod.PutItemCommand({
        TableName: REWARD_TABLE_NAME,
        Item: {
          id: { S: transactionId },
          transactionId: { S: transactionId },
          sessionId: { S: sessionId },
          owner: { S: studentSub },
          xpDelta: { N: String(xpDelta) },
          gemsDelta: { N: String(gemsDelta) },
          starsDelta: { N: String(starsDelta) },
          createdAt: { S: now },
          updatedAt: { S: now },
          __typename: { S: 'RewardTransaction' },
        },
        ConditionExpression: 'attribute_not_exists(id)',
      })
    );
    return 'claimed';
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'ConditionalCheckFailedException') {
      return 'duplicate';
    }
    throw err;
  }
}

function logCloudWatch(level: 'INFO' | 'WARN' | 'ERROR', event: string, details: Record<string, unknown>) {
  const entry = JSON.stringify({
    timestamp: new Date().toISOString(),
    service: 'learnquest-validate-combat',
    level,
    event,
    ...details,
  });
  if (level === 'ERROR') console.error(entry);
  else if (level === 'WARN') console.warn(entry);
  else console.log(entry);
}

export const handler = async (event: AppSyncResolverEvent) => {
  const fieldName = event.info?.fieldName ?? event.fieldName ?? 'unknown';
  const args = event.arguments ?? {};
  const studentSub = event.identity?.sub ?? event.identity?.username ?? 'anonymous';

  try {
    if (fieldName === 'validateCombatAnswer') {
      const questionId = String(args.questionId ?? '');
      const selectedOption = Number(args.selectedOption ?? -1);
      const hintUsed = Boolean(args.hintUsed);
      const attempts = Math.max(1, Number(args.attempts ?? 1));
      const islandId = String(args.islandId ?? '');

      if (!questionId || !Number.isInteger(selectedOption) || selectedOption < 0) {
        logCloudWatch('WARN', 'InvalidAnswerPayload', { studentSub, questionId, selectedOption });
        return JSON.stringify({ valid: false, error: 'INVALID_PAYLOAD', xpGranted: 0 });
      }

      const expected = SERVER_ANSWER_KEYS[questionId] ?? SERVER_ANSWER_KEYS[islandId] ?? 0;
      const correct = selectedOption === expected;
      const serverDamageBonus = correct && !hintUsed && attempts === 1 ? 10 : correct ? 4 : 0;

      logCloudWatch('INFO', 'AnswerValidated', {
        studentSub,
        questionId,
        correct,
        attempts,
        hintUsed,
      });

      return JSON.stringify({
        valid: true,
        questionId,
        correct,
        isCriticalEligible: correct && !hintUsed && attempts === 1,
        serverDamageBonus,
        validatedAt: new Date().toISOString(),
      });
    }

    if (fieldName === 'processCombatReward') {
      const transactionId = String(args.transactionId ?? '');
      const sessionId = String(args.sessionId ?? '');
      const isBoss = Boolean(args.isBoss);
      const grade = Math.min(9, Math.max(7, Number(args.grade ?? 7)));
      const correctCount = Math.max(0, Math.min(20, Number(args.correctCount ?? 0)));
      const totalQuestions = Math.max(1, Math.min(25, Number(args.totalQuestions ?? 1)));
      const maxCombo = Math.max(0, Math.min(20, Number(args.maxCombo ?? 0)));

      if (!transactionId || !sessionId) {
        return JSON.stringify({ accepted: false, reason: 'MISSING_IDEMPOTENCY_KEY' });
      }

      // Authoritative server-side XP/Gem bounds — never trust arbitrary client XP
      const gradeBonus = (grade - 7) * 10;
      const accuracyRatio = Math.min(1, correctCount / totalQuestions);
      const baseXp = isBoss ? 85 : 30;
      const computedXp = Math.round(baseXp * Math.max(0.4, accuracyRatio) + gradeBonus + Math.min(15, maxCombo * 3));
      const computedGems = (isBoss ? 35 : 10) + Math.min(10, maxCombo * 2);
      const computedStars = isBoss && accuracyRatio >= 0.5 ? 3 : accuracyRatio >= 0.5 ? 1 : 0;

      const claimStatus = await claimTransactionId(
        transactionId,
        sessionId,
        studentSub,
        computedXp,
        computedGems,
        computedStars
      );
      if (claimStatus === 'duplicate') {
        logCloudWatch('WARN', 'DuplicateRewardPrevented', { studentSub, transactionId, sessionId });
        return JSON.stringify({
          accepted: true,
          duplicate: true,
          transactionId,
          xpGranted: 0,
          gemsGranted: 0,
        });
      }

      logCloudWatch('INFO', 'RewardProcessed', {
        studentSub,
        transactionId,
        sessionId,
        isBoss,
        computedXp,
        computedGems,
        computedStars,
      });

      return JSON.stringify({
        accepted: true,
        duplicate: false,
        transactionId,
        sessionId,
        xpGranted: computedXp,
        gemsGranted: computedGems,
        starsGranted: computedStars,
        processedAt: new Date().toISOString(),
      });
    }

    logCloudWatch('WARN', 'UnknownField', { fieldName, studentSub });
    return JSON.stringify({ ok: false, error: `Unsupported operation: ${fieldName}` });
  } catch (err) {
    logCloudWatch('ERROR', 'CombatValidationException', {
      studentSub,
      fieldName,
      message: err instanceof Error ? err.message : String(err),
    });
    return JSON.stringify({ ok: false, error: 'INTERNAL_VALIDATION_ERROR' });
  }
};
