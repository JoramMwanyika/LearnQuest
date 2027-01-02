import type { QuestActivityItem, WrongOptionFeedback } from './discoveryHarbourQuest';
import type { AdaptiveTier } from './adaptive';

const STRAND = '4.0 Geometry';
const SUB_ANGLES = '4.1 Angles';
const SUB_CONST = '4.2 Geometrical Constructions';

const fb = (
  id1: string, en1: string, sw1: string,
  id2: string, en2: string, sw2: string
): Record<number, WrongOptionFeedback> => ({
  1: { misconceptionId: id1, explanation: en1, explanationSw: sw1 },
  2: { misconceptionId: id2, explanation: en2, explanationSw: sw2 },
});

function buildShapeShoreExtras(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'ssx-g' : tier === 'standard' ? 'ssx-s' : 'ssx-c';
  const d = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const scale = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 3;

  const baseMcq = (
    suffix: string,
    cp: 'trail-gate' | 'guardian-bridge',
    sub: string,
    outcome: string,
    topic: string,
    topicSw: string,
    prompt: string,
    promptSw: string,
    options: [string, string, string],
    optionsSw: [string, string, string],
    hint: string,
    hintSw: string,
    explanation: string,
    explanationSw: string,
    wrong: Record<number, WrongOptionFeedback>
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`,
    checkpointId: cp,
    kind: 'mcq',
    objectiveId: `obj-math-ss-${outcome}`,
    topic,
    topicSw,
    prompt,
    promptSw,
    options,
    optionsSw,
    correctAnswer: 0,
    wrongOptionFeedback: wrong,
    hint,
    hintSw,
    explanation,
    explanationSw,
    difficulty: d,
    curriculumVersion: 'kicd-2021-draft',
    strand: STRAND,
    subStrand: sub,
    learningOutcome: outcome,
    reviewStatus: 'draft-kicd-review',
    tier,
  });

  const baseOrder = (
    suffix: string,
    topic: string,
    topicSw: string,
    prompt: string,
    promptSw: string,
    orderSteps: string[],
    orderStepsSw: string[],
    hint: string,
    hintSw: string,
    explanation: string,
    explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`,
    checkpointId: 'puzzle-ruins',
    kind: 'order',
    objectiveId: 'obj-math-ss-4.1a',
    topic,
    topicSw,
    prompt,
    promptSw,
    orderSteps,
    orderStepsSw,
    hint,
    hintSw,
    explanation,
    explanationSw,
    difficulty: d,
    curriculumVersion: 'kicd-2021-draft',
    strand: STRAND,
    subStrand: SUB_ANGLES,
    learningOutcome: '4.1a',
    reviewStatus: 'draft-kicd-review',
    tier,
  });

  const baseMatch = (
    suffix: string,
    topic: string,
    topicSw: string,
    prompt: string,
    promptSw: string,
    matchPairs: Array<{ left: string; leftSw: string; right: string; rightSw: string }>,
    hint: string,
    hintSw: string,
    explanation: string,
    explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`,
    checkpointId: 'puzzle-ruins',
    kind: 'match',
    objectiveId: 'obj-math-ss-4.1b',
    topic,
    topicSw,
    prompt,
    promptSw,
    matchPairs,
    hint,
    hintSw,
    explanation,
    explanationSw,
    difficulty: d,
    curriculumVersion: 'kicd-2021-draft',
    strand: STRAND,
    subStrand: SUB_ANGLES,
    learningOutcome: '4.1b',
    reviewStatus: 'draft-kicd-review',
    tier,
  });

  const baseShort = (
    suffix: string,
    cp: 'puzzle-ruins' | 'guardian-bridge',
    sub: string,
    outcome: string,
    topic: string,
    topicSw: string,
    prompt: string,
    promptSw: string,
    acceptedAnswers: string[],
    hint: string,
    hintSw: string,
    explanation: string,
    explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`,
    checkpointId: cp,
    kind: 'short-problem',
    objectiveId: `obj-math-ss-${outcome}`,
    topic,
    topicSw,
    prompt,
    promptSw,
    acceptedAnswers,
    hint,
    hintSw,
    explanation,
    explanationSw,
    difficulty: d,
    curriculumVersion: 'kicd-2021-draft',
    strand: STRAND,
    subStrand: sub,
    learningOutcome: outcome,
    reviewStatus: 'draft-kicd-review',
    tier,
  });

  const a1 = 40 + scale * 10;
  const a2 = 50 + scale * 5;
  const a3 = 180 - a1 - a2;
  const lineA = 55 + scale * 15;
  const lineB = 180 - lineA;
  const ptSum = 120 + scale * 25;
  const ptRem = 360 - ptSum;
  const compA = 20 + scale * 10;
  const compB = 90 - compA;
  const polyN = 4 + scale; // 5, 6, 7
  const polyNameEn = polyN === 5 ? 'pentagon' : polyN === 6 ? 'hexagon' : 'heptagon';
  const polyNameSw = polyN === 5 ? 'pentagoni (pande 5)' : polyN === 6 ? 'heksagoni (pande 6)' : 'heptagoni (pande 7)';
  const polyIntSum = (polyN - 2) * 180;
  const radius = 3 + scale * 2;
  const diameter = radius * 2;

  return [
    // --- Trail Gate (+6 MCQ) ---
    baseMcq(
      'tg-1', 'trail-gate', SUB_ANGLES, '4.1a', 'Acute Angle Check', 'Pembe Kali',
      `Which angle below is acute (${tier === 'gentle' ? 'less than 90°' : tier === 'standard' ? 'between 0° and 90°' : 'strictly < 90°'})?`,
      `Ni pembe ipi kati ya hizi ni pembe kali (ndogo kuliko 90°)?`,
      [`${35 + scale * 8}°`, '90°', `${110 + scale * 10}°`],
      [`${35 + scale * 8}°`, '90°', `${110 + scale * 10}°`],
      'An acute angle is smaller than a right angle (90°).',
      'Pembe kali ni ndogo kuliko pembe mraba (90°).',
      `${35 + scale * 8}° is less than 90°, so it is acute.`,
      `${35 + scale * 8}° ni ndogo kuliko 90°, hivyo ni pembe kali.`,
      fb('angle-right-is-acute', '90° is a right angle, not acute.', '90° ni pembe mraba, si kali.', 'angle-obtuse-is-acute', 'Angles greater than 90° are obtuse or reflex.', 'Pembe kubwa kuliko 90° ni butu au mrefu.')
    ),
    baseMcq(
      'tg-2', 'trail-gate', SUB_ANGLES, '4.1b', 'Angles on a Straight Line', 'Pembe Kwenye Mstari Mnyoofu',
      `Two angles lie on a straight line. One is ${lineA}°. What is the other angle?`,
      `Pembe mbili ziko kwenye mstari mnyoofu. Moja ni ${lineA}°. Nyingine ni ngapi?`,
      [`${lineB}°`, `${360 - lineA}°`, `${90 - Math.min(80, lineA)}°`],
      [`${lineB}°`, `${360 - lineA}°`, `${90 - Math.min(80, lineA)}°`],
      'Angles on a straight line add up to 180°.',
      'Pembe kwenye mstari mnyoofu hujumlisha hadi 180°.',
      `180° − ${lineA}° = ${lineB}°.`,
      `180° − ${lineA}° = ${lineB}°.`,
      fb('line-use-360', 'Use 180° for a straight line, not 360°.', 'Tumia 180° kwa mstari mnyoofu, si 360°.', 'line-use-90', '90° is a right angle; a straight line is 180°.', '90° ni pembe mraba; mstari mnyoofu ni 180°.')
    ),
    baseMcq(
      'tg-3', 'trail-gate', SUB_ANGLES, '4.1b', 'Complementary Angles', 'Pembe Zinazokamilisha 90°',
      `Two angles form a right angle. One measures ${compA}°. What is the other?`,
      `Pembe mbili zinaunda pembe mraba. Moja ni ${compA}°. Nyingine ni ngapi?`,
      [`${compB}°`, `${180 - compA}°`, `${compA * 2 === compB ? 120 : compA * 2}°`],
      [`${compB}°`, `${180 - compA}°`, `${compA * 2 === compB ? 120 : compA * 2}°`],
      'Subtract from 90°.',
      'Toa kutoka 90°.',
      `90° − ${compA}° = ${compB}°.`,
      `90° − ${compA}° = ${compB}°.`,
      fb(
        'comp-use-180',
        'Use 90° for a right angle, not 180°.',
        'Tumia 90° kwa pembe mraba, si 180°.',
        compA * 2 === compB ? 'comp-too-large' : 'comp-double',
        compA * 2 === compB
          ? '120° is larger than a right angle — complementary angles sum to 90°.'
          : 'Do not double the given angle.',
        compA * 2 === compB
          ? '120° ni kubwa kuliko pembe mraba — pembe hizi hujumlisha 90°.'
          : 'Usizidishe pembe iliyotolewa mara mbili.'
      )
    ),
    baseMcq(
      'tg-4', 'trail-gate', SUB_ANGLES, '4.1c', 'Vertically Opposite Angles', 'Pembe Zinazokabiliana',
      `Two straight lines cross, forming an angle of ${60 + scale * 10}°. What is the vertically opposite angle?`,
      `Mistari miwili iliyonyooka inakatana na kuunda pembe ya ${60 + scale * 10}°. Pembe inayokabiliana nayo ni ipi?`,
      [
        `${60 + scale * 10}°`,
        `${180 - (60 + scale * 10) === 60 + scale * 10 ? (60 + scale * 10) / 2 : 180 - (60 + scale * 10)}°`,
        `${(60 + scale * 10) * 2}°`,
      ],
      [
        `${60 + scale * 10}°`,
        `${180 - (60 + scale * 10) === 60 + scale * 10 ? (60 + scale * 10) / 2 : 180 - (60 + scale * 10)}°`,
        `${(60 + scale * 10) * 2}°`,
      ],
      'Vertically opposite angles are equal.',
      'Pembe zinazokabiliana ni sawa.',
      `Vertically opposite angles are equal, so it is ${60 + scale * 10}°.`,
      `Pembe zinazokabiliana ni sawa, hivyo ni ${60 + scale * 10}°.`,
      fb(
        180 - (60 + scale * 10) === 60 + scale * 10 ? 'vopp-half' : 'vopp-subtract-180',
        180 - (60 + scale * 10) === 60 + scale * 10
          ? 'Do not halve the angle — vertically opposite angles are equal.'
          : 'Angles on the same line sum to 180°, but opposite angles are equal.',
        180 - (60 + scale * 10) === 60 + scale * 10
          ? 'Usigawe pembe nusu — pembe zinazokabiliana ni sawa.'
          : 'Pembe kwenye mstari mmoja ni 180°, lakini zinazokabiliana ni sawa.',
        'vopp-double',
        'Do not double the angle.',
        'Usizidishe pembe mara mbili.'
      )
    ),
    baseMcq(
      'tg-5', 'trail-gate', SUB_CONST, '4.2a', 'Polygon Name', 'Jina la Poligoni',
      `A closed polygon has ${polyN} straight sides. What is its name?`,
      `Poligoni iliyofungwa ina pande ${polyN}. Inaitwaje?`,
      [polyNameEn, polyN === 5 ? 'triangle' : 'pentagon', 'octagon'],
      [polyNameSw, polyN === 5 ? 'pembetatu' : 'pentagoni (pande 5)', 'oktagoni (pande 8)'],
      `Count the sides: ${polyN}.`,
      `Hesabu pande: ${polyN}.`,
      `A ${polyN}-sided polygon is a ${polyNameEn}.`,
      `Poligoni yenye pande ${polyN} ni ${polyNameSw}.`,
      fb('poly-wrong-sides', 'Check the exact side count prefix.', 'Angalia kiambishi sahihi cha idadi ya pande.', 'poly-octagon', 'An octagon has 8 sides.', 'Oktagoni ina pande 8.')
    ),
    baseMcq(
      'tg-6', 'trail-gate', SUB_CONST, '4.2b', 'Circle Diameter', 'Kipenyo cha Duara',
      `A circle has a radius of ${radius} cm. What is its diameter?`,
      `Duara ina nusu-kipenyo cha cm ${radius}. Kipenyo chake ni kipi?`,
      [`${diameter} cm`, `${radius} cm`, `${diameter + radius} cm`],
      [`cm ${diameter}`, `cm ${radius}`, `cm ${diameter + radius}`],
      'Diameter = 2 × radius.',
      'Kipenyo = 2 × nusu-kipenyo.',
      `2 × ${radius} cm = ${diameter} cm.`,
      `2 × cm ${radius} = cm ${diameter}.`,
      fb('circle-d-eq-r', 'Radius goes from centre to edge; diameter goes all the way across.', 'Nusu-kipenyo ni nusu tu ya kipenyo.', 'circle-d-3r', 'Multiply the radius by 2, not 3.', 'Zidisha nusu-kipenyo kwa 2, si 3.')
    ),

    // --- Puzzle Ruins (+2 ORDER, +2 MATCH, +2 SHORT-PROBLEM) ---
    baseOrder(
      'pr-ord-1', 'Order Angle Sizes', 'Panga Ukubwa wa Pembe',
      'Order these angles from smallest to largest:',
      'Panga pembe hizi kutoka ndogo zaidi hadi kubwa zaidi:',
      [`${30 + scale * 5}°`, '90°', `${115 + scale * 5}°`, `${190 + scale * 10}°`],
      [`${30 + scale * 5}°`, '90°', `${115 + scale * 5}°`, `${190 + scale * 10}°`],
      'Compare acute, right, obtuse, and reflex sizes in order.',
      'Linganisha kali, mraba, butu, na mrefu kwa mpangilio.',
      'Acute < right (90°) < obtuse < reflex.',
      'Kali < mraba (90°) < butu < mrefu.'
    ),
    baseOrder(
      'pr-ord-2', 'Order Construction Steps', 'Panga Hatua za Ujenzi',
      'Order the steps to bisect a line segment AB with compasses:',
      'Panga hatua za kugawa mstari AB nusu kwa bikari:',
      [
        'Open compasses wider than half of AB',
        'Draw arcs from A and B above and below AB',
        'Join the two arc intersections with a straight ruler',
      ],
      [
        'Fungua bikari zaidi ya nusu ya AB',
        'Chora tao kutoka A na B juu na chini ya AB',
        'Unganisha sehemu mbili za kukutana kwa rula',
      ],
      'Start by setting the compass width, draw arcs from both ends, then join.',
      'Anza kwa kuweka bikari, chora tao kutoka pande zote, kisha unganisha.',
      'Arcs from A and B locate points equidistant from both ends.',
      'Tao kutoka A na B hupata nukta zilizo umbali sawa.'
    ),
    baseMatch(
      'pr-mat-1', 'Angle Type Match', 'Linganisha Aina za Pembe',
      'Match each angle measurement to its type:',
      'Linganisha kila pembe na aina yake:',
      [
        { left: `${30 + scale * 5}°`, leftSw: `${30 + scale * 5}°`, right: 'Acute', rightSw: 'Kali' },
        { left: '90°', leftSw: '90°', right: 'Right', rightSw: 'Mraba' },
        { left: `${110 + scale * 10}°`, leftSw: `${110 + scale * 10}°`, right: 'Obtuse', rightSw: 'Butu' },
      ],
      'Compare each measure against 90° and 180°.',
      'Linganisha kila kipimo na 90° na 180°.',
      'Acute < 90°, right = 90°, obtuse is between 90° and 180°.',
      'Kali < 90°, mraba = 90°, butu iko kati ya 90° na 180°.'
    ),
    baseMatch(
      'pr-mat-2', 'Polygon Sides Match', 'Linganisha Pande za Poligoni',
      'Match each polygon to its number of sides:',
      'Linganisha kila poligoni na idadi ya pande zake:',
      [
        { left: 'Triangle', leftSw: 'Pembetatu', right: '3 sides', rightSw: 'pande 3' },
        { left: 'Pentagon', leftSw: 'Pentagoni', right: '5 sides', rightSw: 'pande 5' },
        { left: 'Hexagon', leftSw: 'Heksagoni', right: '6 sides', rightSw: 'pande 6' },
      ],
      'Use the prefix meaning: tri = 3, penta = 5, hexa = 6.',
      'Kumbuka maana: tri = 3, penta = 5, hexa = 6.',
      'Triangle has 3, pentagon has 5, hexagon has 6 sides.',
      'Pembetatu 3, pentagoni 5, heksagoni 6.'
    ),
    baseShort(
      'pr-shp-1', 'puzzle-ruins', SUB_ANGLES, '4.1b', 'Missing Triangle Angle', 'Pembe Iliyokosekana ya Pembetatu',
      `A triangle has angles of ${a1}° and ${a2}°. What is the third angle in degrees?`,
      `Pembetatu ina pembe za ${a1}° na ${a2}°. Pembe ya tatu ni nyuzi ngapi?`,
      [String(a3), `${a3}°`],
      'Angles in a triangle add up to 180°. Subtract both given angles from 180°.',
      'Pembe za pembetatu hujumlisha hadi 180°. Toa zote mbili kutoka 180°.',
      `180° − (${a1}° + ${a2}°) = ${a3}°.`,
      `180° − (${a1}° + ${a2}°) = ${a3}°.`
    ),
    baseShort(
      'pr-shp-2', 'puzzle-ruins', SUB_ANGLES, '4.1b', 'Angles at a Point', 'Pembe Kwenye Nukta',
      `Two angles around a point total ${ptSum}°. What is the remaining angle in degrees?`,
      `Pembe mbili kwenye nukta zinajumlisha ${ptSum}°. Pembe inayobaki ni nyuzi ngapi?`,
      [String(ptRem), `${ptRem}°`],
      'A full turn around a point is 360°.',
      'Mzunguko kamili kwenye nukta ni 360°.',
      `360° − ${ptSum}° = ${ptRem}°.`,
      `360° − ${ptSum}° = ${ptRem}°.`
    ),

    // --- Guardian Bridge (+4 MCQ, +2 SHORT-PROBLEM) ---
    baseMcq(
      'gb-1', 'guardian-bridge', SUB_ANGLES, '4.1c', 'Roof Truss Parallel Lines', 'Mistari Sambamba ya Paa',
      `A carpenter cuts a brace across two parallel beams. If one corresponding angle is ${50 + scale * 10}°, what is the other?`,
      `Seremala anakata boriti kwenye mistari miwili sambamba. Pembe moja inayolingana ni ${50 + scale * 10}°. Nyingine ni ipi?`,
      [`${50 + scale * 10}°`, `${180 - (50 + scale * 10)}°`, `${90}°`],
      [`${50 + scale * 10}°`, `${180 - (50 + scale * 10)}°`, `${90}°`],
      'Corresponding angles on parallel lines are equal.',
      'Pembe zinazolingana kwenye mistari sambamba ni sawa.',
      `Corresponding angles are equal, so it is ${50 + scale * 10}°.`,
      `Pembe zinazolingana ni sawa, hivyo ni ${50 + scale * 10}°.`,
      fb('corr-use-180', 'Co-interior angles sum to 180°; corresponding angles are equal.', 'Pembe za ndani hujumlisha 180°; zinazolingana ni sawa.', 'corr-right', 'It does not have to be a right angle.', 'Si lazima iwe pembe mraba.')
    ),
    baseMcq(
      'gb-2', 'guardian-bridge', SUB_ANGLES, '4.1b', 'Parallelogram Opposite Angle', 'Pembe ya Mstatili Mche',
      `One corner of a parallelogram-shaped flowerbed is ${65 + scale * 5}°. What is the opposite corner angle?`,
      `Pembe moja ya bustani ya paralelogramu ni ${65 + scale * 5}°. Pembe inayokabiliana nayo ni ipi?`,
      [`${65 + scale * 5}°`, `${180 - (65 + scale * 5)}°`, `${360 - (65 + scale * 5)}°`],
      [`${65 + scale * 5}°`, `${180 - (65 + scale * 5)}°`, `${360 - (65 + scale * 5)}°`],
      'Opposite angles of a parallelogram are equal.',
      'Pembe zinazokabiliana za paralelogramu ni sawa.',
      `The opposite angle equals ${65 + scale * 5}°.`,
      `Pembe inayokabiliana ni ${65 + scale * 5}°.`,
      fb('para-adj-vs-opp', 'Adjacent angles sum to 180°; opposite angles are equal.', 'Pembe jirani ni 180°; zinazokabiliana ni sawa.', 'para-360', 'Do not subtract from 360°.', 'Usitoe kutoka 360°.')
    ),
    baseMcq(
      'gb-3', 'guardian-bridge', SUB_CONST, '4.2a', 'Interior Angle Sum', 'Jumla ya Pembe za Ndani',
      `What is the sum of interior angles of a ${polyNameEn} (${polyN} sides)?`,
      `Jumla ya pembe za ndani za ${polyNameSw} ni nyuzi ngapi?`,
      [`${polyIntSum}°`, `${polyN * 180}°`, `${(polyN - 1) * 180}°`],
      [`${polyIntSum}°`, `${polyN * 180}°`, `${(polyN - 1) * 180}°`],
      'Use (n − 2) × 180°.',
      'Tumia (n − 2) × 180°.',
      `(${polyN} − 2) × 180° = ${polyIntSum}°.`,
      `(${polyN} − 2) × 180° = ${polyIntSum}°.`,
      fb('poly-forgot-minus-2', 'Subtract 2 from the number of sides before multiplying by 180°.', 'Toa 2 kutoka idadi ya pande kabla ya kuzidisha kwa 180°.', 'poly-minus-1', 'Use (n − 2) × 180°, not (n − 1) × 180°.', 'Tumia (n − 2) × 180°, si (n − 1) × 180°.')
    ),
    baseMcq(
      'gb-4', 'guardian-bridge', SUB_CONST, '4.2b', 'Wheel Diameter', 'Kipenyo cha Gurudumu',
      `A bicycle wheel has a diameter of ${diameter * 4} cm. What is its radius?`,
      `Gurudumu la baiskeli lina kipenyo cha cm ${diameter * 4}. Nusu-kipenyo chake ni kipi?`,
      [`${radius * 4} cm`, `${diameter * 8} cm`, `${radius * 4 + 2} cm`],
      [`cm ${radius * 4}`, `cm ${diameter * 8}`, `cm ${radius * 4 + 2}`],
      'Radius = diameter ÷ 2.',
      'Nusu-kipenyo = kipenyo ÷ 2.',
      `${diameter * 4} ÷ 2 = ${radius * 4} cm.`,
      `${diameter * 4} ÷ 2 = cm ${radius * 4}.`,
      fb('circle-r-double', 'Radius is HALF of diameter, not double.', 'Nusu-kipenyo ni nusu ya kipenyo, si mara mbili.', 'circle-r-arith', 'Divide the diameter exactly by 2.', 'Gawanya kipenyo kwa 2.')
    ),
    baseShort(
      'gb-shp-1', 'guardian-bridge', SUB_ANGLES, '4.1b', 'Gate Hinge Angle', 'Pembe ya Lango',
      `A gate swings open along a straight fence, making a ${lineA}° angle on one side. How many degrees is the angle on the other side?`,
      `Lango linafunguka kwenye uzio mnyoofu na kuunda pembe ya ${lineA}° upande mmoja. Upande mwingine ni nyuzi ngapi?`,
      [String(lineB), `${lineB}°`],
      'A straight fence forms 180°. Subtract the open angle from 180°.',
      'Uzio mnyoofu ni 180°. Toa pembe iliyopo kutoka 180°.',
      `180° − ${lineA}° = ${lineB}°.`,
      `180° − ${lineA}° = ${lineB}°.`
    ),
    baseShort(
      'gb-shp-2', 'guardian-bridge', SUB_ANGLES, '4.1b', 'Solar Panel Triangle', 'Pembetatu ya Paneli ya Sola',
      `A triangular solar panel stand has angles of 90° and ${25 + scale * 5}°. What is the third angle in degrees?`,
      `Kishikilio cha pembetatu cha paneli ya sola kina pembe za 90° na ${25 + scale * 5}°. Pembe ya tatu ni nyuzi ngapi?`,
      [String(90 - (25 + scale * 5)), `${90 - (25 + scale * 5)}°`],
      'In a right triangle, the other two angles add up to 90°.',
      'Kwenye pembetatu mraba, pembe nyingine mbili hujumlisha hadi 90°.',
      `180° − 90° − ${25 + scale * 5}° = ${90 - (25 + scale * 5)}°.`,
      `180° − 90° − ${25 + scale * 5}° = ${90 - (25 + scale * 5)}°.`
    ),
  ];
}

export const SHAPE_SHORE_EXTRA_GATE_ITEMS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildShapeShoreExtras('gentle'),
  standard: buildShapeShoreExtras('standard'),
  challenge: buildShapeShoreExtras('challenge'),
};
