import type { QuestActivityItem, WrongOptionFeedback } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import type { QuestCheckpointId } from '../../types';

/**
 * Curriculum source: KICD Junior Secondary School Curriculum Design —
 * Grade 7 Mathematics, 2021 DRAFT (Strand 1.0: Numbers, Sub-strands 1.1 & 1.2).
 *
 * Every question is generated parametrically in code so answers are calculated,
 * distractors reflect real misconceptions, English/Kiswahili stay fully aligned
 * (including Kiswahili number words), and no "(Set N)" labels are used.
 */
export const CURRICULUM_VERSION_2021 = 'kicd-2021-draft' as const;
const STRAND = '1.0 Numbers';
const SUB_WHOLE = '1.1 Whole Numbers';
const SUB_FACTORS = '1.2 Factors';

type OutcomeTag =
  | '1.1a' | '1.1b' | '1.1c' | '1.1d' | '1.1e' | '1.1f' | '1.1g'
  | '1.2a' | '1.2b' | '1.2c' | '1.2d';

const OUTCOME_TEXT: Record<OutcomeTag, string> = {
  '1.1a': 'Use place value and total value of digits up to hundreds of millions in real life',
  '1.1b': 'Read and write numbers in symbols up to hundreds of millions in real life situations',
  '1.1c': 'Read and write numbers in words up to millions for efficiency',
  '1.1d': 'Round off numbers up to the nearest hundreds of millions in real life situations',
  '1.1e': 'Classify natural numbers as even, odd and prime in different situations',
  '1.1f': 'Apply operations of whole numbers in real life situations',
  '1.1g': 'Identify number sequence in different situations',
  '1.2a': 'Test divisibility of numbers by 2, 3, 4, 5, 6, 8, 9, 10 and 11 in different situations',
  '1.2b': 'Express composite numbers as a product of prime factors in different situations',
  '1.2c': 'Work out the GCD and LCM of numbers by factor method in different situations',
  '1.2d': 'Apply the GCD and LCM in real life situations',
};

const PLACE_EN = [
  'ones', 'tens', 'hundreds', 'thousands', 'ten thousands',
  'hundred thousands', 'millions', 'ten millions', 'hundred millions',
];
const PLACE_SW = [
  'mamoja', 'makumi', 'mamia', 'maelfu', 'makumi elfu',
  'mamia elfu', 'mamilioni', 'makumi milioni', 'mamia milioni',
];

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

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

