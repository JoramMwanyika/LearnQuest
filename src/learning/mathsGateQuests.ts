import type { QuestActivityItem, QuestMatchPair } from './discoveryHarbourQuest';
import type { AdaptiveTier } from './adaptive';
import type { QuestCheckpointId } from '../types';
import { GENERATED_SHAPE_SHORE_TIER_POOLS } from './generators/shapeShoreGenerator';
import { GENERATED_DATA_DUNES_TIER_POOLS } from './generators/dataDunesGenerator';
import { GENERATED_RATIO_REEF_TIER_POOLS } from './generators/ratioReefGenerator';
import { GENERATED_ALGEBRA_ATOLL_TIER_POOLS } from './generators/algebraAtollGenerator';
import { SHAPE_SHORE_EXTRA_GATE_ITEMS } from './shapeShoreGateItems';
import { DATA_DUNES_EXTRA_GATE_ITEMS } from './dataDunesGateItems';
import { RATIO_REEF_EXTRA_GATE_ITEMS } from './ratioReefGateItems';
import { ALGEBRA_ATOLL_EXTRA_GATE_ITEMS } from './algebraAtollGateItems';

/**
 * Rich, gate-staged, multi-format (`mcq`, `order`, `match`, `short-problem`)
 * bilingual (EN / SW) tier pools for the 4 upper Mathematics islands:
 *   - shape-shore (4.0 Geometry: Angles & Constructions)
 *   - data-dunes (5.1 Data Handling)
 *   - ratio-reef (3.0 Measurements: Pythagoras, Length, Area, Volume, Speed, Temp, Money)
 *   - algebra-atoll (2.0 Algebra: Expressions, Linear Equations, Linear Inequalities)
 *
 * Every gate carries different activity types with spiraling concepts and
 * increasing complexity:
 *   1. trail-gate      (warm-up MCQ — easy foundation)
 *   2. puzzle-ruins    (interactive `order` + `match` + `short-problem`)
 *   3. guardian-bridge (application battle MCQ & short-problem)
 *   4. final-crate     (mixed synthesis review across the island's core concepts)
 */

const C = 'kicd-2021-draft' as const;

function mcq(
  id: string,
  checkpointId: QuestCheckpointId,
  tier: AdaptiveTier,
  strand: string,
  subStrand: string,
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
  wrong1: [string, string, string],
  wrong2: [string, string, string],
  difficulty: number
): QuestActivityItem {
  return {
    id,
    checkpointId,
    kind: 'mcq',
    objectiveId: `obj-${subStrand.split(' ')[0].replace('.', '-')}`,
    topic,
    topicSw,
    prompt,
    promptSw,
    options,
    optionsSw,
    correctAnswer: 0,
    wrongOptionFeedback: {
      1: { misconceptionId: wrong1[0], explanation: wrong1[1], explanationSw: wrong1[2] },
      2: { misconceptionId: wrong2[0], explanation: wrong2[1], explanationSw: wrong2[2] },
    },
    hint,
    hintSw,
    explanation,
    explanationSw,
    reviewStatus: 'draft-kicd-review',
    difficulty,
    curriculumVersion: C,
    strand,
    subStrand,
    learningOutcome: outcome,
    tier,
  };
}

function order(
  id: string,
  checkpointId: QuestCheckpointId,
  tier: AdaptiveTier,
  strand: string,
  subStrand: string,
  outcome: string,
  topic: string,
  topicSw: string,
  prompt: string,
  promptSw: string,
  orderSteps: string[],
  orderStepsSw: string[],
  hint: string,
  hintSw: string,
  explanation: string,
  explanationSw: string,
  difficulty: number
): QuestActivityItem {
  return {
    id,
    checkpointId,
    kind: 'order',
    objectiveId: `obj-${subStrand.split(' ')[0].replace('.', '-')}`,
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
    reviewStatus: 'draft-kicd-review',
    difficulty,
    curriculumVersion: C,
    strand,
    subStrand,
    learningOutcome: outcome,
    tier,
  };
}

function match(
  id: string,
  checkpointId: QuestCheckpointId,
  tier: AdaptiveTier,
  strand: string,
  subStrand: string,
  outcome: string,
  topic: string,
  topicSw: string,
  prompt: string,
  promptSw: string,
  matchPairs: QuestMatchPair[],
  hint: string,
  hintSw: string,
  explanation: string,
  explanationSw: string,
  difficulty: number
): QuestActivityItem {
  return {
    id,
    checkpointId,
    kind: 'match',
    objectiveId: `obj-${subStrand.split(' ')[0].replace('.', '-')}`,
    topic,
    topicSw,
    prompt,
    promptSw,
    matchPairs,
    hint,
    hintSw,
    explanation,
    explanationSw,
    reviewStatus: 'draft-kicd-review',
    difficulty,
    curriculumVersion: C,
    strand,
    subStrand,
    learningOutcome: outcome,
    tier,
  };
}

function shortP(
  id: string,
  checkpointId: QuestCheckpointId,
  tier: AdaptiveTier,
  strand: string,
  subStrand: string,
  outcome: string,
  topic: string,
  topicSw: string,
  prompt: string,
  promptSw: string,
  acceptedAnswers: string[],
  hint: string,
  hintSw: string,
  explanation: string,
  explanationSw: string,
  difficulty: number
): QuestActivityItem {
  return {
    id,
    checkpointId,
    kind: 'short-problem',
    objectiveId: `obj-${subStrand.split(' ')[0].replace('.', '-')}`,
    topic,
    topicSw,
    prompt,
    promptSw,
    acceptedAnswers,
    hint,
    hintSw,
    explanation,
    explanationSw,
    reviewStatus: 'draft-kicd-review',
    difficulty,
    curriculumVersion: C,
    strand,
    subStrand,
    learningOutcome: outcome,
    tier,
  };
}

// =============================================================================
// 1. SHAPE SHORE (4.0 Geometry — Angles & Geometrical Constructions)
// =============================================================================
const G_S = '4.0 Geometry';
const G_A = '4.1 Angles';
const G_C = '4.2 Geometrical Constructions';

