import type { QuestActivityItem, WrongOptionFeedback } from './discoveryHarbourQuest';
import type { AdaptiveTier } from './adaptive';

const STRAND = '2.0 Algebra';
const fb = (
  id1: string, en1: string, sw1: string,
  id2: string, en2: string, sw2: string
): Record<number, WrongOptionFeedback> => ({
  1: { misconceptionId: id1, explanation: en1, explanationSw: sw1 },
  2: { misconceptionId: id2, explanation: en2, explanationSw: sw2 },
});

function buildAlgebraAtollExtras(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'aax-g' : tier === 'standard' ? 'aax-s' : 'aax-c';
  const d = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const s = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 3;

  const mcq = (
    suffix: string, cp: 'trail-gate' | 'guardian-bridge', sub: string, outcome: string,
    topic: string, topicSw: string, prompt: string, promptSw: string,
    options: [string, string, string], optionsSw: [string, string, string],
    hint: string, hintSw: string, explanation: string, explanationSw: string,
    wrong: Record<number, WrongOptionFeedback>
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: cp, kind: 'mcq', objectiveId: `obj-math-aa-${outcome}`,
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
    id: `${p}-${suffix}`, checkpointId: 'puzzle-ruins', kind: 'order', objectiveId: `obj-math-aa-${outcome}`,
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
    id: `${p}-${suffix}`, checkpointId: 'puzzle-ruins', kind: 'match', objectiveId: `obj-math-aa-${outcome}`,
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
    id: `${p}-${suffix}`, checkpointId: cp, kind: 'short-problem', objectiveId: `obj-math-aa-${outcome}`,
    topic, topicSw, prompt, promptSw, acceptedAnswers, hint, hintSw, explanation, explanationSw,
    difficulty: d, curriculumVersion: 'kicd-2021-draft', strand: STRAND, subStrand: sub,
    learningOutcome: outcome, reviewStatus: 'draft-kicd-review', tier,
  });

  const xVal = 2 + s; // 3, 4, 5
  const eqK = 3 * xVal + 4;
  const subA = 2 * s + 1;
  const subRes = 3 * xVal + subA;

  return [
    // Trail Gate (+6 MCQ)
    mcq('tg-1', 'trail-gate', '2.1 Algebraic Expressions', '2.1a', 'Simplify Like Terms', 'Rahisisha Maneno Yanayofanana',
      `Simplify: ${2 * s}x + ${3 * s}x`, `Rahisisha: ${2 * s}x + ${3 * s}x`,
      [`${5 * s}x`, `${5 * s}x²`, `${6 * s * s}x`],
      [`${5 * s}x`, `${5 * s}x²`, `${6 * s * s}x`],
      'Add the coefficients and keep x.', 'Jumlisha vizidishi na uache x.',
      `${2 * s}x + ${3 * s}x = ${5 * s}x.`, `${2 * s}x + ${3 * s}x = ${5 * s}x.`,
      fb('alg-x2', 'Adding like terms never changes the power of x.', 'Kujumlisha hakubadilishi nguvu ya x.', 'alg-mul', 'Add coefficients, do not multiply.', 'Jumlisha, usizidishe.')),
    mcq('tg-2', 'trail-gate', '2.1 Algebraic Expressions', '2.1b', 'Simple Substitution', 'Kuweka Thamani',
      `If x = ${xVal}, what is 3x + ${subA}?`, `Ikiwa x = ${xVal}, 3x + ${subA} ni ngapi?`,
      [String(subRes), String(3 + xVal + subA === 3 * xVal ? 3 * xVal - 1 : 3 + xVal + subA), String(3 * xVal)],
      [String(subRes), String(3 + xVal + subA === 3 * xVal ? 3 * xVal - 1 : 3 + xVal + subA), String(3 * xVal)],
      `Replace x with ${xVal}, multiply by 3, then add ${subA}.`, `Badili x kwa ${xVal}, zidisha kwa 3, kisha ongeza ${subA}.`,
      `3(${xVal}) + ${subA} = ${subRes}.`, `3(${xVal}) + ${subA} = ${subRes}.`,
      fb('sub-add', '3x means 3 × x, not 3 + x.', '3x ni 3 × x, si 3 + x.', 'sub-drop-const', `Remember to add ${subA}.`, `Kumbuka kuongeza ${subA}.`)),
    mcq('tg-3', 'trail-gate', '2.2 Linear Equations', '2.2a', 'One-Step Equation', 'Mlinganyo wa Hatua Moja',
      `Solve for x: x + ${4 * s} = ${xVal + 4 * s}`, `Tatua x: x + ${4 * s} = ${xVal + 4 * s}`,
      [String(xVal), String(xVal + 8 * s), String(4 * s)],
      [String(xVal), String(xVal + 8 * s), String(4 * s)],
      `Subtract ${4 * s} from both sides.`, `Toa ${4 * s} pande zote mbili.`,
      `x = ${xVal + 4 * s} − ${4 * s} = ${xVal}.`, `x = ${xVal}.`,
      fb('eq-add', 'Use the inverse operation (subtract, not add).', 'Tumia kinyume (toa, si jumlisha).', 'eq-keep-const', 'Isolate x on one side.', 'Weka x peke yake.')),
    mcq('tg-4', 'trail-gate', '2.3 Linear Inequalities', '2.3a', 'Inequality Symbol', 'Alama ya Kutokulingana',
      `Which symbol means "less than"?`, `Ni alama ipi inamaanisha "ndogo kuliko"?`,
      ['<', '>', '='], ['<', '>', '='],
      'The point faces the smaller number.', 'Ncha kali inaelekea namba ndogo.',
      '< means less than.', '< humaanisha ndogo kuliko.',
      fb('ineq-gt', '> means greater than.', '> ni kubwa kuliko.', 'ineq-eq', '= means equal to.', '= ni sawa na.')),
    mcq('tg-5', 'trail-gate', '2.1 Algebraic Expressions', '2.1a', 'Missing Pattern Term', 'Namba Iliyokosekana',
      `Find the missing term in the rule +${s + 2}: ${s}, ${2 * s + 2}, __, ${4 * s + 6}`,
      `Tafuta namba iliyokosekana kwa kanuni +${s + 2}: ${s}, ${2 * s + 2}, __, ${4 * s + 6}`,
      [String(3 * s + 4), String(3 * s + 2), String(4 * s + 4)],
      [String(3 * s + 4), String(3 * s + 2), String(4 * s + 4)],
      `Add ${s + 2} to the second term.`, `Ongeza ${s + 2} kwenye namba ya pili.`,
      `${2 * s + 2} + ${s + 2} = ${3 * s + 4}.`, `${2 * s + 2} + ${s + 2} = ${3 * s + 4}.`,
      fb('pat-short', 'Check the difference between terms.', 'Angalia tofauti kati ya namba.', 'pat-high', `Add exactly ${s + 2}.`, `Ongeza ${s + 2} kamili.`)),
    mcq('tg-6', 'trail-gate', '2.2 Linear Equations', '2.2a', 'Divide to Solve', 'Gawanya Kutatua',
      `If ${2 * s}x = ${2 * s * xVal}, what is x?`, `Ikiwa ${2 * s}x = ${2 * s * xVal}, x ni ngapi?`,
      [String(xVal), String(2 * s * xVal - 2 * s), String(2 * s * xVal - 2 * s === xVal + 1 ? xVal + 2 : xVal + 1)],
      [String(xVal), String(2 * s * xVal - 2 * s), String(2 * s * xVal - 2 * s === xVal + 1 ? xVal + 2 : xVal + 1)],
      `Divide both sides by ${2 * s}.`, `Gawanya pande zote kwa ${2 * s}.`,
      `x = ${2 * s * xVal} ÷ ${2 * s} = ${xVal}.`, `x = ${xVal}.`,
      fb('eq-sub', 'Undo multiplication by dividing, not subtracting.', 'Ondoa kuzidisha kwa kugawanya.', 'eq-off', 'Recheck your division.', 'Kagua mgawanyo wako.')),

    // Puzzle Ruins (+2 ORDER, +2 MATCH, +2 SHORT-PROBLEM)
    ord('pr-ord-1', '2.2 Linear Equations', '2.2b', 'Solve Two-Step Equation', 'Hatua za Mlinganyo',
      'Order the steps to solve 2x + 3 = 11:', 'Panga hatua za kutatua 2x + 3 = 11:',
      ['Subtract 3 from both sides', 'Get 2x = 8', 'Divide both sides by 2', 'Conclude x = 4'],
      ['Toa 3 pande zote mbili', 'Pata 2x = 8', 'Gawanya pande zote kwa 2', 'Hitimisha x = 4'],
      'Undo addition first, then undo multiplication.', 'Ondoa kujumlisha kwanza, kisha kuzidisha.',
      '2x + 3 = 11 → 2x = 8 → x = 4.', '2x + 3 = 11 → 2x = 8 → x = 4.'),
    ord('pr-ord-2', '2.1 Algebraic Expressions', '2.1b', 'Order Substitution Steps', 'Hatua za Kuweka Thamani',
      'Order the steps to evaluate 4x − 2 when x = 5:', 'Panga hatua za kukokotoa 4x − 2 ikiwa x = 5:',
      ['Substitute x = 5 to get 4(5) − 2', 'Multiply 4 × 5 = 20', 'Subtract 20 − 2 = 18'],
      ['Weka x = 5 kupata 4(5) − 2', 'Zidisha 4 × 5 = 20', 'Toa 20 − 2 = 18'],
      'Replace x first, multiply, then subtract.', 'Badili x kwanza, zidisha, kisha toa.',
      '4(5) − 2 = 20 − 2 = 18.', '4(5) − 2 = 20 − 2 = 18.'),
    mat('pr-mat-1', '2.1 Algebraic Expressions', '2.1a', 'Words to Algebra Match', 'Linganisha Maneno na Aljebra',
      'Match each phrase to its algebraic expression:', 'Linganisha kila kauli na usemi wake wa aljebra:',
      [
        { left: '5 more than x', leftSw: '5 zaidi ya x', right: 'x + 5', rightSw: 'x + 5' },
        { left: 'twice x', leftSw: 'mara mbili ya x', right: '2x', rightSw: '2x' },
        { left: 'x less 3', leftSw: 'x pungua 3', right: 'x − 3', rightSw: 'x − 3' },
      ],
      'Match "more" with +, "twice" with ×2, and "less" with −.', 'Linganisha "zaidi" na +, "mara mbili" na ×2, "pungua" na −.',
      'x + 5, 2x, and x − 3.', 'x + 5, 2x, na x − 3.'),
    mat('pr-mat-2', '2.2 Linear Equations', '2.2a', 'Equation to Solution Match', 'Linganisha Mlinganyo na Jibu',
      'Match each equation to its solution:', 'Linganisha kila mlinganyo na jibu lake:',
      [
        { left: 'x + 2 = 7', leftSw: 'x + 2 = 7', right: 'x = 5', rightSw: 'x = 5' },
        { left: '3x = 12', leftSw: '3x = 12', right: 'x = 4', rightSw: 'x = 4' },
        { left: 'x − 1 = 8', leftSw: 'x − 1 = 8', right: 'x = 9', rightSw: 'x = 9' },
      ],
      'Test each value back into the equation.', 'Jaribu kila thamani ndani ya mlinganyo.',
      '5+2=7, 3×4=12, 9−1=8.', '5+2=7, 3×4=12, 9−1=8.'),
    shp('pr-shp-1', 'puzzle-ruins', '2.2 Linear Equations', '2.2a', 'Solve for x Typed', 'Tatua x',
      'If 3x = 12, what is x?', 'Ikiwa 3x = 12, x ni ngapi?',
      ['4'],
      'Divide both sides by 3.', 'Gawanya pande zote kwa 3.',
      '12 ÷ 3 = 4.', '12 ÷ 3 = 4.'),
    shp('pr-shp-2', 'puzzle-ruins', '2.2 Linear Equations', '2.2b', 'Two-Step Typed', 'Mlinganyo wa Hatua Mbili',
      `Solve for x: 3x + 4 = ${eqK}`, `Tatua x: 3x + 4 = ${eqK}`,
      [String(xVal)],
      'Subtract 4 first, then divide by 3.', 'Toa 4 kwanza, kisha gawanya kwa 3.',
      `3x = ${eqK - 4} ⇒ x = ${xVal}.`, `3x = ${eqK - 4} ⇒ x = ${xVal}.`),

    // Guardian Bridge (+4 MCQ, +2 SHORT-PROBLEM)
    mcq('gb-1', 'guardian-bridge', '2.1 Algebraic Expressions', '2.1a', 'Bookshop Cost Expression', 'Gharama ya Vitabu',
      `A book costs KSh b and a pen costs KSh 20. What is the cost of ${s + 1} books and 1 pen?`,
      `Kitabu kinagharimu KSh b na kalamu KSh 20. Gharama ya vitabu ${s + 1} na kalamu 1 ni ipi?`,
      [`${s + 1}b + 20`, `${s + 1}b + ${20 * (s + 1)}`, `${s + 2}b`],
      [`${s + 1}b + 20`, `${s + 1}b + ${20 * (s + 1)}`, `${s + 2}b`],
      'Only the book price is multiplied.', 'Bei ya kitabu pekee ndiyo inayozidishwa.',
      `Cost = ${s + 1}b + 20.`, `Gharama = ${s + 1}b + 20.`,
      fb('alg-dist', 'There is only 1 pen, so do not multiply 20.', 'Kuna kalamu 1 tu.', 'alg-combine-unlike', 'Do not combine b terms with numbers.', 'Usichanganye b na namba.')),
    mcq('gb-2', 'guardian-bridge', '2.3 Linear Inequalities', '2.3b', 'Classroom Limit Inequality', 'Kikomo cha Darasa',
      `A bus holds at most ${30 + 5 * s} learners (n). Which inequality shows this?`,
      `Basi linabeba wasiozidi wanafunzi ${30 + 5 * s} (n). Ni alama ipi inaonyesha hili?`,
      [`n ≤ ${30 + 5 * s}`, `n < ${30 + 5 * s}`, `n ≥ ${30 + 5 * s}`],
      [`n ≤ ${30 + 5 * s}`, `n < ${30 + 5 * s}`, `n ≥ ${30 + 5 * s}`],
      '"At most" includes the maximum number itself.', '"Wasiozidi" hujumuisha namba ya juu.',
      `At most means ≤: n ≤ ${30 + 5 * s}.`, `n ≤ ${30 + 5 * s}.`,
      fb('ineq-strict', 'The maximum itself is allowed, so use ≤.', 'Kikomo kinajumuishwa, tumia ≤.', 'ineq-flip', '≥ means at least.', '≥ ni angalau.')),
    mcq('gb-3', 'guardian-bridge', '2.2 Linear Equations', '2.2b', 'Sharing Mangoes Equation', 'Kugawana Maembe',
      `Juma has x mangoes, buys ${3 * s} more, and now has ${xVal + 3 * s}. Which equation finds x?`,
      `Juma ana maembe x, ananunua ${3 * s} zaidi, na sasa ana ${xVal + 3 * s}. Ni mlinganyo upi?`,
      [`x + ${3 * s} = ${xVal + 3 * s}`, `x − ${3 * s} = ${xVal + 3 * s}`, `${3 * s}x = ${xVal + 3 * s}`],
      [`x + ${3 * s} = ${xVal + 3 * s}`, `x − ${3 * s} = ${xVal + 3 * s}`, `${3 * s}x = ${xVal + 3 * s}`],
      'Buying more means adding.', 'Kununua zaidi ni kujumlisha.',
      `x + ${3 * s} = ${xVal + 3 * s}.`, `x + ${3 * s} = ${xVal + 3 * s}.`,
      fb('word-sub', 'Buying adds mangoes rather than subtracting.', 'Kununua huongeza maembe.', 'word-mul', 'Add instead of multiplying.', 'Jumlisha badala ya kuzidisha.')),
    mcq('gb-4', 'guardian-bridge', '2.1 Algebraic Expressions', '2.1b', 'Perimeter Expression', 'Usemi wa Mzingo',
      `A square has side length y cm. What is its perimeter expression?`,
      `Mraba una upande wa cm y. Usemi wa mzingo wake ni upi?`,
      ['4y', 'y + 4', 'y²'],
      ['4y', 'y + 4', 'y²'],
      'A square has 4 equal sides of length y.', 'Mraba una pande 4 sawa za urefu y.',
      'y + y + y + y = 4y.', 'y + y + y + y = 4y.',
      fb('sq-add4', 'Add y four times (4y), not y + 4.', 'Jumlisha y mara nne (4y).', 'sq-area', 'y² is area, not perimeter.', 'y² ni eneo, si mzingo.')),
    shp('gb-shp-1', 'guardian-bridge', '2.2 Linear Equations', '2.2b', 'Solve Ticket Problem', 'Tatua Fumbo la Tiketi',
      `${2 * s} bus tickets cost KSh ${2 * s * xVal * 50}. What is the price of 1 ticket in KSh?`,
      `Tiketi ${2 * s} za basi zinagharimu KSh ${2 * s * xVal * 50}. Tiketi 1 ni KSh ngapi?`,
      [String(xVal * 50)],
      `Divide ${2 * s * xVal * 50} by ${2 * s}.`, `Gawanya ${2 * s * xVal * 50} kwa ${2 * s}.`,
      `${2 * s * xVal * 50} ÷ ${2 * s} = KSh ${xVal * 50}.`, `KSh ${xVal * 50}.`),
    shp('gb-shp-2', 'guardian-bridge', '2.1 Algebraic Expressions', '2.1b', 'Evaluate Garden Formula', 'Kokotoa Kanuni ya Bustani',
      `A garden formula is P = 2x + 6. What is P when x = ${xVal}?`,
      `Kanuni ya bustani ni P = 2x + 6. P ni ngapi ikiwa x = ${xVal}?`,
      [String(2 * xVal + 6)],
      `Multiply 2 × ${xVal}, then add 6.`, `Zidisha 2 × ${xVal}, kisha ongeza 6.`,
      `2(${xVal}) + 6 = ${2 * xVal + 6}.`, `2(${xVal}) + 6 = ${2 * xVal + 6}.`),
  ];
}

export const ALGEBRA_ATOLL_EXTRA_GATE_ITEMS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildAlgebraAtollExtras('gentle'),
  standard: buildAlgebraAtollExtras('standard'),
  challenge: buildAlgebraAtollExtras('challenge'),
};
