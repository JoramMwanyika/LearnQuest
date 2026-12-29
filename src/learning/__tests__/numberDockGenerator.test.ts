import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { NUMBER_DOCK_TIER_POOLS } from '../numberDockQuest';
import {
  normalizeQuestionSignature,
  numberToWordsSw,
} from '../generators/numberDockGenerator';
import { buildQuestPackFromPool } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import {
  loadLatestDailyMathsBatch,
  loadSeenQuestionIds,
  markQuestionSeen,
  saveDailyMathsBatch,
} from '../../offline/db';
import {
  evaluateSafeArithmetic,
  extractNumericValue,
  validateDailyMathsBatch,
} from '../../../amplify/functions/daily-maths-generator/validator';

const TIERS: AdaptiveTier[] = ['gentle', 'standard', 'challenge'];
const EXPECTED_OUTCOMES = [
  '1.1a', '1.1b', '1.1c', '1.1d', '1.1e', '1.1f', '1.1g',
  '1.2a', '1.2b', '1.2c', '1.2d',
];
const ENGLISH_NUMBER_WORDS_RE =
  /\b(million|thousand|hundred|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)\b/i;

describe('Number Dock parametric generator (KICD 2021 DRAFT)', () => {
  it('has NO (Set N) or (Check #N) labels and >= 100 truly distinct questions per tier', () => {
    for (const tier of TIERS) {
      const pool = NUMBER_DOCK_TIER_POOLS[tier];
      expect(pool.length).toBeGreaterThanOrEqual(100);
      const signatures = new Set<string>();
      for (const q of pool) {
        expect(q.prompt).not.toMatch(/\((?:set|check)\s*#?\d+\)/i);
        expect(q.promptSw).not.toMatch(/\((?:seti|swali)\s*#?\d+\)/i);
        const sig = normalizeQuestionSignature(q);
        expect(signatures.has(sig), `Duplicate normalized question in ${tier}: ${q.id}`).toBe(false);
        signatures.add(sig);
      }
      expect(signatures.size).toBeGreaterThanOrEqual(100);
    }
  });

  it('writes real Kiswahili number words in 1.1b and 1.1c prompts, options, hints, and explanations', () => {
    expect(numberToWordsSw(62090)).toContain('elfu');
    expect(numberToWordsSw(62090)).toContain('sitini na mbili');
    expect(numberToWordsSw(62090)).toContain('tisini');

    for (const tier of TIERS) {
      const items = NUMBER_DOCK_TIER_POOLS[tier].filter(q =>
        q.learningOutcome?.startsWith('1.1b:') || q.learningOutcome?.startsWith('1.1c:')
      );
      expect(items.length).toBeGreaterThanOrEqual(20);
      for (const q of items) {
        expect(q.promptSw, q.id).not.toMatch(ENGLISH_NUMBER_WORDS_RE);
        expect(q.hintSw, q.id).not.toMatch(ENGLISH_NUMBER_WORDS_RE);
        expect(q.explanationSw, q.id).not.toMatch(ENGLISH_NUMBER_WORDS_RE);
        for (const opt of q.optionsSw ?? []) {
          expect(opt, q.id).not.toMatch(ENGLISH_NUMBER_WORDS_RE);
        }
      }
    }
  });

  it('tags every question with kicd-2021-draft metadata and has >= 10 real items for every outcome (incl. 1.2c)', () => {
    for (const tier of TIERS) {
      const pool = NUMBER_DOCK_TIER_POOLS[tier];
      const counts = new Map<string, number>();
      for (const q of pool) {
        expect(q.curriculumVersion).toBe('kicd-2021-draft');
        expect(q.strand).toBe('1.0 Numbers');
        expect(['1.1 Whole Numbers', '1.2 Factors']).toContain(q.subStrand);
        expect(q.learningOutcome).toBeTruthy();
        expect(q.tier).toBe(tier);
        expect(q.reviewStatus).toBe('draft-kicd-review');
        const code = q.learningOutcome!.split(':')[0].trim();
        counts.set(code, (counts.get(code) ?? 0) + 1);
      }
      for (const outcome of EXPECTED_OUTCOMES) {
        expect(counts.get(outcome) ?? 0, `tier ${tier} ${outcome}`).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it('has complete bilingual text, valid answer indexes, unique options, and misconception feedback', () => {
    for (const tier of TIERS) {
      for (const q of NUMBER_DOCK_TIER_POOLS[tier]) {
        expect(q.prompt.trim().length).toBeGreaterThan(0);
        expect(q.promptSw.trim().length).toBeGreaterThan(0);
        expect(q.hint.trim().length).toBeGreaterThan(0);
        expect(q.hintSw.trim().length).toBeGreaterThan(0);
        expect(q.explanation.trim().length).toBeGreaterThan(0);
        expect(q.explanationSw.trim().length).toBeGreaterThan(0);
        if (q.kind === 'mcq') {
          expect(q.options?.length).toBe(3);
          expect(q.optionsSw?.length).toBe(3);
          expect(new Set(q.options!.map(o => o.trim().toLowerCase())).size, `${q.id}: ${JSON.stringify(q.options)}`).toBe(3);
          expect(q.correctAnswer).toBeGreaterThanOrEqual(0);
          expect(q.correctAnswer).toBeLessThan(q.options!.length);
          for (let i = 0; i < q.options!.length; i += 1) {
            if (i === q.correctAnswer) continue;
            const fb = q.wrongOptionFeedback?.[i];
            expect(fb?.misconceptionId, `${q.id} opt ${i}`).toBeTruthy();
            expect(fb?.explanation, `${q.id} opt ${i}`).toBeTruthy();
            expect(fb?.explanationSw, `${q.id} opt ${i}`).toBeTruthy();
          }
        } else if (q.kind === 'order') {
          expect(q.orderSteps?.length, q.id).toBeGreaterThanOrEqual(3);
          expect(q.orderStepsSw?.length, q.id).toBe(q.orderSteps!.length);
        } else if (q.kind === 'match') {
          expect(q.matchPairs?.length, q.id).toBeGreaterThanOrEqual(3);
        } else {
          expect(q.acceptedAnswers?.length, q.id).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });

  it('serves no repeats within a quest pack and persists seen IDs and daily batches in Dexie v8', async () => {
    const pack1 = buildQuestPackFromPool('maths', 'number-dock', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 42,
    });
    expect(pack1).not.toBeNull();
    const firstIds = [
      ...pack1!.checkpoints['trail-gate'],
      ...pack1!.checkpoints['puzzle-ruins'],
      ...pack1!.checkpoints['guardian-bridge'],
      ...pack1!.checkpoints['final-crate'],
      ...pack1!.retryPool,
    ].map(q => q.id);
    expect(new Set(firstIds).size).toBe(firstIds.length);

    for (const id of firstIds) {
      await markQuestionSeen('number-dock', 'standard', id);
    }
    const persistedSeen = await loadSeenQuestionIds('number-dock');
    const pack2 = buildQuestPackFromPool('maths', 'number-dock', [], {
      targetTier: 'standard',
      targetDifficulty: 2,
      reviewObjectiveIds: [],
      shuffleSeed: 43,
      seenQuestionIds: persistedSeen,
    });
    const secondIds = [
      ...pack2!.checkpoints['trail-gate'],
      ...pack2!.checkpoints['puzzle-ruins'],
      ...pack2!.checkpoints['guardian-bridge'],
      ...pack2!.checkpoints['final-crate'],
    ].map(q => q.id);
    for (const id of secondIds) {
      expect(firstIds.includes(id), `Expected unseen question, got repeat ${id}`).toBe(false);
    }

    await saveDailyMathsBatch({
      batchDate: '2026-12-28',
      curriculumVersion: 'kicd-2021-draft',
      islandId: 'number-dock',
      questionsJson: '[]',
      downloadedAt: new Date().toISOString(),
    });
    const cached = await loadLatestDailyMathsBatch('number-dock');
    expect(cached?.batchDate).toBe('2026-12-28');
  });
});

describe('Daily Bedrock maths validator (local only)', () => {
  it('evaluates safe arithmetic without eval and parses fractions, decimals, and percentages', () => {
    expect(evaluateSafeArithmetic('12 + 5 * 4')).toBe(32);
    expect(evaluateSafeArithmetic('(12 + 5) * 4')).toBe(68);
    expect(evaluateSafeArithmetic('100 ÷ 4 − 7')).toBe(18);
    expect(evaluateSafeArithmetic('process.exit(1)')).toBeNull();
    expect(extractNumericValue('3/4')).toBeCloseTo(0.75);
    expect(extractNumericValue('1 1/2')).toBeCloseTo(1.5);
    expect(extractNumericValue('0.75')).toBeCloseTo(0.75);
    expect(extractNumericValue('75%')).toBeCloseTo(0.75);
    expect(extractNumericValue('75%')).toBeCloseTo(extractNumericValue('0.75')!);
  });

  it('publishes verified items and holds unverifiable or mismatched items for review', () => {
    const base = {
      islandId: 'number-dock',
      curriculumVersion: 'kicd-2021-draft' as const,
      strand: '1.0 Numbers',
      subStrand: '1.1 Whole Numbers',
      learningOutcome: '1.1f: Apply operations of whole numbers',
      tier: 'standard' as const,
      prompt: 'Calculate 12 + 5 × 4.',
      promptSw: 'Kokotoa 12 + 5 × 4.',
      options: ['32', '68', '21'],
      optionsSw: ['32', '68', '21'],
      correctAnswer: 0,
      hint: 'Multiply first.',
      hintSw: 'Zidisha kwanza.',
      explanation: '12 + 20 = 32.',
      explanationSw: '12 + 20 = 32.',
    };

    const outcome = validateDailyMathsBatch([
      { ...base, id: 'ok-1', verificationExpr: '12 + 5 * 4', expectedNumericAnswer: 32 },
      { ...base, id: 'bad-math', prompt: 'Calculate 12 + 6 × 4.', verificationExpr: '12 + 6 * 4', expectedNumericAnswer: 99 },
      { ...base, id: 'wrong-marked-41', prompt: 'Calculate 40 + 2.', options: ['41', '42', '43'], optionsSw: ['41', '42', '43'], correctAnswer: 0, verificationExpr: '40 + 2', expectedNumericAnswer: 42 },
      { ...base, id: 'dup-numeric', prompt: 'Calculate 2 + 2.', options: ['4', '4.0', '5'], optionsSw: ['4', '4.0', '5'], correctAnswer: 0, verificationExpr: '2 + 2', expectedNumericAnswer: 4 },
      { ...base, id: 'unverifiable', prompt: 'Name a prime factor concept.' },
      { ...base, id: 'bad-strand', prompt: 'Unknown strand item', subStrand: '9.9 Fake' },
    ]);

    expect(outcome.published.map(p => p.id)).toEqual(['ok-1']);
    expect(outcome.pendingReview.map(p => p.item.id)).toEqual(['unverifiable']);
    expect(outcome.rejected.map(r => r.item.id)).toEqual(['bad-math', 'wrong-marked-41', 'dup-numeric', 'bad-strand']);
  });
});