function buildShapeShore(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'ssg' : tier === 'standard' ? 'sss' : 'ssc';
  const d = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 3;
  const lineA = tier === 'gentle' ? 50 : tier === 'standard' ? 68 : 47;
  const lineB = 180 - lineA;
  const triA = tier === 'gentle' ? 60 : tier === 'standard' ? 52 : 39;
  const triB = tier === 'gentle' ? 60 : tier === 'standard' ? 74 : 83;
  const triC = 180 - triA - triB;
  const polySides = tier === 'gentle' ? 4 : tier === 'standard' ? 5 : 6;
  const polyName = polySides === 4 ? 'quadrilateral' : polySides === 5 ? 'pentagon' : 'hexagon';
  const polyNameSw = polySides === 4 ? 'pembenne' : polySides === 5 ? 'pembetano' : 'pembesita';
  const polySum = (polySides - 2) * 180;
  const bisectOrig = tier === 'gentle' ? 60 : tier === 'standard' ? 90 : 105;
  const bisectHalf = bisectOrig / 2;

  return [
    // Gate 1: Trail Gate (Warm-up MCQs — angles on straight line, triangle sum, right angle)
    mcq(`${p}-tg1`, 'trail-gate', tier, G_S, G_A, '4.1a', 'Straight Line Angles', 'Pembe za Mstari Mnyoofu',
      `Two angles meet on a straight bridge rail: ${lineA}° and x°. Find x.`,
      `Pembe mbili zinakutana kwenye reli nyoofu: ${lineA}° na x°. Tafuta x.`,
      [`${lineB}°`, `${90 - Math.min(80, lineA)}°`, `${360 - lineA}°`],
      [`${lineB}°`, `${90 - Math.min(80, lineA)}°`, `${360 - lineA}°`],
      'Angles on a straight line add up to 180°.', 'Pembe kwenye mstari mnyoofu hujumlishwa kuwa 180°.',
      `180° − ${lineA}° = ${lineB}°.`, `180° − ${lineA}° = ${lineB}°.`,
      ['used-90', 'A straight line totals 180°, not 90°.', 'Mstari mnyoofu ni 180°, si 90°.'],
      ['used-360', '360° is a full turn around a point.', '360° ni mzunguko kamili.'], d),
    mcq(`${p}-tg2`, 'trail-gate', tier, G_S, G_A, '4.1g', 'Triangle Angle Sum', 'Jumla ya Pembe za Pembetatu',
      `A stone arch triangle has angles ${triA}° and ${triB}°. What is the third angle?`,
      `Pembetatu ya tao ina pembe ${triA}° na ${triB}°. Pembe ya tatu ni ipi?`,
      [`${triC}°`, `${360 - triA - triB}°`, `${triC + 12}°`],
      [`${triC}°`, `${360 - triA - triB}°`, `${triC + 12}°`],
      'Inside every triangle, the three angles sum to 180°.', 'Pembe tatu za ndani za pembetatu hujumlishwa kuwa 180°.',
      `180° − (${triA}° + ${triB}°) = ${triC}°.`, `180° − (${triA}° + ${triB}°) = ${triC}°.`,
      ['used-360-tri', 'Triangles total 180°, not 360°.', 'Pembetatu ni 180°, si 360°.'],
      ['sum-slip', 'Check your subtraction from 180°.', 'Angalia kutoa kutoka 180°.'], d),
    mcq(`${p}-tg3`, 'trail-gate', tier, G_S, G_C, '4.2a', 'Angle Types', 'Aina za Pembe',
      `A protractor reads ${bisectOrig}°. What angle do you get after bisecting it?`,
      `Protrakta inasoma ${bisectOrig}°. Utapata pembe gani ukiigawanya nusu?`,
      [`${bisectHalf}°`, `${bisectOrig}°`, `${bisectOrig * 2}°`],
      [`${bisectHalf}°`, `${bisectOrig}°`, `${bisectOrig * 2}°`],
      'Bisecting cuts an angle into two equal halves.', 'Kugawanya nusu hutoa sehemu mbili sawa.',
      `${bisectOrig}° ÷ 2 = ${bisectHalf}°.`, `${bisectOrig}° ÷ 2 = ${bisectHalf}°.`,
      ['forgot-halve', 'Remember to divide by 2 when bisecting.', 'Gawanya kwa 2 unapogawanya nusu.'],
      ['doubled', 'Bisecting halves the angle instead of doubling it.', 'Kugawanya nusu hupunguza pembe.'], d),

    // Gate 2: Puzzle Ruins (Interactive Order + Match + Short Problem!)
    order(`${p}-pr1`, 'puzzle-ruins', tier, G_S, G_C, '4.2b', 'Bisecting an Angle', 'Kugawanya Pembe Nusu',
      'Put the ruler-and-compass steps for bisecting an angle in the correct order:',
      'Panga hatua za kugawanya pembe nusu kwa rula na bikari:',
      ['Place compass at the vertex and draw an arc cutting both rays', 'Draw two intersecting arcs from the two cut points', 'Join the vertex to the arc intersection with a ruler'],
      ['Weka bikari kwenye kipeo na chora tao linalokata miale yote miwili', 'Chora tao mbili zinazokutana kutoka nukta hizo mbili', 'Unganisha kipeo na nukta ya mkutano kwa rula'],
      'Start at the vertex, cross the rays, then intersect from those crossings.', 'Anza kwenye kipeo, kata miale, kisha unganisha.',
      'Drawing equal arcs from both ray crossings guarantees two equal half-angles.', 'Tao sawa zinahakikisha pembe mbili zilizo sawa.', d + 1),
    match(`${p}-pr2`, 'puzzle-ruins', tier, G_S, G_A, '4.1e', 'Match Angle Rules', 'Oanisha Kanuni za Pembe',
      'Match each geometry rule to its exact angle sum or property:',
      'Oanisha kila kanuni ya jiometri na thamani yake sahihi:',
      [
        { left: 'Straight line', leftSw: 'Mstari mnyoofu', right: '180°', rightSw: '180°' },
        { left: 'Angles at a point', leftSw: 'Pembe kwenye nukta', right: '360°', rightSw: '360°' },
        { left: `Interior sum of ${polyName}`, leftSw: `Jumla ya ${polyNameSw}`, right: `${polySum}°`, rightSw: `${polySum}°` },
      ],
      'Use (n − 2) × 180° for polygons.', 'Tumia (n − 2) × 180° kwa poligoni.',
      'Straight lines total 180°, points total 360°, and polygons follow (n − 2) × 180°.', 'Kanuni hizi zinaongoza jiometri yote ya pembe.', d + 1),
    shortP(`${p}-pr3`, 'puzzle-ruins', tier, G_S, G_A, '4.1d', 'Parallelogram Corner', 'Pembe ya Msambamba',
      `One corner of a parallelogram ruin is ${lineA}°. Type the adjacent angle in degrees (number only).`,
      `Pembe moja ya msambamba ni ${lineA}°. Andika pembe ya kando (namba pekee).`,
      [String(lineB), `${lineB}°`],
      'Adjacent angles in a parallelogram add up to 180°.', 'Pembe za kando kwenye msambamba ni 180°.',
      `180° − ${lineA}° = ${lineB}°.`, `180° − ${lineA}° = ${lineB}°.`, d + 1),

    // Gate 3: Guardian Bridge (Application Battle)
    mcq(`${p}-gb1`, 'guardian-bridge', tier, G_S, G_A, '4.1c', 'Transversal Angles', 'Pembe za Mstari Mkata',
      `A bridge beam crosses two parallel walls at ${lineA}°. What is the co-interior (allied) angle?`,
      `Boriti inakata kuta mbili sambamba kwa ${lineA}°. Pembe pacha ya ndani ni ipi?`,
      [`${lineB}°`, `${lineA}°`, `${360 - lineA}°`],
      [`${lineB}°`, `${lineA}°`, `${360 - lineA}°`],
      'Co-interior angles between parallel lines sum to 180°.', 'Pembe pacha za ndani hujumlishwa kuwa 180°.',
      `180° − ${lineA}° = ${lineB}°.`, `180° − ${lineA}° = ${lineB}°.`,
      ['confuse-corr', 'Co-interior angles sum to 180°; they are not always equal.', 'Pembe pacha za ndani ni 180°.'],
      ['used-360', 'Use 180°, not 360°.', 'Tumia 180°, si 360°.'], d + 1),
    mcq(`${p}-gb2`, 'guardian-bridge', tier, G_S, G_A, '4.1f', 'Regular Polygon Exterior', 'Pembe ya Nje ya Poligoni',
      `What is each exterior angle of a regular ${polyName} (${polySides} sides)?`,
      `Kila pembe ya nje ya ${polyNameSw} kawaida (pande ${polySides}) ni nyuzi ngapi?`,
      [`${360 / polySides}°`, `${180 / polySides}°`, `${polySum}°`],
      [`${360 / polySides}°`, `${180 / polySides}°`, `${polySum}°`],
      'Divide 360° by the number of sides.', 'Gawanya 360° kwa idadi ya pande.',
      `360° ÷ ${polySides} = ${360 / polySides}°.`, `360° ÷ ${polySides} = ${360 / polySides}°.`,
      ['used-180', 'Exterior angles around any polygon sum to 360°.', 'Pembe za nje hujumlisha 360°.'],
      ['interior-sum', 'That is the total interior angle sum, not one exterior angle.', 'Hiyo ni jumla ya pembe za ndani.'], d + 1),
    shortP(`${p}-gb3`, 'guardian-bridge', tier, G_S, G_C, '4.2e', 'Circle Radius', 'Nusu Kipenyo',
      `To construct a stone circle of diameter ${polySides * 4} cm, what radius (in cm) do you set on your compasses?`,
      `Kujenga duara la kipenyo ${polySides * 4} cm, weka nusu kipenyo gani (cm)?`,
      [String(polySides * 2), `${polySides * 2} cm`],
      'Radius is half of diameter.', 'Nusu kipenyo ni nusu ya kipenyo.',
      `${polySides * 4} ÷ 2 = ${polySides * 2} cm.`, `${polySides * 4} ÷ 2 = ${polySides * 2} cm.`, d + 1),

    // Gate 4: Final Crate (Mixed Synthesis — spirals back through straight lines, polygons, bisecting, point angles)
    mcq(`${p}-fc1`, 'final-crate', tier, G_S, G_A, '4.1b', 'Angles at a Point', 'Pembe Kwenye Nukta',
      `Four paths meet at a stone plaza: 90°, ${lineA}°, ${triA}°, and x°. Find x.`,
      `Njia nne zinakutana kwenye nukta: 90°, ${lineA}°, ${triA}°, na x°. Tafuta x.`,
      [`${360 - 90 - lineA - triA}°`, `${180 - lineA - triA}°`, `${360 - lineA - triA}°`],
      [`${360 - 90 - lineA - triA}°`, `${180 - lineA - triA}°`, `${360 - lineA - triA}°`],
      'Subtract all three known angles from 360°.', 'Toa pembe zote tatu kutoka 360°.',
      `360° − (90° + ${lineA}° + ${triA}°) = ${360 - 90 - lineA - triA}°.`, `360° − (90° + ${lineA}° + ${triA}°) = ${360 - 90 - lineA - triA}°.`,
      ['used-180', 'Around a point is 360°.', 'Mzunguko kamili ni 360°.'],
      ['missed-90', 'Include the 90° angle too.', 'Jumuisha pembe ya 90° pia.'], d + 1),
    mcq(`${p}-fc2`, 'final-crate', tier, G_S, G_C, '4.2c', 'Constructible Multiples', 'Pembe za Kujengwa',
      'Which angle can be built using only a ruler and a pair of compasses?',
      'Ni pembe ipi inaweza kujengwa kwa rula na bikari pekee?',
      [tier === 'challenge' ? '105°' : '60°', '61°', '47°'],
      [tier === 'challenge' ? '105°' : '60°', '61°', '47°'],
      'Start from 60° or 90° and add or bisect angles.', 'Anzia na 60° au 90° kisha jumlisha au gawanya nusu.',
      'This angle can be built by constructing 60° or 90° angles and then adding or bisecting them.', 'Pembe hii inaweza kujengwa kwa kutumia 60° au 90° kisha kujumlisha au kugawanya nusu.',
      ['not-basic-1', 'Cannot be built easily from 60° or 90° by adding or bisecting.', 'Haiwezi kujengwa kwa urahisi kutoka 60° au 90°.'],
      ['not-basic-2', 'Cannot be built easily from 60° or 90° by adding or bisecting.', 'Haiwezi kujengwa kwa urahisi kutoka 60° au 90°.'], d + 1),
    match(`${p}-fc3`, 'final-crate', tier, G_S, G_C, '4.2a', 'Classify Angles', 'Ainisha Pembe',
      'Match each measured angle to its correct class:',
      'Oanisha kila pembe na aina yake sahihi:',
      [
        { left: '48°', leftSw: '48°', right: 'Acute', rightSw: 'Kali' },
        { left: '90°', leftSw: '90°', right: 'Right', rightSw: 'Mraba' },
        { left: '132°', leftSw: '132°', right: 'Obtuse', rightSw: 'Butu' },
      ],
      'Compare each angle against 90°.', 'Linganisha kila pembe na 90°.',
      'Acute < 90°, right = 90°, and obtuse is between 90° and 180°.', 'Kali < 90°, mraba = 90°, butu > 90°.', d + 1),
    order(`${p}-fc4`, 'final-crate', tier, G_S, G_A, '4.1e', 'Order Polygons', 'Panga Poligoni',
      'Order these polygons from SMALLEST interior angle sum to LARGEST:',
      'Panga poligoni hizi kutoka jumla NDOGO ya pembe hadi KUBWA:',
      ['Triangle (180°)', 'Quadrilateral (360°)', 'Pentagon (540°)', 'Hexagon (720°)'],
      ['Pembetatu (180°)', 'Pembenne (360°)', 'Pembetano (540°)', 'Pembesita (720°)'],
      'More sides means a larger angle sum (+180° per extra side).', 'Pande nyingi zaidi huongeza 180° kila mara.',
      'Each added side increases the interior angle sum by 180°.', 'Kila upande wa ziada huongeza 180°.', d + 1),
    shortP(`${p}-fc5`, 'final-crate', tier, G_S, G_A, '4.1f', 'Interior from Exterior', 'Pembe ya Ndani',
      `A regular polygon has exterior angle ${360 / polySides}°. What is its interior angle (number only)?`,
      `Poligoni kawaida ina pembe ya nje ${360 / polySides}°. Pembe ya ndani ni ngapi?`,
      [String(180 - 360 / polySides), `${180 - 360 / polySides}°`],
      'Interior + exterior angle = 180°.', 'Pembe ya ndani + ya nje = 180°.',
      `180° − ${360 / polySides}° = ${180 - 360 / polySides}°.`, `180° − ${360 / polySides}° = ${180 - 360 / polySides}°.`, d + 1),
  ];
}

