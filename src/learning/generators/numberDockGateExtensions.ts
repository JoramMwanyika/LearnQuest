import type { QuestActivityItem, WrongOptionFeedback } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import {
  CURRICULUM_VERSION_2021,
  numberToWordsEn,
  numberToWordsSw,
} from './numberDockGenerator';

const STRAND = '1.0 Numbers';
const SUB_WHOLE = '1.1 Whole Numbers';
const SUB_FACTORS = '1.2 Factors';

const fmt = (n: number): string => n.toLocaleString('en-US');

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};
const toSup = (n: number): string =>
  String(n).split('').map(ch => SUPERSCRIPTS[ch] ?? ch).join('');

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function primeFactors(n: number): number[] {
  const out: number[] = [];
  let x = n;
  let d = 2;
  while (d * d <= x) {
    while (x % d === 0) {
      out.push(d);
      x = Math.floor(x / d);
    }
    d += d === 2 ? 1 : 2;
  }
  if (x > 1) out.push(x);
  return out;
}

function formatPrimeFactorExpanded(n: number): string {
  return primeFactors(n).join('×');
}

function formatPrimeFactorPower(n: number): string {
  const counts = new Map<number, number>();
  for (const f of primeFactors(n)) counts.set(f, (counts.get(f) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([b, e]) => (e > 1 ? `${b}${toSup(e)}` : `${b}`))
    .join('×');
}

function makeMcqFeedback(
  d1: { id: string; en: string; sw: string },
  d2: { id: string; en: string; sw: string }
): Record<number, WrongOptionFeedback> {
  return {
    1: { misconceptionId: d1.id, explanation: d1.en, explanationSw: d1.sw },
    2: { misconceptionId: d2.id, explanation: d2.en, explanationSw: d2.sw },
  };
}

function buildNumberDockTierExtensions(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'ndx-g' : tier === 'standard' ? 'ndx-s' : 'ndx-c';
  const diff = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const items: QuestActivityItem[] = [];

  // ═══════════════════════════════════════════════════════════════════════
  // 1. PLACE VALUE (Total value) — >=4 unique items per tier
  //    gentle: 5-digit | standard: millions | challenge: tens of millions
  // ═══════════════════════════════════════════════════════════════════════
  const pvSpecs =
    tier === 'gentle'
      ? [
          { num: 69158, digit: 6, placePow: 4 },
          { num: 47329, digit: 7, placePow: 3 },
          { num: 83514, digit: 5, placePow: 2 },
          { num: 52846, digit: 8, placePow: 2 },
        ]
      : tier === 'standard'
        ? [
            { num: 1732648, digit: 7, placePow: 5 },
            { num: 3485192, digit: 4, placePow: 5 },
            { num: 5261904, digit: 2, placePow: 5 },
            { num: 6814275, digit: 8, placePow: 5 },
          ]
        : [
            { num: 24518307, digit: 4, placePow: 6 },
            { num: 37261948, digit: 7, placePow: 6 },
            { num: 58419263, digit: 8, placePow: 6 },
            { num: 62947185, digit: 2, placePow: 6 },
          ];
  pvSpecs.forEach((spec, idx) => {
    const val = spec.digit * 10 ** spec.placePow;
    const wrongSmall = spec.digit * 10 ** (spec.placePow - 1);
    const wrongBig = spec.digit * 10 ** (spec.placePow + 1);
    items.push({
      id: `${p}-tg-pv-${idx + 1}`,
      checkpointId: idx < 2 ? 'trail-gate' : 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-math-nd-pv',
      topic: 'Place Value',
      topicSw: 'Thamani ya Nafasi',
      prompt: `What is the total value of the digit ${spec.digit} in ${fmt(spec.num)}?`,
      promptSw: `Thamani jumla ya tarakimu ${spec.digit} katika ${fmt(spec.num)} ni ipi?`,
      options: [fmt(val), fmt(wrongSmall), fmt(wrongBig)],
      optionsSw: [fmt(val), fmt(wrongSmall), fmt(wrongBig)],
      correctAnswer: 0,
      wrongOptionFeedback: makeMcqFeedback(
        { id: 'pv-one-place-low', en: 'Count all digits to the right of the digit to find its exact zeros.', sw: 'Hesabu tarakimu zote kulia mwa tarakimu hiyo kupata sifuri sahihi.' },
        { id: 'pv-one-place-high', en: 'You added one extra zero. Check the place value carefully.', sw: 'Umeongeza sifuri moja ya ziada. Kagua nafasi kwa makini.' }
      ),
      hint: `Multiply ${spec.digit} by 10^${spec.placePow}.`,
      hintSw: `Zidisha ${spec.digit} kwa ${fmt(10 ** spec.placePow)}.`,
      explanation: `The digit ${spec.digit} stands for ${fmt(val)}.`,
      explanationSw: `Tarakimu ${spec.digit} inawakilisha ${fmt(val)}.`,
      difficulty: diff,
      curriculumVersion: CURRICULUM_VERSION_2021,
      strand: STRAND,
      subStrand: SUB_WHOLE,
      learningOutcome: '1.1a',
      reviewStatus: 'draft-kicd-review',
      tier,
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 2. WORDS AND FIGURES — >=4 unique items per tier
  // ═══════════════════════════════════════════════════════════════════════
  const wfNums =
    tier === 'gentle'
      ? [14325, 28506, 43019, 76240]
      : tier === 'standard'
        ? [1205400, 2450310, 3812005, 5104280]
        : [12405600, 25310408, 34082150, 48620915];
  wfNums.forEach((n, idx) => {
    const wordsEn = numberToWordsEn(n);
    const wordsSw = numberToWordsSw(n);
    const w1 = n + (tier === 'gentle' ? 100 : tier === 'standard' ? 10000 : 100000);
    const w2 = n - (tier === 'gentle' ? 10 : tier === 'standard' ? 1000 : 10000);
    items.push({
      id: `${p}-tg-wf-${idx + 1}`,
      checkpointId: idx < 2 ? 'trail-gate' : 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-math-nd-words',
      topic: 'Words and Figures',
      topicSw: 'Maneno na Tarakimu',
      prompt: `Write "${wordsEn}" in figures:`,
      promptSw: `Andika "${wordsSw}" kwa tarakimu:`,
      options: [fmt(n), fmt(w1), fmt(w2)],
      optionsSw: [fmt(n), fmt(w1), fmt(w2)],
      correctAnswer: 0,
      wrongOptionFeedback: makeMcqFeedback(
        { id: 'wf-extra-place', en: 'Check each place group (millions, thousands, hundreds) carefully.', sw: 'Kagua kila kundi la nafasi (milioni, elfu, mia) kwa makini.' },
        { id: 'wf-missing-place', en: 'Remember to keep zero placeholders for empty places.', sw: 'Kumbuka kuweka sifuri kwenye nafasi zilizo wazi.' }
      ),
      hint: 'Separate the millions, thousands, and ones groups.',
      hintSw: 'Tenganisha makundi ya milioni, elfu, na mamoja.',
      explanation: `"${wordsEn}" written in figures is ${fmt(n)}.`,
      explanationSw: `"${wordsSw}" kwa tarakimu ni ${fmt(n)}.`,
      difficulty: diff,
      curriculumVersion: CURRICULUM_VERSION_2021,
      strand: STRAND,
      subStrand: SUB_WHOLE,
      learningOutcome: '1.1b',
      reviewStatus: 'draft-kicd-review',
      tier,
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 3. ROUNDING — >=4 unique items per tier
  //    gentle: nearest thousand | standard: nearest 100,000 | challenge: nearest million
  // ═══════════════════════════════════════════════════════════════════════
  const roundUnit = tier === 'gentle' ? 1000 : tier === 'standard' ? 100000 : 1000000;
  const roundLabelEn =
    tier === 'gentle' ? 'nearest thousand' : tier === 'standard' ? 'nearest hundred thousand' : 'nearest million';
  const roundLabelSw =
    tier === 'gentle' ? 'elfu iliyo karibu' : tier === 'standard' ? 'laki iliyo karibu' : 'milioni iliyo karibu';
  const roundNums =
    tier === 'gentle'
      ? [14680, 27340, 53820, 81490]
      : tier === 'standard'
        ? [1368200, 2441500, 4785900, 6239400]
        : [14620500, 27380100, 38840900, 52190400];
  roundNums.forEach((n, idx) => {
    const rounded = Math.round(n / roundUnit) * roundUnit;
    const alt = rounded === Math.ceil(n / roundUnit) * roundUnit
      ? Math.floor(n / roundUnit) * roundUnit
      : Math.ceil(n / roundUnit) * roundUnit;
    const far = alt === rounded + roundUnit ? rounded - roundUnit : rounded + roundUnit;
    items.push({
      id: `${p}-tg-rd-${idx + 1}`,
      checkpointId: idx < 2 ? 'trail-gate' : 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-math-nd-round',
      topic: 'Rounding',
      topicSw: 'Kukadiria',
      prompt: `Round ${fmt(n)} to the ${roundLabelEn}:`,
      promptSw: `Kadiria ${fmt(n)} hadi ${roundLabelSw}:`,
      options: [fmt(rounded), fmt(alt), fmt(far)],
      optionsSw: [fmt(rounded), fmt(alt), fmt(far)],
      correctAnswer: 0,
      wrongOptionFeedback: makeMcqFeedback(
        { id: 'round-wrong-dir', en: 'Look at the digit immediately to the right: 5 or more rounds up, 4 or less rounds down.', sw: 'Tazama tarakimu iliyo kulia mara moja: 5 au zaidi kanda juu, 4 au chini shusha chini.' },
        { id: 'round-overshoot', en: 'You rounded one full unit too far.', sw: 'Umekadiria mbali zaidi kwa kundi moja.' }
      ),
      hint: `Check whether the remainder is at least ${fmt(roundUnit / 2)}.`,
      hintSw: `Angalia kama baki ni angalau ${fmt(roundUnit / 2)}.`,
      explanation: `${fmt(n)} rounds to ${fmt(rounded)} (${roundLabelEn}).`,
      explanationSw: `${fmt(n)} inakadiriwa kuwa ${fmt(rounded)} (${roundLabelSw}).`,
      difficulty: diff,
      curriculumVersion: CURRICULUM_VERSION_2021,
      strand: STRAND,
      subStrand: SUB_WHOLE,
      learningOutcome: '1.1d',
      reviewStatus: 'draft-kicd-review',
      tier,
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 4. FACTORS AND PRIMES — >=4 unique items per tier
  //    gentle: prime factors (40 -> 2×2×2×5) | standard: GCD | challenge: power form (216 -> 2³×3³)
  // ═══════════════════════════════════════════════════════════════════════
  if (tier === 'gentle') {
    const pfNums = [40, 36, 48, 60];
    pfNums.forEach((n, idx) => {
      const ans = formatPrimeFactorExpanded(n);
      const w1 = `${n / 2}×2`;
      const w2 = primeFactors(n).slice(0, -1).join('×') || '2×2';
      items.push({
        id: `${p}-fc-fp-${idx + 1}`,
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-math-nd-factors',
        topic: 'Factors and Primes',
        topicSw: 'Vigawo na Namba Tasa',
        prompt: `Write ${n} as a product of its prime factors:`,
        promptSw: `Andika ${n} kama zao la vigawo vyake tasa:`,
        options: [ans, w1, w2],
        optionsSw: [ans, w1, w2],
        correctAnswer: 0,
        wrongOptionFeedback: makeMcqFeedback(
          { id: 'pf-not-prime', en: 'Keep splitting composite factors until every factor is prime.', sw: 'Endelea kugawanya vigawo visivyo tasa hadi vyote viwe tasa.' },
          { id: 'pf-missing-factor', en: 'Multiply your factors back together to check they equal the original number.', sw: 'Zidisha vigawo vyako pamoja kuhakikisha vinalingana na namba ya awali.' }
        ),
        hint: 'Keep dividing by the smallest prime (2, 3, 5) until you reach 1.',
        hintSw: 'Endelea kugawanya kwa namba tasa ndogo zaidi (2, 3, 5) hadi upate 1.',
        explanation: `${n} = ${ans}.`,
        explanationSw: `${n} = ${ans}.`,
        difficulty: diff,
        curriculumVersion: CURRICULUM_VERSION_2021,
        strand: STRAND,
        subStrand: SUB_FACTORS,
        learningOutcome: '1.2b',
        reviewStatus: 'draft-kicd-review',
        tier,
      });
    });
  } else if (tier === 'standard') {
    const pairs: Array<[number, number]> = [[24, 40], [18, 30], [28, 42], [36, 54]];
    pairs.forEach(([a, b], idx) => {
      const g = gcd(a, b);
      items.push({
        id: `${p}-fc-fp-${idx + 1}`,
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-math-nd-gcd',
        topic: 'Factors and Primes',
        topicSw: 'Vigawo na Namba Tasa',
        prompt: `What is the GCD (HCF) of ${a} and ${b}?`,
        promptSw: `Kigawo Kikubwa cha Pamoja (GCD) cha ${a} na ${b} ni kipi?`,
        options: [String(g), String(g * 2), String(Math.max(1, g / 2))],
        optionsSw: [String(g), String(g * 2), String(Math.max(1, g / 2))],
        correctAnswer: 0,
        wrongOptionFeedback: makeMcqFeedback(
          { id: 'gcd-too-big', en: 'Check that your answer divides BOTH numbers evenly without remainder.', sw: 'Hakikisha jibu lako linagawanya namba ZOTE mbili bila baki.' },
          { id: 'gcd-not-greatest', en: 'That is a common factor, but there is a larger one.', sw: 'Hicho ni kigawo cha pamoja, lakini kuna kikubwa zaidi.' }
        ),
        hint: 'List common prime factors and multiply them together.',
        hintSw: 'Orodhesha vigawo tasa vya pamoja kisha uvizidishe.',
        explanation: `GCD(${a}, ${b}) = ${g}.`,
        explanationSw: `GCD(${a}, ${b}) = ${g}.`,
        difficulty: diff,
        curriculumVersion: CURRICULUM_VERSION_2021,
        strand: STRAND,
        subStrand: SUB_FACTORS,
        learningOutcome: '1.2c',
        reviewStatus: 'draft-kicd-review',
        tier,
      });
    });
  } else {
    const powNums = [216, 180, 144, 240];
    powNums.forEach((n, idx) => {
      const ans = formatPrimeFactorPower(n);
      const wrong1 = formatPrimeFactorPower(n * 2);
      const wrong2 = formatPrimeFactorPower(n / 2);
      items.push({
        id: `${p}-fc-fp-${idx + 1}`,
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-math-nd-factors',
        topic: 'Factors and Primes',
        topicSw: 'Vigawo na Namba Tasa',
        prompt: `Express ${n} in prime factor power form:`,
        promptSw: `Andika ${n} katika umbo la nguvu za vigawo tasa:`,
        options: [ans, wrong1, wrong2],
        optionsSw: [ans, wrong1, wrong2],
        correctAnswer: 0,
        wrongOptionFeedback: makeMcqFeedback(
          { id: 'pf-power-high', en: 'The product of your powers is too large. Recount how many times each prime divides the number.', sw: 'Zao la nguvu zako ni kubwa mno. Hesabu upya mara ngapi kila kigawo tasa kinagawanya.' },
          { id: 'pf-power-low', en: 'Your product is too small. You missed a factor of 2.', sw: 'Zao lako ni dogo mno. Umekosa kigawo cha 2.' }
        ),
        hint: 'Group repeated prime factors using exponents (e.g. 2×2×2 = 2³).',
        hintSw: 'Kundi vigawo tasa vinavyojirudia kwa kutumia nguvu (mfano 2×2×2 = 2³).',
        explanation: `${n} = ${ans}.`,
        explanationSw: `${n} = ${ans}.`,
        difficulty: diff,
        curriculumVersion: CURRICULUM_VERSION_2021,
        strand: STRAND,
        subStrand: SUB_FACTORS,
        learningOutcome: '1.2b',
        reviewStatus: 'draft-kicd-review',
        tier,
      });
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 5. DIVISIBILITY — >=4 unique items per tier
  //    gentle: ÷10 | standard: ÷9 | challenge: ÷11
  // ═══════════════════════════════════════════════════════════════════════
  const divSpecs =
    tier === 'gentle'
      ? { d: 10, sets: [[430, 435, 438], [1270, 1272, 1275], [890, 894, 899], [3650, 3653, 3657]] }
      : tier === 'standard'
        ? { d: 9, sets: [[477, 478, 479], [729, 731, 734], [1269, 1271, 1273], [2349, 2351, 2352]] }
        : { d: 11, sets: [[341, 342, 343], [572, 574, 576], [1364, 1366, 1368], [2684, 2686, 2689]] };
  const divPrompts = [
    { en: `Which of these numbers is divisible by ${divSpecs.d}?`, sw: `Ni namba ipi kati ya hizi inagawanyika kwa ${divSpecs.d}?` },
    { en: `A carton count must share evenly among ${divSpecs.d} kiosks. Which count works?`, sw: `Idadi ya katoni lazima igawanyike sawa kwa vibanda ${divSpecs.d}. Ni idadi ipi inafaa?` },
    { en: `Pick the exact multiple of ${divSpecs.d} from the list:`, sw: `Chagua kizidishi kamili cha ${divSpecs.d} kwenye orodha:` },
    { en: `Which batch of exercise books divides into ${divSpecs.d} equal piles with zero remainder?`, sw: `Ni fungu lipi la madaftari linagawanyika katika marundo ${divSpecs.d} bila baki?` },
  ];
  divSpecs.sets.forEach(([yes, no1, no2], idx) => {
    const ruleEn =
      divSpecs.d === 10
        ? 'ends in 0'
        : divSpecs.d === 9
          ? 'sum of its digits is divisible by 9'
          : 'difference of alternating digit sums is 0 or a multiple of 11';
    const ruleSw =
      divSpecs.d === 10
        ? 'inaishia kwa 0'
        : divSpecs.d === 9
          ? 'jumla ya tarakimu zake inagawanyika kwa 9'
          : 'tofauti ya jumla za tarakimu mbadala ni 0 au kizidishi cha 11';
    items.push({
      id: `${p}-fc-dv-${idx + 1}`,
      checkpointId: 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-math-nd-divisibility',
      topic: 'Divisibility',
      topicSw: 'Ugawanyikaji',
      prompt: divPrompts[idx].en,
      promptSw: divPrompts[idx].sw,
      options: [fmt(yes), fmt(no1), fmt(no2)],
      optionsSw: [fmt(yes), fmt(no1), fmt(no2)],
      correctAnswer: 0,
      wrongOptionFeedback: makeMcqFeedback(
        { id: `div-${divSpecs.d}-fail`, en: `Check the rule for ${divSpecs.d}: ${ruleEn}.`, sw: `Kagua kanuni ya ${divSpecs.d}: ${ruleSw}.` },
        { id: `div-${divSpecs.d}-fail`, en: `A number divisible by ${divSpecs.d} ${ruleEn}.`, sw: `Namba inayogawanyika kwa ${divSpecs.d} ${ruleSw}.` }
      ),
      hint: `Rule for ${divSpecs.d}: the number ${ruleEn}.`,
      hintSw: `Kanuni ya ${divSpecs.d}: namba ${ruleSw}.`,
      explanation: `${fmt(yes)} is divisible by ${divSpecs.d} (${fmt(yes)} ÷ ${divSpecs.d} = ${fmt(yes / divSpecs.d)}).`,
      explanationSw: `${fmt(yes)} inagawanyika kwa ${divSpecs.d} (${fmt(yes)} ÷ ${divSpecs.d} = ${fmt(yes / divSpecs.d)}).`,
      difficulty: diff,
      curriculumVersion: CURRICULUM_VERSION_2021,
      strand: STRAND,
      subStrand: SUB_FACTORS,
      learningOutcome: '1.2a',
      reviewStatus: 'draft-kicd-review',
      tier,
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 6. ORDER OF OPERATIONS — >=4 unique items per tier
  // ═══════════════════════════════════════════════════════════════════════
  const opsSpecs =
    tier === 'gentle'
      ? [
          { expr: '14 + 3 × 5', ans: 14 + 3 * 5, wrong1: (14 + 3) * 5, wrong2: 14 + 3 + 5 },
          { expr: '12 + 4 × 6', ans: 12 + 4 * 6, wrong1: (12 + 4) * 6, wrong2: 12 + 4 + 6 },
          { expr: '20 + 2 × 7', ans: 20 + 2 * 7, wrong1: (20 + 2) * 7, wrong2: 20 + 2 + 7 },
          { expr: '18 + 5 × 4', ans: 18 + 5 * 4, wrong1: (18 + 5) * 4, wrong2: 18 + 5 + 4 },
        ]
      : tier === 'standard'
        ? [
            { expr: '30 + 7 × 11', ans: 30 + 7 * 11, wrong1: (30 + 7) * 11, wrong2: 30 + 7 + 11 },
            { expr: '45 + 6 × 12', ans: 45 + 6 * 12, wrong1: (45 + 6) * 12, wrong2: 45 + 6 + 12 },
            { expr: '24 + 8 × 13', ans: 24 + 8 * 13, wrong1: (24 + 8) * 13, wrong2: 24 + 8 + 13 },
            { expr: '52 + 9 × 11', ans: 52 + 9 * 11, wrong1: (52 + 9) * 11, wrong2: 52 + 9 + 11 },
          ]
        : [
            { expr: '39 + 5 × 11 − 4 × 2', ans: 39 + 5 * 11 - 4 * 2, wrong1: (39 + 5) * 11 - 8, wrong2: 39 + 55 - 6 },
            { expr: '48 + 6 × 9 − 3 × 5', ans: 48 + 6 * 9 - 3 * 5, wrong1: (48 + 6) * 9 - 15, wrong2: 48 + 54 - 8 },
            { expr: '60 + 4 × 12 − 7 × 3', ans: 60 + 4 * 12 - 7 * 3, wrong1: (60 + 4) * 12 - 21, wrong2: 60 + 48 - 10 },
            { expr: '35 + 8 × 7 − 5 × 4', ans: 35 + 8 * 7 - 5 * 4, wrong1: (35 + 8) * 7 - 20, wrong2: 35 + 56 - 9 },
          ];
  opsSpecs.forEach((spec, idx) => {
    items.push({
      id: `${p}-fc-op-${idx + 1}`,
      checkpointId: 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-math-nd-ops',
      topic: 'Order of Operations',
      topicSw: 'Mpangilio wa Vitendo',
      prompt: `Work out: ${spec.expr}`,
      promptSw: `Kokotoa: ${spec.expr}`,
      options: [fmt(spec.ans), fmt(spec.wrong1), fmt(spec.wrong2)],
      optionsSw: [fmt(spec.ans), fmt(spec.wrong1), fmt(spec.wrong2)],
      correctAnswer: 0,
      wrongOptionFeedback: makeMcqFeedback(
        { id: 'ops-left-to-right', en: 'Multiply BEFORE adding or subtracting (BODMAS).', sw: 'Zidisha KABLA ya kujumlisha au kutoa (BODMAS).' },
        { id: 'ops-add-not-mul', en: 'Check each multiplication carefully instead of adding.', sw: 'Kagua kila uzidishaji kwa makini badala ya kujumlisha.' }
      ),
      hint: 'Do multiplication first, then add and subtract from left to right.',
      hintSw: 'Zidisha kwanza, kisha jumlisha na utoe kutoka kushoto kwenda kulia.',
      explanation: `Following BODMAS, ${spec.expr} = ${fmt(spec.ans)}.`,
      explanationSw: `Kwa kufuata BODMAS, ${spec.expr} = ${fmt(spec.ans)}.`,
      difficulty: diff,
      curriculumVersion: CURRICULUM_VERSION_2021,
      strand: STRAND,
      subStrand: SUB_WHOLE,
      learningOutcome: '1.1f',
      reviewStatus: 'draft-kicd-review',
      tier,
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 7. SEQUENCES AND LCM — >=4 unique items per tier
  //    gentle: next term | standard: matatu timetable LCM | challenge: 6th term
  // ═══════════════════════════════════════════════════════════════════════
  if (tier === 'gentle') {
    const seqs = [
      { terms: [4, 8, 12, 16], next: 20, d: 4 },
      { terms: [7, 14, 21, 28], next: 35, d: 7 },
      { terms: [10, 15, 20, 25], next: 30, d: 5 },
      { terms: [6, 12, 18, 24], next: 30, d: 6 },
    ];
    seqs.forEach((s, idx) => {
      items.push({
        id: `${p}-fc-sq-${idx + 1}`,
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-math-nd-seq',
        topic: 'Sequences and LCM',
        topicSw: 'Mfuatano na LCM',
        prompt: `What is the next term: ${s.terms.join(', ')}, __?`,
        promptSw: `Namba inayofuata ni ipi: ${s.terms.join(', ')}, __?`,
        options: [String(s.next), String(s.next + s.d), String(s.next - 1)],
        optionsSw: [String(s.next), String(s.next + s.d), String(s.next - 1)],
        correctAnswer: 0,
        wrongOptionFeedback: makeMcqFeedback(
          { id: 'seq-skip-term', en: `You jumped two steps ahead. Add ${s.d} only once.`, sw: `Umeruka hatua mbili. Ongeza ${s.d} mara moja tu.` },
          { id: 'seq-off-by-one', en: `Add the constant difference (${s.d}) to ${s.terms[s.terms.length - 1]}.`, sw: `Ongeza tofauti (${s.d}) kwenye ${s.terms[s.terms.length - 1]}.` }
        ),
        hint: `Find the gap between neighbouring numbers (+${s.d}).`,
        hintSw: `Tafuta tofauti kati ya namba zinazofuatana (+${s.d}).`,
        explanation: `Adding ${s.d} to ${s.terms[s.terms.length - 1]} gives ${s.next}.`,
        explanationSw: `Kuongeza ${s.d} kwa ${s.terms[s.terms.length - 1]} kunatoa ${s.next}.`,
        difficulty: diff,
        curriculumVersion: CURRICULUM_VERSION_2021,
        strand: STRAND,
        subStrand: SUB_WHOLE,
        learningOutcome: '1.1g',
        reviewStatus: 'draft-kicd-review',
        tier,
      });
    });
  } else if (tier === 'standard') {
    const timetables: Array<[number, number]> = [[12, 18], [15, 20], [10, 15], [8, 12]];
    timetables.forEach(([a, b], idx) => {
      const m = lcm(a, b);
      items.push({
        id: `${p}-fc-sq-${idx + 1}`,
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-math-nd-lcm',
        topic: 'Sequences and LCM',
        topicSw: 'Mfuatano na LCM',
        prompt: `Two matatus leave a stage every ${a} min and ${b} min. After how many minutes do they leave together again?`,
        promptSw: `Matatu mbili huondoka kituoni kila dakika ${a} na ${b}. Zitaondoka pamoja tena baada ya dakika ngapi?`,
        options: [`${m} min`, `${a + b} min`, `${a * b} min`],
        optionsSw: [`dakika ${m}`, `dakika ${a + b}`, `dakika ${a * b}`],
        correctAnswer: 0,
        wrongOptionFeedback: makeMcqFeedback(
          { id: 'lcm-add-mistake', en: 'Do not add the times; find the Least Common Multiple (LCM).', sw: 'Usijumlishe muda; tafuta Kizidishi Kidogo cha Pamoja (LCM).' },
          { id: 'lcm-product-not-least', en: 'Multiplying gives a common multiple, not the LEAST common multiple.', sw: 'Kuzidisha kunatoa kizidishi cha pamoja, si KIDOGO zaidi.' }
        ),
        hint: `Find LCM(${a}, ${b}) by listing multiples of ${a} and ${b}.`,
        hintSw: `Tafuta LCM(${a}, ${b}) kwa kuorodhesha vizidishi vya ${a} na ${b}.`,
        explanation: `LCM(${a}, ${b}) = ${m} minutes.`,
        explanationSw: `LCM(${a}, ${b}) = dakika ${m}.`,
        difficulty: diff,
        curriculumVersion: CURRICULUM_VERSION_2021,
        strand: STRAND,
        subStrand: SUB_FACTORS,
        learningOutcome: '1.2d',
        reviewStatus: 'draft-kicd-review',
        tier,
      });
    });
  } else {
    const sixthSpecs = [
      { start: 3, step: 7 },
      { start: 5, step: 6 },
      { start: 8, step: 9 },
      { start: 4, step: 11 },
    ];
    sixthSpecs.forEach((s, idx) => {
      const t1 = s.start;
      const t2 = s.start + s.step;
      const t3 = s.start + 2 * s.step;
      const t6 = s.start + 5 * s.step;
      items.push({
        id: `${p}-fc-sq-${idx + 1}`,
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-math-nd-seq',
        topic: 'Sequences and LCM',
        topicSw: 'Mfuatano na LCM',
        prompt: `Find the 6th term of the sequence: ${t1}, ${t2}, ${t3}, ...`,
        promptSw: `Tafuta namba ya 6 katika mfuatano: ${t1}, ${t2}, ${t3}, ...`,
        options: [String(t6), String(t6 + s.step), String(t6 - s.step)],
        optionsSw: [String(t6), String(t6 + s.step), String(t6 - s.step)],
        correctAnswer: 0,
        wrongOptionFeedback: makeMcqFeedback(
          { id: 'seq-used-6-steps', en: 'To reach the 6th term from the 1st term, add the step 5 times (not 6).', sw: 'Kufikia namba ya 6 kutoka ya 1, ongeza tofauti mara 5 (si 6).' },
          { id: 'seq-stopped-at-5', en: 'That is the 5th term. Add the step one more time.', sw: 'Hiyo ni namba ya 5. Ongeza tofauti mara moja zaidi.' }
        ),
        hint: `Add the constant difference (+${s.step}) five times to ${t1}.`,
        hintSw: `Ongeza tofauti (+${s.step}) mara tano kwenye ${t1}.`,
        explanation: `6th term = ${t1} + 5 × ${s.step} = ${t6}.`,
        explanationSw: `Namba ya 6 = ${t1} + 5 × ${s.step} = ${t6}.`,
        difficulty: diff,
        curriculumVersion: CURRICULUM_VERSION_2021,
        strand: STRAND,
        subStrand: SUB_WHOLE,
        learningOutcome: '1.1g',
        reviewStatus: 'draft-kicd-review',
        tier,
      });
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 8. MISSING-NUMBER SEQUENCES — >=4 unique items per tier (gap in middle or start!)
  //    Used as mcq in Trail Gate / Crate and short-problem in Puzzle Ruins.
  // ═══════════════════════════════════════════════════════════════════════
  const missingSpecs =
    tier === 'gentle'
      ? [
          { seq: '5, 10, __, 20, 25', ans: 15, w1: 12, w2: 18, hintEn: 'Check the constant jump (+5) between neighbours.', hintSw: 'Angalia ongezeko (+5) kati ya namba zinazofuatana.' },
          { seq: '__, 12, 16, 20, 24', ans: 8, w1: 6, w2: 10, hintEn: 'Work backwards by subtracting 4 from 12.', hintSw: 'Rudi nyuma kwa kutoa 4 kutoka 12.' },
          { seq: '6, __, 18, 24, 30', ans: 12, w1: 10, w2: 14, hintEn: 'Each step adds 6.', hintSw: 'Kila hatua inaongeza 6.' },
          { seq: '10, 20, __, 40, 50', ans: 30, w1: 25, w2: 35, hintEn: 'Each term increases by 10.', hintSw: 'Kila namba inaongezeka kwa 10.' },
        ]
      : tier === 'standard'
        ? [
            { seq: '3, 6, __, 24, 48', ans: 12, w1: 9, w2: 15, hintEn: 'Each term doubles (×2) from the one before it.', hintSw: 'Kila namba inaongezeka mara mbili (×2).' },
            { seq: '__, 10, 20, 40, 80', ans: 5, w1: 2, w2: 8, hintEn: 'Work backwards: divide 10 by 2.', hintSw: 'Rudi nyuma: gawanya 10 kwa 2.' },
            { seq: '2, 6, __, 54, 162', ans: 18, w1: 12, w2: 24, hintEn: 'Check the ratio: multiply each term by 3.', hintSw: 'Kila namba inazidishwa kwa 3.' },
            { seq: '4, __, 16, 32, 64', ans: 8, w1: 10, w2: 12, hintEn: 'Each term is twice the previous term.', hintSw: 'Kila namba ni mara mbili ya ile iliyotangulia.' },
          ]
        : [
            { seq: '__, 7, 13, 21, 31', ans: 3, w1: 1, w2: 5, hintEn: 'Differences grow by 2 each time: 4, 6, 8, 10. Subtract 4 from 7.', hintSw: 'Tofauti zinaongezeka kwa 2 kila mara: 4, 6, 8, 10. Toa 4 kutoka 7.' },
            { seq: '2, 5, __, 17, 26', ans: 10, w1: 9, w2: 11, hintEn: 'Differences are odd numbers: +3, +5, +7, +9.', hintSw: 'Tofauti ni namba witiri: +3, +5, +7, +9.' },
            { seq: '__, 11, 17, 25, 35', ans: 7, w1: 5, w2: 9, hintEn: 'Look at differences 6, 8, 10 — the previous difference is 4.', hintSw: 'Tazama tofauti 6, 8, 10 — iliyotangulia ni 4.' },
            { seq: '1, 4, __, 16, 25', ans: 9, w1: 8, w2: 10, hintEn: 'These are consecutive square numbers: 1², 2², 3², 4², 5².', hintSw: 'Hizi ni namba za mraba: 1², 2², 3², 4², 5².' },
          ];
  missingSpecs.forEach((spec, idx) => {
    items.push({
      id: `${p}-tg-ms-${idx + 1}`,
      checkpointId: idx < 3 ? 'trail-gate' : 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-math-nd-missing',
      topic: 'Missing-Number Sequence',
      topicSw: 'Mfuatano Wenye Pengo',
      prompt: `Find the missing number: ${spec.seq}`,
      promptSw: `Tafuta namba iliyokosekana: ${spec.seq}`,
      options: [String(spec.ans), String(spec.w1), String(spec.w2)],
      optionsSw: [String(spec.ans), String(spec.w1), String(spec.w2)],
      correctAnswer: 0,
      wrongOptionFeedback: makeMcqFeedback(
        { id: 'seq-missing-rule', en: spec.hintEn, sw: spec.hintSw },
        { id: 'seq-missing-rule', en: spec.hintEn, sw: spec.hintSw }
      ),
      hint: spec.hintEn,
      hintSw: spec.hintSw,
      explanation: `Following the sequence pattern, the missing number is ${spec.ans}.`,
      explanationSw: `Kwa kufuata muundo wa mfuatano, namba iliyokosekana ni ${spec.ans}.`,
      difficulty: diff,
      curriculumVersion: CURRICULUM_VERSION_2021,
      strand: STRAND,
      subStrand: SUB_WHOLE,
      learningOutcome: '1.1g',
      reviewStatus: 'draft-kicd-review',
      tier,
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // 9. PUZZLE RUINS: 3 ORDER, 3 MATCH, 3 SHORT-PROBLEM (strict per tier!)
  // ═══════════════════════════════════════════════════════════════════════
  const orderItems: QuestActivityItem[] =
    tier === 'gentle'
      ? [
          {
            id: `${p}-pr-ord-1`, checkpointId: 'puzzle-ruins', kind: 'order',
            objectiveId: 'obj-math-nd-pv', topic: 'Order Whole Numbers', topicSw: 'Panga Namba Nzima',
            prompt: 'Arrange these numbers in ascending order (smallest to largest):',
            promptSw: 'Panga namba hizi kutoka ndogo zaidi hadi kubwa zaidi:',
            orderSteps: ['4 005', '4 050', '4 500'], orderStepsSw: ['4 005', '4 050', '4 500'],
            hint: 'Compare the hundreds digit first, then tens.', hintSw: 'Linganisha mamia kwanza, kisha makumi.',
            explanation: '4 005 < 4 050 < 4 500.', explanationSw: '4 005 < 4 050 < 4 500.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1a', reviewStatus: 'draft-kicd-review', tier,
          },
          {
            id: `${p}-pr-ord-2`, checkpointId: 'puzzle-ruins', kind: 'order',
            objectiveId: 'obj-math-nd-ops', topic: 'Order of Operations Steps', topicSw: 'Hatua za Vitendo',
            prompt: 'Order the steps to evaluate 14 + 3 × 5:',
            promptSw: 'Panga hatua za kukokotoa 14 + 3 × 5:',
            orderSteps: ['Multiply 3 × 5 = 15', 'Add 14 + 15', 'Write the final answer 29'],
            orderStepsSw: ['Zidisha 3 × 5 = 15', 'Jumlisha 14 + 15', 'Andika jibu la mwisho 29'],
            hint: 'Always do multiplication before addition.', hintSw: 'Zidisha kabla ya kujumlisha.',
            explanation: '3 × 5 = 15, then 14 + 15 = 29.', explanationSw: '3 × 5 = 15, kisha 14 + 15 = 29.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1f', reviewStatus: 'draft-kicd-review', tier,
          },
          {
            id: `${p}-pr-ord-3`, checkpointId: 'puzzle-ruins', kind: 'order',
            objectiveId: 'obj-math-nd-round', topic: 'Order Rounded Values', topicSw: 'Panga Namba za Kukadiria',
            prompt: 'Order these rounded numbers from smallest to largest:',
            promptSw: 'Panga namba hizi kutoka ndogo zaidi hadi kubwa zaidi:',
            orderSteps: ['12 000', '19 000', '21 000'], orderStepsSw: ['12 000', '19 000', '21 000'],
            hint: 'Compare the thousands digits.', hintSw: 'Linganisha tarakimu za maelfu.',
            explanation: '12 000 < 19 000 < 21 000.', explanationSw: '12 000 < 19 000 < 21 000.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1d', reviewStatus: 'draft-kicd-review', tier,
          },
        ]
      : tier === 'standard'
        ? [
            {
              id: `${p}-pr-ord-1`, checkpointId: 'puzzle-ruins', kind: 'order',
              objectiveId: 'obj-math-nd-pv', topic: 'Order Millions', topicSw: 'Panga Mamilioni',
              prompt: 'Arrange these numbers from smallest to largest:',
              promptSw: 'Panga namba hizi kutoka ndogo zaidi hadi kubwa zaidi:',
              orderSteps: ['1 050 400', '1 500 040', '1 504 000'], orderStepsSw: ['1 050 400', '1 500 040', '1 504 000'],
              hint: 'Compare the hundred-thousands place first.', hintSw: 'Linganisha mamia elfu kwanza.',
              explanation: '1 050 400 < 1 500 040 < 1 504 000.', explanationSw: '1 050 400 < 1 500 040 < 1 504 000.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1a', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-ord-2`, checkpointId: 'puzzle-ruins', kind: 'order',
              objectiveId: 'obj-math-nd-ops', topic: 'Order Operations Steps', topicSw: 'Hatua za Vitendo',
              prompt: 'Order the steps to work out 30 + 7 × 11:',
              promptSw: 'Panga hatua za kukokotoa 30 + 7 × 11:',
              orderSteps: ['Multiply 7 × 11 = 77', 'Add 30 + 77', 'Get final result 107'],
              orderStepsSw: ['Zidisha 7 × 11 = 77', 'Jumlisha 30 + 77', 'Pata jibu la mwisho 107'],
              hint: 'BODMAS starts with multiplication before addition.', hintSw: 'BODMAS huanza na kuzidisha kabla ya kujumlisha.',
              explanation: '7 × 11 = 77, then 30 + 77 = 107.', explanationSw: '7 × 11 = 77, kisha 30 + 77 = 107.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1f', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-ord-3`, checkpointId: 'puzzle-ruins', kind: 'order',
              objectiveId: 'obj-math-nd-gcd', topic: 'Steps to Find GCD', topicSw: 'Hatua za Kutafuta GCD',
              prompt: 'Order the steps to find GCD(24, 40):',
              promptSw: 'Panga hatua za kutafuta GCD(24, 40):',
              orderSteps: ['Write prime factors of 24 and 40', 'Pick the common factors: 2, 2, 2', 'Multiply to get 8'],
              orderStepsSw: ['Andika vigawo tasa vya 24 na 40', 'Chukua vigawo vya pamoja: 2, 2, 2', 'Zidisha kupata 8'],
              hint: 'Factorise both numbers before picking common primes.', hintSw: 'Tafuta vigawo tasa kabla ya kuchagua vya pamoja.',
              explanation: '24 = 2³×3, 40 = 2³×5 → GCD = 2³ = 8.', explanationSw: '24 = 2³×3, 40 = 2³×5 → GCD = 2³ = 8.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
            },
          ]
        : [
            {
              id: `${p}-pr-ord-1`, checkpointId: 'puzzle-ruins', kind: 'order',
              objectiveId: 'obj-math-nd-pv', topic: 'Order Tens of Millions', topicSw: 'Panga Makumi Milioni',
              prompt: 'Order these populations from smallest to largest:',
              promptSw: 'Panga idadi hizi kutoka ndogo zaidi hadi kubwa zaidi:',
              orderSteps: ['24 058 300', '24 508 300', '24 580 030'], orderStepsSw: ['24 058 300', '24 508 300', '24 580 030'],
              hint: 'Compare hundred-thousands, then ten-thousands.', hintSw: 'Linganisha mamia elfu, kisha makumi elfu.',
              explanation: '24 058 300 < 24 508 300 < 24 580 030.', explanationSw: '24 058 300 < 24 508 300 < 24 580 030.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1a', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-ord-2`, checkpointId: 'puzzle-ruins', kind: 'order',
              objectiveId: 'obj-math-nd-ops', topic: 'Multi-Step BODMAS Order', topicSw: 'Hatua Nyingi za BODMAS',
              prompt: 'Order the steps to solve 39 + 5 × 11 − 4 × 2:',
              promptSw: 'Panga hatua za kukokotoa 39 + 5 × 11 − 4 × 2:',
              orderSteps: ['Multiply 5 × 11 = 55 and 4 × 2 = 8', 'Add 39 + 55 = 94', 'Subtract 94 − 8 = 86'],
              orderStepsSw: ['Zidisha 5 × 11 = 55 na 4 × 2 = 8', 'Jumlisha 39 + 55 = 94', 'Toa 94 − 8 = 86'],
              hint: 'Finish all multiplications first, then add and subtract left to right.', hintSw: 'Kamilisha kuzidisha kwanza, kisha jumlisha na utoe.',
              explanation: '39 + 55 − 8 = 94 − 8 = 86.', explanationSw: '39 + 55 − 8 = 94 − 8 = 86.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1f', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-ord-3`, checkpointId: 'puzzle-ruins', kind: 'order',
              objectiveId: 'obj-math-nd-factors', topic: 'Prime Power Steps', topicSw: 'Hatua za Nguvu za Tasa',
              prompt: 'Order the steps to write 216 in prime factor power form:',
              promptSw: 'Panga hatua za kuandika 216 katika umbo la nguvu za vigawo tasa:',
              orderSteps: ['Divide by 2 three times to get 27', 'Divide 27 by 3 three times to get 1', 'Group repeated primes as 2³×3³'],
              orderStepsSw: ['Gawanya kwa 2 mara tatu kupata 27', 'Gawanya 27 kwa 3 mara tatu kupata 1', 'Panga vigawo vinavyojirudia kama 2³×3³'],
              hint: 'Factor out all 2s first, then all 3s, then write exponents.', hintSw: 'Gawanya kwa 2 kwanza, kisha kwa 3, halafu andika nguvu.',
              explanation: '216 = 2×2×2×3×3×3 = 2³×3³.', explanationSw: '216 = 2×2×2×3×3×3 = 2³×3³.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2b', reviewStatus: 'draft-kicd-review', tier,
            },
          ];

  const matchItems: QuestActivityItem[] =
    tier === 'gentle'
      ? [
          {
            id: `${p}-pr-mat-1`, checkpointId: 'puzzle-ruins', kind: 'match',
            objectiveId: 'obj-math-nd-factors', topic: 'Prime Factors Match', topicSw: 'Linganisha Vigawo Tasa',
            prompt: 'Match each number to its prime factorisation:',
            promptSw: 'Linganisha kila namba na vigawo vyake tasa:',
            matchPairs: [
              { left: '12', leftSw: '12', right: '2×2×3', rightSw: '2×2×3' },
              { left: '18', leftSw: '18', right: '2×3×3', rightSw: '2×3×3' },
              { left: '20', leftSw: '20', right: '2×2×5', rightSw: '2×2×5' },
            ],
            hint: 'Multiply each right-hand side to check which number it equals.', hintSw: 'Zidisha upande wa kulia kuhakikisha namba inayolingana.',
            explanation: '12 = 2×2×3, 18 = 2×3×3, 20 = 2×2×5.', explanationSw: '12 = 2×2×3, 18 = 2×3×3, 20 = 2×2×5.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2b', reviewStatus: 'draft-kicd-review', tier,
          },
          {
            id: `${p}-pr-mat-2`, checkpointId: 'puzzle-ruins', kind: 'match',
            objectiveId: 'obj-math-nd-words', topic: 'Words to Figures Match', topicSw: 'Linganisha Maneno na Tarakimu',
            prompt: 'Match each number in words to its figures:',
            promptSw: 'Linganisha kila namba kwa maneno na tarakimu zake:',
            matchPairs: [
              { left: 'twelve thousand', leftSw: 'elfu kumi na mbili', right: '12,000', rightSw: '12,000' },
              { left: 'twenty thousand and five', leftSw: 'elfu ishirini na tano', right: '20,005', rightSw: '20,005' },
              { left: 'forty thousand and fifty', leftSw: 'elfu arobaini na hamsini', right: '40,050', rightSw: '40,050' },
            ],
            hint: 'Check the tens and ones digits carefully.', hintSw: 'Kagua makumi na mamoja kwa makini.',
            explanation: 'Match thousands, tens, and ones groups carefully.', explanationSw: 'Linganisha makundi ya maelfu, makumi, na mamoja.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1c', reviewStatus: 'draft-kicd-review', tier,
          },
          {
            id: `${p}-pr-mat-3`, checkpointId: 'puzzle-ruins', kind: 'match',
            objectiveId: 'obj-math-nd-divisibility', topic: 'Divisibility Match', topicSw: 'Linganisha Ugawanyikaji',
            prompt: 'Match each number to a divisor it divides evenly by:',
            promptSw: 'Linganisha kila namba na kigawanyo chake sahihi:',
            matchPairs: [
              { left: '430', leftSw: '430', right: '10', rightSw: '10' },
              { left: '225', leftSw: '225', right: '9', rightSw: '9' },
              { left: '121', leftSw: '121', right: '11', rightSw: '11' },
            ],
            hint: 'Check endings for 10, digit sum for 9, and 11×11 for 121.', hintSw: 'Angalia mwisho kwa 10, jumla ya tarakimu kwa 9, na 11×11 kwa 121.',
            explanation: '430÷10=43, 225÷9=25, 121÷11=11.', explanationSw: '430÷10=43, 225÷9=25, 121÷11=11.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2a', reviewStatus: 'draft-kicd-review', tier,
          },
        ]
      : tier === 'standard'
        ? [
            {
              id: `${p}-pr-mat-1`, checkpointId: 'puzzle-ruins', kind: 'match',
              objectiveId: 'obj-math-nd-factors', topic: 'Factors Power Match', topicSw: 'Linganisha Nguvu za Tasa',
              prompt: 'Match each number to its prime factorisation:',
              promptSw: 'Linganisha kila namba na vigawo vyake tasa:',
              matchPairs: [
                { left: '24', leftSw: '24', right: '2³×3', rightSw: '2³×3' },
                { left: '36', leftSw: '36', right: '2²×3²', rightSw: '2²×3²' },
                { left: '40', leftSw: '40', right: '2³×5', rightSw: '2³×5' },
              ],
              hint: 'Compute each power product (e.g. 2³ = 8).', hintSw: 'Kokotoa kila nguvu (mfano 2³ = 8).',
              explanation: '8×3=24, 4×9=36, 8×5=40.', explanationSw: '8×3=24, 4×9=36, 8×5=40.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2b', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-mat-2`, checkpointId: 'puzzle-ruins', kind: 'match',
              objectiveId: 'obj-math-nd-words', topic: 'Millions Words Match', topicSw: 'Linganisha Mamilioni kwa Maneno',
              prompt: 'Match each word form to its figures:',
              promptSw: 'Linganisha kila namba kwa maneno na tarakimu zake:',
              matchPairs: [
                { left: 'two million', leftSw: 'milioni mbili', right: '2,000,000', rightSw: '2,000,000' },
                { left: 'one million and five hundred', leftSw: 'milioni moja na mia tano', right: '1,000,500', rightSw: '1,000,500' },
                { left: 'three million and fifty thousand', leftSw: 'milioni tatu na elfu hamsini', right: '3,050,000', rightSw: '3,050,000' },
              ],
              hint: 'Count the place groups from millions down to ones.', hintSw: 'Hesabu makundi kutoka milioni hadi mamoja.',
              explanation: 'Place zeros carefully for empty groups.', explanationSw: 'Weka sifuri kwa makini katika nafasi zilizo wazi.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1c', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-mat-3`, checkpointId: 'puzzle-ruins', kind: 'match',
              objectiveId: 'obj-math-nd-gcd', topic: 'Pair to GCD Match', topicSw: 'Linganisha Jozi na GCD',
              prompt: 'Match each pair of numbers to its GCD:',
              promptSw: 'Linganisha kila jozi ya namba na GCD yake:',
              matchPairs: [
                { left: '12 and 18', leftSw: '12 na 18', right: '6', rightSw: '6' },
                { left: '24 and 40', leftSw: '24 na 40', right: '8', rightSw: '8' },
                { left: '15 and 25', leftSw: '15 na 25', right: '5', rightSw: '5' },
              ],
              hint: 'Check the largest factor that divides both numbers in each pair.', hintSw: 'Tafuta kigawo kikubwa zaidi kinachogawanya namba zote mbili.',
              explanation: 'GCD(12,18)=6, GCD(24,40)=8, GCD(15,25)=5.', explanationSw: 'GCD(12,18)=6, GCD(24,40)=8, GCD(15,25)=5.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
            },
          ]
        : [
            {
              id: `${p}-pr-mat-1`, checkpointId: 'puzzle-ruins', kind: 'match',
              objectiveId: 'obj-math-nd-factors', topic: 'Power Form Match', topicSw: 'Linganisha Umbo la Nguvu',
              prompt: 'Match each composite number to its prime power form:',
              promptSw: 'Linganisha kila namba na umbo lake la nguvu za vigawo tasa:',
              matchPairs: [
                { left: '72', leftSw: '72', right: '2³×3²', rightSw: '2³×3²' },
                { left: '108', leftSw: '108', right: '2²×3³', rightSw: '2²×3³' },
                { left: '216', leftSw: '216', right: '2³×3³', rightSw: '2³×3³' },
              ],
              hint: 'Evaluate 2³=8, 2²=4, 3²=9, and 3³=27.', hintSw: 'Kokotoa 2³=8, 2²=4, 3²=9, na 3³=27.',
              explanation: '8×9=72, 4×27=108, 8×27=216.', explanationSw: '8×9=72, 4×27=108, 8×27=216.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2b', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-mat-2`, checkpointId: 'puzzle-ruins', kind: 'match',
              objectiveId: 'obj-math-nd-words', topic: 'Tens of Millions Match', topicSw: 'Linganisha Makumi Milioni',
              prompt: 'Match each word number to its standard figures:',
              promptSw: 'Linganisha kila namba kwa maneno na tarakimu zake:',
              matchPairs: [
                { left: 'twenty million and four', leftSw: 'milioni ishirini na nne', right: '20,000,004', rightSw: '20,000,004' },
                { left: 'twenty-four million', leftSw: 'milioni ishirini na nne elfu zero', right: '24,000,000', rightSw: '24,000,000' },
                { left: 'forty million and twenty thousand', leftSw: 'milioni arobaini na elfu ishirini', right: '40,020,000', rightSw: '40,020,000' },
              ],
              hint: 'Notice how many zero placeholders sit between millions and ones.', hintSw: 'Zingatia idadi ya sifuri kati ya milioni na mamoja.',
              explanation: 'Align millions, thousands, and ones groups carefully.', explanationSw: 'Linganisha makundi ya milioni, elfu, na mamoja.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1c', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-mat-3`, checkpointId: 'puzzle-ruins', kind: 'match',
              objectiveId: 'obj-math-nd-lcm', topic: 'LCM Pair Match', topicSw: 'Linganisha Jozi na LCM',
              prompt: 'Match each pair of numbers to its LCM:',
              promptSw: 'Linganisha kila jozi na LCM yake:',
              matchPairs: [
                { left: '6 and 8', leftSw: '6 na 8', right: '24', rightSw: '24' },
                { left: '9 and 12', leftSw: '9 na 12', right: '36', rightSw: '36' },
                { left: '10 and 15', leftSw: '10 na 15', right: '30', rightSw: '30' },
              ],
              hint: 'Find the smallest multiple shared by both numbers.', hintSw: 'Tafuta kizidishi kidogo zaidi cha pamoja.',
              explanation: 'LCM(6,8)=24, LCM(9,12)=36, LCM(10,15)=30.', explanationSw: 'LCM(6,8)=24, LCM(9,12)=36, LCM(10,15)=30.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
            },
          ];

  // Fix Kiswahili typo in pr-mat-2 challenge item immediately (milioni ishirini na nne = 24,000,000; 20,000,004 = milioni ishirini na nne mamoja)
  if (tier === 'challenge') {
    matchItems[1].matchPairs = [
      { left: 'twenty million and four', leftSw: 'milioni ishirini na nne (mamoja)', right: '20,000,004', rightSw: '20,000,004' },
      { left: 'twenty-four million', leftSw: 'milioni ishirini na nne kamili', right: '24,000,000', rightSw: '24,000,000' },
      { left: 'forty million and twenty thousand', leftSw: 'milioni arobaini na elfu ishirini', right: '40,020,000', rightSw: '40,020,000' },
    ];
  }

  const shortRuinsItems: QuestActivityItem[] =
    tier === 'gentle'
      ? [
          {
            id: `${p}-pr-shp-1`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
            objectiveId: 'obj-math-nd-lcm', topic: 'LCM Typed', topicSw: 'Andika LCM',
            prompt: 'What is the LCM of 4 and 6?', promptSw: 'LCM ya 4 na 6 ni ipi?',
            acceptedAnswers: ['12'],
            hint: 'List multiples of 4 (4, 8, 12...) and 6 (6, 12...).', hintSw: 'Orodhesha vizidishi vya 4 na 6.',
            explanation: 'LCM(4, 6) = 12.', explanationSw: 'LCM(4, 6) = 12.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
          },
          {
            id: `${p}-pr-shp-2`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
            objectiveId: 'obj-math-nd-gcd', topic: 'GCD Typed', topicSw: 'Andika GCD',
            prompt: 'What is the GCD of 8 and 12?', promptSw: 'GCD ya 8 na 12 ni ipi?',
            acceptedAnswers: ['4'],
            hint: 'Find the largest number dividing both 8 and 12 evenly.', hintSw: 'Tafuta namba kubwa zaidi inayogawanya 8 na 12 bila baki.',
            explanation: 'GCD(8, 12) = 4.', explanationSw: 'GCD(8, 12) = 4.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
          },
          {
            id: `${p}-pr-shp-3`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
            objectiveId: 'obj-math-nd-missing', topic: 'Missing-Number Sequence', topicSw: 'Mfuatano Wenye Pengo',
            prompt: 'Type the missing number: 5, 10, __, 20, 25', promptSw: 'Andika namba iliyokosekana: 5, 10, __, 20, 25',
            acceptedAnswers: ['15'],
            hint: 'Each number increases by 5.', hintSw: 'Kila namba inaongezeka kwa 5.',
            explanation: '10 + 5 = 15.', explanationSw: '10 + 5 = 15.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1g', reviewStatus: 'draft-kicd-review', tier,
          },
        ]
      : tier === 'standard'
        ? [
            {
              id: `${p}-pr-shp-1`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
              objectiveId: 'obj-math-nd-gcd', topic: 'GCD Typed', topicSw: 'Andika GCD',
              prompt: 'Find the GCD of 24 and 40:', promptSw: 'Tafuta GCD ya 24 na 40:',
              acceptedAnswers: ['8'],
              hint: 'Use prime factors: 24 = 2³×3 and 40 = 2³×5.', hintSw: 'Tumia vigawo tasa: 24 = 2³×3 na 40 = 2³×5.',
              explanation: 'GCD(24, 40) = 2³ = 8.', explanationSw: 'GCD(24, 40) = 2³ = 8.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-shp-2`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
              objectiveId: 'obj-math-nd-lcm', topic: 'LCM Typed', topicSw: 'Andika LCM',
              prompt: 'Find the LCM of 12 and 18:', promptSw: 'Tafuta LCM ya 12 na 18:',
              acceptedAnswers: ['36'],
              hint: 'List multiples of 18 (18, 36...) and check which divides by 12.', hintSw: 'Orodhesha vizidishi vya 18 (18, 36...) na uangalie vinavyogawanyika kwa 12.',
              explanation: 'LCM(12, 18) = 36.', explanationSw: 'LCM(12, 18) = 36.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-shp-3`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
              objectiveId: 'obj-math-nd-missing', topic: 'Missing-Number Sequence', topicSw: 'Mfuatano Wenye Pengo',
              prompt: 'Type the missing number: 3, 6, __, 24, 48', promptSw: 'Andika namba iliyokosekana: 3, 6, __, 24, 48',
              acceptedAnswers: ['12'],
              hint: 'Each term doubles the one before it.', hintSw: 'Kila namba ni mara mbili ya iliyotangulia.',
              explanation: '6 × 2 = 12.', explanationSw: '6 × 2 = 12.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1g', reviewStatus: 'draft-kicd-review', tier,
            },
          ]
        : [
            {
              id: `${p}-pr-shp-1`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
              objectiveId: 'obj-math-nd-missing', topic: 'Missing-Number Sequence', topicSw: 'Mfuatano Wenye Pengo',
              prompt: 'Type the missing number: __, 7, 13, 21, 31', promptSw: 'Andika namba iliyokosekana: __, 7, 13, 21, 31',
              acceptedAnswers: ['3'],
              hint: 'The gaps are 4, 6, 8, 10. Subtract 4 from 7.', hintSw: 'Tofauti ni 4, 6, 8, 10. Toa 4 kutoka 7.',
              explanation: '7 − 4 = 3.', explanationSw: '7 − 4 = 3.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1g', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-shp-2`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
              objectiveId: 'obj-math-nd-gcd', topic: 'GCD Typed', topicSw: 'Andika GCD',
              prompt: 'Find the GCD of 36, 54 and 72:', promptSw: 'Tafuta GCD ya 36, 54 na 72:',
              acceptedAnswers: ['18'],
              hint: 'Find the highest common factor of 36 and 54 first, then check 72.', hintSw: 'Tafuta kigawo kikubwa cha 36 na 54 kwanza, kisha angalia 72.',
              explanation: 'GCD(36, 54, 72) = 18.', explanationSw: 'GCD(36, 54, 72) = 18.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-pr-shp-3`, checkpointId: 'puzzle-ruins', kind: 'short-problem',
              objectiveId: 'obj-math-nd-lcm', topic: 'LCM Typed', topicSw: 'Andika LCM',
              prompt: 'Find the LCM of 15, 20 and 30:', promptSw: 'Tafuta LCM ya 15, 20 na 30:',
              acceptedAnswers: ['60'],
              hint: 'Multiples of 30 are 30, 60, 90... Pick the first divisible by 20.', hintSw: 'Vizidishi vya 30 ni 30, 60, 90... Chagua cha kwanza kinachogawanyika kwa 20.',
              explanation: 'LCM(15, 20, 30) = 60.', explanationSw: 'LCM(15, 20, 30) = 60.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2c', reviewStatus: 'draft-kicd-review', tier,
            },
          ];

  items.push(...orderItems, ...matchItems, ...shortRuinsItems);

  // ═══════════════════════════════════════════════════════════════════════
  // 10. GUARDIAN BRIDGE: 3 SHORT-PROBLEM (real-life: matatu LCM, packing GCD, money BODMAS)
  // ═══════════════════════════════════════════════════════════════════════
  const gbShort: QuestActivityItem[] =
    tier === 'gentle'
      ? [
          {
            id: `${p}-gb-shp-1`, checkpointId: 'guardian-bridge', kind: 'short-problem',
            objectiveId: 'obj-math-nd-lcm', topic: 'Matatu Timetable LCM', topicSw: 'Ratiba ya Matatu (LCM)',
            prompt: 'Two matatus leave every 4 min and 6 min. After how many minutes do they leave together again?',
            promptSw: 'Matatu mbili huondoka kila dakika 4 na 6. Zitaondoka pamoja tena baada ya dakika ngapi?',
            acceptedAnswers: ['12', '12 min'],
            hint: 'Find LCM(4, 6).', hintSw: 'Tafuta LCM(4, 6).',
            explanation: 'LCM(4, 6) = 12 minutes.', explanationSw: 'LCM(4, 6) = dakika 12.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2d', reviewStatus: 'draft-kicd-review', tier,
          },
          {
            id: `${p}-gb-shp-2`, checkpointId: 'guardian-bridge', kind: 'short-problem',
            objectiveId: 'obj-math-nd-gcd', topic: 'Packing with GCD', topicSw: 'Kupakia kwa GCD',
            prompt: 'A vendor packs 8 mangoes and 12 oranges into equal bags with no leftovers. What is the greatest number of bags?',
            promptSw: 'Muuzaji anapakia maembe 8 na machungwa 12 katika mifuko sawa bila baki. Idadi kubwa ya mifuko ni ipi?',
            acceptedAnswers: ['4', '4 bags'],
            hint: 'Find GCD(8, 12).', hintSw: 'Tafuta GCD(8, 12).',
            explanation: 'GCD(8, 12) = 4 bags.', explanationSw: 'GCD(8, 12) = mifuko 4.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2d', reviewStatus: 'draft-kicd-review', tier,
          },
          {
            id: `${p}-gb-shp-3`, checkpointId: 'guardian-bridge', kind: 'short-problem',
            objectiveId: 'obj-math-nd-ops', topic: 'Money with BODMAS', topicSw: 'Pesa kwa BODMAS',
            prompt: 'Amani buys 1 book at KSh 50 and 3 pens at KSh 10 each. What is the total cost in KSh?',
            promptSw: 'Amani ananunua kitabu 1 cha KSh 50 na kalamu 3 za KSh 10 kila moja. Jumla ya gharama ni KSh ngapi?',
            acceptedAnswers: ['80'],
            hint: 'Compute 50 + 3 × 10 (multiply first).', hintSw: 'Kokotoa 50 + 3 × 10 (zidisha kwanza).',
            explanation: '50 + 30 = KSh 80.', explanationSw: '50 + 30 = KSh 80.',
            difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1f', reviewStatus: 'draft-kicd-review', tier,
          },
        ]
      : tier === 'standard'
        ? [
            {
              id: `${p}-gb-shp-1`, checkpointId: 'guardian-bridge', kind: 'short-problem',
              objectiveId: 'obj-math-nd-lcm', topic: 'Matatu Timetable LCM', topicSw: 'Ratiba ya Matatu (LCM)',
              prompt: 'Two buses leave Mombasa every 12 min and 18 min. After how many minutes do they depart together again?',
              promptSw: 'Mabasi mawili huondoka Mombasa kila dakika 12 na 18. Yataondoka pamoja tena baada ya dakika ngapi?',
              acceptedAnswers: ['36', '36 min'],
              hint: 'Find LCM(12, 18).', hintSw: 'Tafuta LCM(12, 18).',
              explanation: 'LCM(12, 18) = 36 minutes.', explanationSw: 'LCM(12, 18) = dakika 36.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2d', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-gb-shp-2`, checkpointId: 'guardian-bridge', kind: 'short-problem',
              objectiveId: 'obj-math-nd-gcd', topic: 'Packing with GCD', topicSw: 'Kupakia kwa GCD',
              prompt: 'A farmer packs 24 kg of beans and 40 kg of maize into equal largest sacks. What is the mass of each sack in kg?',
              promptSw: 'Mkulima anapakia kilo 24 za maharagwe na kilo 40 za mahindi katika magunia makubwa sawa. Kila gunia lina kilo ngapi?',
              acceptedAnswers: ['8', '8 kg'],
              hint: 'Find GCD(24, 40).', hintSw: 'Tafuta GCD(24, 40).',
              explanation: 'GCD(24, 40) = 8 kg.', explanationSw: 'GCD(24, 40) = kilo 8.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2d', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-gb-shp-3`, checkpointId: 'guardian-bridge', kind: 'short-problem',
              objectiveId: 'obj-math-nd-ops', topic: 'Money with BODMAS', topicSw: 'Pesa kwa BODMAS',
              prompt: 'A shop has KSh 120 in the till, then sells 4 loaves at KSh 65 each. How much money is in the till now?',
              promptSw: 'Duka lina KSh 120 kwenye droo, kisha linauza mikate 4 kwa KSh 65 kila mmoja. Kuna KSh ngapi kwenye droo sasa?',
              acceptedAnswers: ['380'],
              hint: 'Compute 120 + 4 × 65 (multiply before adding).', hintSw: 'Kokotoa 120 + 4 × 65 (zidisha kabla ya kujumlisha).',
              explanation: '120 + 260 = KSh 380.', explanationSw: '120 + 260 = KSh 380.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1f', reviewStatus: 'draft-kicd-review', tier,
            },
          ]
        : [
            {
              id: `${p}-gb-shp-1`, checkpointId: 'guardian-bridge', kind: 'short-problem',
              objectiveId: 'obj-math-nd-lcm', topic: 'Matatu Timetable LCM', topicSw: 'Ratiba ya Matatu (LCM)',
              prompt: 'Three matatus leave Kisumu every 10, 15 and 20 minutes. After how many minutes do all three leave together?',
              promptSw: 'Matatu tatu huondoka Kisumu kila dakika 10, 15 na 20. Zote tatu zitaondoka pamoja tena baada ya dakika ngapi?',
              acceptedAnswers: ['60', '60 min'],
              hint: 'Find LCM(10, 15, 20).', hintSw: 'Tafuta LCM(10, 15, 20).',
              explanation: 'LCM(10, 15, 20) = 60 minutes.', explanationSw: 'LCM(10, 15, 20) = dakika 60.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2d', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-gb-shp-2`, checkpointId: 'guardian-bridge', kind: 'short-problem',
              objectiveId: 'obj-math-nd-gcd', topic: 'Packing with GCD', topicSw: 'Kupakia kwa GCD',
              prompt: 'A cooperative packs 36 L, 54 L and 72 L of milk into identical largest cans. How many litres does each can hold?',
              promptSw: 'Ushirika unapakia lita 36, 54 na 72 za maziwa katika mikebe mikubwa sawa. Kila mkebe unashika lita ngapi?',
              acceptedAnswers: ['18', '18 L'],
              hint: 'Find GCD(36, 54, 72).', hintSw: 'Tafuta GCD(36, 54, 72).',
              explanation: 'GCD(36, 54, 72) = 18 L.', explanationSw: 'GCD(36, 54, 72) = lita 18.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_FACTORS, learningOutcome: '1.2d', reviewStatus: 'draft-kicd-review', tier,
            },
            {
              id: `${p}-gb-shp-3`, checkpointId: 'guardian-bridge', kind: 'short-problem',
              objectiveId: 'obj-math-nd-ops', topic: 'Money with BODMAS', topicSw: 'Pesa kwa BODMAS',
              prompt: 'A trader starts with KSh 500, sells 6 crates at KSh 80 each, then pays KSh 25 transport on each of 4 trips. How much remains?',
              promptSw: 'Mfanyabiashara anaanza na KSh 500, anauza kreti 6 kwa KSh 80 kila moja, kisha analipa KSh 25 za usafiri kwa kila safari 4. Inabaki KSh ngapi?',
              acceptedAnswers: ['880'],
              hint: 'Compute 500 + 6 × 80 − 4 × 25.', hintSw: 'Kokotoa 500 + 6 × 80 − 4 × 25.',
              explanation: '500 + 480 − 100 = KSh 880.', explanationSw: '500 + 480 − 100 = KSh 880.',
              difficulty: diff, curriculumVersion: CURRICULUM_VERSION_2021, strand: STRAND, subStrand: SUB_WHOLE, learningOutcome: '1.1f', reviewStatus: 'draft-kicd-review', tier,
            },
          ];
  items.push(...gbShort);

  return items;
}

export const NUMBER_DOCK_GATE_EXTENSIONS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildNumberDockTierExtensions('gentle'),
  standard: buildNumberDockTierExtensions('standard'),
  challenge: buildNumberDockTierExtensions('challenge'),
};
