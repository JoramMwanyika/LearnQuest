import type { QuestActivityItem } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import { normalizeQuestionSignature } from './numberDockGenerator';
import {
  CHECKPOINTS,
  NAMES,
  TOWNS,
  fmtFrac,
  makeActivity,
  makeUniqueMcq,
  seededRand,
} from './shared';

/**
 * Fraction Falls (Grade 7 Mathematics — KICD 2021 DRAFT)
 * Strand 1.0: Numbers
 *   - 1.3 Fractions (1.3a–1.3h: compare, add, subtract, multiply, reciprocals,
 *     divide, whole ÷ fraction, fraction sequences)
 *   - 1.4 Decimals (1.4a–1.4c: place/total value, multiply, divide)
 *   - 1.5 Squares and Square Roots (1.5a–1.5b: squares & square roots of whole
 *     numbers, fractions, and decimals)
 *
 * Replaces earlier percentages/ratios which belong under 3.7 Money (or outside
 * the 2021 draft Grade 7 Numbers strand).
 */
const STRAND = '1.0 Numbers';
const SUB_FRAC = '1.3 Fractions';
const SUB_DEC = '1.4 Decimals';
const SUB_SQ = '1.5 Squares and Square Roots';

type OutcomeTag =
  | '1.3a' | '1.3b' | '1.3c' | '1.3d' | '1.3e' | '1.3f' | '1.3g' | '1.3h'
  | '1.4a' | '1.4b' | '1.4c'
  | '1.5a' | '1.5b';

const OUTCOME_TEXT: Record<OutcomeTag, string> = {
  '1.3a': 'Compare fractions in different situations',
  '1.3b': 'Add fractions in different situations',
  '1.3c': 'Subtract fractions in different situations',
  '1.3d': 'Multiply fractions by a whole number, fraction and mixed number in real life situations',
  '1.3e': 'Identify the reciprocals of fractions in different situations',
  '1.3f': 'Divide fractions by a whole number, fraction and mixed fraction in real life situations',
  '1.3g': 'Divide a whole number by fractions in different situations',
  '1.3h': 'Identify number sequence involving fractions in different situations',
  '1.4a': 'Identify the place value and total value of digits in decimals in real life',
  '1.4b': 'Multiply decimals by a whole number and by a decimal in real life situations',
  '1.4c': 'Divide decimals by a whole number and by a decimal in real life situations',
  '1.5a': 'Determine the squares of whole numbers, fractions and decimals by multiplication',
  '1.5b': 'Determine the square roots of whole numbers, fractions and decimals of perfect squares',
};

const OUTCOMES: OutcomeTag[] = [
  '1.3a', '1.3b', '1.3c', '1.3d', '1.3e', '1.3f', '1.3g', '1.3h',
  '1.4a', '1.4b', '1.4c',
  '1.5a', '1.5b',
];

const DEC_PLACE_EN = ['tenths', 'hundredths', 'thousandths', 'ten-thousandths'];
const DEC_PLACE_SW = ['sehemu ya kumi', 'sehemu ya mia', 'sehemu ya elfu', 'sehemu ya kumi elfu'];