// =============================================================================
// 2. DATA DUNES (5.1 Data Handling — spiraling from collection to travel graphs)
// =============================================================================
const D_S = '5.0 Data Handling and Probability';
const D_SUB = '5.1 Data Handling';

function buildDataDunes(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'ddg' : tier === 'standard' ? 'dds' : 'ddc';
  const d = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 3;
  const iconVal = tier === 'gentle' ? 2 : tier === 'standard' ? 5 : 8;
  const icons = tier === 'gentle' ? 4 : tier === 'standard' ? 6 : 7;
  const picTotal = iconVal * icons;
  const pieTotal = tier === 'gentle' ? 36 : tier === 'standard' ? 72 : 120;
  const piePart = tier === 'gentle' ? 9 : tier === 'standard' ? 18 : 30;
  const pieAngle = (piePart / pieTotal) * 360;
  const dist = tier === 'gentle' ? 60 : tier === 'standard' ? 120 : 180;
  const hrs = tier === 'gentle' ? 2 : tier === 'standard' ? 3 : 4;
  const speed = dist / hrs;

  return [
    mcq(`${p}-tg1`, 'trail-gate', tier, D_S, D_SUB, '5.1a', 'What is Data?', 'Maana ya Data',
      'A weather station in Garissa records daily rainfall for a week. What is this collection called?',
      'Kituo cha hali ya hewa Garissa kinaandika mvua ya kila siku. Mkusanyiko huu huitwa nini?',
      ['Data', 'Perimeter', 'Angle'], ['Data', 'Mzingo', 'Pembe'],
      'Facts and measurements collected for analysis.', 'Taarifa na vipimo vilivyokusanywa.',
      'Data is raw facts, counts, or measurements.', 'Data ni taarifa au namba zilizokusanywa.',
      ['not-perim', 'Perimeter measures length around a shape.', 'Mzingo ni urefu.'],
      ['not-angle', 'Angles measure turns in degrees.', 'Pembe hupima mzunguko.'], d),
    mcq(`${p}-tg2`, 'trail-gate', tier, D_S, D_SUB, '5.1e', 'Pictograph Key', 'Ufunguo wa Piktografu',
      `On a pictograph, 1 symbol = ${iconVal} learners. What do ${icons} symbols show?`,
      `Kwenye piktografu, alama 1 = wanafunzi ${iconVal}. Alama ${icons} zinaonyesha wangapi?`,
      [`${picTotal}`, `${icons + iconVal}`, `${picTotal + iconVal}`],
      [`${picTotal}`, `${icons + iconVal}`, `${picTotal + iconVal}`],
      'Multiply symbols by the key value.', 'Zidisha alama kwa thamani ya ufunguo.',
      `${icons} × ${iconVal} = ${picTotal} learners.`, `${icons} × ${iconVal} = ${picTotal}.`,
      ['added-key', 'Multiply instead of adding.', 'Zidisha, usijumlishe.'],
      ['extra-sym', `Count exactly ${icons} symbols.`, `Hesabu alama ${icons} pekee.`], d),
    mcq(`${p}-tg3`, 'trail-gate', tier, D_S, D_SUB, '5.1c', 'Frequency', 'Marudio',
      'In the list [3, 5, 3, 2, 3, 5], what is the frequency of 3?',
      'Katika orodha [3, 5, 3, 2, 3, 5], marudio ya 3 ni mangapi?',
      ['3', '6', '2'], ['3', '6', '2'],
      'Count how many times 3 appears.', 'Hesabu mara ngapi 3 inaonekana.',
      'The value 3 appears 3 times.', 'Namba 3 inaonekana mara 3.',
      ['total-count', '6 is the total list length, not frequency of 3.', '6 ni jumla yote.'],
      ['freq-5', '2 is the frequency of 5.', '2 ni marudio ya 5.'], d),

    order(`${p}-pr1`, 'puzzle-ruins', tier, D_S, D_SUB, '5.1c', 'Data Handling Steps', 'Hatua za Data',
      'Order the steps of presenting class attendance data:',
      'Panga hatua za kuwasilisha data ya mahudhurio:',
      ['Collect raw data from registers', 'Organise into a tally and frequency table', 'Choose a suitable scale and draw the graph', 'Interpret the graph and share conclusions'],
      ['Kusanya data kutoka daftari', 'Panga kwenye jedwali la marudio', 'Chagua kipimo na chora grafu', 'Tafsiri grafu na toa hitimisho'],
      'Collect → Organise → Draw → Interpret.', 'Kusanya → Panga → Chora → Tafsiri.',
      'Clear data projects follow collect, organise, represent, and interpret.', 'Uchambuzi mzuri hufuata mpangilio huu.', d + 1),
    match(`${p}-pr2`, 'puzzle-ruins', tier, D_S, D_SUB, '5.1g', 'Match Graph Types', 'Oanisha Grafu',
      'Match each visual chart to what it shows best:',
      'Oanisha kila chati na matumizi yake bora:',
      [
        { left: 'Pictograph', leftSw: 'Piktografu', right: 'Counts using picture symbols', rightSw: 'Alama za picha' },
        { left: 'Pie chart', leftSw: 'Chati ya pai', right: 'Parts of a 360° whole', rightSw: 'Sehemu za 360°' },
        { left: 'Travel graph', leftSw: 'Grafu ya safari', right: 'Distance over time', rightSw: 'Umbali dhidi ya muda' },
      ],
      'Think about what each chart axis or circle represents.', 'Fikiria maana ya kila chati.',
      'Choosing the right chart makes data patterns easy to read.', 'Chati sahihi hurahisisha kusoma data.', d + 1),
    shortP(`${p}-pr3`, 'puzzle-ruins', tier, D_S, D_SUB, '5.1d', 'Bar Graph Height', 'Urefu wa Mhimili',
      `Using scale 1 cm = ${iconVal * 2} units, how many cm tall is a bar for ${iconVal * 10} units? (Number only)`,
      `Kwa kipimo 1 cm = ${iconVal * 2}, mhimili wa ${iconVal * 10} utakuwa cm ngapi?`,
      ['5', '5 cm'],
      'Divide the value by the scale unit.', 'Gawanya thamani kwa kipimo.',
      `${iconVal * 10} ÷ ${iconVal * 2} = 5 cm.`, `${iconVal * 10} ÷ ${iconVal * 2} = 5 cm.`, d + 1),

    mcq(`${p}-gb1`, 'guardian-bridge', tier, D_S, D_SUB, '5.1h', 'Pie Chart Sector', 'Sekta ya Chati ya Pai',
      `${piePart} out of ${pieTotal} learners walk to school. What angle represents them on a pie chart?`,
      `Wanafunzi ${piePart} kati ya ${pieTotal} hutembea kwenda shule. Pembe yao kwenye pai ni ipi?`,
      [`${pieAngle}°`, `${pieAngle / 2}°`, `${piePart}°`],
      [`${pieAngle}°`, `${pieAngle / 2}°`, `${piePart}°`],
      '(part ÷ total) × 360°.', '(sehemu ÷ jumla) × 360°.',
      `(${piePart} ÷ ${pieTotal}) × 360° = ${pieAngle}°.`, `(${piePart} ÷ ${pieTotal}) × 360° = ${pieAngle}°.`,
      ['used-180', 'A full pie chart is 360°, not 180°.', 'Chati kamili ni 360°.'],
      ['raw-count', 'Convert the count to degrees using 360°.', 'Badili idadi kuwa nyuzi.'], d + 1),
    mcq(`${p}-gb2`, 'guardian-bridge', tier, D_S, D_SUB, '5.1k', 'Travel Graph Speed', 'Kasi kwenye Grafu',
      `A travel graph shows a bus moving ${dist} km steadily in ${hrs} hours. What is its speed?`,
      `Grafu ya safari inaonyesha basi likienda ${dist} km kwa saa ${hrs}. Kasi yake ni ipi?`,
      [`${speed} km/h`, `${dist * hrs} km/h`, `${speed + 10} km/h`],
      [`${speed} km/h`, `${dist * hrs} km/h`, `${speed + 10} km/h`],
      'Speed = distance ÷ time.', 'Kasi = umbali ÷ muda.',
      `${dist} ÷ ${hrs} = ${speed} km/h.`, `${dist} ÷ ${hrs} = ${speed} km/h.`,
      ['mult-dt', 'Divide distance by time.', 'Gawanya umbali kwa muda.'],
      ['calc-slip', 'Check your division carefully.', 'Angalia kugawanya.'], d + 1),
    shortP(`${p}-gb3`, 'guardian-bridge', tier, D_S, D_SUB, '5.1g', 'Compare Bar Readings', 'Linganisha Mihimili',
      `Monday recorded ${picTotal} books and Wednesday recorded ${picTotal + 14}. How many more books on Wednesday?`,
      `Jumatatu ilirekodi vitabu ${picTotal} na Jumatano ${picTotal + 14}. Tofauti ni ngapi?`,
      ['14'],
      'Subtract Monday from Wednesday.', 'Toa Jumatatu kutoka Jumatano.',
      `${picTotal + 14} − ${picTotal} = 14 books.`, `${picTotal + 14} − ${picTotal} = 14.`, d + 1),

    mcq(`${p}-fc1`, 'final-crate', tier, D_S, D_SUB, '5.1i', 'Interpret Pie Chart', 'Tafsiri Chati ya Pai',
      `On a pie chart of ${pieTotal} items, a 90° sector represents how many items?`,
      `Kwenye chati ya pai ya vitu ${pieTotal}, sekta ya 90° ni vitu vingapi?`,
      [`${pieTotal / 4}`, `${pieTotal / 2}`, '90'],
      [`${pieTotal / 4}`, `${pieTotal / 2}`, '90'],
      '90° is one-quarter of 360°.', '90° ni robo ya 360°.',
      `(90 ÷ 360) × ${pieTotal} = ${pieTotal / 4}.`, `(90 ÷ 360) × ${pieTotal} = ${pieTotal / 4}.`,
      ['half', '180° is half; 90° is one-quarter.', '90° ni robo, si nusu.'],
      ['deg-count', 'Do not mistake degrees for item count.', 'Usichanganye nyuzi na idadi.'], d + 1),
    match(`${p}-fc2`, 'final-crate', tier, D_S, D_SUB, '5.1h', 'Pie Angles Match', 'Oanisha Pembe za Pai',
      'Match each fraction of a whole to its pie-chart sector angle:',
      'Oanisha kila sehemu na pembe yake kwenye chati ya pai:',
      [
        { left: '1/2', leftSw: '1/2', right: '180°', rightSw: '180°' },
        { left: '1/4', leftSw: '1/4', right: '90°', rightSw: '90°' },
        { left: '1/3', leftSw: '1/3', right: '120°', rightSw: '120°' },
      ],
      'Multiply each fraction by 360°.', 'Zidisha kila sehemu kwa 360°.',
      '1/2 = 180°, 1/4 = 90°, and 1/3 = 120°.', 'Sehemu hizi zinatoka kwenye duara la 360°.', d + 1),
    order(`${p}-fc3`, 'final-crate', tier, D_S, D_SUB, '5.1c', 'Order Frequencies', 'Panga Marudio',
      'Arrange these monthly rainfall readings from LOWEST to HIGHEST:',
      'Panga vipimo hivi vya mvua kutoka CHINI hadi JUU:',
      ['12 mm', '24 mm', '38 mm', '55 mm'],
      ['12 mm', '24 mm', '38 mm', '55 mm'],
      'Start with the smallest value.', 'Anza na thamani ndogo zaidi.',
      '12 < 24 < 38 < 55 mm.', '12 < 24 < 38 < 55 mm.', d + 1),
    mcq(`${p}-fc4`, 'final-crate', tier, D_S, D_SUB, '5.1j', 'Line Graph Trend', 'Mwelekeo wa Mstari',
      'On a distance–time travel graph, what does a flat horizontal segment mean?',
      'Kwenye grafu ya umbali–muda, mstari mlalo unamaanisha nini?',
      ['The traveller stopped (speed = 0)', 'Speed doubled', 'The bus went backwards'],
      ['Msafiri alisimama (kasi = 0)', 'Kasi iliongezeka mara mbili', 'Basi lilirudi nyuma'],
      'Distance stays unchanged while time keeps moving.', 'Umbali haubadiliki muda unavyoendelea.',
      'Zero change in distance means the object is stationary.', 'Umbali usipobadilika, kasi ni 0.',
      ['speed-up', 'Steeper upward slope means faster speed.', 'Mteremko mkali ni kasi zaidi.'],
      ['reverse', 'Returning home slopes downward.', 'Kurudi huteremka chini.'], d + 1),
    shortP(`${p}-fc5`, 'final-crate', tier, D_S, D_SUB, '5.1e', 'Pictograph Check', 'Uhakiki wa Piktografu',
      `If 1 star = ${iconVal} trees, how many stars represent ${iconVal * 5} trees? (Number only)`,
      `Ikiwa nyota 1 = miti ${iconVal}, nyota ngapi zinaonyesha miti ${iconVal * 5}?`,
      ['5'],
      'Divide total trees by trees per star.', 'Gawanya jumla kwa thamani ya nyota.',
      `${iconVal * 5} ÷ ${iconVal} = 5 stars.`, `${iconVal * 5} ÷ ${iconVal} = 5.`, d + 1),
  ];
}

