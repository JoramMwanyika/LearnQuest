import type { QuestActivityItem, WrongOptionFeedback } from './discoveryHarbourQuest';
import type { AdaptiveTier } from './adaptive';

const STRAND = '3.0 Measurements';
const fb = (
  id1: string, en1: string, sw1: string,
  id2: string, en2: string, sw2: string
): Record<number, WrongOptionFeedback> => ({
  1: { misconceptionId: id1, explanation: en1, explanationSw: sw1 },
  2: { misconceptionId: id2, explanation: en2, explanationSw: sw2 },
});

function buildRatioReefExtras(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'rrx-g' : tier === 'standard' ? 'rrx-s' : 'rrx-c';
  const d = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const s = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 3;

  const mcq = (
    suffix: string, cp: 'trail-gate' | 'guardian-bridge', sub: string, outcome: string,
    topic: string, topicSw: string, prompt: string, promptSw: string,
    options: [string, string, string], optionsSw: [string, string, string],
    hint: string, hintSw: string, explanation: string, explanationSw: string,
    wrong: Record<number, WrongOptionFeedback>
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: cp, kind: 'mcq', objectiveId: `obj-math-rr-${outcome}`,
    topic, topicSw, prompt, promptSw, options, optionsSw, correctAnswer: 0,
    wrongOptionFeedback: wrong, hint, hintSw, explanation, explanationSw,
    difficulty: d, curriculumVersion: 'kicd-2021-draft', strand: STRAND, subStrand: sub,
    learningOutcome: outcome, reviewStatus: 'draft-kicd-review', tier,
  });

  const ord = (
    suffix: string, sub: string, outcome: string, topic: string, topicSw: string,
    prompt: string, promptSw: string, orderSteps: string[], orderStepsSw: string[],
    hint: string, hintSw: string, explanation: string, explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: 'puzzle-ruins', kind: 'order', objectiveId: `obj-math-rr-${outcome}`,
    topic, topicSw, prompt, promptSw, orderSteps, orderStepsSw, hint, hintSw,
    explanation, explanationSw, difficulty: d, curriculumVersion: 'kicd-2021-draft',
    strand: STRAND, subStrand: sub, learningOutcome: outcome, reviewStatus: 'draft-kicd-review', tier,
  });

  const mat = (
    suffix: string, sub: string, outcome: string, topic: string, topicSw: string,
    prompt: string, promptSw: string,
    matchPairs: Array<{ left: string; leftSw: string; right: string; rightSw: string }>,
    hint: string, hintSw: string, explanation: string, explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: 'puzzle-ruins', kind: 'match', objectiveId: `obj-math-rr-${outcome}`,
    topic, topicSw, prompt, promptSw, matchPairs, hint, hintSw, explanation, explanationSw,
    difficulty: d, curriculumVersion: 'kicd-2021-draft', strand: STRAND, subStrand: sub,
    learningOutcome: outcome, reviewStatus: 'draft-kicd-review', tier,
  });

  const shp = (
    suffix: string, cp: 'puzzle-ruins' | 'guardian-bridge', sub: string, outcome: string,
    topic: string, topicSw: string, prompt: string, promptSw: string,
    acceptedAnswers: string[], hint: string, hintSw: string,
    explanation: string, explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: cp, kind: 'short-problem', objectiveId: `obj-math-rr-${outcome}`,
    topic, topicSw, prompt, promptSw, acceptedAnswers, hint, hintSw, explanation, explanationSw,
    difficulty: d, curriculumVersion: 'kicd-2021-draft', strand: STRAND, subStrand: sub,
    learningOutcome: outcome, reviewStatus: 'draft-kicd-review', tier,
  });

  const buy = 200 * s;
  const sell = 250 * s;
  const pctProfit = Math.round(((sell - buy) / buy) * 100);
  const a = 3 * s;
  const b = 4 * s;
  const c = 5 * s;
  const len = 5 * s;
  const wid = 4 * s;
  const area = len * wid;
  const perim = 2 * (len + wid);
  const tempC = 10 + 10 * s;
  const tempK = tempC + 273;

  return [
    // Trail Gate (+6 MCQ)
    mcq('tg-1', 'trail-gate', '3.2 Length', '3.2a', 'Metres to Centimetres', 'Mita hadi Sentimita',
      `Convert ${s + 1} m to centimetres:`, `Badili m ${s + 1} kuwa sentimita:`,
      [`${(s + 1) * 100} cm`, `${(s + 1) * 10} cm`, `${(s + 1) * 1000} cm`],
      [`cm ${(s + 1) * 100}`, `cm ${(s + 1) * 10}`, `cm ${(s + 1) * 1000}`],
      '1 m = 100 cm.', 'm 1 = cm 100.',
      `${s + 1} × 100 = ${(s + 1) * 100} cm.`, `${s + 1} × 100 = cm ${(s + 1) * 100}.`,
      fb('len-x10', 'Multiply by 100, not 10.', 'Zidisha kwa 100, si 10.', 'len-x1000', '1000 is for km to m.', '1000 ni kwa km hadi m.')),
    mcq('tg-2', 'trail-gate', '3.2 Length', '3.2b', 'Rectangle Perimeter', 'Mzingo wa Mstatili',
      `A rectangle is ${len} m long and ${wid} m wide. What is its perimeter?`,
      `Mstatili una urefu wa m ${len} na upana wa m ${wid}. Mzingo wake ni upi?`,
      [`${perim} m`, `${len + wid} m`, `${area} m`],
      [`m ${perim}`, `m ${len + wid}`, `m ${area}`],
      'Perimeter = 2 × (length + width).', 'Mzingo = 2 × (urefu + upana).',
      `2 × (${len} + ${wid}) = ${perim} m.`, `2 × (${len} + ${wid}) = m ${perim}.`,
      fb('perim-half', 'Add all four sides, not just two.', 'Jumlisha pande zote nne, si mbili.', 'perim-area', 'Multiplying gives area, not perimeter.', 'Kuzidisha kunatoa eneo, si mzingo.')),
    mcq('tg-3', 'trail-gate', '3.3 Area', '3.3a', 'Rectangle Area', 'Eneo la Mstatili',
      `What is the area of a ${len} m by ${wid} m classroom floor?`,
      `Eneo la sakafu ya darasa la m ${len} kwa m ${wid} ni lipi?`,
      [`${area} m²`, `${perim} m²`, `${len + wid} m²`],
      [`m² ${area}`, `m² ${perim}`, `m² ${len + wid}`],
      'Area = length × width.', 'Eneo = urefu × upana.',
      `${len} × ${wid} = ${area} m².`, `${len} × ${wid} = m² ${area}.`,
      fb('area-perim', 'Area multiplies length × width.', 'Eneo ni urefu × upana.', 'area-add', 'Do not add the sides.', 'Usijumlishe pande.')),
    mcq('tg-4', 'trail-gate', '3.4 Volume and Capacity', '3.4a', 'Litres to cm³', 'Lita hadi cm³',
      `How many cm³ are in ${s} litre(s)?`, `Kuna cm³ ngapi katika lita ${s}?`,
      [`${s * 1000} cm³`, `${s * 100} cm³`, `${s * 10} cm³`],
      [`cm³ ${s * 1000}`, `cm³ ${s * 100}`, `cm³ ${s * 10}`],
      '1 litre = 1,000 cm³.', 'Lita 1 = cm³ 1,000.',
      `${s} × 1,000 = ${s * 1000} cm³.`, `${s} × 1,000 = cm³ ${s * 1000}.`,
      fb('vol-x100', '1 L equals 1,000 cm³, not 100.', 'Lita 1 ni cm³ 1,000, si 100.', 'vol-x10', 'Multiply litres by 1,000.', 'Zidisha lita kwa 1,000.')),
    mcq('tg-5', 'trail-gate', '3.6 Temperature', '3.6a', 'Celsius to Kelvin', 'Selsiasi hadi Kelvin',
      `Convert ${tempC} °C to Kelvin:`, `Badili ${tempC} °C kuwa Kelvin:`,
      [`${tempK} K`, `${273 - tempC} K`, `${tempC + 100} K`],
      [`${tempK} K`, `${273 - tempC} K`, `${tempC + 100} K`],
      'Add 273 to °C.', 'Ongeza 273 kwenye °C.',
      `${tempC} + 273 = ${tempK} K.`, `${tempC} + 273 = ${tempK} K.`,
      fb('kelvin-sub', 'Add 273 instead of subtracting.', 'Ongeza 273 badala ya kutoa.', 'kelvin-100', 'Use 273, not 100.', 'Tumia 273, si 100.')),
    mcq('tg-6', 'trail-gate', '3.1 Pythagorean Relationship', '3.1a', 'Hypotenuse Basics', 'Mstari Mrefu (Hypotenuse)',
      `A right triangle has legs ${a} cm and ${b} cm. What is the hypotenuse?`,
      `Pembetatu mraba ina pande za cm ${a} na cm ${b}. Upande mrefu ni upi?`,
      [`${c} cm`, `${a + b} cm`, `${c + 1} cm`],
      [`cm ${c}`, `cm ${a + b}`, `cm ${c + 1}`],
      'Use a² + b² = c².', 'Tumia a² + b² = c².',
      `${a}² + ${b}² = ${a * a + b * b} = ${c}², so c = ${c} cm.`, `c = cm ${c}.`,
      fb('pyth-add', 'Square both legs before adding, then take the square root.', 'Chukua mraba wa pande kisha kipeuo cha pili.', 'pyth-off', 'Recheck √(a² + b²).', 'Kagua √(a² + b²).')),

    // Puzzle Ruins (+2 ORDER, +2 MATCH, +2 SHORT-PROBLEM)
    ord('pr-ord-1', '3.2 Length', '3.2a', 'Order Lengths Shortest to Longest', 'Panga Urefu',
      'Order these lengths from shortest to longest:', 'Panga urefu huu kutoka mfupi hadi mrefu zaidi:',
      ['5 mm', '2 cm', '1 m', '1 km'], ['mm 5', 'cm 2', 'm 1', 'km 1'],
      'Convert all lengths to mm or m to compare.', 'Badili zote kuwa mm au m ili kulinganisha.',
      '5 mm < 20 mm (2 cm) < 1,000 mm (1 m) < 1 km.', 'mm 5 < cm 2 < m 1 < km 1.'),
    ord('pr-ord-2', '3.7 Money', '3.7a', 'Steps for Percentage Profit', 'Hatua za Asilimia ya Faida',
      'Order the steps to find percentage profit:', 'Panga hatua za kutafuta asilimia ya faida:',
      ['Find profit = selling price − buying price', 'Divide profit by buying price', 'Multiply by 100%'],
      ['Tafuta faida = bei ya kuuza − bei ya kununua', 'Gawanya faida kwa bei ya kununua', 'Zidisha kwa 100%'],
      'Start with the profit amount, then compare it to the buying price.', 'Anza na kiasi cha faida, kisha linganisha na bei ya kununua.',
      'Profit % = (profit ÷ buying price) × 100%.', 'Asilimia ya faida = (faida ÷ kununua) × 100%.'),
    mat('pr-mat-1', '3.2 Length', '3.2a', 'Metric Length Match', 'Linganisha Vipimo vya Urefu',
      'Match each length to its equivalent value:', 'Linganisha kila kipimo na sawa yake:',
      [
        { left: '1 m', leftSw: 'm 1', right: '100 cm', rightSw: 'cm 100' },
        { left: '1 km', leftSw: 'km 1', right: '1000 m', rightSw: 'm 1000' },
        { left: '1 cm', leftSw: 'cm 1', right: '10 mm', rightSw: 'mm 10' },
      ],
      'Use powers of 10 in the metric system.', 'Tumia nguvu za 10.',
      '1 m = 100 cm, 1 km = 1,000 m, 1 cm = 10 mm.', 'm 1 = cm 100, km 1 = m 1000, cm 1 = mm 10.'),
    mat('pr-mat-2', '3.5 Time, Distance and Speed', '3.5a', 'Speed Formula Match', 'Linganisha Kanuni za Kasi',
      'Match each quantity to its formula:', 'Linganisha kila kipimo na kanuni yake:',
      [
        { left: 'Speed', leftSw: 'Kasi', right: 'Distance ÷ Time', rightSw: 'Umbali ÷ Muda' },
        { left: 'Distance', leftSw: 'Umbali', right: 'Speed × Time', rightSw: 'Kasi × Muda' },
        { left: 'Time', leftSw: 'Muda', right: 'Distance ÷ Speed', rightSw: 'Umbali ÷ Kasi' },
      ],
      'Think of the D–S–T triangle.', 'Fikiria pembetatu ya Umbali–Kasi–Muda.',
      'D = S × T gives all three formulas.', 'U = K × M inatoa kanuni zote tatu.'),
    shp('pr-shp-1', 'puzzle-ruins', '3.7 Money', '3.7a', 'Percentage Profit Typed', 'Asilimia ya Faida',
      `A trader buys a bag for KSh ${buy} and sells it for KSh ${sell}. What is the percentage profit?`,
      `Mfanyabiashara ananunua mfuko kwa KSh ${buy} na kuuza kwa KSh ${sell}. Asilimia ya faida ni ngapi?`,
      [String(pctProfit), `${pctProfit}%`],
      'First subtract buying price from selling price, then divide by buying price and multiply by 100.',
      'Kwanza toa bei ya kununua kutoka bei ya kuuza, kisha gawanya kwa bei ya kununua na uzidishe kwa 100.',
      `(${sell - buy} ÷ ${buy}) × 100 = ${pctProfit}%.`, `(${sell - buy} ÷ ${buy}) × 100 = ${pctProfit}%.`),
    shp('pr-shp-2', 'puzzle-ruins', '3.1 Pythagorean Relationship', '3.1a', 'Hypotenuse Typed', 'Andika Upande Mrefu',
      `Find the hypotenuse of a right triangle with legs ${a} m and ${b} m:`,
      `Tafuta upande mrefu wa pembetatu mraba yenye pande za m ${a} na m ${b}:`,
      [String(c), `${c} m`],
      'Compute a² + b², then take the square root.', 'Kokotoa a² + b², kisha kipeuo cha pili.',
      `√(${a}² + ${b}²) = √${a * a + b * b} = ${c} m.`, `√(${a}² + ${b}²) = m ${c}.`),

    // Guardian Bridge (+4 MCQ, +2 SHORT-PROBLEM)
    mcq('gb-1', 'guardian-bridge', '3.5 Time, Distance and Speed', '3.5a', 'Matatu Journey Distance', 'Umbali wa Safari',
      `A matatu travels at ${40 + s * 10} km/h for 2 hours. How far does it go?`,
      `Matatu inasafiri kwa km/h ${40 + s * 10} kwa saa 2. Inasafiri umbali gani?`,
      [`${(40 + s * 10) * 2} km`, `${(40 + s * 10) / 2} km`, `${40 + s * 10 + 2} km`],
      [`km ${(40 + s * 10) * 2}`, `km ${(40 + s * 10) / 2}`, `km ${40 + s * 10 + 2}`],
      'Distance = Speed × Time.', 'Umbali = Kasi × Muda.',
      `${40 + s * 10} × 2 = ${(40 + s * 10) * 2} km.`, `${40 + s * 10} × 2 = km ${(40 + s * 10) * 2}.`,
      fb('dst-div', 'Multiply speed by time.', 'Zidisha kasi kwa muda.', 'dst-add', 'Do not add speed and time.', 'Usijumlishe kasi na muda.')),
    mcq('gb-2', 'guardian-bridge', '3.4 Volume and Capacity', '3.4b', 'Cuboid Water Tank', 'Tangi la Maji',
      `A rectangular tank measures ${len} m × ${wid} m × 2 m. What is its volume?`,
      `Tangi la mstatili lina kipimo cha m ${len} × m ${wid} × m 2. Ujazo wake ni upi?`,
      [`${area * 2} m³`, `${area} m³`, `${len + wid + 2} m³`],
      [`m³ ${area * 2}`, `m³ ${area}`, `m³ ${len + wid + 2}`],
      'Volume = length × width × height.', 'Ujazo = urefu × upana × kimo.',
      `${len} × ${wid} × 2 = ${area * 2} m³.`, `${len} × ${wid} × 2 = m³ ${area * 2}.`,
      fb('vol-miss-h', 'Include the height (2 m) as well.', 'Jumuisha kimo (m 2) pia.', 'vol-add', 'Multiply all three dimensions.', 'Zidisha vipimo vyote vitatu.')),
    mcq('gb-3', 'guardian-bridge', '3.7 Money', '3.7b', 'Discount Calculation', 'Punguzo la Bei',
      `A jacket marked KSh ${400 * s} has a 10% discount. How much is the discount?`,
      `Koti la KSh ${400 * s} lina punguzo la 10%. Punguzo ni kiasi gani?`,
      [`KSh ${40 * s}`, `KSh ${360 * s}`, `KSh ${4 * s}`],
      [`KSh ${40 * s}`, `KSh ${360 * s}`, `KSh ${4 * s}`],
      'Find 10% of the marked price (divide by 10).', 'Tafuta 10% ya bei (gawanya kwa 10).',
      `10% of ${400 * s} = KSh ${40 * s}.`, `10% ya ${400 * s} = KSh ${40 * s}.`,
      fb('disc-new-price', 'That is the price after discount, not the discount itself.', 'Hiyo ni bei baada ya punguzo.', 'disc-1pct', 'Divide by 10, not 100.', 'Gawanya kwa 10, si 100.')),
    mcq('gb-4', 'guardian-bridge', '3.3 Area', '3.3b', 'Triangle Plot Area', 'Eneo la Kiwanja cha Pembetatu',
      `A triangular plot has base ${2 * len} m and height ${wid} m. What is its area?`,
      `Kiwanja cha pembetatu kina kitako cha m ${2 * len} na kimo cha m ${wid}. Eneo lake ni lipi?`,
      [`${len * wid} m²`, `${2 * len * wid} m²`, `${2 * len + wid} m²`],
      [`m² ${len * wid}`, `m² ${2 * len * wid}`, `m² ${2 * len + wid}`],
      'Area = 1/2 × base × height.', 'Eneo = 1/2 × kitako × kimo.',
      `1/2 × ${2 * len} × ${wid} = ${len * wid} m².`, `Eneo = m² ${len * wid}.`,
      fb('tri-no-half', 'Remember to multiply by 1/2 for a triangle.', 'Kumbuka kugawanya kwa 2 kwa pembetatu.', 'tri-add', 'Multiply, do not add.', 'Zidisha, usijumlishe.')),
    shp('gb-shp-1', 'guardian-bridge', '3.7 Money', '3.7a', 'Profit in KSh', 'Faida kwa KSh',
      `A shopkeeper buys flour at KSh ${buy} and sells it at KSh ${sell}. What is the profit in KSh?`,
      `Mwenye duka ananunua unga kwa KSh ${buy} na kuuza kwa KSh ${sell}. Faida ni KSh ngapi?`,
      [String(sell - buy)],
      'Subtract buying price from selling price.', 'Toa bei ya kununua kutoka bei ya kuuza.',
      `${sell} − ${buy} = KSh ${sell - buy}.`, `${sell} − ${buy} = KSh ${sell - buy}.`),
    shp('gb-shp-2', 'guardian-bridge', '3.6 Temperature', '3.6a', 'Kelvin Reading', 'Kipimo cha Kelvin',
      `Water in a lab is at ${tempC} °C. What is its temperature in Kelvin?`,
      `Maji maabara yana joto la ${tempC} °C. Ni Kelvin ngapi?`,
      [String(tempK), `${tempK} K`],
      'Add 273 to the Celsius value.', 'Ongeza 273 kwenye kipimo cha Selsiasi.',
      `${tempC} + 273 = ${tempK} K.`, `${tempC} + 273 = ${tempK} K.`),
  ];
}

export const RATIO_REEF_EXTRA_GATE_ITEMS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildRatioReefExtras('gentle'),
  standard: buildRatioReefExtras('standard'),
  challenge: buildRatioReefExtras('challenge'),
};
