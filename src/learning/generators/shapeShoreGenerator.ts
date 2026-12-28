import type { QuestActivityItem } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import { normalizeQuestionSignature } from './numberDockGenerator';
import {
  CHECKPOINTS,
  TOWNS,
  makeActivity,
  makeUniqueMcq,
  seededRand,
} from './shared';

/**
 * Shape Shore (Grade 7 Mathematics — KICD 2021 DRAFT)
 * Strand 4.0: Geometry
 *   - 4.1 Angles (4.1a–4.1g: straight line, at a point, transversal,
 *     parallelogram, polygons up to hexagon)
 *   - 4.2 Geometrical Constructions (4.2a–4.2e: measuring, bisecting,
 *     special angles 90°/45°/60°/30°/120°/105°/7.5° multiples, triangles, circles)
 */
const STRAND = '4.0 Geometry';
const SUB_ANGLES = '4.1 Angles';
const SUB_CONST = '4.2 Geometrical Constructions';

type OutcomeTag =
  | '4.1a' | '4.1b' | '4.1c' | '4.1d' | '4.1e' | '4.1f' | '4.1g'
  | '4.2a' | '4.2b' | '4.2c' | '4.2d' | '4.2e';

const OUTCOME_TEXT: Record<OutcomeTag, string> = {
  '4.1a': 'Relate different types of angles on a straight line in real life situations',
  '4.1b': 'Solve angles at a point in learning situations',
  '4.1c': 'Relate angles on a transversal in different situations',
  '4.1d': 'Solve angles in a parallelogram in different situations',
  '4.1e': 'Identify angle properties of polygons up to hexagon in different situations',
  '4.1f': 'Relate interior angles, exterior angles and number of sides of a polygon up to hexagon',
  '4.1g': 'Solve angles and sides of polygons up to hexagon in learning situations',
  '4.2a': 'Measure different angles in learning situations',
  '4.2b': 'Bisect angles using a ruler and a pair of compasses only',
  '4.2c': 'Construct 90°, 45°, 60°, 30° and other multiples of 7.5° with ruler and compasses',
  '4.2d': 'Construct different triangles using a ruler and a pair of compasses only',
  '4.2e': 'Construct circles using a ruler and a pair of compasses only',
};

const OUTCOMES: OutcomeTag[] = [
  '4.1a', '4.1b', '4.1c', '4.1d', '4.1e', '4.1f', '4.1g',
  '4.2a', '4.2b', '4.2c', '4.2d', '4.2e',
];

const POLYGONS = [
  { name: 'triangle', sw: 'pembetatu', sides: 3, sum: 180 },
  { name: 'quadrilateral', sw: 'pembenne', sides: 4, sum: 360 },
  { name: 'pentagon', sw: 'pembetano', sides: 5, sum: 540 },
  { name: 'hexagon', sw: 'pembesita', sides: 6, sum: 720 },
];