// =============================================================================
// 3. RATIO REEF (3.0 Measurements — Pythagoras, Length, Area, Volume, Speed, Temp, Money)
// =============================================================================
const M_S = '3.0 Measurements';

function buildRatioReef(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'rrg' : tier === 'standard' ? 'rrs' : 'rrc';
  const d = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 3;
  const triple: [number, number, number] = tier === 'gentle' ? [3, 4, 5] : tier === 'standard' ? [6, 8, 10] : [5, 12, 13];
  const bp = tier === 'gentle' ? 400 : tier === 'standard' ? 800 : 1200;
  const pct = tier === 'gentle' ? 10 : tier === 'standard' ? 15 : 25;
  const profit = (bp * pct) / 100;
  const sp = bp + profit;
  const tempC = tier === 'gentle' ? 20 : tier === 'standard' ? 27 : 35;
  const tempK = tempC + 273;

  return [
    mcq(`${p}-tg1`, 'trail-gate', tier, M_S, '3.2 Length', '3.2a', 'Convert Length', 'Badili Urefu',
      `A reef pier is ${triple[0]} m long. How many centimetres is that?`,
      `Gati ina urefu wa ${triple[0]} m. Ni sentimita ngapi?`,
      [`${triple[0] * 100} cm`, `${triple[0] * 10} cm`, `${triple[0] * 1000} cm`],
      [`${triple[0] * 100} cm`, `${triple[0] * 10} cm`, `${triple[0] * 1000} cm`],
      '1 m = 100 cm.', 'Mita 1 = 100 cm.',
      `${triple[0]} × 100 = ${triple[0] * 100} cm.`, `${triple[0]} × 100 = ${triple[0] * 100} cm.`,
      ['used-10', '10 dm = 1 m; 100 cm = 1 m.', 'Mita 1 ni 100 cm.'],
      ['used-1000', '1,000 mm = 1 m.', '1,000 mm = mita 1.'], d),
    mcq(`${p}-tg2`, 'trail-gate', tier, M_S, '3.6 Temperature', '3.6d', 'Celsius to Kelvin', 'Selsiasi hadi Kelvin',
      `Water at the reef is ${tempC}°C. What is that in Kelvin (K = °C + 273)?`,
      `Maji ya mwamba yana ${tempC}°C. Hii ni Kelvin ngapi?`,
      [`${tempK} K`, `${273 - tempC} K`, `${tempC + 100} K`],
      [`${tempK} K`, `${273 - tempC} K`, `${tempC + 100} K`],
      'Add 273 to °C.', 'Ongeza 273.',
      `${tempC} + 273 = ${tempK} K.`, `${tempC} + 273 = ${tempK} K.`,
      ['sub-273', 'Add 273 instead of subtracting.', 'Ongeza 273.'],
      ['wrong-offset', 'The offset is 273.', 'Tofauti ni 273.'], d),
    mcq(`${p}-tg3`, 'trail-gate', tier, M_S, '3.7 Money', '3.7a', 'Profit', 'Faida',
      `A trader buys a net for KSh ${bp} and sells it for KSh ${sp}. What is the profit?`,
      `Mfanyabiashara ananunua wavu kwa KSh ${bp} na kuuza KSh ${sp}. Faida ni ipi?`,
      [`KSh ${profit}`, `KSh ${bp + sp}`, `KSh ${profit + 50}`],
      [`KSh ${profit}`, `KSh ${bp + sp}`, `KSh ${profit + 50}`],
      'Profit = selling price − buying price.', 'Faida = kuuza − kununua.',
      `${sp} − ${bp} = KSh ${profit}.`, `${sp} − ${bp} = KSh ${profit}.`,
      ['added', 'Subtract buying price from selling price.', 'Toa bei ya kununua.'],
      ['slip', 'Recheck your subtraction.', 'Angalia tena kutoa.'], d),

    match(`${p}-pr1`, 'puzzle-ruins', tier, M_S, '3.4 Volume and Capacity', '3.4b', 'Measurement Conversions', 'Oanisha Vipimo',
      'Match each measurement unit to its exact equivalent:',
      'Oanisha kila kipimo na thamani yake sawa:',
      [
        { left: '1 m', leftSw: '1 m', right: '100 cm', rightSw: '100 cm' },
        { left: '1 litre', leftSw: 'Lita 1', right: '1,000 cm³', rightSw: '1,000 cm³' },
        { left: '0°C', leftSw: '0°C', right: '273 K', rightSw: '273 K' },
      ],
      'Check length, volume, and temperature conversions.', 'Kagua urefu, ujazo, na joto.',
      'These core Grade 7 conversions appear across Measurement problems.', 'Vipimo hivi ni msingi wa kipimo.', d + 1),
    order(`${p}-pr2`, 'puzzle-ruins', tier, M_S, '3.1 Pythagorean Relationship', '3.1c', 'Pythagoras Steps', 'Hatua za Pythagoras',
      'Put the steps to find a right triangle hypotenuse in order:',
      'Panga hatua za kutafuta kiteremko (hypotenuse):',
      ['Identify the two shorter perpendicular sides (a and b)', 'Square both sides (a² and b²)', 'Add the squares together', 'Take the square root to find c'],
      ['Tambua pande mbili fupi (a na b)', 'Piga mraba pande zote mbili', 'Jumlisha miraba hiyo', 'Chukua kipeuo cha pili kupata c'],
      'a² + b² = c², then √.', 'a² + b² = c², kisha √.',
      'Always add the squares before taking the square root.', 'Jumlisha miraba kabla ya kipeuo cha pili.', d + 1),
    shortP(`${p}-pr3`, 'puzzle-ruins', tier, M_S, '3.4 Volume and Capacity', '3.4c', 'Tank Volume', 'Ujazo wa Tanki',
      `A rectangular water tank measures ${triple[0]} m × 2 m × 3 m. What is its volume in m³? (Number only)`,
      `Tanki la maji ni ${triple[0]} m × 2 m × 3 m. Ujazo wake ni m³ ngapi?`,
      [String(triple[0] * 6), `${triple[0] * 6} m³`],
      'Volume = length × width × height.', 'Ujazo = urefu × upana × kimo.',
      `${triple[0]} × 2 × 3 = ${triple[0] * 6} m³.`, `${triple[0]} × 2 × 3 = ${triple[0] * 6} m³.`, d + 1),

    mcq(`${p}-gb1`, 'guardian-bridge', tier, M_S, '3.1 Pythagorean Relationship', '3.1c', 'Ladder Length', 'Urefu wa Ngazi',
      `A ladder leans against a wall with base ${triple[0]} m and height ${triple[1]} m. How long is the ladder?`,
      `Ngazi imeegemea ukuta na kitako ${triple[0]} m na kimo ${triple[1]} m. Urefu wake ni upi?`,
      [`${triple[2]} m`, `${triple[0] + triple[1]} m`, `${triple[2] + 1} m`],
      [`${triple[2]} m`, `${triple[0] + triple[1]} m`, `${triple[2] + 1} m`],
      'Use a² + b² = c².', 'Tumia a² + b² = c².',
      `${triple[0]}² + ${triple[1]}² = ${triple[2]}², so c = ${triple[2]} m.`, `Jibu ni ${triple[2]} m.`,
      ['added-sides', 'Square the sides before adding.', 'Piga mraba kwanza.'],
      ['estimate', 'Take the exact square root.', 'Chukua kipeuo kamili.'], d + 1),
    mcq(`${p}-gb2`, 'guardian-bridge', tier, M_S, '3.7 Money', '3.7b', 'Percentage Profit', 'Asilimia ya Faida',
      `Buying price is KSh ${bp}, selling price is KSh ${sp}. What is the percentage profit?`,
      `Bei ya kununua ni KSh ${bp}, ya kuuza KSh ${sp}. Asilimia ya faida ni ipi?`,
      [`${pct}%`, `${profit}%`, `${pct + 5}%`],
      [`${pct}%`, `${profit}%`, `${pct + 5}%`],
      '% Profit = (profit ÷ buying price) × 100%.', 'Asilimia = (faida ÷ kununua) × 100%.',
      `(${profit} ÷ ${bp}) × 100% = ${pct}%.`, `Asilimia ya faida ni ${pct}%.`,
      ['raw-profit', 'Divide profit by buying price first.', 'Gawanya kwa bei ya kununua.'],
      ['calc-slip', 'Check the percentage.', 'Angalia hesabu.'], d + 1),
    shortP(`${p}-gb3`, 'guardian-bridge', tier, M_S, '3.5 Time, Distance and Speed', '3.5f', 'Speed m/s → km/h', 'Badili Kasi',
      `Convert ${tier === 'gentle' ? 10 : tier === 'standard' ? 15 : 20} m/s into km/h. (Number only)`,
      `Badili ${tier === 'gentle' ? 10 : tier === 'standard' ? 15 : 20} m/s kuwa km/h.`,
      [String((tier === 'gentle' ? 10 : tier === 'standard' ? 15 : 20) * 3.6)],
      'Multiply m/s by 18/5 (3.6).', 'Zidisha kwa 3.6.',
      '1 m/s = 3.6 km/h.', '1 m/s = 3.6 km/h.', d + 1),

    mcq(`${p}-fc1`, 'final-crate', tier, M_S, '3.3 Area', '3.3c', 'Circle Area', 'Eneo la Duara',
      'Using π = 22/7, find the area of a circle with radius 7 cm.',
      'Kwa π = 22/7, tafuta eneo la duara lenye nusu kipenyo 7 cm.',
      ['154 cm²', '44 cm²', '77 cm²'], ['154 cm²', '44 cm²', '77 cm²'],
      'Area = πr².', 'Eneo = πr².',
      '(22/7) × 7 × 7 = 154 cm².', '(22/7) × 7 × 7 = 154 cm².',
      ['circum', '44 cm is the circumference (2πr).', '44 cm ni mzingo.'],
      ['half', 'Do not divide the circle area by 2.', 'Usigawanye kwa 2.'], d + 1),
    mcq(`${p}-fc2`, 'final-crate', tier, M_S, '3.7 Money', '3.7c', 'Discount Price', 'Punguzo',
      `A textbook costs KSh ${bp} with a ${pct}% discount. How much is the discount?`,
      `Kitabu kinauzwa KSh ${bp} na punguzo la ${pct}%. Punguzo ni KSh ngapi?`,
      [`KSh ${profit}`, `KSh ${bp - profit}`, `KSh ${profit + 20}`],
      [`KSh ${profit}`, `KSh ${bp - profit}`, `KSh ${profit + 20}`],
      `Discount = (${pct}/100) × ${bp}.`, `Punguzo = (${pct}/100) × ${bp}.`,
      `(${pct}/100) × ${bp} = KSh ${profit}.`, `Punguzo ni KSh ${profit}.`,
      ['final-price', 'That is the price AFTER discount.', 'Hiyo ni bei baada ya punguzo.'],
      ['slip', 'Recheck percentage.', 'Angalia asilimia.'], d + 1),
    match(`${p}-fc3`, 'final-crate', tier, M_S, '3.3 Area', '3.3b', 'Area Formulas', 'Oanisha Fomula',
      'Match each shape to its area formula:',
      'Oanisha kila umbo na fomula yake ya eneo:',
      [
        { left: 'Parallelogram', leftSw: 'Msambamba', right: 'b × h', rightSw: 'b × h' },
        { left: 'Circle', leftSw: 'Duara', right: 'πr²', rightSw: 'πr²' },
        { left: 'Cuboid volume', leftSw: 'Ujazo wa mche', right: 'l × w × h', rightSw: 'l × w × h' },
      ],
      'Match 2D areas and 3D volume.', 'Oanisha eneo na ujazo.',
      'Knowing each formula saves time on real-world problems.', 'Fomula hizi hutumika kila siku.', d + 1),
    order(`${p}-fc4`, 'final-crate', tier, M_S, '3.2 Length', '3.2a', 'Order Lengths', 'Panga Urefu',
      'Arrange these lengths from SHORTEST to LONGEST:',
      'Panga urefu huu kutoka MFUPI hadi MREFU:',
      ['50 cm', '1 m', '250 cm', '4 m'],
      ['50 cm', '1 m', '250 cm', '4 m'],
      'Convert all values to cm first.', 'Badili zote kuwa cm kwanza.',
      '50 cm < 100 cm (1 m) < 250 cm < 400 cm (4 m).', '50 < 100 < 250 < 400 cm.', d + 1),
    shortP(`${p}-fc5`, 'final-crate', tier, M_S, '3.6 Temperature', '3.6d', 'Kelvin → Celsius', 'Kelvin hadi Selsiasi',
      `Convert ${tempK} K back to °C. (Number only)`,
      `Badili ${tempK} K kurudi °C.`,
      [String(tempC), `${tempC}°C`],
      'Subtract 273 from Kelvin.', 'Toa 273 kutoka Kelvin.',
      `${tempK} − 273 = ${tempC}°C.`, `${tempK} − 273 = ${tempC}°C.`, d + 1),
  ];
}

