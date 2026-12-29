/**
 * Validator & numeric-choice builder for daily Amazon Bedrock maths questions.
 *
 * - Registered in amplify/backend.ts with DAILY_GEN_ENABLED="false" by default.
 * - Sends NO learner data to Bedrock.
 * - Code calculates answers and verifies the marked choice against the computed result.
 * - Any item with mismatched answers (e.g. "40 + 2" marked as 41) or duplicate values
 *   is REJECTED cleanly.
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

export function extractNumericValue(optionText: string): number | null {
  const cleaned = optionText.replace(/,/g, '').replace(/−/g, '-').trim();
  // Mixed number e.g. "1 1/2"
  const mixed = cleaned.match(/(-?\d+)\s+(\d+)\s*\/\s*(\d+)/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (den === 0) return null;
    return whole < 0 ? whole - num / den : whole + num / den;
  }
  // Proper/improper fraction e.g. "3/4", "-5/2"
  const frac = cleaned.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (den === 0) return null;
    return num / den;
  }
  // Percentage e.g. "75%" -> 0.75 so it equals 3/4 and 0.75
  const pct = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*%$/);
  if (pct) {
    const num = Number(pct[1]) / 100;
    return Number.isFinite(num) ? num : null;
  }
  // Decimal or integer
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

/**
 * Code-calculated MCQ option builder: evaluates the arithmetic expression safely
 * and constructs 3 guaranteed-unique choices with the exact computed answer at index 0.
 */
export function buildVerifiedNumericMcq(
  verificationExpr: string,
  unitSuffix = ''
): { options: string[]; correctAnswer: number; expectedNumericAnswer: number } | null {
  const computed = evaluateSafeArithmetic(verificationExpr);
  if (computed === null) return null;
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))));
  const suffix = unitSuffix ? ` ${unitSuffix}` : '';
  const correct = `${fmt(computed)}${suffix}`;
  const d1 = `${fmt(computed + 1)}${suffix}`;
  const d2 = `${fmt(Math.max(0, computed - 2))}${suffix}`;
  const choices = [correct, d1, d2 === correct ? `${fmt(computed + 3)}${suffix}` : d2];
  return { options: choices, correctAnswer: 0, expectedNumericAnswer: computed };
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
    const numericOpts = item.options.map(o => extractNumericValue(o));
    if (numericOpts.every(n => n !== null) && new Set(numericOpts).size !== numericOpts.length) {
      rejected.push({ item, reason: 'Duplicate numeric option values' });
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
      rejected.push({
        item,
        reason: `Calculated answer (${computed}) does not match expectedNumericAnswer (${item.expectedNumericAnswer}).`,
      });
      continue;
    }

    const markedNumeric = extractNumericValue(item.options[item.correctAnswer]);
    if (markedNumeric !== null && Math.abs(markedNumeric - computed) > 1e-6) {
      rejected.push({
        item,
        reason: `Marked choice "${item.options[item.correctAnswer]}" does not match calculated answer (${computed}).`,
      });
      continue;
    }

    published.push(item);
  }

  return { published, pendingReview, rejected };
}