function formatPrimeFactorisation(n: number, powerForm: boolean): string {
  const factors = primeFactors(n);
  if (!powerForm) return factors.join(' × ');
  const counts = new Map<number, number>();
  for (const f of factors) counts.set(f, (counts.get(f) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([base, exp]) => (exp > 1 ? `${base}^${exp}` : `${base}`))
    .join(' × ');
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let d = 3; d * d <= n; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

export function numberToWordsEn(n: number): string {
  if (n === 0) return 'zero';
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const below1000 = (x: number): string => {
    const parts: string[] = [];
    if (x >= 100) {
      parts.push(`${ones[Math.floor(x / 100)]} hundred`);
      x %= 100;
      if (x > 0) parts.push('and');
    }
    if (x >= 20) {
      const t = tens[Math.floor(x / 10)];
      const o = ones[x % 10];
      parts.push(o ? `${t}-${o}` : t);
    } else if (x > 0) {
      parts.push(ones[x]);
    }
    return parts.join(' ');
  };
  const parts: string[] = [];
  if (n >= 1_000_000) {
    parts.push(`${below1000(Math.floor(n / 1_000_000))} million`);
    n %= 1_000_000;
  }
  if (n >= 1_000) {
    parts.push(`${below1000(Math.floor(n / 1_000))} thousand`);
    n %= 1_000;
  }
  if (n > 0) parts.push(below1000(n));
  return parts.join(', ').replace(', and ', ' and ');
}

export function numberToWordsSw(n: number): string {
  if (n === 0) return 'sifuri';
  const ones = ['', 'moja', 'mbili', 'tatu', 'nne', 'tano', 'sita', 'saba', 'nane', 'tisa'];
  const tens = ['', 'kumi', 'ishirini', 'thelathini', 'arobaini', 'hamsini', 'sitini', 'sabini', 'themanini', 'tisini'];

  const below100 = (x: number): string => {
    if (x < 10) return ones[x];
    const t = Math.floor(x / 10);
    const o = x % 10;
    return o === 0 ? tens[t] : `${tens[t]} na ${ones[o]}`;
  };

  const below1000 = (x: number): string => {
    const parts: string[] = [];
    if (x >= 100) {
      const h = Math.floor(x / 100);
      parts.push(`mia ${ones[h]}`);
      x %= 100;
    }
    if (x > 0) {
      parts.push(below100(x));
    }
    return parts.join(' na ');
  };

  const groups: string[] = [];
  if (n >= 1_000_000) {
    const m = Math.floor(n / 1_000_000);
    groups.push(`milioni ${below1000(m)}`);
    n %= 1_000_000;
  }
  if (n >= 1_000) {
    const th = Math.floor(n / 1_000);
    groups.push(`elfu ${below1000(th)}`);
    n %= 1_000;
  }
  if (n > 0) {
    groups.push(below1000(n));
  }
  return groups.join(', ');
}

function seededRand(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeUniqueMcq(
  correctEn: string,
  correctSw: string,
  distractors: Array<{ en: string; sw: string; id: string; whyEn: string; whySw: string }>
): {
  options: string[];
  optionsSw: string[];
  correctAnswer: number;
  wrongOptionFeedback: Record<number, WrongOptionFeedback>;
} {
  const seen = new Set<string>([correctEn.trim().toLowerCase()]);
  const picked: typeof distractors = [];
  for (const d of distractors) {
    const k = d.en.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    picked.push(d);
    if (picked.length === 2) break;
  }
  const options = [correctEn, ...picked.map(p => p.en)];
  const optionsSw = [correctSw, ...picked.map(p => p.sw)];
  const wrongOptionFeedback: Record<number, WrongOptionFeedback> = {};
  picked.forEach((p, idx) => {
    wrongOptionFeedback[idx + 1] = {
      misconceptionId: p.id,
      explanation: p.whyEn,
      explanationSw: p.whySw,
    };
  });
  return { options, optionsSw, correctAnswer: 0, wrongOptionFeedback };
}

function meta(
  id: string,
  tier: AdaptiveTier,
  checkpointId: QuestCheckpointId,
  subStrand: string,
  outcome: OutcomeTag,
  topic: string,
  topicSw: string,
  prompt: string,
  promptSw: string,
  hint: string,
  hintSw: string,
  explanation: string,
  explanationSw: string,
  mcq: ReturnType<typeof makeUniqueMcq>,
  difficulty: number
): QuestActivityItem {
  return {
    id,
    checkpointId,
    kind: 'mcq',
    objectiveId: `obj-math-${outcome.replace('.', '-')}`,
    topic,
    topicSw,
    prompt,
    promptSw,
    hint,
    hintSw,
    explanation,
    explanationSw,
    options: mcq.options,
    optionsSw: mcq.optionsSw,
    correctAnswer: mcq.correctAnswer,
    wrongOptionFeedback: mcq.wrongOptionFeedback,
    reviewStatus: 'draft-kicd-review',
    difficulty,
    curriculumVersion: CURRICULUM_VERSION_2021,
    strand: STRAND,
    subStrand,
    learningOutcome: `${outcome}: ${OUTCOME_TEXT[outcome]}`,
    tier,
  };
}

/**
 * Canonical key used to detect duplicate questions even when labels, spacing,
 * casing, or option order differ.
 */
export function normalizeQuestionSignature(item: QuestActivityItem): string {
  const cleanPrompt = item.prompt
    .replace(/\((?:set|check|seti|swali)\s*#?\d+\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  const sortedOpts = (item.options ?? [])
    .map(o => o.replace(/\s+/g, ' ').trim().toLowerCase())
    .sort()
    .join('|');
  return `${cleanPrompt}::${sortedOpts}`;
}

const CHECKPOINTS: QuestCheckpointId[] = ['trail-gate', 'puzzle-ruins', 'guardian-bridge', 'final-crate'];
const TOWNS = ['Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Nyeri', 'Machakos', 'Thika', 'Garissa'];
const NAMES = ['Amani', 'Baraka', 'Wanjiku', 'Otieno', 'Fatuma', 'Juma', 'Chebet', 'Mutua'];

const PRIME_COMP_POOLS: Record<AdaptiveTier, number[]> = {
  gentle: [12, 18, 20, 24, 28, 30, 32, 36, 40, 42, 44, 45, 48, 50, 52, 54, 56, 60, 63, 66],
  standard: [72, 75, 76, 80, 84, 88, 90, 92, 96, 98, 99, 100, 104, 108, 112, 116, 120, 126, 132, 140],
  challenge: [150, 160, 168, 180, 192, 196, 200, 210, 216, 224, 240, 252, 270, 288, 300, 324, 360, 400, 420, 450],
};

const GCD_LCM_PAIRS: Record<AdaptiveTier, Array<[number, number]>> = {
  gentle: [
    [6, 8], [6, 9], [8, 12], [10, 15], [9, 12], [12, 18], [8, 10], [10, 12],
    [12, 16], [14, 21], [15, 20], [16, 24],
  ],
  standard: [
    [18, 24], [20, 30], [24, 36], [18, 30], [16, 28], [21, 28], [24, 32], [28, 42],
    [30, 45], [24, 40], [32, 48], [36, 48],
  ],
  challenge: [
    [36, 54], [42, 56], [48, 72], [45, 60], [54, 72], [36, 60], [48, 64], [56, 84],
    [60, 84], [60, 90], [72, 96], [84, 126],
  ],
};

function buildTierItems(tier: AdaptiveTier, targetPerOutcome = 11): QuestActivityItem[] {
  const seed = tier === 'gentle' ? 1011 : tier === 'standard' ? 2027 : 3037;
  const rand = seededRand(seed);
  const diff = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const prefix = tier === 'gentle' ? 'nd-g' : tier === 'standard' ? 'nd-s' : 'nd-c';
  const items: QuestActivityItem[] = [];
  const usedSignatures = new Set<string>();
  const outcomeCounts: Record<OutcomeTag, number> = {
    '1.1a': 0, '1.1b': 0, '1.1c': 0, '1.1d': 0, '1.1e': 0, '1.1f': 0, '1.1g': 0,
    '1.2a': 0, '1.2b': 0, '1.2c': 0, '1.2d': 0,
  };
  const outcomes: OutcomeTag[] = [
    '1.1a', '1.1b', '1.1c', '1.1d', '1.1e', '1.1f', '1.1g',
    '1.2a', '1.2b', '1.2c', '1.2d',
  ];

  const pushUnique = (outcome: OutcomeTag, item: QuestActivityItem) => {
    if (!item.options || item.options.length !== 3) return false;
    if (new Set(item.options.map(o => o.trim().toLowerCase())).size !== 3) return false;
    const sig = normalizeQuestionSignature(item);
    if (usedSignatures.has(sig)) return false;
    usedSignatures.add(sig);
    items.push(item);
    outcomeCounts[outcome] += 1;
    return true;
  };

  const primeFactorPool = PRIME_COMP_POOLS[tier];
  const gcdLcmPool = GCD_LCM_PAIRS[tier];
  let seq = 1;

  for (const outcome of outcomes) {
    let attempts = 0;
    while (outcomeCounts[outcome] < targetPerOutcome && attempts < 500) {
      attempts += 1;
      const k = outcomeCounts[outcome];
      const cp = CHECKPOINTS[items.length % CHECKPOINTS.length];
      const town = TOWNS[(k + seq) % TOWNS.length];
      const name = NAMES[(k + seq * 2) % NAMES.length];
      const id = `${prefix}-${seq}`;
      let candidate: QuestActivityItem | null = null;

      if (outcome === '1.1a') {
        const digitsCount = tier === 'gentle' ? 5 : tier === 'standard' ? 7 : 9;
        const digits: number[] = [1 + Math.floor(rand() * 8)];
        while (digits.length < digitsCount) {
          const d = Math.floor(rand() * 10);
          if (d !== 0 && !digits.includes(d)) digits.push(d);
          else if (digits.length >= 6 && rand() > 0.5) digits.push(d);
        }
        const num = Number(digits.join(''));
        const pickPos = Math.floor(rand() * (digitsCount - 1)) + 1;
        const digit = digits[digitsCount - 1 - pickPos];
        if (digit === 0) continue;
        const totalVal = digit * Math.pow(10, pickPos);
        const wrongSmall = digit * Math.pow(10, Math.max(0, pickPos - 1));
        const wrongBig = digit * Math.pow(10, pickPos + 1);
        candidate = meta(
          id, tier, cp, SUB_WHOLE, '1.1a',
          'Total Value of Digits', 'Thamani Jumla ya Tarakimu',
          `A census report records ${fmt(num)} people. What is the total value of digit ${digit} in ${fmt(num)}?`,
          `Ripoti ya sensa inaonyesha watu ${fmt(num)}. Thamani jumla ya tarakimu ${digit} katika ${fmt(num)} ni ipi?`,
          `Check the place value of ${digit}: it sits in the ${PLACE_EN[pickPos]} place.`,
          `Angalia thamani ya mahali ya ${digit}: iko kwenye nafasi ya ${PLACE_SW[pickPos]}.`,
          `Digit ${digit} is in the ${PLACE_EN[pickPos]} place, so its total value is ${digit} × ${fmt(Math.pow(10, pickPos))} = ${fmt(totalVal)}.`,
          `Tarakimu ${digit} iko kwenye nafasi ya ${PLACE_SW[pickPos]}, hivyo thamani jumla ni ${fmt(totalVal)}.`,
          makeUniqueMcq(fmt(totalVal), fmt(totalVal), [
            {
              en: fmt(wrongSmall), sw: fmt(wrongSmall),
              id: 'place-value-shift-right',
              whyEn: 'You shifted the digit one place too low.',
              whySw: 'Umehamisha tarakimu nafasi moja chini zaidi.',
            },
            {
              en: fmt(wrongBig), sw: fmt(wrongBig),
              id: 'place-value-shift-left',
              whyEn: 'You added an extra zero by shifting one place left.',
              whySw: 'Umeongeza sifuri moja ya ziada upande wa kushoto.',
            },
            {
              en: String(digit), sw: String(digit),
              id: 'face-vs-total-value',
              whyEn: 'That is the face value, not the total value with its place.',
              whySw: 'Hiyo ni thamani ya sura, si thamani jumla ya nafasi yake.',
            },
          ]),
          diff
        );
      } else if (outcome === '1.1b') {
        const m = tier === 'gentle' ? 0 : (1 + Math.floor(rand() * (tier === 'standard' ? 9 : 400)));
        const th = 10 + Math.floor(rand() * 880);
        const ones = 1 + Math.floor(rand() * 980);
        const num = m * 1_000_000 + th * 1_000 + ones;
        const wordsEn = numberToWordsEn(num);
        const wordsSw = numberToWordsSw(num);
        const dropZero = m > 0 ? m * 100_000 + th * 100 + ones : th * 100 + ones;
        const swapZero = num + 10_000;
        candidate = meta(
          id, tier, cp, SUB_WHOLE, '1.1b',
          'Numbers in Symbols', 'Namba kwa Alama',
          `Write “${wordsEn}” in symbols.`,
          `Andika “${wordsSw}” kwa alama za namba.`,
          `Separate millions, thousands, and ones groups carefully using commas.`,
          `Tenganisha makundi ya mamilioni, maelfu, na mamoja kwa koma.`,
          `In symbols, “${wordsEn}” is written as ${fmt(num)}.`,
          `Kwa alama, “${wordsSw}” huandikwa ${fmt(num)}.`,
          makeUniqueMcq(fmt(num), fmt(num), [
            {
              en: fmt(dropZero), sw: fmt(dropZero),
              id: 'missing-placeholder-zero',
              whyEn: 'One placeholder zero was dropped between place-value groups.',
              whySw: 'Sifuri ya kushika nafasi iliachwa kati ya makundi.',
            },
            {
              en: fmt(swapZero), sw: fmt(swapZero),
              id: 'wrong-ten-thousands-digit',
              whyEn: 'Check the ten-thousands digit when matching the words.',
              whySw: 'Angalia tena tarakimu ya makumi elfu.',
            },
          ]),
          diff
        );
      } else if (outcome === '1.1c') {
        const millions = tier === 'gentle' ? 0 : 1 + Math.floor(rand() * (tier === 'standard' ? 5 : 25));
        const thousands = 12 + Math.floor(rand() * 75);
        const ones = 100 + Math.floor(rand() * 850);
        const num = millions * 1_000_000 + thousands * 1_000 + ones;
        const correctEn = numberToWordsEn(num);
        const correctSw = numberToWordsSw(num);
        const offThousandEn = numberToWordsEn(num + 1_000);
        const offThousandSw = numberToWordsSw(num + 1_000);
        const offHundredEn = numberToWordsEn(num - 100);
        const offHundredSw = numberToWordsSw(num - 100);
        candidate = meta(
          id, tier, cp, SUB_WHOLE, '1.1c',
          'Cheque Amount in Words', 'Kiasi cha Hundi kwa Maneno',
          `${name} fills a dummy cheque in ${town} for KSh ${fmt(num)}. Which wording matches KSh ${fmt(num)}?`,
          `${name} anajaza hundi ya mafunzo mjini ${town} ya KSh ${fmt(num)}. Ni maneno yapi yanalingana na KSh ${fmt(num)}?`,
          `Read each comma-separated group from left to right.`,
          `Soma kila kundi lililotenganishwa na koma kutoka kushoto kwenda kulia.`,
          `KSh ${fmt(num)} in words is “${correctEn} shillings”.`,
          `KSh ${fmt(num)} kwa maneno ni “shilingi ${correctSw}”.`,
          makeUniqueMcq(correctEn, correctSw, [
            {
              en: offThousandEn, sw: offThousandSw,
              id: 'misread-thousands-group',
              whyEn: 'That adds an extra one thousand compared to the cheque amount.',
              whySw: 'Hiyo imeongeza elfu moja zaidi ya kiasi cha hundi.',
            },
            {
              en: offHundredEn, sw: offHundredSw,
              id: 'misread-hundreds-group',
              whyEn: 'That is one hundred less than the given amount.',
              whySw: 'Hiyo ni mia moja pungufu ya kiasi kilichotolewa.',
            },
          ]),
          diff
        );
      } else if (outcome === '1.1d') {
        const placePow = tier === 'gentle' ? 3 : tier === 'standard' ? 5 : 8;
        const unit = Math.pow(10, placePow);
        const labelEnRaw = PLACE_EN[placePow];
        const labelEn = labelEnRaw.endsWith('s') ? labelEnRaw.slice(0, -1) : labelEnRaw;
        const labelSw = PLACE_SW[placePow];
        const raw = unit * (1 + Math.floor(rand() * 8)) + Math.floor(rand() * (unit - 10)) + 5;
        const rounded = Math.round(raw / unit) * unit;
        const floorVal = Math.floor(raw / unit) * unit;
        const ceilVal = floorVal + unit;
        const otherVal = rounded === floorVal ? ceilVal : floorVal;
        const wrongPlace = Math.round(raw / Math.max(10, unit / 10)) * Math.max(10, unit / 10);
        candidate = meta(
          id, tier, cp, SUB_WHOLE, '1.1d',
          'Rounding Off Whole Numbers', 'Kukadiria Namba Nzima',
          `Round off ${fmt(raw)} to the nearest ${labelEn}.`,
          `Kadiria ${fmt(raw)} kwa ${labelSw} iliyo karibu zaidi.`,
          `Look at the digit immediately to the right of the ${labelEn} place: 5 or more rounds up.`,
          `Angalia tarakimu iliyo kulia mwa nafasi ya ${labelSw}: 5 au zaidi inapandishwa.`,
          `${fmt(raw)} rounded to the nearest ${labelEn} is ${fmt(rounded)}.`,
          `${fmt(raw)} ikikadiriwa kwa ${labelSw} iliyo karibu zaidi ni ${fmt(rounded)}.`,
          makeUniqueMcq(fmt(rounded), fmt(rounded), [
            {
              en: fmt(otherVal), sw: fmt(otherVal),
              id: 'rounding-direction-error',
              whyEn: 'Check whether the next digit to the right is 5 or more, or less than 5.',
              whySw: 'Angalia kama tarakimu inayofuata ni 5 au zaidi, au chini ya 5.',
            },
            {
              en: fmt(wrongPlace), sw: fmt(wrongPlace),
              id: 'rounding-wrong-place',
              whyEn: 'You rounded to the wrong place value.',
              whySw: 'Umekadiria kwa nafasi ya thamani isiyo sahihi.',
            },
          ]),
          diff
        );
      } else if (outcome === '1.1e') {
        const pool = tier === 'gentle'
          ? [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]
          : tier === 'standard'
            ? [53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101]
            : [103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167];
        const p = pool[k % pool.length];
        const compOddPool = tier === 'gentle'
          ? [9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51]
          : tier === 'standard'
            ? [55, 57, 63, 65, 69, 75, 77, 81, 85, 87, 91, 93]
            : [95, 99, 105, 111, 115, 117, 119, 121, 123, 125, 129, 133];
        const oddComposite = compOddPool[k % compOddPool.length];
        const evenComposite = p + (p % 2 === 1 ? 1 : 2);
        const promptEn = k % 2 === 0
          ? `Which number among ${p}, ${oddComposite}, and ${evenComposite} is a prime number?`
          : `${name} sorts number cards ${p}, ${oddComposite}, and ${evenComposite}. Which card is prime?`;
        const promptSw = k % 2 === 0
          ? `Ni ipi kati ya namba ${p}, ${oddComposite}, na ${evenComposite} ni namba tasa?`
          : `${name} anapanga kadi za namba ${p}, ${oddComposite}, na ${evenComposite}. Kadi ipi ni tasa?`;
        candidate = meta(
          id, tier, cp, SUB_WHOLE, '1.1e',
          'Even, Odd & Prime Numbers', 'Namba Shufwa, Witiri na Tasa',
          promptEn, promptSw,
          `A prime number has exactly two factors: 1 and itself.`,
          `Namba tasa ina vipengele viwili pekee: 1 na yenyewe.`,
          `${p} is prime because only 1 and ${p} divide it evenly.`,
          `${p} ni namba tasa kwa sababu inagawanyika kwa 1 na ${p} pekee.`,
          makeUniqueMcq(String(p), String(p), [
            {
              en: String(oddComposite), sw: String(oddComposite),
              id: 'odd-mistaken-for-prime',
              whyEn: `${oddComposite} is odd, but it has other factors besides 1 and itself.`,
              whySw: `${oddComposite} ni witiri, lakini ina vipengele vingine zaidi ya 1 na yenyewe.`,
            },
            {
              en: String(evenComposite), sw: String(evenComposite),
              id: 'even-greater-than-2-prime',
              whyEn: `Every even number greater than 2 is divisible by 2, so it is not prime.`,
              whySw: `Kila namba shufwa kubwa kuliko 2 inagawanyika kwa 2, hivyo si tasa.`,
            },
          ]),
          diff
        );
      } else if (outcome === '1.1f') {
        const a = 12 + Math.floor(rand() * (tier === 'gentle' ? 20 : 60));
        const b = 3 + Math.floor(rand() * 9);
        const c = 4 + Math.floor(rand() * 8);
        const d = tier === 'gentle' ? 0 : 2 + Math.floor(rand() * 6);
        const correct = tier === 'challenge' ? a + b * c - d * 2 : a + b * c;
        const leftToRight = (a + b) * c - (tier === 'challenge' ? d * 2 : 0);
        const addInstead = a + b + c;
        const expr = tier === 'challenge' ? `${a} + ${b} × ${c} − ${d} × 2` : `${a} + ${b} × ${c}`;
        candidate = meta(
          id, tier, cp, SUB_WHOLE, '1.1f',
          'Combined Whole-Number Operations', 'Matendo Mchanganyiko ya Namba',
          `A shopkeeper in ${town} calculates stock total (KSh): ${expr}. What is the correct value?`,
          `Mwenye duka mjini ${town} anakokotoa jumla (KSh): ${expr}. Thamani sahihi ni ipi?`,
          `Multiply before adding or subtracting (order of operations).`,
          `Zidisha kwanza kabla ya kujumlisha au kutoa (mpangilio wa matendo).`,
          `Following order of operations, ${expr} = ${fmt(correct)}.`,
          `Kwa kufuata mpangilio sahihi wa matendo, ${expr} = ${fmt(correct)}.`,
          makeUniqueMcq(`KSh ${fmt(correct)}`, `KSh ${fmt(correct)}`, [
            {
              en: `KSh ${fmt(leftToRight)}`, sw: `KSh ${fmt(leftToRight)}`,
              id: 'ignored-order-of-operations',
              whyEn: 'You worked strictly left to right instead of multiplying first.',
              whySw: 'Umefanya kutoka kushoto kwenda kulia bila kuzidisha kwanza.',
            },
            {
              en: `KSh ${fmt(addInstead)}`, sw: `KSh ${fmt(addInstead)}`,
              id: 'added-instead-of-multiply',
              whyEn: 'Remember to multiply where you see ×, not add.',
              whySw: 'Kumbuka kuzidisha penye alama ya ×, si kujumlisha.',
            },
          ]),
          diff
        );
      } else if (outcome === '1.1g') {
        const start = 2 + Math.floor(rand() * (tier === 'gentle' ? 12 : 40));
        const step = tier === 'gentle' ? 2 + Math.floor(rand() * 5) : tier === 'standard' ? 4 + Math.floor(rand() * 9) : 6 + Math.floor(rand() * 11);
        const t1 = start;
        const t2 = start + step;
        const t3 = start + 2 * step;
        const t4 = start + 3 * step;
        const next = tier === 'challenge' ? start + 5 * step : start + 4 * step;
        const promptEn = tier === 'challenge'
          ? `Find the 6th term in the sequence: ${t1}, ${t2}, ${t3}, ${t4}, ...`
          : `What is the next number in the sequence: ${t1}, ${t2}, ${t3}, ${t4}, ___?`;
        const promptSw = tier === 'challenge'
          ? `Tafuta kifungu cha 6 katika mfuatano: ${t1}, ${t2}, ${t3}, ${t4}, ...`
          : `Namba gani inafuata katika mfuatano: ${t1}, ${t2}, ${t3}, ${t4}, ___?`;
        candidate = meta(
          id, tier, cp, SUB_WHOLE, '1.1g',
          'Number Sequences', 'Mifuatano ya Namba',
          promptEn, promptSw,
          `Find the constant difference (${step}) between consecutive terms.`,
          `Tafuta tofauti inayojirudia (${step}) kati ya vifungu vinavyofuatana.`,
          `The pattern adds ${step} each step, giving ${next}.`,
          `Mfumo unaongeza ${step} kila hatua, na kutoa ${next}.`,
          makeUniqueMcq(String(next), String(next), [
            {
              en: String(next - step), sw: String(next - step),
              id: 'sequence-off-by-one-term',
              whyEn: 'You stopped one step before the requested term.',
              whySw: 'Umesimama hatua moja kabla ya kifungu kilichoombwa.',
            },
            {
              en: String(next + 1), sw: String(next + 1),
              id: 'sequence-arithmetic-slip',
              whyEn: `Check your addition of ${step} carefully.`,
              whySw: `Angalia tena hesabu ya kuongeza ${step}.`,
            },
          ]),
          diff
        );
      } else if (outcome === '1.2a') {
        const divisors = tier === 'gentle' ? [2, 3, 5, 10] : tier === 'standard' ? [3, 4, 6, 9] : [6, 8, 9, 11];
        const div = divisors[k % divisors.length];
        const base = 14 + k * 7 + Math.floor(rand() * (tier === 'gentle' ? 30 : 120));
        const good = base * div;
        const bad1 = good + 1;
        const bad2 = good + (div === 3 || div === 9 ? 2 : Math.max(2, Math.floor(div / 2)));
        candidate = meta(
          id, tier, cp, SUB_FACTORS, '1.2a',
          `Divisibility by ${div}`, `Kugawanyika kwa ${div}`,
          `Which of ${fmt(good)}, ${fmt(bad1)}, and ${fmt(bad2)} is exactly divisible by ${div}?`,
          `Ni ipi kati ya ${fmt(good)}, ${fmt(bad1)}, na ${fmt(bad2)} inagawanyika sawasawa kwa ${div}?`,
          div === 11
            ? 'Compare the sum of digits in odd positions with even positions.'
            : `Use the divisibility rule for ${div} instead of guessing.`,
          div === 11
            ? 'Linganisha jumla ya tarakimu za nafasi witiri na shufwa.'
            : `Tumia kanuni ya kugawanyika kwa ${div}.`,
          `${fmt(good)} ÷ ${div} = ${fmt(base)} with no remainder, so ${fmt(good)} is divisible by ${div}.`,
          `${fmt(good)} ÷ ${div} = ${fmt(base)} bila baki, hivyo ${fmt(good)} inagawanyika kwa ${div}.`,
          makeUniqueMcq(fmt(good), fmt(good), [
            {
              en: fmt(bad1), sw: fmt(bad1),
              id: `divisibility-by-${div}-rem-1`,
              whyEn: `${fmt(bad1)} leaves a remainder of 1 when divided by ${div}.`,
              whySw: `${fmt(bad1)} inabaki na 1 ikigawanywa kwa ${div}.`,
            },
            {
              en: fmt(bad2), sw: fmt(bad2),
              id: `divisibility-by-${div}-rem`,
              whyEn: `${fmt(bad2)} does not divide evenly by ${div}.`,
              whySw: `${fmt(bad2)} haigawanyiki sawasawa kwa ${div}.`,
            },
          ]),
          diff
        );
      } else if (outcome === '1.2b') {
        const n = primeFactorPool[k % primeFactorPool.length];
        const powerForm = tier === 'challenge';
        const correct = formatPrimeFactorisation(n, powerForm);
        const factors = primeFactors(n);
        const dropOne = factors.length > 1 ? Math.max(2, Math.floor(n / factors[0])) : Math.max(2, Math.floor(n / 2));
        const wrongComp = n % 4 === 0 ? `4 × ${n / 4}` : `${factors[0]} × ${Math.floor(n / factors[0])}`;
        const wrongShift = formatPrimeFactorisation(dropOne, powerForm);
        const wrongShiftFinal = wrongShift === correct ? formatPrimeFactorisation(n + 2, powerForm) : wrongShift;
        candidate = meta(
          id, tier, cp, SUB_FACTORS, '1.2b',
          'Prime Factorisation', 'Vipengele Tasa',
          `Express ${n} as a product of its prime factors${powerForm ? ' in power form' : ''}.`,
          `Andika ${n} kama zao la vipengele vyake tasa${powerForm ? ' katika umbo la nguvu' : ''}.`,
          `Keep dividing by the smallest prime (2, 3, 5, 7...) until only primes remain.`,
          `Endelea kugawanya kwa namba tasa ndogo zaidi (2, 3, 5, 7...) hadi zibaki tasa pekee.`,
          `${n} = ${correct}, and every base factor is prime.`,
          `${n} = ${correct}, na kila kizidishi ni namba tasa.`,
          makeUniqueMcq(correct, correct, [
            {
              en: wrongComp, sw: wrongComp,
              id: 'composite-factor-left',
              whyEn: 'A composite factor is still left; break every factor down into primes.',
              whySw: 'Bado kuna kizidishi kisicho tasa; kigawe hadi zibaki tasa pekee.',
            },
            {
              en: wrongShiftFinal, sw: wrongShiftFinal,
              id: 'prime-factor-missing-factor',
              whyEn: 'You left out a prime factor — multiply them back to check against the target number.',
              whySw: 'Umekosa kizidishi kimoja tasa — vizidishe tena kuhakiki na namba iliyoulizwa.',
            },
          ]),
          diff
        );
      } else if (outcome === '1.2c') {
        const [a, b] = gcdLcmPool[k % gcdLcmPool.length];
        const askLcm = k % 2 === 0;
        const g = gcd(a, b);
        const l = lcm(a, b);
        const ans = askLcm ? l : g;
        const confuse = askLcm ? g : l;
        const wrongOther = askLcm ? a * b : a + b;
        candidate = meta(
          id, tier, cp, SUB_FACTORS, '1.2c',
          askLcm ? 'LCM by Factor Method' : 'GCD by Factor Method',
          askLcm ? 'KKS (LCM) kwa Njia ya Vipengele' : 'KGM (GCD) kwa Njia ya Vipengele',
          `Find the ${askLcm ? 'LCM' : 'GCD'} of ${a} and ${b} using the factor method.`,
          `Tafuta ${askLcm ? 'LCM (KKS)' : 'GCD (KGM)'} ya ${a} na ${b} kwa kutumia njia ya vipengele.`,
          askLcm
            ? 'LCM is the smallest positive number that both values divide into evenly.'
            : 'GCD is the largest number that divides both values with no remainder.',
          askLcm
            ? 'LCM ni namba ndogo zaidi inayogawanyika kwa zote mbili bila baki.'
            : 'GCD ni namba kubwa zaidi inayogawanya zote mbili bila baki.',
          askLcm
            ? `The LCM of ${a} and ${b} is ${ans}.`
            : `The GCD of ${a} and ${b} is ${ans}.`,
          askLcm
            ? `LCM ya ${a} na ${b} ni ${ans}.`
            : `GCD ya ${a} na ${b} ni ${ans}.`,
          makeUniqueMcq(String(ans), String(ans), [
            {
              en: String(confuse), sw: String(confuse),
              id: askLcm ? 'confused-gcd-with-lcm' : 'confused-lcm-with-gcd',
              whyEn: askLcm
                ? 'That is the GCD (common divisor), not the LCM (common multiple).'
                : 'That is the LCM (common multiple), not the GCD (common divisor).',
              whySw: askLcm ? 'Hiyo ni GCD, si LCM.' : 'Hiyo ni LCM, si GCD.',
            },
            {
              en: String(wrongOther), sw: String(wrongOther),
              id: askLcm ? 'multiplied-instead-of-lcm' : 'added-instead-of-gcd',
              whyEn: 'Always check shared prime factors so you do not overcount them.',
              whySw: 'Angalia vipengele tasa vya pamoja kwa uangalifu.',
            },
          ]),
          diff
        );
      } else {
        // 1.2d Real-life GCD & LCM application
        const a = 4 + Math.floor(rand() * (tier === 'gentle' ? 8 : 14));
        const b = 6 + Math.floor(rand() * (tier === 'gentle' ? 10 : 16));
        if (a === b) continue;
        if (k % 2 === 0) {
          const l = lcm(a, b);
          candidate = meta(
            id, tier, cp, SUB_FACTORS, '1.2d',
            'Real-Life LCM Schedules', 'Matumizi ya LCM',
            `Two matatus in ${town} depart every ${a} min and ${b} min. If they leave together now, after how many minutes will they leave together again?`,
            `Matatu mbili mjini ${town} huondoka kila baada ya dakika ${a} na dakika ${b}. Zikiondoka pamoja sasa, zitaondoka pamoja tena baada ya dakika ngapi?`,
            `Find the LCM of ${a} and ${b}.`,
            `Tafuta LCM ya ${a} na ${b}.`,
            `The Least Common Multiple of ${a} and ${b} is ${l} minutes.`,
            `LCM ya ${a} na ${b} ni dakika ${l}.`,
            makeUniqueMcq(`${l} min`, `Dakika ${l}`, [
              {
                en: `${a + b} min`, sw: `Dakika ${a + b}`,
                id: 'added-intervals-instead-of-lcm',
                whyEn: 'Adding the two times does not guarantee both buses meet again.',
                whySw: 'Kujumlisha dakika hizi hakuhakikishi matatu zitakutana tena.',
              },
              {
                en: `${gcd(a, b)} min`, sw: `Dakika ${gcd(a, b)}`,
                id: 'used-gcd-for-schedule',
                whyEn: 'Schedules repeating together need the LCM, not the GCD.',
                whySw: 'Ratiba zinazojirudia pamoja zinahitaji LCM, si GCD.',
              },
            ]),
            diff
          );
        } else {
          const x = a * 2;
          const y = b * 2;
          const g = gcd(x, y);
          candidate = meta(
            id, tier, cp, SUB_FACTORS, '1.2d',
            'Real-Life GCD Packing', 'Matumizi ya GCD',
            `${name} has ${x} mangoes and ${y} oranges to share into the greatest number of identical packs with none left over. How many packs can be made?`,
            `${name} ana maembe ${x} na machungwa ${y} ya kugawa katika vifurushi vingi vinavyofanana bila baki. Vifurushi vingapi vitatengenezwa?`,
            `Find the GCD of ${x} and ${y}.`,
            `Tafuta GCD ya ${x} na ${y}.`,
            `The Greatest Common Divisor of ${x} and ${y} is ${g} identical packs.`,
            `GCD ya ${x} na ${y} ni vifurushi ${g} vinavyofanana.`,
            makeUniqueMcq(`${g} packs`, `Vifurushi ${g}`, [
              {
                en: `${lcm(x, y)} packs`, sw: `Vifurushi ${lcm(x, y)}`,
                id: 'used-lcm-for-equal-packs',
                whyEn: 'Equal packs without leftovers require the GCD, not the LCM.',
                whySw: 'Vifurushi sawa bila baki vinahitaji GCD, si LCM.',
              },
              {
                en: `${Math.max(1, g + 1)} packs`, sw: `Vifurushi ${Math.max(1, g + 1)}`,
                id: 'gcd-off-by-one',
                whyEn: 'That number does not divide both fruit counts evenly.',
                whySw: 'Namba hiyo haigawanyi matunda yote mawili bila baki.',
              },
            ]),
            diff
          );
        }
      }

      if (candidate && pushUnique(outcome, candidate)) {
        seq += 1;
      }
    }
  }

  return items;
}

export const GENERATED_NUMBER_DOCK_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildTierItems('gentle', 11),
  standard: buildTierItems('standard', 11),
  challenge: buildTierItems('challenge', 11),
};