// =============================================================================
// 4. ALGEBRA ATOLL (2.0 Algebra — Expressions, Linear Equations, Linear Inequalities)
// =============================================================================
const A_S = '2.0 Algebra';

function buildAlgebraAtoll(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'aag' : tier === 'standard' ? 'aas' : 'aac';
  const d = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 3;
  const a = tier === 'gentle' ? 2 : tier === 'standard' ? 3 : 4;
  const x = tier === 'gentle' ? 5 : tier === 'standard' ? 7 : 9;
  const b = tier === 'gentle' ? 4 : tier === 'standard' ? 5 : 6;
  const rhs = a * x + b;

  return [
    mcq(`${p}-tg1`, 'trail-gate', tier, A_S, '2.1 Algebraic Expressions', '2.1a', 'Form Expression', 'Unda Msemo',
      `Amani has x shells and collects ${b} more. Which expression shows the total?`,
      `Amani ana makombe x na anakusanya ${b} zaidi. Msemo upi unaonyesha jumla?`,
      [`x + ${b}`, `x − ${b}`, `${b}x`], [`x + ${b}`, `x − ${b}`, `${b}x`],
      '“More” means add.', '“Zaidi” ni kujumlisha.',
      `Total = x + ${b}.`, `Jumla = x + ${b}.`,
      ['sub', 'Collecting more adds, not subtracts.', 'Ongeza, usitoe.'],
      ['mul', `${b}x means multiplying by ${b}.`, `${b}x ni kuzidisha.`], d),
    mcq(`${p}-tg2`, 'trail-gate', tier, A_S, '2.1 Algebraic Expressions', '2.1c', 'Like Terms', 'Vifungu Sawa',
      `Simplify: ${a}x + ${b}x + 3.`,
      `Rahisisha: ${a}x + ${b}x + 3.`,
      [`${a + b}x + 3`, `${a + b + 3}x`, `${a * b}x + 3`],
      [`${a + b}x + 3`, `${a + b + 3}x`, `${a * b}x + 3`],
      'Combine only the x terms.', 'Unganisha vifungu vya x pekee.',
      `${a}x + ${b}x = ${a + b}x, leaving + 3 separate.`, `Jibu ni ${a + b}x + 3.`,
      ['unlike', 'Do not add constants to x terms.', 'Usiunganishe 3 na x.'],
      ['mult', 'Add coefficients, do not multiply.', 'Jumlisha vizidishi.'], d),
    mcq(`${p}-tg3`, 'trail-gate', tier, A_S, '2.3 Linear Inequalities', '2.3a', 'Inequality Sign', 'Alama ya Kutolingana',
      `Choose the true sign: ${a * 2} ___ ${rhs}.`,
      `Chagua alama sahihi: ${a * 2} ___ ${rhs}.`,
      ['<', '>', '='], ['<', '>', '='],
      'The open side points to the larger value.', 'Upande wazi huelekea namba kubwa.',
      `${a * 2} is smaller than ${rhs}, so ${a * 2} < ${rhs}.`, `${a * 2} < ${rhs}.`,
      ['flipped', 'Check which side is larger.', 'Angalia upande mkubwa.'],
      ['equal', 'The numbers are not equal.', 'Haziko sawa.'], d),

    order(`${p}-pr1`, 'puzzle-ruins', tier, A_S, '2.2 Linear Equations', '2.2b', 'Solve Equation Steps', 'Hatua za Mlinganyo',
      `Order the steps to solve ${a}x + ${b} = ${rhs}:`,
      `Panga hatua za kutatua ${a}x + ${b} = ${rhs}:`,
      [`Write the equation ${a}x + ${b} = ${rhs}`, `Subtract ${b} from both sides to get ${a}x = ${rhs - b}`, `Divide both sides by ${a}`, `State the solution x = ${x}`],
      [`Andika mlinganyo ${a}x + ${b} = ${rhs}`, `Toa ${b} pande zote mbili kupata ${a}x = ${rhs - b}`, `Gawanya pande zote mbili kwa ${a}`, `Andika jibu x = ${x}`],
      'Undo addition first, then multiplication.', 'Anza kwa kutoa, kisha kugawanya.',
      'Working in reverse order isolates the unknown x cleanly.', 'Hii hutenganisha herufi x kwa usahihi.', d + 1),
    match(`${p}-pr2`, 'puzzle-ruins', tier, A_S, '2.3 Linear Inequalities', '2.3c', 'Number Line Endpoints', 'Oanisha Alama za Mstari',
      'Match each inequality symbol to its meaning and number-line dot:',
      'Oanisha kila alama na maana yake:',
      [
        { left: '<', leftSw: '<', right: 'Less than (open circle)', rightSw: 'Chini ya (duara wazi)' },
        { left: '≥', leftSw: '≥', right: 'At least (solid circle)', rightSw: 'Angalau (duara lililojaa)' },
        { left: '=', leftSw: '=', right: 'Exactly equal', rightSw: 'Sawa kabisa' },
      ],
      'Strict signs (<, >) use open circles.', 'Alama < na > hutumia duara wazi.',
      'Open circles exclude the boundary; solid circles include it.', 'Duara lililojaa hujumuisha mpaka.', d + 1),
    shortP(`${p}-pr3`, 'puzzle-ruins', tier, A_S, '2.2 Linear Equations', '2.2b', 'Solve for x', 'Tafuta x',
      `Solve for x: ${a}x + ${b} = ${rhs}. (Type the number only)`,
      `Tatua x: ${a}x + ${b} = ${rhs}. (Namba pekee)`,
      [String(x)],
      `Subtract ${b}, then divide by ${a}.`, `Toa ${b}, kisha gawanya kwa ${a}.`,
      `${a}x = ${rhs - b} ⇒ x = ${x}.`, `${a}x = ${rhs - b} ⇒ x = ${x}.`, d + 1),

    mcq(`${p}-gb1`, 'guardian-bridge', tier, A_S, '2.2 Linear Equations', '2.2c', 'Shopping Equation', 'Mlinganyo wa Dukani',
      `Fatuma buys ${a} identical bags plus a KSh ${b * 10} cap for KSh ${a * 100 + b * 10}. Find one bag's cost.`,
      `Fatuma ananunua mabegi ${a} sawa na kofia ya KSh ${b * 10} kwa jumla ya KSh ${a * 100 + b * 10}. Begi moja ni KSh ngapi?`,
      ['KSh 100', `KSh ${100 + b * 10}`, `KSh ${a * 100}`],
      ['KSh 100', `KSh ${100 + b * 10}`, `KSh ${a * 100}`],
      `Subtract KSh ${b * 10} first, then divide by ${a}.`, `Toa KSh ${b * 10} kwanza, kisha gawanya kwa ${a}.`,
      `(${a * 100 + b * 10} − ${b * 10}) ÷ ${a} = KSh 100.`, `Jibu ni KSh 100.`,
      ['no-sub', 'Subtract the cap cost first.', 'Toa bei ya kofia kwanza.'],
      ['no-div', `Divide by ${a} bags.`, `Gawanya kwa mabegi ${a}.`], d + 1),
    mcq(`${p}-gb2`, 'guardian-bridge', tier, A_S, '2.3 Linear Inequalities', '2.3d', 'Compound Inequality', 'Kauli Mchanganyiko',
      'Combine into one compound inequality: x > 3 and x < 9.',
      'Unganisha kuwa kauli moja: x > 3 na x < 9.',
      ['3 < x < 9', '9 < x < 3', '3 > x > 9'],
      ['3 < x < 9', '9 < x < 3', '3 > x > 9'],
      'Put the smaller number on the left.', 'Weka namba ndogo kushoto.',
      '3 < x < 9 places x between 3 and 9.', '3 < x < 9.',
      ['reversed', 'Smaller bound belongs on the left.', 'Mpaka mdogo uwe kushoto.'],
      ['wrong-sign', 'Use < signs between bounds.', 'Tumia alama <.'], d + 1),
    shortP(`${p}-gb3`, 'guardian-bridge', tier, A_S, '2.1 Algebraic Expressions', '2.1c', 'Substitute Value', 'Weka Thamani',
      `If x = ${x}, what is the value of ${a}x + ${b}? (Number only)`,
      `Ikiwa x = ${x}, thamani ya ${a}x + ${b} ni ipi?`,
      [String(rhs)],
      `Replace x with ${x} and multiply first.`, `Badili x kuwa ${x} kisha uzidishe kwanza.`,
      `${a}(${x}) + ${b} = ${rhs}.`, `${a}(${x}) + ${b} = ${rhs}.`, d + 1),

    mcq(`${p}-fc1`, 'final-crate', tier, A_S, '2.1 Algebraic Expressions', '2.1b', 'Translate Statement', 'Tafsiri Kauli',
      `Which expression means “${b} less than ${a} times p”?`,
      `Msemo upi unamaanisha “${b} pungufu ya mara ${a} ya p”?`,
      [`${a}p − ${b}`, `${b} − ${a}p`, `${a}p + ${b}`],
      [`${a}p − ${b}`, `${b} − ${a}p`, `${a}p + ${b}`],
      '“b less than A” means A − b.', '“b pungufu ya A” ni A − b.',
      `${a} times p is ${a}p; subtracting ${b} gives ${a}p − ${b}.`, `${a}p − ${b}.`,
      ['reversed', 'Start with ' + a + 'p, then subtract ' + b + '.', `Anza na ${a}p.`],
      ['added', '“Less than” subtracts.', '“Pungufu ya” hutoa.'], d + 1),
    match(`${p}-fc2`, 'final-crate', tier, A_S, '2.2 Linear Equations', '2.2a', 'Match Equations', 'Oanisha Milinganyo',
      'Match each simple equation to its correct value of x:',
      'Oanisha kila mlinganyo na thamani yake ya x:',
      [
        { left: 'x + 4 = 10', leftSw: 'x + 4 = 10', right: 'x = 6', rightSw: 'x = 6' },
        { left: '3x = 15', leftSw: '3x = 15', right: 'x = 5', rightSw: 'x = 5' },
        { left: 'x − 2 = 7', leftSw: 'x − 2 = 7', right: 'x = 9', rightSw: 'x = 9' },
      ],
      'Use inverse operations to solve each.', 'Tumia kinyume cha tendo.',
      'Checking your answer by substituting back confirms each match.', 'Thibitisha kwa kurudisha x.', d + 1),
    order(`${p}-fc3`, 'final-crate', tier, A_S, '2.3 Linear Inequalities', '2.3e', 'Order Solutions', 'Panga Majibu',
      'Order these whole-number solutions of 2 < x < 7 from SMALLEST to LARGEST:',
      'Panga namba hizi za 2 < x < 7 kutoka NDOGO hadi KUBWA:',
      ['3', '4', '5', '6'], ['3', '4', '5', '6'],
      'Exclude 2 and 7 because of strict < signs.', 'Usijumlishe 2 na 7.',
      'The integers strictly between 2 and 7 are 3, 4, 5, and 6.', 'Namba ni 3, 4, 5, na 6.', d + 1),
    mcq(`${p}-fc4`, 'final-crate', tier, A_S, '2.3 Linear Inequalities', '2.3b', 'Inequality from Words', 'Kauli ya Maneno',
      'A matatu carries at most 14 passengers (n). Which inequality is right?',
      'Matatu inabeba wasiozidi abiria 14 (n). Alama ipi ni sahihi?',
      ['n ≤ 14', 'n < 14', 'n ≥ 14'], ['n ≤ 14', 'n < 14', 'n ≥ 14'],
      '“At most” includes 14 itself.', '“Wasiozidi” hujumuisha 14.',
      'At most 14 means 14 or fewer: n ≤ 14.', 'n ≤ 14.',
      ['strict', '14 itself is allowed, so use ≤.', '14 imejumuishwa.'],
      ['at-least', '≥ means at least 14.', '≥ ni angalau 14.'], d + 1),
    shortP(`${p}-fc5`, 'final-crate', tier, A_S, '2.2 Linear Equations', '2.2b', 'Check Equation', 'Thibitisha Mlinganyo',
      'If 2x − 3 = 11, what is x? (Number only)',
      'Ikiwa 2x − 3 = 11, x ni ngapi?',
      ['7'],
      'Add 3 to both sides, then divide by 2.', 'Ongeza 3, kisha gawanya kwa 2.',
      '2x = 14 ⇒ x = 7.', '2x = 14 ⇒ x = 7.', d + 1),
  ];
}

