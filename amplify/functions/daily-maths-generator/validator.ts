/**
 * LOCAL-ONLY validator & batch generator for daily Amazon Bedrock maths questions.
 *
 * IMPORTANT:
 * - NOT registered in amplify/backend.ts — zero AWS resources are created or deployed.
 * - Sends NO learner data to Bedrock.
 * - Never puts AWS credentials in the frontend app.
 * - Every published item MUST pass schema check, allowed KICD 2021 draft sub-strand check,
 *   deduplication check, and code-based numeric answer verification.
 * - Anything unverifiable is routed to `pendingReview` instead of `published`.
 */

export const ALLOWED_2021_SUB_STRANDS = new Set<string>([
  '1.1 Whole Numbers',
  '1.2 Factors',
  '1.3 Fractions',
  '1.4 Decimals',
  '1.5 Squares and Square Roots',
  '2.1 Algebraic Expressions',
  '2.2 Linear Equations',
  '2.3 Linear Inequalities',
  '3.1 Pythagorean Relationship',
  '3.2 Length',
  '3.3 Area',
  '3.4 Volume and Capacity',
  '3.5 Time, Distance and Speed',
  '3.6 Temperature',
  '3.7 Money',
  '4.1 Angles',
  '4.2 Geometrical Constructions',
  '5.1 Data Handling',
]);

export interface DailyMathsQuestionCandidate {
  id: string;
  islandId: string;
  curriculumVersion: 'kicd-2021-draft';
  strand: string;
  subStrand: string;
  learningOutcome: string;
  tier: 'gentle' | 'standard' | 'challenge';
  prompt: string;
  promptSw: string;
  options: string[];
  optionsSw: string[];
  correctAnswer: number;
  hint: string;
  hintSw: string;
  explanation: string;
  explanationSw: string;
  /** Optional safe arithmetic expression (digits, + - * / ( ) spaces only) to verify answer in code. */
  verificationExpr?: string;
  expectedNumericAnswer?: number;
}

export interface ValidationOutcome {
  published: DailyMathsQuestionCandidate[];
  pendingReview: Array<{ item: DailyMathsQuestionCandidate; reason: string }>;
  rejected: Array<{ item: Partial<DailyMathsQuestionCandidate>; reason: string }>;
}

/**
 * Safely evaluates basic arithmetic (`+`, `-`, `*`, `/`, parentheses, decimals)
 * without using `eval` or `Function`.
 */
export function evaluateSafeArithmetic(expr: string): number | null {
  const cleaned = expr.replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').trim();
  if (!cleaned || !/^[0-9+\-*/().\s]+$/.test(cleaned)) return null;

  const tokens = cleaned.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
  if (!tokens) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseFactor();
      if (right === null || (op === '/' && right === 0)) return null;
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };

  const parseFactor = (): number | null => {
    const t = peek();
    if (!t) return null;
    if (t === '(') {
      consume();
      const val = parseExpr();
      if (val === null || consume() !== ')') return null;
      return val;
    }
    if (t === '-') {
      consume();
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (/^\d+(?:\.\d+)?$/.test(t)) {
      consume();
      return Number(t);
    }
    return null;
  };

  const result = parseExpr();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) return null;
  return result;
}

export function validateDailyMathsBatch(
  candidates: DailyMathsQuestionCandidate[],
  existingPromptHashes: Set<string> = new Set()
): ValidationOutcome {
  const published: DailyMathsQuestionCandidate[] = [];
  const pendingReview: Array<{ item: DailyMathsQuestionCandidate; reason: string }> = [];
  const rejected: Array<{ item: Partial<DailyMathsQuestionCandidate>; reason: string }> = [];
  const seen = new Set(existingPromptHashes);

  for (const item of candidates) {
    if (!item || typeof item !== 'object') {
      rejected.push({ item, reason: 'Invalid item object' });
      continue;
    }
    if (item.curriculumVersion !== 'kicd-2021-draft') {
      rejected.push({ item, reason: 'Invalid curriculumVersion (must be kicd-2021-draft)' });
      continue;
    }
    if (!ALLOWED_2021_SUB_STRANDS.has(item.subStrand)) {
      rejected.push({ item, reason: `Unknown 2021 draft subStrand: ${item.subStrand}` });
      continue;
    }
    if (!item.prompt?.trim() || !item.promptSw?.trim() || !item.hint?.trim() || !item.hintSw?.trim()) {
      rejected.push({ item, reason: 'Missing required English or Kiswahili text' });
      continue;
    }
    if (
      !Array.isArray(item.options) || item.options.length < 3 ||
      !Array.isArray(item.optionsSw) || item.optionsSw.length !== item.options.length
    ) {
      rejected.push({ item, reason: 'Invalid or misaligned EN/SW options' });
      continue;
    }
    if (typeof item.correctAnswer !== 'number' || item.correctAnswer < 0 || item.correctAnswer >= item.options.length) {
      rejected.push({ item, reason: 'correctAnswer index out of range' });
      continue;
    }
    if (new Set(item.options.map(o => o.trim().toLowerCase())).size !== item.options.length) {
      rejected.push({ item, reason: 'Duplicate option values' });
      continue;
    }
    const promptKey = item.prompt.trim().toLowerCase();
    if (seen.has(promptKey)) {
      rejected.push({ item, reason: 'Duplicate prompt' });
      continue;
    }
    seen.add(promptKey);

    if (!item.verificationExpr || typeof item.expectedNumericAnswer !== 'number') {
      pendingReview.push({
        item,
        reason: 'No machine-verifiable arithmetic expression provided; held for teacher review.',
      });
      continue;
    }

    const computed = evaluateSafeArithmetic(item.verificationExpr);
    if (computed === null || Math.abs(computed - item.expectedNumericAnswer) > 1e-6) {
      pendingReview.push({
        item,
        reason: `Calculated answer (${computed}) does not match claimed answer (${item.expectedNumericAnswer}).`,
      });
      continue;
    }

    published.push(item);
  }

  return { published, pendingReview, rejected };
}