function buildTierItems(tier: AdaptiveTier, targetPerOutcome = 9): QuestActivityItem[] {
  const seed = tier === 'gentle' ? 4111 : tier === 'standard' ? 5227 : 6337;
  const rand = seededRand(seed);
  const diff = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const prefix = tier === 'gentle' ? 'ff2-g' : tier === 'standard' ? 'ff2-s' : 'ff2-c';
  const items: QuestActivityItem[] = [];
  const used = new Set<string>();
  let seq = 1;

  const pushUnique = (item: QuestActivityItem): boolean => {
    if (!item.options || item.options.length !== 3) return false;
    if (new Set(item.options.map(o => o.trim().toLowerCase())).size !== 3) return false;
    const sig = normalizeQuestionSignature(item);
    if (used.has(sig)) return false;
    used.add(sig);
    items.push(item);
    return true;
  };

  for (const outcome of OUTCOMES) {
    let count = 0;
    let guard = 0;
    while (count < targetPerOutcome && guard < 400) {
      guard += 1;
      const cp = CHECKPOINTS[items.length % CHECKPOINTS.length];
      const name = NAMES[(count + seq) % NAMES.length];
      const town = TOWNS[(count + seq * 2) % TOWNS.length];
      const id = `${prefix}-${seq}`;
      const subStrand = outcome.startsWith('1.3')
        ? SUB_FRAC
        : outcome.startsWith('1.4')
          ? SUB_DEC
          : SUB_SQ;

      let candidate: QuestActivityItem | null = null;

      if (outcome === '1.3a') {
        const d1 = tier === 'gentle' ? 3 + Math.floor(rand() * 5) : 4 + Math.floor(rand() * 8);
        const d2 = d1 + 1 + Math.floor(rand() * 4);
        const n1 = 1 + Math.floor(rand() * (d1 - 1));
        const n2 = 1 + Math.floor(rand() * (d2 - 1));
        const v1 = n1 / d1;
        const v2 = n2 / d2;
        if (Math.abs(v1 - v2) < 1e-6) continue;
        const larger = v1 > v2 ? `${n1}/${d1}` : `${n2}/${d2}`;
        const smaller = v1 > v2 ? `${n2}/${d2}` : `${n1}/${d1}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Comparing Fractions', topicSw: 'Kulinganisha Sehemu',
          prompt: `${name} shares sugarcane in ${town}. Which fraction is larger: ${n1}/${d1} or ${n2}/${d2}?`,
          promptSw: `${name} anagawa miwa mjini ${town}. Ni sehemu ipi kubwa zaidi: ${n1}/${d1} au ${n2}/${d2}?`,
          hint: 'Use a common denominator or compare each fraction as a decimal.',
          hintSw: 'Tumia kigawanyo kimoja cha pamoja au linganisha kila sehemu kama desimali.',
          explanation: `${larger} is larger than ${smaller} because ${Math.max(v1, v2).toFixed(3)} > ${Math.min(v1, v2).toFixed(3)}.`,
          explanationSw: `${larger} ni kubwa kuliko ${smaller}.`,
          mcq: makeUniqueMcq(larger, larger, [
            { en: smaller, sw: smaller, id: 'larger-denominator-mistake', whyEn: 'A larger denominator does not automatically make a bigger fraction.', whySw: 'Kigawanyo kikubwa hakimaanishi sehemu kubwa zaidi.' },
            { en: 'They are equal', sw: 'Ziko sawa', id: 'false-fraction-equivalence', whyEn: 'Cross-multiply to check: the two products are not equal.', whySw: 'Zidisha kwa msalaba kuthibitisha kuwa haziko sawa.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.3b') {
        const d1 = tier === 'gentle' ? 4 + Math.floor(rand() * 5) : 3 + Math.floor(rand() * 7);
        const d2 = tier === 'gentle' ? d1 : 2 + Math.floor(rand() * 7);
        const n1 = 1 + Math.floor(rand() * (d1 - 1));
        const n2 = 1 + Math.floor(rand() * (d2 - 1));
        const ans = fmtFrac(n1 * d2 + n2 * d1, d1 * d2);
        const wrongAddDen = fmtFrac(n1 + n2, d1 + d2);
        const wrongSub = fmtFrac(Math.max(1, Math.abs(n1 * d2 - n2 * d1)), d1 * d2);
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Adding Fractions', topicSw: 'Kujumlisha Sehemu',
          prompt: `Add the fractions: ${n1}/${d1} + ${n2}/${d2}.`,
          promptSw: `Jumlisha sehemu hizi: ${n1}/${d1} + ${n2}/${d2}.`,
          hint: 'Make the denominators equal first, then add the numerators.',
          hintSw: 'Fanya vigawanyo viwe sawa kwanza, kisha jumlisha namba za juu.',
          explanation: `${n1}/${d1} + ${n2}/${d2} = ${ans} in simplest form.`,
          explanationSw: `${n1}/${d1} + ${n2}/${d2} = ${ans}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: wrongAddDen, sw: wrongAddDen, id: 'added-denominators', whyEn: 'Do not add the denominators together when adding fractions.', whySw: 'Usijumlishe vigawanyo unapojumlisha sehemu.' },
            { en: wrongSub, sw: wrongSub, id: 'subtracted-instead-of-add', whyEn: 'The question asks you to add (+), not subtract (−).', whySw: 'Swali linaomba kujumlisha (+), si kutoa (−).' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.3c') {
        const d = tier === 'gentle' ? 4 + Math.floor(rand() * 7) : 5 + Math.floor(rand() * 9);
        const n1 = 2 + Math.floor(rand() * (d - 2));
        const n2 = 1 + Math.floor(rand() * (n1 - 1));
        const d2 = tier === 'challenge' ? Math.max(2, d - 1) : d;
        const num = n1 * d2 - n2 * d;
        if (num <= 0) continue;
        const ans = fmtFrac(num, d * d2);
        const wrongAdd = fmtFrac(n1 * d2 + n2 * d, d * d2);
        const wrongDen = fmtFrac(Math.max(1, n1 - n2), d + d2);
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Subtracting Fractions', topicSw: 'Kutoa Sehemu',
          prompt: `Subtract: ${n1}/${d} − ${n2}/${d2}.`,
          promptSw: `Toa: ${n1}/${d} − ${n2}/${d2}.`,
          hint: 'Use a common denominator and subtract the numerators.',
          hintSw: 'Tumia kigawanyo cha pamoja kisha utoe namba za juu.',
          explanation: `${n1}/${d} − ${n2}/${d2} = ${ans}.`,
          explanationSw: `${n1}/${d} − ${n2}/${d2} = ${ans}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: wrongAdd, sw: wrongAdd, id: 'added-instead-of-subtract', whyEn: 'Check the sign: subtract instead of adding.', whySw: 'Angalia alama: toa badala ya kujumlisha.' },
            { en: wrongDen, sw: wrongDen, id: 'added-denominators-sub', whyEn: 'Keep the common denominator when subtracting.', whySw: 'Baki na kigawanyo cha pamoja unapotoa.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.3d') {
        const w = tier === 'gentle' ? 2 + Math.floor(rand() * 5) : 3 + Math.floor(rand() * 7);
        const d = 3 + Math.floor(rand() * 7);
        const n = 1 + Math.floor(rand() * (d - 1));
        const ans = fmtFrac(w * n, d);
        const wrongBoth = fmtFrac(w * n, w * d);
        const wrongAdd = fmtFrac(w + n, d);
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Multiplying Fractions', topicSw: 'Kuzidisha Sehemu',
          prompt: `Work out: ${w} × ${n}/${d}. Give your answer in simplest form.`,
          promptSw: `Kokotoa: ${w} × ${n}/${d}. Toa jibu katika hali rahisi.`,
          hint: 'Multiply the whole number by the numerator only, then simplify.',
          hintSw: 'Zidisha namba nzima kwa namba ya juu pekee, kisha rahisisha.',
          explanation: `${w} × ${n}/${d} = ${w * n}/${d} = ${ans}.`,
          explanationSw: `${w} × ${n}/${d} = ${ans}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: wrongBoth, sw: wrongBoth, id: 'multiplied-top-and-bottom', whyEn: 'Multiplying top and bottom by the same number leaves the fraction unchanged.', whySw: 'Kuzidisha juu na chini kwa namba moja hakubadilishi thamani ya sehemu.' },
            { en: wrongAdd, sw: wrongAdd, id: 'added-instead-of-multiply', whyEn: 'Multiply the numerator by the whole number, do not add them.', whySw: 'Zidisha namba ya juu, usijumlishe.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.3e') {
        const den = 2 + Math.floor(rand() * (tier === 'gentle' ? 8 : 14));
        const num = 1 + Math.floor(rand() * (den - 1));
        if (num === den) continue;
        const ans = fmtFrac(den, num);
        const same = fmtFrac(num, den);
        const wrongNeg = `-${fmtFrac(num, den)}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Reciprocals of Fractions', topicSw: 'Kinyume cha Sehemu',
          prompt: `What is the reciprocal of ${num}/${den}?`,
          promptSw: `Kinyume (reciprocal) cha sehemu ${num}/${den} ni kipi?`,
          hint: 'Swap the numerator and denominator so their product is 1.',
          hintSw: 'Badilisha nafasi ya namba ya juu na ya chini ili zao lao liwe 1.',
          explanation: `The reciprocal of ${num}/${den} is ${ans} because ${num}/${den} × ${ans} = 1.`,
          explanationSw: `Kinyume cha ${num}/${den} ni ${ans} kwa sababu zao lao ni 1.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: same, sw: same, id: 'did-not-invert', whyEn: 'Remember to flip the numerator and denominator.', whySw: 'Kumbuka kugeuza juu na chini.' },
            { en: wrongNeg, sw: wrongNeg, id: 'negated-instead-of-invert', whyEn: 'A reciprocal flips the fraction; it does not make it negative.', whySw: 'Kinyume hugeuza sehemu, hakiifanyi kuwa hasi.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.3f') {
        const a = 1 + Math.floor(rand() * 5);
        const b = a + 1 + Math.floor(rand() * 5);
        const c = 1 + Math.floor(rand() * 4);
        const d = c + 1 + Math.floor(rand() * 5);
        const ans = fmtFrac(a * d, b * c);
        const wrongMul = fmtFrac(a * c, b * d);
        const wrongFlip = fmtFrac(b * c, a * d);
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Dividing Fractions', topicSw: 'Kugawanya Sehemu',
          prompt: `Work out: ${a}/${b} ÷ ${c}/${d}.`,
          promptSw: `Kokotoa: ${a}/${b} ÷ ${c}/${d}.`,
          hint: 'Keep the first fraction, change ÷ to ×, and flip the second fraction.',
          hintSw: 'Baki na sehemu ya kwanza, badili ÷ kuwa ×, kisha geuza sehemu ya pili.',
          explanation: `${a}/${b} × ${d}/${c} = ${ans}.`,
          explanationSw: `${a}/${b} × ${d}/${c} = ${ans}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: wrongMul, sw: wrongMul, id: 'multiplied-without-flipping', whyEn: 'You multiplied directly without flipping the second fraction.', whySw: 'Umezidisha moja kwa moja bila kugeuza sehemu ya pili.' },
            { en: wrongFlip, sw: wrongFlip, id: 'flipped-first-fraction', whyEn: 'Flip the divisor (second fraction), not the first fraction.', whySw: 'Geuza sehemu ya pili, si ya kwanza.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.3g') {
        const w = 2 + Math.floor(rand() * (tier === 'gentle' ? 6 : 12));
        const d = 2 + Math.floor(rand() * 6);
        const n = tier === 'gentle' ? 1 : 1 + Math.floor(rand() * Math.min(3, d - 1));
        const ans = fmtFrac(w * d, n);
        const wrongMul = fmtFrac(w * n, d);
        const wrongSub = String(Math.max(1, w - 1));
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Whole Number ÷ Fraction', topicSw: 'Namba Nzima ÷ Sehemu',
          prompt: `A tailor in ${town} cuts ${w} m of cloth into pieces of ${n}/${d} m each. How many pieces? (Simplify if needed.)`,
          promptSw: `Fundi wa nguo mjini ${town} anakata mita ${w} za kitambaa katika vipande vya ${n}/${d} m. Atapata vipande vingapi?`,
          hint: 'Multiply the whole number by the reciprocal of the fraction.',
          hintSw: 'Zidisha namba nzima kwa kinyume cha sehemu.',
          explanation: `${w} ÷ ${n}/${d} = ${w} × ${d}/${n} = ${ans}.`,
          explanationSw: `${w} ÷ ${n}/${d} = ${ans}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: wrongMul, sw: wrongMul, id: 'multiplied-instead-of-divide', whyEn: 'To divide by a fraction, multiply by its reciprocal.', whySw: 'Ili kugawanya kwa sehemu, zidisha kwa kinyume chake.' },
            { en: wrongSub, sw: wrongSub, id: 'subtracted-whole-number', whyEn: 'Cutting into equal pieces is division, not subtraction.', whySw: 'Kukata vipande sawa ni kugawanya, si kutoa.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.3h') {
        const den = tier === 'gentle' ? 4 + Math.floor(rand() * 5) : 6 + Math.floor(rand() * 8);
        const start = 1 + Math.floor(rand() * 3);
        const step = tier === 'gentle' ? 1 : 2;
        const t1 = fmtFrac(start, den);
        const t2 = fmtFrac(start + step, den);
        const t3 = fmtFrac(start + 2 * step, den);
        const ans = fmtFrac(start + 3 * step, den);
        const w1 = fmtFrac(start + 4 * step, den);
        const w2 = fmtFrac(start + 2 * step + 1, den + 1);
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Fraction Sequences', topicSw: 'Mifuatano ya Sehemu',
          prompt: `What comes next in the fraction sequence: ${t1}, ${t2}, ${t3}, ___?`,
          promptSw: `Sehemu gani inafuata katika mfuatano huu: ${t1}, ${t2}, ${t3}, ___?`,
          hint: `Rewrite the fractions over denominator ${den} and find the constant jump.`,
          hintSw: `Andika sehemu zote kwa kigawanyo ${den} kisha utafute nyongeza.`,
          explanation: `Each step adds ${step}/${den}, so the next term is ${ans}.`,
          explanationSw: `Kila hatua inaongeza ${step}/${den}, hivyo jibu ni ${ans}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: w1, sw: w1, id: 'skipped-one-term', whyEn: 'You jumped two steps instead of one.', whySw: 'Umeruka hatua mbili badala ya moja.' },
            { en: w2, sw: w2, id: 'changed-denominator', whyEn: 'Keep the common step rule rather than adding 1 to the denominator.', whySw: 'Fuata nyongeza ya kawaida bila kuongeza 1 kwenye kigawanyo.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.4a') {
        const d1 = 1 + Math.floor(rand() * 8);
        const d2 = 1 + Math.floor(rand() * 8);
        const d3 = 1 + Math.floor(rand() * 8);
        if (d1 === d2 || d2 === d3 || d1 === d3) continue;
        const pos = Math.floor(rand() * 3); // 0=tenths,1=hundredths,2=thousandths
        const digits = [d1, d2, d3];
        const target = digits[pos];
        const numStr = `${1 + Math.floor(rand() * 9)}.${d1}${d2}${d3}`;
        const ans = DEC_PLACE_EN[pos];
        const ansSw = DEC_PLACE_SW[pos];
        const w1Pos = (pos + 1) % 3;
        const w2Pos = (pos + 2) % 3;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Decimal Place Value', topicSw: 'Thamani ya Mahali ya Desimali',
          prompt: `What is the place value of digit ${target} in ${numStr}?`,
          promptSw: `Thamani ya mahali ya tarakimu ${target} katika ${numStr} ni ipi?`,
          hint: 'Count places to the right of the decimal point: tenths, hundredths, thousandths.',
          hintSw: 'Hesabu nafasi kulia mwa nukta ya desimali: sehemu ya kumi, mia, elfu.',
          explanation: `Digit ${target} sits ${pos + 1} place(s) right of the decimal point, which is ${ans}.`,
          explanationSw: `Tarakimu ${target} iko kwenye nafasi ya ${ansSw}.`,
          mcq: makeUniqueMcq(ans, ansSw, [
            { en: DEC_PLACE_EN[w1Pos], sw: DEC_PLACE_SW[w1Pos], id: 'wrong-decimal-place', whyEn: 'Count the digits carefully after the decimal point.', whySw: 'Hesabu tarakimu kwa makini baada ya nukta.' },
            { en: DEC_PLACE_EN[w2Pos], sw: DEC_PLACE_SW[w2Pos], id: 'wrong-decimal-place-2', whyEn: 'Check the exact column after the decimal point.', whySw: 'Angalia safu sahihi baada ya nukta ya desimali.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.4b') {
        const a = Number(((1 + Math.floor(rand() * 25)) / 10).toFixed(1));
        const b = tier === 'gentle'
          ? 2 + Math.floor(rand() * 6)
          : Number(((2 + Math.floor(rand() * 19)) / 10).toFixed(1));
        const ans = Number((a * b).toFixed(2));
        const wrongShift = Number((ans * 10).toFixed(1));
        const wrongSmall = Number((ans / 10).toFixed(3));
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Multiplying Decimals', topicSw: 'Kuzidisha Desimali',
          prompt: `Multiply: ${a} × ${b}.`,
          promptSw: `Zidisha: ${a} × ${b}.`,
          hint: 'Multiply ignoring decimal points, then count total decimal places.',
          hintSw: 'Zidisha bila nukta kwanza, kisha rudisha jumla ya nafasi za desimali.',
          explanation: `${a} × ${b} = ${ans}.`,
          explanationSw: `${a} × ${b} = ${ans}.`,
          mcq: makeUniqueMcq(String(ans), String(ans), [
            { en: String(wrongShift), sw: String(wrongShift), id: 'decimal-point-right', whyEn: 'Check total decimal places; your decimal point is one place too far right.', whySw: 'Nukta ya desimali iko nafasi moja kulia zaidi.' },
            { en: String(wrongSmall), sw: String(wrongSmall), id: 'decimal-point-left', whyEn: 'Your decimal point is one place too far left.', whySw: 'Nukta ya desimali iko nafasi moja kushoto zaidi.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.4c') {
        const b = tier === 'gentle'
          ? 2 + Math.floor(rand() * 5)
          : Number(((2 + Math.floor(rand() * 8)) / 10).toFixed(1));
        const q = Number(((2 + Math.floor(rand() * 18)) / 10).toFixed(1));
        const dividend = Number((q * b).toFixed(2));
        const wrongShift = Number((q * 10).toFixed(1));
        const wrongSmall = Number((q / 10).toFixed(3));
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Dividing Decimals', topicSw: 'Kugawanya Desimali',
          prompt: `Divide: ${dividend} ÷ ${b}.`,
          promptSw: `Gawanya: ${dividend} ÷ ${b}.`,
          hint: 'Multiply both numbers by 10 if needed so the divisor is a whole number.',
          hintSw: 'Zidisha namba zote mbili kwa 10 ili kigawanyo kiwe namba nzima.',
          explanation: `${dividend} ÷ ${b} = ${q}.`,
          explanationSw: `${dividend} ÷ ${b} = ${q}.`,
          mcq: makeUniqueMcq(String(q), String(q), [
            { en: String(wrongShift), sw: String(wrongShift), id: 'decimal-div-shift-right', whyEn: 'Check the decimal place when converting the divisor.', whySw: 'Angalia nafasi ya desimali baada ya kugawanya.' },
            { en: String(wrongSmall), sw: String(wrongSmall), id: 'decimal-div-shift-left', whyEn: 'Your answer is ten times too small.', whySw: 'Jibu lako ni dogo mara kumi.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '1.5a') {
        const mode = count % 3;
        if (mode === 0) {
          const n = (tier === 'gentle' ? 3 : tier === 'standard' ? 11 : 18) + count;
          const ans = n * n;
          candidate = makeActivity({
            id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
            topic: 'Squares of Numbers', topicSw: 'Mraba wa Namba',
            prompt: `Calculate the square of ${n} (${n}²).`,
            promptSw: `Kokotoa mraba wa ${n} (${n}²).`,
            hint: 'A square means multiplying the number by itself.',
            hintSw: 'Mraba ni kuzidisha namba kwa yenyewe.',
            explanation: `${n} × ${n} = ${ans}.`,
            explanationSw: `${n} × ${n} = ${ans}.`,
            mcq: makeUniqueMcq(String(ans), String(ans), [
              { en: String(n * 2), sw: String(n * 2), id: 'doubled-instead-of-square', whyEn: 'Squaring is n × n, not n × 2.', whySw: 'Mraba ni n × n, si n × 2.' },
              { en: String(ans + n), sw: String(ans + n), id: 'square-arithmetic-error', whyEn: `Check ${n} × ${n} carefully.`, whySw: `Angalia ${n} × ${n} kwa makini.` },
            ]),
            difficulty: diff,
          });
        } else if (mode === 1) {
          const num = 1 + (count % 5);
          const den = num + 1 + Math.floor(rand() * 3);
          const ans = fmtFrac(num * num, den * den);
          const wrongTop = fmtFrac(num * 2, den * 2);
          const wrongHalf = fmtFrac(num * num, den);
          candidate = makeActivity({
            id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
            topic: 'Squares of Fractions', topicSw: 'Mraba wa Sehemu',
            prompt: `Find the square of the fraction ${num}/${den}.`,
            promptSw: `Tafuta mraba wa sehemu ${num}/${den}.`,
            hint: 'Square both the numerator and the denominator.',
            hintSw: 'Zidisha namba ya juu kwa yenyewe na ya chini kwa yenyewe.',
            explanation: `(${num}/${den})² = ${num * num}/${den * den} = ${ans}.`,
            explanationSw: `(${num}/${den})² = ${ans}.`,
            mcq: makeUniqueMcq(ans, ans, [
              { en: wrongTop, sw: wrongTop, id: 'doubled-fraction-instead-of-square', whyEn: 'Square top and bottom instead of multiplying by 2.', whySw: 'Tumia mraba juu na chini badala ya kuzidisha kwa 2.' },
              { en: wrongHalf, sw: wrongHalf, id: 'squared-numerator-only', whyEn: 'Remember to square the denominator too.', whySw: 'Kumbuka kupiga mraba kigawanyo pia.' },
            ]),
            difficulty: diff,
          });
        } else {
          const base = Number(((2 + (count % 8)) / 10).toFixed(1));
          const ans = Number((base * base).toFixed(2));
          const wrong = Number((base * 2).toFixed(1));
          const wrongShift = Number((ans * 10).toFixed(1));
          candidate = makeActivity({
            id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
            topic: 'Squares of Decimals', topicSw: 'Mraba wa Desimali',
            prompt: `Work out (${base})².`,
            promptSw: `Kokotoa (${base})².`,
            hint: `Multiply ${base} × ${base} and count two decimal places.`,
            hintSw: `Zidisha ${base} × ${base} na uhesabu nafasi mbili za desimali.`,
            explanation: `${base} × ${base} = ${ans}.`,
            explanationSw: `${base} × ${base} = ${ans}.`,
            mcq: makeUniqueMcq(String(ans), String(ans), [
              { en: String(wrong), sw: String(wrong), id: 'doubled-decimal-instead-of-square', whyEn: 'Squaring multiplies the decimal by itself, not by 2.', whySw: 'Mraba ni kuzidisha desimali kwa yenyewe, si kwa 2.' },
              { en: String(wrongShift), sw: String(wrongShift), id: 'decimal-square-place-error', whyEn: 'Watch the decimal place count: 1 place × 1 place gives 2 decimal places.', whySw: 'Nafasi 1 × nafasi 1 hutoa nafasi 2 za desimali.' },
            ]),
            difficulty: diff,
          });
        }
      } else {
        // 1.5b Square roots of perfect squares
        const mode = count % 2;
        if (mode === 0) {
          const r = (tier === 'gentle' ? 4 : tier === 'standard' ? 10 : 16) + count;
          const sq = r * r;
          candidate = makeActivity({
            id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
            topic: 'Square Roots', topicSw: 'Kipeuo cha Pili',
            prompt: `Find the square root of ${sq} (√${sq}).`,
            promptSw: `Tafuta kipeuo cha pili cha ${sq} (√${sq}).`,
            hint: 'Ask which whole number multiplied by itself equals the value.',
            hintSw: 'Jiulize: ni namba ipi ikizidishwa kwa yenyewe inatoa thamani hii?',
            explanation: `Since ${r} × ${r} = ${sq}, √${sq} = ${r}.`,
            explanationSw: `Kwa sababu ${r} × ${r} = ${sq}, √${sq} = ${r}.`,
            mcq: makeUniqueMcq(String(r), String(r), [
              { en: String(Math.floor(sq / 2)), sw: String(Math.floor(sq / 2)), id: 'halved-instead-of-sqrt', whyEn: 'Square root is not dividing by 2.', whySw: 'Kipeuo cha pili si kugawanya kwa 2.' },
              { en: String(r + 2), sw: String(r + 2), id: 'sqrt-estimate-error', whyEn: `Check (${r + 2})² — it does not equal ${sq}.`, whySw: `Angalia (${r + 2})² — haitoi ${sq}.` },
            ]),
            difficulty: diff,
          });
        } else {
          const num = 1 + (count % 5);
          const den = num + 2 + (count % 3);
          const sqN = num * num;
          const sqD = den * den;
          const ans = fmtFrac(num, den);
          const wrongSq = fmtFrac(sqN, sqD);
          const wrongHalf = fmtFrac(Math.max(1, Math.floor(sqN / 2)), Math.max(2, Math.floor(sqD / 2)));
          candidate = makeActivity({
            id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
            topic: 'Square Root of Fractions', topicSw: 'Kipeuo cha Pili cha Sehemu',
            prompt: `Find √(${sqN}/${sqD}).`,
            promptSw: `Tafuta √(${sqN}/${sqD}).`,
            hint: 'Take the square root of both the numerator and denominator.',
            hintSw: 'Chukua kipeuo cha pili cha namba ya juu na ya chini.',
            explanation: `√${sqN} = ${num} and √${sqD} = ${den}, so √(${sqN}/${sqD}) = ${ans}.`,
            explanationSw: `√(${sqN}/${sqD}) = ${ans}.`,
            mcq: makeUniqueMcq(ans, ans, [
              { en: wrongHalf, sw: wrongHalf, id: 'halved-fraction-for-sqrt', whyEn: 'Take square roots, do not divide numerator and denominator by 2.', whySw: 'Chukua kipeuo cha pili, usigawanye kwa 2.' },
              { en: wrongSq, sw: wrongSq, id: 'forgot-to-take-sqrt', whyEn: 'You kept the original fraction without taking the square root.', whySw: 'Umeacha sehemu ya awali bila kuchukua kipeuo cha pili.' },
            ]),
            difficulty: diff,
          });
        }
      }

      if (candidate && pushUnique(candidate)) {
        seq += 1;
        count += 1;
      }
    }
  }

  return items;
}

export const GENERATED_FRACTION_FALLS_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildTierItems('gentle', 9),
  standard: buildTierItems('standard', 9),
  challenge: buildTierItems('challenge', 9),
};