function padToMinimumWithUnique(
  authored: QuestActivityItem[],
  generated: QuestActivityItem[],
  minCrateCount = 15
): QuestActivityItem[] {
  const out = [...authored];
  const usedPrompts = new Set(out.map(q => q.prompt.trim().toLowerCase()));
  let crateCount = out.filter(q => q.checkpointId === 'final-crate').length;
  for (const cand of generated) {
    if (crateCount >= minCrateCount) break;
    const key = cand.prompt.trim().toLowerCase();
    if (usedPrompts.has(key)) continue;
    usedPrompts.add(key);
    out.push({ ...cand, checkpointId: 'final-crate' });
    crateCount += 1;
  }
  return out;
}

export const SHAPE_SHORE_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: padToMinimumWithUnique(
    [...buildShapeShore('gentle'), ...SHAPE_SHORE_EXTRA_GATE_ITEMS.gentle],
    GENERATED_SHAPE_SHORE_TIER_POOLS.gentle,
    15
  ),
  standard: padToMinimumWithUnique(
    [...buildShapeShore('standard'), ...SHAPE_SHORE_EXTRA_GATE_ITEMS.standard],
    GENERATED_SHAPE_SHORE_TIER_POOLS.standard,
    15
  ),
  challenge: padToMinimumWithUnique(
    [...buildShapeShore('challenge'), ...SHAPE_SHORE_EXTRA_GATE_ITEMS.challenge],
    GENERATED_SHAPE_SHORE_TIER_POOLS.challenge,
    15
  ),
};