function buildTierItems(tier: AdaptiveTier, targetPerOutcome = 9): QuestActivityItem[] {
  const seed = tier === 'gentle' ? 7111 : tier === 'standard' ? 8227 : 9337;
  const rand = seededRand(seed);
  const diff = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const prefix = tier === 'gentle' ? 'ss-g' : tier === 'standard' ? 'ss-s' : 'ss-c';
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
      const town = TOWNS[(count + seq) % TOWNS.length];
      const id = `${prefix}-${seq}`;
      const subStrand = outcome.startsWith('4.1') ? SUB_ANGLES : SUB_CONST;
      let candidate: QuestActivityItem | null = null;

      if (outcome === '4.1a') {
        const a = (tier === 'gentle' ? 30 : 25) + count * 9 + Math.floor(rand() * 10);
        const ans = 180 - a;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Angles on a Straight Line', topicSw: 'Pembe Kwenye Mstari Mnyoofu',
          prompt: `Two adjacent angles on a straight road line in ${town} measure ${a}° and x°. Find x.`,
          promptSw: `Pembe mbili zilizo karibu kwenye mstari mnyoofu mjini ${town} ni ${a}° na x°. Tafuta x.`,
          hint: 'Angles on a straight line add up to 180°.',
          hintSw: 'Pembe kwenye mstari mnyoofu hujumlishwa kuwa 180°.',
          explanation: `x = 180° − ${a}° = ${ans}°.`,
          explanationSw: `x = 180° − ${a}° = ${ans}°.`,
          mcq: makeUniqueMcq(`${ans}°`, `${ans}°`, [
            { en: `${90 - Math.min(80, a)}°`, sw: `${90 - Math.min(80, a)}°`, id: 'used-90-for-straight-line', whyEn: 'A straight line is 180°, not 90°.', whySw: 'Mstari mnyoofu ni 180°, si 90°.' },
            { en: `${360 - a}°`, sw: `${360 - a}°`, id: 'used-360-for-straight-line', whyEn: '360° is a full turn at a point, not a straight line.', whySw: '360° ni mzunguko kamili, si mstari mnyoofu.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '4.1b') {
        const a = 60 + count * 7;
        const b = 85 + (count % 5) * 8;
        const ans = 360 - a - b;
        if (ans <= 20) continue;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Angles at a Point', topicSw: 'Pembe Kwenye Nukta',
          prompt: `Three angles meet at a point: ${a}°, ${b}°, and y°. What is y?`,
          promptSw: `Pembe tatu zinakutana kwenye nukta moja: ${a}°, ${b}°, na y°. Tafuta y.`,
          hint: 'Angles around a point add up to 360°.',
          hintSw: 'Pembe zinazozunguka nukta moja hujumlishwa kuwa 360°.',
          explanation: `y = 360° − (${a}° + ${b}°) = ${ans}°.`,
          explanationSw: `y = 360° − (${a}° + ${b}°) = ${ans}°.`,
          mcq: makeUniqueMcq(`${ans}°`, `${ans}°`, [
            { en: `${Math.abs(180 - a - b) + 10}°`, sw: `${Math.abs(180 - a - b) + 10}°`, id: 'used-180-for-point', whyEn: 'Angles at a point sum to 360°, not 180°.', whySw: 'Pembe kwenye nukta ni 360°, si 180°.' },
            { en: `${ans + 20}°`, sw: `${ans + 20}°`, id: 'angle-sum-error', whyEn: 'Double-check your subtraction from 360°.', whySw: 'Angalia tena kutoa kutoka 360°.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '4.1c') {
        const angle = 48 + guard * 3 + (tier === 'challenge' ? 11 : 0);
        if (angle >= 165) continue;
        const askCoInt = guard % 2 === 1;
        const ans = askCoInt ? 180 - angle : angle;
        const wrong = askCoInt ? angle : 180 - angle;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Angles on a Transversal', topicSw: 'Pembe za Mstari Mkata',
          prompt: askCoInt
            ? `A transversal crosses two parallel lines. One interior angle is ${angle}°. What is its co-interior (allied) angle?`
            : `A transversal crosses two parallel lines. One angle is ${angle}°. What is its corresponding angle?`,
          promptSw: askCoInt
            ? `Mstari mkata unakata mistari miwili sambamba. Pembe moja ya ndani ni ${angle}°. Pembe pacha ya ndani ni ipi?`
            : `Mstari mkata unakata mistari miwili sambamba. Pembe moja ni ${angle}°. Pembe sambamba (corresponding) ni ipi?`,
          hint: askCoInt
            ? 'Co-interior angles between parallel lines add up to 180°.'
            : 'Corresponding angles on parallel lines are equal.',
          hintSw: askCoInt
            ? 'Pembe pacha za ndani hujumlishwa kuwa 180°.'
            : 'Pembe sambamba kwenye mistari sambamba ziko sawa.',
          explanation: askCoInt
            ? `180° − ${angle}° = ${ans}°.`
            : `Corresponding angles are equal, so it is ${ans}°.`,
          explanationSw: askCoInt
            ? `180° − ${angle}° = ${ans}°.`
            : `Pembe sambamba ziko sawa, hivyo ni ${ans}°.`,
          mcq: makeUniqueMcq(`${ans}°`, `${ans}°`, [
            { en: `${wrong}°`, sw: `${wrong}°`, id: 'confused-transversal-rule', whyEn: askCoInt ? 'Co-interior angles are supplementary (180°), not equal.' : 'Corresponding angles are equal, not supplementary.', whySw: 'Angalia kanuni sahihi ya pembe za mistari sambamba.' },
            { en: `${Math.max(10, 90 - angle + 25)}°`, sw: `${Math.max(10, 90 - angle + 25)}°`, id: 'used-90-for-parallel', whyEn: 'Use 180° or equality, not 90°.', whySw: 'Tumia 180° au usawa, si 90°.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '4.1d') {
        const a = 50 + count * 6;
        const askAdj = count % 2 === 0;
        const ans = askAdj ? 180 - a : a;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Angles in a Parallelogram', topicSw: 'Pembe za Msambamba',
          prompt: askAdj
            ? `One angle of a parallelogram is ${a}°. What is its adjacent (next) angle?`
            : `One angle of a parallelogram is ${a}°. What is the angle directly opposite it?`,
          promptSw: askAdj
            ? `Pembe moja ya msambamba ni ${a}°. Pembe iliyo kando yake ni ipi?`
            : `Pembe moja ya msambamba ni ${a}°. Pembe iliyo mkabala nayo ni ipi?`,
          hint: askAdj ? 'Adjacent angles in a parallelogram sum to 180°.' : 'Opposite angles in a parallelogram are equal.',
          hintSw: askAdj ? 'Pembe zilizo kando kwenye msambamba hujumlishwa kuwa 180°.' : 'Pembe za mkabala kwenye msambamba ziko sawa.',
          explanation: askAdj ? `180° − ${a}° = ${ans}°.` : `Opposite angles are equal: ${ans}°.`,
          explanationSw: askAdj ? `180° − ${a}° = ${ans}°.` : `Pembe za mkabala ziko sawa: ${ans}°.`,
          mcq: makeUniqueMcq(`${ans}°`, `${ans}°`, [
            { en: `${askAdj ? a : 180 - a}°`, sw: `${askAdj ? a : 180 - a}°`, id: 'confused-parallelogram-angles', whyEn: askAdj ? 'Adjacent angles add to 180°.' : 'Opposite angles are equal.', whySw: 'Tofautisha pembe za kando (180°) na za mkabala (sawa).' },
            { en: `${360 - a}°`, sw: `${360 - a}°`, id: 'used-360-for-adjacent', whyEn: 'Do not subtract a single angle from 360°.', whySw: 'Usitoe pembe moja kutoka 360°.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '4.1e') {
        const poly = POLYGONS[guard % POLYGONS.length];
        const variant = Math.floor(guard / POLYGONS.length);
        const promptEn = variant % 2 === 0
          ? `What is the sum of interior angles of a ${poly.name} (${poly.sides} sides) at ${town}?`
          : `A tile in ${town} is shaped like a ${poly.name}. All its interior angles add up to how many degrees?`;
        const promptSw = variant % 2 === 0
          ? `Jumla ya pembe za ndani za ${poly.sw} (pande ${poly.sides}) mjini ${town} ni nyuzi ngapi?`
          : `Kigae mjini ${town} kina umbo la ${poly.sw}. Jumla ya pembe zake za ndani ni ngapi?`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Polygon Angle Sums', topicSw: 'Jumla ya Pembe za Poligoni',
          prompt: promptEn, promptSw,
          hint: 'Use (n − 2) × 180° where n is the number of sides.',
          hintSw: 'Tumia (n − 2) × 180° ambapo n ni idadi ya pande.',
          explanation: `(${poly.sides} − 2) × 180° = ${poly.sum}°.`,
          explanationSw: `(${poly.sides} − 2) × 180° = ${poly.sum}°.`,
          mcq: makeUniqueMcq(`${poly.sum}°`, `${poly.sum}°`, [
            { en: `${poly.sides * 180}°`, sw: `${poly.sides * 180}°`, id: 'forgot-minus-2-polygon', whyEn: 'Remember to subtract 2 from the number of sides before multiplying by 180°.', whySw: 'Kumbuka kutoa 2 kutoka idadi ya pande kwanza.' },
            { en: `${poly.sum + 90}°`, sw: `${poly.sum + 90}°`, id: 'polygon-right-angle-error', whyEn: 'Each extra side adds 180°, not 90°.', whySw: 'Kila upande wa ziada huongeza 180°, si 90°.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '4.1f') {
        const poly = POLYGONS[guard % POLYGONS.length];
        const ext = 360 / poly.sides;
        const intA = 180 - ext;
        const askSides = guard % 2 === 0;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Interior & Exterior Angles', topicSw: 'Pembe za Ndani na Nje',
          prompt: askSides
            ? `A regular polygon tile in ${town} has each exterior angle equal to ${ext}°. How many sides does it have? (Interior angle ${intA}°)`
            : `Each exterior angle of a regular ${poly.name} garden border in ${town} is ${ext}°. What is each interior angle?`,
          promptSw: askSides
            ? `Kigae cha poligoni kawaida mjini ${town} kina kila pembe ya nje ${ext}°. Ina pande ngapi? (Pembe ya ndani ${intA}°)`
            : `Kila pembe ya nje ya ${poly.sw} kawaida mjini ${town} ni ${ext}°. Pembe moja ya ndani ni ipi?`,
          hint: askSides ? 'Divide 360° by the exterior angle.' : 'Interior + exterior angle = 180°.',
          hintSw: askSides ? 'Gawanya 360° kwa pembe ya nje.' : 'Pembe ya ndani + ya nje = 180°.',
          explanation: askSides ? `360° ÷ ${ext}° = ${poly.sides} sides.` : `180° − ${ext}° = ${intA}°.`,
          explanationSw: askSides ? `360° ÷ ${ext}° = pande ${poly.sides}.` : `180° − ${ext}° = ${intA}°.`,
          mcq: makeUniqueMcq(
            askSides ? `${poly.sides} sides` : `${intA}°`,
            askSides ? `Pande ${poly.sides}` : `${intA}°`,
            askSides
              ? [
                  { en: `${poly.sides + 1} sides`, sw: `Pande ${poly.sides + 1}`, id: 'polygon-sides-error', whyEn: 'Divide 360° accurately by the exterior angle.', whySw: 'Gawanya 360° kwa usahihi.' },
                  { en: `${Math.max(3, poly.sides - 1)} sides`, sw: `Pande ${Math.max(3, poly.sides - 1)}`, id: 'polygon-sides-low', whyEn: 'Check n × exterior angle = 360°.', whySw: 'Hakikisha n × pembe ya nje = 360°.' },
                ]
              : [
                  { en: `${ext}°`, sw: `${ext}°`, id: 'confused-int-ext', whyEn: 'Interior and exterior angles at a vertex add to 180°.', whySw: 'Pembe ya ndani na ya nje hujumlishwa kuwa 180°.' },
                  { en: `${360 - ext}°`, sw: `${360 - ext}°`, id: 'used-360-int-ext', whyEn: 'Use 180°, not 360°, for an adjacent interior/exterior pair.', whySw: 'Tumia 180°, si 360°.' },
                ]
          ),
          difficulty: diff,
        });
      } else if (outcome === '4.1g') {
        const a = 45 + count * 4;
        const b = 55 + (count % 4) * 5;
        const ans = 180 - a - b;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Solving Polygon Angles', topicSw: 'Kutafuta Pembe za Poligoni',
          prompt: `A triangle has interior angles ${a}°, ${b}°, and z°. Find z.`,
          promptSw: `Pembetatu ina pembe za ndani ${a}°, ${b}°, na z°. Tafuta z.`,
          hint: 'The three interior angles of a triangle add up to 180°.',
          hintSw: 'Pembe tatu za ndani za pembetatu hujumlishwa kuwa 180°.',
          explanation: `z = 180° − (${a}° + ${b}°) = ${ans}°.`,
          explanationSw: `z = 180° − (${a}° + ${b}°) = ${ans}°.`,
          mcq: makeUniqueMcq(`${ans}°`, `${ans}°`, [
            { en: `${360 - a - b}°`, sw: `${360 - a - b}°`, id: 'used-360-triangle', whyEn: 'A triangle sums to 180°, not 360°.', whySw: 'Pembetatu ina jumla ya 180°, si 360°.' },
            { en: `${ans + 10}°`, sw: `${ans + 10}°`, id: 'triangle-sum-slip', whyEn: 'Check that all three angles add to exactly 180°.', whySw: 'Hakikisha pembe zote tatu zinajumlisha 180°.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '4.2a') {
        const reading = 20 + count * 14 + (tier === 'challenge' ? 5 : 0);
        const type = reading < 90 ? 'acute' : reading === 90 ? 'right' : 'obtuse';
        const typeSw = reading < 90 ? 'kali (acute)' : reading === 90 ? 'mraba (right)' : 'butu (obtuse)';
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Measuring Angles', topicSw: 'Kupima Pembe',
          prompt: `A protractor measures an angle at ${reading}°. How is this angle classified?`,
          promptSw: `Protrakta inapima pembe kuwa ${reading}°. Pembe hii inaitwaje?`,
          hint: 'Acute < 90°, right = 90°, obtuse is between 90° and 180°.',
          hintSw: 'Kali < 90°, mraba = 90°, butu ni kati ya 90° na 180°.',
          explanation: `${reading}° is classified as an ${type} angle.`,
          explanationSw: `${reading}° ni pembe ${typeSw}.`,
          mcq: makeUniqueMcq(
            `${type} angle`,
            `Pembe ${typeSw}`,
            [
              { en: type === 'acute' ? 'obtuse angle' : 'acute angle', sw: type === 'acute' ? 'Pembe butu (obtuse)' : 'Pembe kali (acute)', id: 'angle-type-confusion', whyEn: 'Compare the angle carefully with 90°.', whySw: 'Linganisha pembe hiyo na 90°.' },
              { en: 'reflex angle', sw: 'Pembe ya mkunjuko (reflex)', id: 'reflex-confusion', whyEn: 'A reflex angle is greater than 180°.', whySw: 'Pembe ya mkunjuko ni kubwa kuliko 180°.' },
            ]
          ),
          difficulty: diff,
        });
      } else if (outcome === '4.2b') {
        const orig = 40 + count * 12;
        const half = orig / 2;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Bisecting Angles', topicSw: 'Kugawanya Pembe Nusu',
          prompt: `You bisect an angle of ${orig}° using a ruler and compasses. What is the size of each resulting angle?`,
          promptSw: `Unagawanya pembe ya ${orig}° nusu kwa rula na bikari. Kila pembe mpya itakuwa nyuzi ngapi?`,
          hint: 'Bisecting cuts an angle into two equal halves.',
          hintSw: 'Kugawanya nusu kunagawa pembe katika sehemu mbili sawa.',
          explanation: `${orig}° ÷ 2 = ${half}° each.`,
          explanationSw: `${orig}° ÷ 2 = ${half}°.`,
          mcq: makeUniqueMcq(`${half}°`, `${half}°`, [
            { en: `${orig}°`, sw: `${orig}°`, id: 'did-not-halve', whyEn: 'Bisecting divides the angle by 2.', whySw: 'Kugawanya nusu hugawanya pembe kwa 2.' },
            { en: `${orig * 2}°`, sw: `${orig * 2}°`, id: 'doubled-angle', whyEn: 'Bisecting makes smaller equal halves, not double.', whySw: 'Kugawanya nusu hupunguza pembe, haiongezi mara mbili.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '4.2c') {
        const specials = [30, 45, 60, 75, 90, 105, 120, 135, 150];
        const ang = specials[count % specials.length];
        const bad1 = ang + 1;
        const bad2 = ang + 2;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Constructible Angles', topicSw: 'Pembe za Kujengwa',
          prompt: `Which of ${ang}°, ${bad1}°, and ${bad2}° can be constructed using only a ruler and a pair of compasses?`,
          promptSw: `Ni ipi kati ya ${ang}°, ${bad1}°, na ${bad2}° inaweza kujengwa kwa rula na bikari pekee?`,
          hint: 'Grade 7 compass constructions produce multiples of 7.5° (like 30°, 45°, 60°, 90°, 105°, 120°).',
          hintSw: 'Ujenzi wa bikari hutoa vizidisho vya 7.5° kama 30°, 45°, 60°, 90°, 105°, 120°.',
          explanation: `${ang}° is a multiple of 7.5° (${ang / 7.5} × 7.5°), so it can be constructed with ruler and compasses.`,
          explanationSw: `${ang}° ni kizidisho cha 7.5°, hivyo inaweza kujengwa.`,
          mcq: makeUniqueMcq(`${ang}°`, `${ang}°`, [
            { en: `${bad1}°`, sw: `${bad1}°`, id: 'non-multiple-7-5', whyEn: `${bad1}° is not a multiple of 7.5°.`, whySw: `${bad1}° si kizidisho cha 7.5°.` },
            { en: `${bad2}°`, sw: `${bad2}°`, id: 'non-multiple-7-5-b', whyEn: `${bad2}° cannot be built by bisecting standard 60°/90° angles.`, whySw: `${bad2}° haiwezi kujengwa kwa kugawanya pembe za kawaida.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '4.2d') {
        const s1 = 4 + (guard % 9);
        const s2 = 5 + ((guard * 2 + 1) % 9);
        const valid = s1 + s2 - 1;
        const tooLong = s1 + s2 + 2;
        const exactSum = s1 + s2;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Constructing Triangles', topicSw: 'Kujenga Pembetatu',
          prompt: `Two sides of a triangle are ${s1} cm and ${s2} cm. Which third side length lets you construct a valid triangle?`,
          promptSw: `Pande mbili za pembetatu ni ${s1} cm na ${s2} cm. Ni urefu upi wa upande wa tatu unaoruhusu kujenga pembetatu?`,
          hint: 'The sum of any two sides must be strictly greater than the third side.',
          hintSw: 'Jumla ya pande mbili lazima iwe kubwa kuliko upande wa tatu.',
          explanation: `Since ${s1} + ${s2} = ${s1 + s2}, the third side must be shorter than ${s1 + s2} cm; ${valid} cm works.`,
          explanationSw: `Kwa kuwa ${s1} + ${s2} = ${s1 + s2}, upande wa tatu lazima uwe mfupi kuliko ${s1 + s2} cm; ${valid} cm inafaa.`,
          mcq: makeUniqueMcq(`${valid} cm`, `${valid} cm`, [
            { en: `${tooLong} cm`, sw: `${tooLong} cm`, id: 'triangle-inequality-violated', whyEn: 'The two shorter arcs will never intersect.', whySw: 'Tao mbili fupi hazitakutana.' },
            { en: `${exactSum} cm`, sw: `${exactSum} cm`, id: 'degenerate-triangle', whyEn: 'Equal sum flattens into a straight line, not a triangle.', whySw: 'Jumla sawa hutoa mstari mnyoofu, si pembetatu.' },
          ]),
          difficulty: diff,
        });
      } else {
        // 4.2e Constructing circles
        const r = 3 + count + (tier === 'challenge' ? 5 : 0);
        const askDiam = count % 2 === 0;
        const d = r * 2;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Constructing Circles', topicSw: 'Kujenga Miduara',
          prompt: askDiam
            ? `You open a pair of compasses to ${r} cm to draw a circle. What is its diameter?`
            : `To construct a circle of diameter ${d} cm, what radius should you set on your compasses?`,
          promptSw: askDiam
            ? `Unafungua bikari kwa ${r} cm kuchora duara. Kipenyo (diameter) chake ni kipi?`
            : `Ili kujenga duara la kipenyo ${d} cm, weka nusu kipenyo (radius) gani kwenye bikari?`,
          hint: 'Diameter = 2 × radius.',
          hintSw: 'Kipenyo = 2 × nusu kipenyo.',
          explanation: askDiam ? `2 × ${r} = ${d} cm.` : `${d} ÷ 2 = ${r} cm.`,
          explanationSw: askDiam ? `2 × ${r} = ${d} cm.` : `${d} ÷ 2 = ${r} cm.`,
          mcq: makeUniqueMcq(
            `${askDiam ? d : r} cm`,
            `${askDiam ? d : r} cm`,
            [
              { en: `${askDiam ? r : d} cm`, sw: `${askDiam ? r : d} cm`, id: 'confused-radius-diameter', whyEn: 'Remember: diameter is twice the radius.', whySw: 'Kipenyo ni mara mbili ya nusu kipenyo.' },
              { en: `${(askDiam ? d : r) + 3} cm`, sw: `${(askDiam ? d : r) + 3} cm`, id: 'circle-measure-error', whyEn: 'Check the relation d = 2r.', whySw: 'Angalia uhusiano d = 2r.' },
            ]
          ),
          difficulty: diff,
        });
      }

      if (candidate && pushUnique(candidate)) {
        seq += 1;
        count += 1;
      }
    }
  }

  return items;
}

export const GENERATED_SHAPE_SHORE_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildTierItems('gentle', 9),
  standard: buildTierItems('standard', 9),
  challenge: buildTierItems('challenge', 9),
};