export const DATA_DUNES_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: padToMinimumWithUnique(
    [...buildDataDunes('gentle'), ...DATA_DUNES_EXTRA_GATE_ITEMS.gentle],
    GENERATED_DATA_DUNES_TIER_POOLS.gentle,
    15
  ),
  standard: padToMinimumWithUnique(
    [...buildDataDunes('standard'), ...DATA_DUNES_EXTRA_GATE_ITEMS.standard],
    GENERATED_DATA_DUNES_TIER_POOLS.standard,
    15
  ),
  challenge: padToMinimumWithUnique(
    [...buildDataDunes('challenge'), ...DATA_DUNES_EXTRA_GATE_ITEMS.challenge],
    GENERATED_DATA_DUNES_TIER_POOLS.challenge,
    15
  ),
};

export const RATIO_REEF_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: padToMinimumWithUnique(
    [...buildRatioReef('gentle'), ...RATIO_REEF_EXTRA_GATE_ITEMS.gentle],
    GENERATED_RATIO_REEF_TIER_POOLS.gentle,
    15
  ),
  standard: padToMinimumWithUnique(
    [...buildRatioReef('standard'), ...RATIO_REEF_EXTRA_GATE_ITEMS.standard],
    GENERATED_RATIO_REEF_TIER_POOLS.standard,
    15
  ),
  challenge: padToMinimumWithUnique(
    [...buildRatioReef('challenge'), ...RATIO_REEF_EXTRA_GATE_ITEMS.challenge],
    GENERATED_RATIO_REEF_TIER_POOLS.challenge,
    15
  ),
};

export const ALGEBRA_ATOLL_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: padToMinimumWithUnique(
    [...buildAlgebraAtoll('gentle'), ...ALGEBRA_ATOLL_EXTRA_GATE_ITEMS.gentle],
    GENERATED_ALGEBRA_ATOLL_TIER_POOLS.gentle,
    15
  ),
  standard: padToMinimumWithUnique(
    [...buildAlgebraAtoll('standard'), ...ALGEBRA_ATOLL_EXTRA_GATE_ITEMS.standard],
    GENERATED_ALGEBRA_ATOLL_TIER_POOLS.standard,
    15
  ),
  challenge: padToMinimumWithUnique(
    [...buildAlgebraAtoll('challenge'), ...ALGEBRA_ATOLL_EXTRA_GATE_ITEMS.challenge],
    GENERATED_ALGEBRA_ATOLL_TIER_POOLS.challenge,
    15
  ),
};
