import type { CurriculumQuestion, Language, QuestCheckpointId, SubjectId } from '../types';
import type { AdaptiveTier } from './adaptive';
import { NUMBER_DOCK_TIER_POOLS } from './numberDockQuest';
import { FRACTION_FALLS_TIER_POOLS } from './fractionFallsQuest';
import {
  ALGEBRA_ATOLL_TIER_POOLS,
  DATA_DUNES_TIER_POOLS,
  RATIO_REEF_TIER_POOLS,
  SHAPE_SHORE_TIER_POOLS,
} from './mathsGateQuests';

export type QuestActivityKind = 'mcq' | 'order' | 'match' | 'short-problem';

export interface QuestMatchPair {
  left: string;
  leftSw: string;
  right: string;
  rightSw: string;
}

export interface WrongOptionFeedback {
  misconceptionId: string;
  explanation: string;
  explanationSw: string;
}

export interface QuestActivityItem {
  id: string;
  checkpointId: QuestCheckpointId;
  kind: QuestActivityKind;
  objectiveId: string;
  topic: string;
  topicSw: string;
  prompt: string;
  promptSw: string;
  hint: string;
  hintSw: string;
  explanation: string;
  explanationSw: string;
  options?: string[];
  optionsSw?: string[];
  correctAnswer?: number;
  /** Per-wrong-option misconception tag and short bilingual explanation shown as the hint when selected. */
  wrongOptionFeedback?: Record<number, WrongOptionFeedback>;
  orderSteps?: string[];
  orderStepsSw?: string[];
  matchPairs?: QuestMatchPair[];
  /** Accepted keywords/phrases (lowercase) for short-problem answers, plus optional MCQ fallback */
  acceptedAnswers?: string[];
  reviewStatus: 'authored' | 'draft-kicd-review';
  /** Approximate 1–4 level used to adapt selection and score the response. */
  difficulty?: number;
  /** Curriculum provenance tag (e.g. 'kicd-2021-draft'). */
  curriculumVersion?: 'kicd-2021-draft';
  strand?: string;
  subStrand?: string;
  learningOutcome?: string;
  tier?: AdaptiveTier;
}

export interface DiscoveryHarbourQuestPack {
  subjectId: SubjectId;
  islandId: string;
  reviewNote: string;
  hasTierPools?: boolean;
  tierPools?: Record<AdaptiveTier, QuestActivityItem[]>;
  checkpoints: Record<QuestCheckpointId, QuestActivityItem[]>;
  retryPool: QuestActivityItem[];
}

/**
 * Registry of islands that have authored tier-distinct question pools.
 * Any island not listed here logs a warning instead of pretending to adapt.
 */
export const MATHS_ISLAND_IDS = new Set<string>([
  'number-dock',
  'fraction-falls',
  'shape-shore',
  'data-dunes',
  'ratio-reef',
  'algebra-atoll',
]);

export function isMathsIsland(islandId: string): boolean {
  return MATHS_ISLAND_IDS.has(islandId);
}

/**
 * Required gate activity slot kinds for Grade 7 Mathematics islands:
 * - Trail Gate: 3 mcq
 * - Puzzle Ruins: 1 order, 1 match, 1 short-problem (in that exact order)
 * - Guardian Bridge: 2 mcq + 1 short-problem
 * - Treasure Crate: 5 mixed review (mostly mcq, at most 2 interactive)
 */
export const REQUIRED_MATHS_GATE_SLOTS: Record<
  Exclude<QuestCheckpointId, 'final-crate'>,
  QuestActivityKind[]
> = {
  'trail-gate': ['mcq', 'mcq', 'mcq'],
  'puzzle-ruins': ['order', 'match', 'short-problem'],
  'guardian-bridge': ['mcq', 'mcq', 'short-problem'],
};

export function getTierPoolsForIsland(
  subjectId: SubjectId,
  islandId: string
): Record<AdaptiveTier, QuestActivityItem[]> | undefined {
  if (subjectId !== 'maths') return undefined;
  switch (islandId) {
    case 'number-dock':
      return NUMBER_DOCK_TIER_POOLS;
    case 'fraction-falls':
      return FRACTION_FALLS_TIER_POOLS;
    case 'shape-shore':
      return SHAPE_SHORE_TIER_POOLS;
    case 'data-dunes':
      return DATA_DUNES_TIER_POOLS;
    case 'ratio-reef':
      return RATIO_REEF_TIER_POOLS;
    case 'algebra-atoll':
      return ALGEBRA_ATOLL_TIER_POOLS;
    default:
      return undefined;
  }
}

/**
 * All islands use the 4-gate Treasure Quest structure: 3 / 3 / 3 / 5
 * (Trail Gate: 3 warm-up, Puzzle Ruins: 3 interactive, Guardian Bridge: 3 application, Treasure Crate: 5 mixed review).
 */
export function getCheckpointLength(_islandId: string, checkpointId: QuestCheckpointId): number {
  return checkpointId === 'final-crate' ? 5 : 3;
}

/**
 * Validates that a restored checkpoint sequence strictly matches the gate's required role/types
 * so stale Dexie locks from older builds can never mix gate capabilities together.
 */
export function isValidCheckpointSequence(
  checkpointId: QuestCheckpointId,
  items: QuestActivityItem[]
): boolean {
  if (checkpointId === 'trail-gate') {
    return items.length === 3 && items.every(i => i.kind === 'mcq');
  }
  if (checkpointId === 'puzzle-ruins') {
    return (
      items.length === 3 &&
      items[0].kind === 'order' &&
      items[1].kind === 'match' &&
      items[2].kind === 'short-problem'
    );
  }
  if (checkpointId === 'guardian-bridge') {
    return items.length === 3;
  }
  return items.length === 5;
}

/**
 * Deterministically shuffles an activity's `options` and `optionsSw` using the
 * SAME permutation so English and Kiswahili stay aligned and `correctAnswer`
 * points to the exact right choice after shuffling.
 */
export function shuffleActivityOptions(
  item: QuestActivityItem,
  seedSalt = 0
): QuestActivityItem {
  const en = item.options;
  if (!en || en.length < 2 || typeof item.correctAnswer !== 'number') {
    return item;
  }
  const len = en.length;
  const sw = item.optionsSw && item.optionsSw.length === len ? item.optionsSw : undefined;

  let hash = Math.abs(seedSalt * 2654435761);
  for (let i = 0; i < item.id.length; i += 1) {
    hash = (hash * 31 + item.id.charCodeAt(i)) >>> 0;
  }

  // Build permutation [0..len-1] via unbiased seeded Fisher-Yates
  const perm = Array.from({ length: len }, (_, i) => i);
  for (let i = len - 1; i > 0; i -= 1) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }

  const newOptions = perm.map(origIdx => en[origIdx]);
  const newOptionsSw = sw ? perm.map(origIdx => sw[origIdx]) : item.optionsSw;
  const newCorrectAnswer = perm.indexOf(item.correctAnswer);

  let newWrongOptionFeedback: Record<number, WrongOptionFeedback> | undefined;
  if (item.wrongOptionFeedback) {
    newWrongOptionFeedback = {};
    for (let newIdx = 0; newIdx < perm.length; newIdx += 1) {
      const origIdx = perm[newIdx];
      const fb = item.wrongOptionFeedback[origIdx];
      if (fb) {
        newWrongOptionFeedback[newIdx] = fb;
      }
    }
  }

  return {
    ...item,
    options: newOptions,
    optionsSw: newOptionsSw,
    correctAnswer: newCorrectAnswer >= 0 ? newCorrectAnswer : 0,
    ...(newWrongOptionFeedback ? { wrongOptionFeedback: newWrongOptionFeedback } : {}),
  };
}

/**
 * Discovery Harbour (Integrated Science — Simple Electrical Circuits & Energy)
 * Draft content marked `draft-kicd-review` for teacher review against the KICD Grade 7–9 curriculum.
 */
export const DISCOVERY_HARBOUR_QUEST: DiscoveryHarbourQuestPack = {
  subjectId: 'science',
  islandId: 'harbour',
  reviewNote: 'Draft items tagged draft-kicd-review should be reviewed by a teacher against KICD Grade 7–9 Integrated Science strands.',
  checkpoints: {
    'trail-gate': [
      {
        id: 'dh-tg-1',
        checkpointId: 'trail-gate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-loop',
        topic: 'Closed Circuit Loop',
        topicSw: 'Mduara Uliofungwa',
        prompt: 'Which set of components makes a simple complete circuit?',
        promptSw: 'Ni vitu gani vinavyohitajika kutengeneza sakiti rahisi kamili?',
        options: [
          'A battery, wires, and a bulb connected in a closed loop',
          'A bulb and one loose wire',
          'A battery placed next to a bulb',
        ],
        optionsSw: [
          'Betri, waya, na balbu zilizounganishwa kwa mduara uliofungwa',
          'Balbu na waya moja iliyoachwa wazi',
          'Betri iliyowekwa kando ya balbu',
        ],
        correctAnswer: 0,
        hint: 'Check if electricity can travel from the battery, through the bulb, and back to the battery.',
        hintSw: 'Angalia kama umeme unaweza kutoka kwenye betri, kupitia balbu, na kurudi kwenye betri.',
        explanation: 'A complete circuit needs a source (battery), conducting wires, and a load (bulb) in a closed loop.',
        explanationSw: 'Sakiti kamili inahitaji chanzo (betri), waya za kupitisha umeme, na balbu katika mduara uliofungwa.',
        reviewStatus: 'authored',
      },
      {
        id: 'dh-tg-2',
        checkpointId: 'trail-gate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-source',
        topic: 'Energy Source',
        topicSw: 'Chanzo cha Nishati',
        prompt: 'What gives a simple flashlight circuit its electrical energy?',
        promptSw: 'Ni kitu gani kinachotoa nishati ya umeme kwenye tochi rahisi?',
        options: ['The battery (cell)', 'The glass cover', 'The plastic handle'],
        optionsSw: ['Betri (seli)', 'Kifuniko cha kioo', 'Mpini wa plastiki'],
        correctAnswer: 0,
        hint: 'Look for the part that pushes electric current around the wires.',
        hintSw: 'Tafuta sehemu inayosukuma umeme kupitia waya.',
        explanation: 'A battery stores chemical energy and converts it into electrical energy to power the circuit.',
        explanationSw: 'Betri huhifadhi nishati ya kemikali na kuibadilisha kuwa nishati ya umeme.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-tg-3',
        checkpointId: 'trail-gate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-conductor',
        topic: 'Conductors',
        topicSw: 'Vipitishi vya Umeme',
        prompt: 'Which material allows electricity to pass through it easily?',
        promptSw: 'Ni nyenzo ipi inayoruhusu umeme kupita kwa urahisi?',
        options: ['Copper wire', 'Dry rubber band', 'Wooden ruler'],
        optionsSw: ['Waya wa shaba', 'Mpira mkavu', 'Rula ya mbao'],
        correctAnswer: 0,
        hint: 'Think about what is inside electrical cables at home.',
        hintSw: 'Fikiria kile kilichomo ndani ya nyaya za umeme nyumbani.',
        explanation: 'Copper is a metal and a good conductor, so electric current flows easily through it.',
        explanationSw: 'Shaba ni metali na kipitishi kizuri cha umeme, hivyo umeme hupita kwa urahisi.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-tg-4',
        checkpointId: 'trail-gate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-switch',
        topic: 'Switches',
        topicSw: 'Swichi',
        prompt: 'What happens to a bulb when you turn the switch OFF (open it)?',
        promptSw: 'Ni nini hutokea kwa balbu ukizima swichi (kuifungua)?',
        options: [
          'The path breaks and the bulb turns off',
          'The bulb gets twice as bright',
          'The wires turn into plastic',
        ],
        optionsSw: [
          'Njia inakatika na balbu inazima',
          'Balbu inang’aa mara mbili zaidi',
          'Waya zinageuka kuwa plastiki',
        ],
        correctAnswer: 0,
        hint: 'An open switch creates a gap in the loop.',
        hintSw: 'Swichi iliyofunguliwa hutengeneza pengo kwenye mduara.',
        explanation: 'Opening a switch breaks the closed loop so electric current stops flowing.',
        explanationSw: 'Kufungua swichi hukata mduara uliofungwa na kusimamisha mtiririko wa umeme.',
        reviewStatus: 'draft-kicd-review',
      },
    ],
    'puzzle-ruins': [
      {
        id: 'dh-pr-1',
        checkpointId: 'puzzle-ruins',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-insulator',
        topic: 'Conductors & Insulators',
        topicSw: 'Vipitishi na Vihami',
        prompt: 'Why does replacing a metal wire with dry cotton string stop the lighthouse bulb from lighting?',
        promptSw: 'Kwa nini kubadilisha waya wa metali kwa uzi wa pamba kavu kunafanya balbu ya mnara izime?',
        options: [
          'Dry cotton is an insulator and blocks current flow',
          'Cotton turns electricity into sound',
          'Bulbs only glow near water',
        ],
        optionsSw: [
          'Pamba kavu ni kihami na huzuia mtiririko wa umeme',
          'Pamba hugeuza umeme kuwa sauti',
          'Balbu huwaka karibu na maji pekee',
        ],
        correctAnswer: 0,
        hint: 'Compare materials that let current flow with materials that block it.',
        hintSw: 'Linganisha nyenzo zinazopitisha umeme na zinazouzuia.',
        explanation: 'Dry cotton is an insulator, so it breaks the conducting path around the circuit.',
        explanationSw: 'Pamba kavu ni kihami, hivyo inakata njia ya umeme kwenye sakiti.',
        reviewStatus: 'authored',
      },
      {
        id: 'dh-pr-2',
        checkpointId: 'puzzle-ruins',
        kind: 'order',
        objectiveId: 'obj-sci-harbour-order',
        topic: 'Building a Safe Circuit',
        topicSw: 'Kujenga Sakiti Salama',
        prompt: 'Tap the steps in order to test a harbour lantern safely:',
        promptSw: 'Gusa hatua kwa mpangilio sahihi ili kupima taa ya bandari kwa usalama:',
        orderSteps: [
          'Check the battery is healthy',
          'Connect bare copper wire ends to the bulb',
          'Close the switch to complete the loop',
          'Observe whether the bulb lights up',
        ],
        orderStepsSw: [
          'Hakikisha betri iko salama',
          'Unganisha ncha za shaba wazi kwenye balbu',
          'Funga swichi kukamilisha mduara',
          'Angalia kama balbu imewaka',
        ],
        hint: 'Start by checking your energy source and end by observing the result.',
        hintSw: 'Anza kwa kuangalia chanzo cha nishati na umalize kwa kutazama matokeo.',
        explanation: 'Checking the source, making firm metal contacts, closing the switch, and observing lets you test a circuit safely.',
        explanationSw: 'Kukagua chanzo, kuunganisha metali vizuri, kufunga swichi na kutazama kunakusaidia kupima sakiti kwa usalama.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-pr-3',
        checkpointId: 'puzzle-ruins',
        kind: 'match',
        objectiveId: 'obj-sci-harbour-match',
        topic: 'Circuit Parts Match',
        topicSw: 'Linganisha Sehemu za Sakiti',
        prompt: 'Match each part to its job in a simple circuit:',
        promptSw: 'Linganisha kila sehemu na kazi yake kwenye sakiti rahisi:',
        matchPairs: [
          { left: 'Battery', leftSw: 'Betri', right: 'Provides energy', rightSw: 'Hutoa nishati' },
          { left: 'Copper wire', leftSw: 'Waya wa shaba', right: 'Carries current', rightSw: 'Hupitisha umeme' },
          { left: 'Switch', leftSw: 'Swichi', right: 'Opens or closes loop', rightSw: 'Hufungua au kufunga njia' },
          { left: 'Bulb', leftSw: 'Balbu', right: 'Gives light', rightSw: 'Hutoa mwanga' },
        ],
        hint: 'Match the energy source first, then the pathway, control, and light.',
        hintSw: 'Linganisha chanzo cha nishati kwanza, kisha njia, kidhibiti, na mwanga.',
        explanation: 'Every circuit part has a clear role: source (battery), path (wire), control (switch), and load (bulb).',
        explanationSw: 'Kila sehemu ina kazi yake: chanzo (betri), njia (waya), kidhibiti (swichi), na mzigo (balbu).',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-pr-4',
        checkpointId: 'puzzle-ruins',
        kind: 'short-problem',
        objectiveId: 'obj-sci-harbour-safety',
        topic: 'Insulator for Safety',
        topicSw: 'Kihami cha Usalama',
        prompt: 'Wire handles and outer covers are coated with a material that stops electricity from shocking us. What is that type of material called?',
        promptSw: 'Vifuniko vya nje vya waya vimepakwa nyenzo inayozuia umeme kutupiga shoti. Nyenzo hiyo huitwaje?',
        acceptedAnswers: ['insulator', 'insulators', 'plastic', 'rubber', 'kihami', 'vihami'],
        options: ['Insulator', 'Conductor', 'Magnet'],
        optionsSw: ['Kihami', 'Kipitishi', 'Sumaku'],
        correctAnswer: 0,
        hint: 'It is the opposite of a conductor — it starts with “I” in English (“K” in Kiswahili).',
        hintSw: 'Ni kinyume cha kipitishi.',
        explanation: 'Insulators (such as plastic or rubber) block electric current and keep people safe from shocks.',
        explanationSw: 'Vihami (kama plastiki au mpira) huzuia umeme na kutulinda dhidi ya shoti.',
        reviewStatus: 'draft-kicd-review',
      },
    ],
    'guardian-bridge': [
      {
        id: 'dh-gb-1',
        checkpointId: 'guardian-bridge',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-fault',
        topic: 'Fixing Wire Contact',
        topicSw: 'Kurekebisha Muunganisho wa Waya',
        prompt: 'A student builds a circuit with a good battery and bulb, but one clip grips plastic insulation instead of bare copper. What should they do?',
        promptSw: 'Mwanafunzi ametengeneza sakiti yenye betri na balbu nzuri, lakini klipu moja inashika plastiki badala ya shaba wazi. Afanye nini?',
        options: [
          'Clamp the metal clip directly onto bare copper wire',
          'Wrap more plastic around the clip',
          'Turn the bulb upside down without changing the wire',
        ],
        optionsSw: [
          'Bana klipu ya chuma moja kwa moja kwenye shaba wazi',
          'Funga plastiki zaidi kwenye klipu',
          'Geuza balbu juu chini bila kubadili waya',
        ],
        correctAnswer: 0,
        hint: 'Metal must touch metal for current to pass.',
        hintSw: 'Metali lazima iguse metali ili umeme upite.',
        explanation: 'Plastic blocks current; clamping onto bare copper completes the closed loop.',
        explanationSw: 'Plastiki huzuia umeme; kubana shaba wazi kunakamilisha mduara.',
        reviewStatus: 'authored',
      },
      {
        id: 'dh-gb-2',
        checkpointId: 'guardian-bridge',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-polarity',
        topic: 'Battery Orientation',
        topicSw: 'Mpangilio wa Betri',
        prompt: 'Two batteries are placed in a torch holder facing + to + (same way against each other), and the bulb stays off. How do you fix it?',
        promptSw: 'Betri mbili zimewekwa + kwa + kwenye tochi na balbu haiwaki. Urekebisheje?',
        options: [
          'Flip one battery so they connect head-to-tail (+ to -)',
          'Remove the bulb from the holder',
          'Tape both switches closed with paper',
        ],
        optionsSw: [
          'Geuza betri moja ziunganishwe + kwa -',
          'Ondoa balbu kwenye kishikilia',
          'Funga swichi zote kwa karatasi',
        ],
        correctAnswer: 0,
        hint: 'Batteries in series need opposite terminals touching.',
        hintSw: 'Betri zikiwa mfululizo zinahitaji ncha tofauti kugusana.',
        explanation: 'Connecting + to - lets the voltages add together to push current through the bulb.',
        explanationSw: 'Kuunganisha + kwa - kunafanya nguvu ya betri kuungana na kusukuma umeme.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-gb-3',
        checkpointId: 'guardian-bridge',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-safety-water',
        topic: 'Electrical Safety',
        topicSw: 'Usalama wa Umeme',
        prompt: 'Why should you NEVER touch a plugged-in socket or switch with wet hands?',
        promptSw: 'Kwa nini HUPASWI kugusa soketi au swichi ya umeme ukiwa na mikono yenye maji?',
        options: [
          'Water with minerals conducts electricity and can cause a dangerous shock',
          'Water cools the plastic and stops the house lights',
          'Wet hands make batteries charge too fast',
        ],
        optionsSw: [
          'Maji yenye madini hupitisha umeme na yanaweza kusababisha shoti hatari',
          'Maji hupoza plastiki na kuzima taa',
          'Mikono yenye maji huchaji betri haraka mno',
        ],
        correctAnswer: 0,
        hint: 'Think about whether tap water lets electricity pass through your skin.',
        hintSw: 'Fikiria kama maji ya bomba hupitisha umeme mwilini.',
        explanation: 'Tap water conducts electricity, increasing the risk of severe electric shock.',
        explanationSw: 'Maji ya bomba hupitisha umeme, hivyo yanaongeza hatari ya kupigwa shoti.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-gb-4',
        checkpointId: 'guardian-bridge',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-loose',
        topic: 'Flickering Bulb',
        topicSw: 'Balbu Inayopepea',
        prompt: 'A boat lantern keeps flickering whenever the boat rocks. What is the MOST likely cause?',
        promptSw: 'Taa ya mashua inapepea kila mashua inapotikisika. Sababu kuu ni ipi?',
        options: [
          'A loose wire connection breaking and reconnecting the loop',
          'The ocean wind changing the colour of the glass',
          'Copper turning into wood when it moves',
        ],
        optionsSw: [
          'Waya uliolegea unaokata na kuunganisha mduara',
          'Upepo wa bahari kubadilisha rangi ya kioo',
          'Shaba kugeuka kuwa mbao ikitikisika',
        ],
        correctAnswer: 0,
        hint: 'What happens to a moving gap inside the circuit?',
        hintSw: 'Nini hutokea pengo likifunguka na kufunga?',
        explanation: 'Tightening loose metal contacts stops the loop from breaking when the boat moves.',
        explanationSw: 'Kukaza miunganisho ya chuma kunazuia sakiti kukatika mashua ikitikisika.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-gb-5',
        checkpointId: 'guardian-bridge',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-energy-change',
        topic: 'Energy Transformation',
        topicSw: 'Mabadiliko ya Nishati',
        prompt: 'When a working harbour lamp glows, electrical energy changes mainly into what?',
        promptSw: 'Taa ya bandari ikiwaka, nishati ya umeme hubadilika hasa kuwa nini?',
        options: ['Light and some heat energy', 'Magnetic rocks', 'Sound and wind'],
        optionsSw: ['Mwanga na joto kidogo', 'Mawe ya sumaku', 'Sauti na upepo'],
        correctAnswer: 0,
        hint: 'Feel near a glowing bulb and look at what it produces.',
        hintSw: 'Hisi karibu na balbu inayowaka na uangalie inachotoa.',
        explanation: 'A glowing bulb transforms electrical energy into light energy and some heat energy.',
        explanationSw: 'Balbu inayowaka hubadilisha umeme kuwa mwanga na joto kidogo.',
        reviewStatus: 'draft-kicd-review',
      },
    ],
    'final-crate': [
      {
        id: 'dh-fc-1',
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-loop',
        topic: 'Troubleshooting Beacon',
        topicSw: 'Kurekebisha Taa ya Mnara',
        prompt: 'Two cells are in the lighthouse holder, the switch is closed, and the bulb stays dim and flickers. Which two-step plan fixes it?',
        promptSw: 'Betri mbili ziko kwenye kishikilia, swichi imefungwa, lakini balbu inawaka hafifu na kupepea. Hatua zipi mbili zitarekebisha?',
        options: [
          'Check cells align + to - and tighten all metal-to-metal contacts',
          'Remove one wire and test a plastic rod',
          'Replace the switch with cardboard',
        ],
        optionsSw: [
          'Hakikisha betri ziko + kwa - na kaza miunganisho yote ya chuma',
          'Ondoa waya mmoja na ujaribu fimbo ya plastiki',
          'Badilisha swichi kwa kadibodi',
        ],
        correctAnswer: 0,
        hint: 'Think about BOTH cell direction and firm metal contact.',
        hintSw: 'Fikiria mpangilio wa betri na kukaza miunganisho ya chuma.',
        explanation: 'Aligning cells (+ to -) and tightening metal contacts ensures steady current flow.',
        explanationSw: 'Kupanga betri (+ kwa -) na kukaza miunganisho huleta umeme thabiti.',
        reviewStatus: 'authored',
      },
      {
        id: 'dh-fc-2',
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-conductor',
        topic: 'Testing Unknown Material',
        topicSw: 'Kupima Nyenzo Isiyojulikana',
        prompt: 'You place an iron nail across a gap in a circuit and the bulb lights up. What does that prove?',
        promptSw: 'Ukiweka msumari wa chuma kwenye pengo la sakiti na balbu ikawaka, hilo linathibitisha nini?',
        options: [
          'The iron nail is a conductor of electricity',
          'The iron nail is an insulator',
          'The battery is empty',
        ],
        optionsSw: [
          'Msumari wa chuma ni kipitishi cha umeme',
          'Msumari wa chuma ni kihami',
          'Betri imeisha',
        ],
        correctAnswer: 0,
        hint: 'The bulb lit up, so current passed through the nail.',
        hintSw: 'Balbu iliwaka, hivyo umeme ulipita kwenye msumari.',
        explanation: 'Iron is a metal conductor that completed the closed loop.',
        explanationSw: 'Chuma ni kipitishi cha umeme kilichokamilisha mduara.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-fc-3',
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-switch',
        topic: 'Circuit Control',
        topicSw: 'Udhibiti wa Sakiti',
        prompt: 'Why is a switch built with a plastic button on the outside and metal inside?',
        promptSw: 'Kwa nini swichi ina kitufe cha plastiki nje na metali ndani?',
        options: [
          'Metal conducts current inside while plastic protects your hand outside',
          'Plastic conducts electricity faster than metal',
          'To make the switch heavier',
        ],
        optionsSw: [
          'Metali hupitisha umeme ndani ilhali plastiki inamlinda mtu nje',
          'Plastiki hupitisha umeme haraka kuliko metali',
          'Ili kufanya swichi iwe nzito',
        ],
        correctAnswer: 0,
        hint: 'One material carries current; the other keeps you safe.',
        hintSw: 'Nyenzo moja hupitisha umeme; nyingine inakulinda.',
        explanation: 'Combining a conductor inside and an insulator outside gives safe control of a circuit.',
        explanationSw: 'Kuchanganya kipitishi ndani na kihami nje kunatoa usalama unapotumia swichi.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-fc-4',
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-fault',
        topic: 'One Dead Bulb Check',
        topicSw: 'Kukagua Balbu Iliyoharibika',
        prompt: 'All wires are tight and the battery is fresh, yet the single bulb stays off. What is the BEST next check?',
        promptSw: 'Waya zote zimekaza na betri ni mpya, lakini balbu haiwaki. Ukaguzi bora unaofuata ni upi?',
        options: [
          'Test the bulb with a known working circuit to see if its filament is broken',
          'Add dry cotton around the battery',
          'Submerge the wires in salty water',
        ],
        optionsSw: [
          'Jaribu balbu kwenye sakiti nyingine inayofanya kazi kuona kama imekatika',
          'Ongeza pamba kavu kwenye betri',
          'Tumbukiza waya kwenye maji ya chumvi',
        ],
        correctAnswer: 0,
        hint: 'If the source and wires are good, check the load.',
        hintSw: 'Ikiwa betri na waya ziko sawa, kagua balbu.',
        explanation: 'Testing the bulb separately shows whether the filament inside the bulb has blown.',
        explanationSw: 'Kujaribu balbu kwingine huonyesha kama uzi wake wa ndani umekatika.',
        reviewStatus: 'draft-kicd-review',
      },
      {
        id: 'dh-fc-5',
        checkpointId: 'final-crate',
        kind: 'mcq',
        objectiveId: 'obj-sci-harbour-energy-change',
        topic: 'Solar Lantern in Kenya',
        topicSw: 'Taa ya Sola Nchini Kenya',
        prompt: 'A coastal Kenyan school uses a solar lantern. Which energy path powers it at night?',
        promptSw: 'Shule ya pwani nchini Kenya hutumia taa ya sola. Nishati inabadilikaje hadi iwake usiku?',
        options: [
          'Sunlight → battery storage → electrical energy → light',
          'Wind → plastic → darkness',
          'Sound → wood → light',
        ],
        optionsSw: [
          'Mwanga wa jua → hifadhi ya betri → umeme → mwanga',
          'Upepo → plastiki → giza',
          'Sauti → mbao → mwanga',
        ],
        correctAnswer: 0,
        hint: 'Follow the energy from daytime sun into the battery and out as light.',
        hintSw: 'Fuata nishati kutoka jua hadi betri kisha mwanga.',
        explanation: 'Solar panels charge a battery during the day, which drives current through the bulb at night.',
        explanationSw: 'Paneli ya sola huchaji betri mchana, kisha betri huwasha taa usiku.',
        reviewStatus: 'draft-kicd-review',
      },
    ],
  },
  retryPool: [
    {
      id: 'dh-retry-1',
      checkpointId: 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-sci-harbour-loop',
      topic: 'Closed Loop Check',
      topicSw: 'Ukaguzi wa Mduara',
      prompt: 'If one wire is disconnected from the battery, why does the bulb immediately go dark?',
      promptSw: 'Waya mmoja ukichomolewa kwenye betri, kwa nini balbu huzima mara moja?',
      options: [
        'The closed loop is broken so current cannot complete the path',
        'The bulb runs out of glass',
        'The battery disappears',
      ],
      optionsSw: [
        'Mduara uliofungwa umekatika hivyo umeme hauwezi kupita',
        'Balbu imeishiwa kioo',
        'Betri imepotea',
      ],
      correctAnswer: 0,
      hint: 'Current needs an unbroken path back to the battery.',
      hintSw: 'Umeme unahitaji njia isiyokatika kurudi kwenye betri.',
      explanation: 'Electric current only flows continuously around a closed, unbroken circuit.',
      explanationSw: 'Umeme hutiririka tu kwenye sakiti iliyofungwa na isiyokatika.',
      reviewStatus: 'draft-kicd-review',
    },
    {
      id: 'dh-retry-2',
      checkpointId: 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-sci-harbour-conductor',
      topic: 'Everyday Conductors',
      topicSw: 'Vipitishi vya Kila Siku',
      prompt: 'Which object from a kitchen would BEST replace a missing short piece of wire in a science test?',
      promptSw: 'Ni kifaa kipi cha jikoni kinachofaa zaidi kuchukua nafasi ya kipande kifupi cha waya kwenye jaribio?',
      options: ['A metal spoon', 'A wooden spoon', 'A dry paper towel'],
      optionsSw: ['Kijiko cha chuma', 'Mwiko wa mbao', 'Karatasi kavu'],
      correctAnswer: 0,
      hint: 'Pick the one made of metal.',
      hintSw: 'Chagua kilichotengenezwa kwa metali.',
      explanation: 'A metal spoon conducts electricity because metals allow electric charges to move freely.',
      explanationSw: 'Kijiko cha chuma hupitisha umeme kwa sababu metali huruhusu chaji kusogea.',
      reviewStatus: 'draft-kicd-review',
    },
    {
      id: 'dh-retry-3',
      checkpointId: 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-sci-harbour-safety-water',
      topic: 'Dry Hands Safety',
      topicSw: 'Usalama wa Mikono Mikavu',
      prompt: 'Before plugging in a radio after washing your hands, what should you do first?',
      promptSw: 'Kabla ya kuchomeka redio baada ya kunawa mikono, ufanye nini kwanza?',
      options: [
        'Dry your hands completely with a towel',
        'Splash more water on the plug',
        'Touch the metal prongs directly',
      ],
      optionsSw: [
        'Kausha mikono yako kabisa kwa taulo',
        'Mwagia maji zaidi kwenye plagi',
        'Gusa ncha za chuma moja kwa moja',
      ],
      correctAnswer: 0,
      hint: 'Keep water away from electrical outlets.',
      hintSw: 'Weka maji mbali na soketi za umeme.',
      explanation: 'Dry hands greatly reduce the chance of electric current passing through your body.',
      explanationSw: 'Mikono mikavu hupunguza sana hatari ya kupigwa shoti ya umeme.',
      reviewStatus: 'draft-kicd-review',
    },
    {
      id: 'dh-retry-4',
      checkpointId: 'final-crate',
      kind: 'mcq',
      objectiveId: 'obj-sci-harbour-polarity',
      topic: 'Two-Cell Torch',
      topicSw: 'Tochi ya Betri Mbili',
      prompt: 'To make a torch brighter with two cells, how must the terminals line up?',
      promptSw: 'Ili tochi iwake kwa mwanga mkali kwa betri mbili, ncha zake ziunganishweje?',
      options: ['Positive (+) touching negative (-)', 'Positive (+) touching positive (+)', 'Negative (-) touching negative (-)'],
      optionsSw: ['Chanya (+) kugusa hasi (-)', 'Chanya (+) kugusa chanya (+)', 'Hasi (-) kugusa hasi (-)'],
      correctAnswer: 0,
      hint: 'Opposite signs attract and add their push.',
      hintSw: 'Alama tofauti zinaunganisha nguvu yake.',
      explanation: 'Head-to-tail (+ to -) alignment adds both cells’ voltages together.',
      explanationSw: 'Mpangilio wa + kwa - unaunganisha nguvu ya betri zote mbili.',
      reviewStatus: 'draft-kicd-review',
    },
  ],
};

/**
 * Converts a generic CurriculumQuestion pool into QuestActivityItems for any island
 * that doesn't yet have a full bespoke quest pack like Discovery Harbour.
 */
export function buildQuestPackFromPool(
  subjectId: SubjectId,
  islandId: string,
  pool: CurriculumQuestion[],
  adaptive?: {
    targetTier?: AdaptiveTier;
    targetDifficulty: number;
    reviewObjectiveIds: string[];
    shuffleSeed?: number;
    excludeCrateIds?: string[];
    /** Persisted seen question IDs from Dexie v8 so questions do not repeat across restarts. */
    seenQuestionIds?: Set<string>;
    /** Optional validated daily Bedrock batch items to merge into the active tier pool. */
    extraTierItems?: QuestActivityItem[];
  }
): DiscoveryHarbourQuestPack | null {
  const tierPools = getTierPoolsForIsland(subjectId, islandId);
  const seed = adaptive?.shuffleSeed ?? 0;

  // Generic tier-distinct quest builder (all 6 Grade 7 Mathematics islands)
  if (tierPools) {
    const tier: AdaptiveTier = adaptive?.targetTier ?? 'standard';
    const basePool = tierPools[tier] ?? tierPools.standard;
    // Daily Bedrock items are mcq only: allow them only into matching mcq gates,
    // never into Puzzle Ruins or a short-problem slot.
    const extraForTier = (adaptive?.extraTierItems ?? []).filter(
      item =>
        item.kind === 'mcq' &&
        item.checkpointId !== 'puzzle-ruins' &&
        (!item.tier || item.tier === tier)
    );
    const seenIdsInPool = new Set(basePool.map(i => i.id));
    const selectedPool = [
      ...basePool,
      ...extraForTier.filter(i => !seenIdsInPool.has(i.id)),
    ];
    const reviews = new Set(adaptive?.reviewObjectiveIds ?? []);
    const persistentSeen = adaptive?.seenQuestionIds ?? new Set<string>();
    // Preserve insertion order (oldest seen first) for recycling when a group runs out.
    const seenOrder = new Map<string, number>();
    let orderIdx = 0;
    for (const id of persistentSeen) {
      seenOrder.set(id, orderIdx++);
    }
    const usedIdsInQuest = new Set<string>();

    const rankGroup = (items: QuestActivityItem[]): QuestActivityItem[] =>
      [...items].sort((a, b) => {
        const aSeen = seenOrder.has(a.id) ? 1 : 0;
        const bSeen = seenOrder.has(b.id) ? 1 : 0;
        if (aSeen !== bSeen) return aSeen - bSeen;
        if (aSeen === 1 && bSeen === 1) {
          return (seenOrder.get(a.id) ?? 0) - (seenOrder.get(b.id) ?? 0);
        }
        const aRev = reviews.has(a.objectiveId) ? -1 : 0;
        const bRev = reviews.has(b.objectiveId) ? -1 : 0;
        return aRev - bRev;
      });

    const pickOneFromGroup = (
      cp: QuestCheckpointId,
      kind: QuestActivityKind,
      slotIdx: number,
      avoidIds: Set<string>,
      preferNewTopic?: Set<string>
    ): QuestActivityItem | null => {
      const strictGroup = selectedPool.filter(
        item => item.checkpointId === cp && item.kind === kind
      );
      if (strictGroup.length === 0) {
        return null;
      }
      const ranked = rankGroup(strictGroup);
      const notAvoided = ranked.filter(item => !avoidIds.has(item.id));
      const poolToPick = notAvoided.length > 0 ? notAvoided : ranked;

      let picked = poolToPick[0];
      if (preferNewTopic && preferNewTopic.size > 0) {
        const freshTopic = poolToPick.find(item => !preferNewTopic.has(item.topic));
        if (freshTopic) picked = freshTopic;
      }
      avoidIds.add(picked.id);
      if (preferNewTopic) preferNewTopic.add(picked.topic);
      return shuffleActivityOptions({ ...picked, checkpointId: cp }, seed + slotIdx + cp.length);
    };

    const buildFixedSlotCheckpoint = (
      cp: Exclude<QuestCheckpointId, 'final-crate'>
    ): QuestActivityItem[] => {
      const slots = REQUIRED_MATHS_GATE_SLOTS[cp];
      const chosen: QuestActivityItem[] = [];
      for (let i = 0; i < slots.length; i += 1) {
        const kind = slots[i];
        const picked = pickOneFromGroup(cp, kind, i, usedIdsInQuest);
        if (picked) {
          chosen.push(picked);
        } else {
          // Strict gate+kind group is completely empty (island not yet expanded in this branch).
          // Warn explicitly and avoid borrowing from another gate where possible.
          const sameGateAny = rankGroup(
            selectedPool.filter(item => item.checkpointId === cp && !usedIdsInQuest.has(item.id))
          );
          const fallback = sameGateAny[0] ?? rankGroup(selectedPool.filter(item => item.kind === kind))[0] ?? rankGroup(selectedPool)[0];
          if (fallback) {
            console.warn(
              `[GateStructure] ${islandId}/${tier} missing ${cp}:${kind}; temporarily falling back to ${fallback.id}`
            );
            usedIdsInQuest.add(fallback.id);
            chosen.push(
              shuffleActivityOptions({ ...fallback, checkpointId: cp }, seed + i + cp.length)
            );
          }
        }
      }
      return chosen;
    };

    const buildCrateSet = (
      count: number,
      avoidIds: Set<string>,
      seedOffset: number
    ): QuestActivityItem[] => {
      const crateGroup = selectedPool.filter(item => item.checkpointId === 'final-crate');
      if (crateGroup.length === 0) {
        const anyFallback = rankGroup(selectedPool).slice(0, count);
        return anyFallback.map((item, i) =>
          shuffleActivityOptions({ ...item, checkpointId: 'final-crate' }, seed + seedOffset + i)
        );
      }

      const ranked = rankGroup(crateGroup);
      const localAvoid = new Set<string>(avoidIds);
      const usedTopics = new Set<string>();
      const chosen: QuestActivityItem[] = [];
      let interactiveCount = 0;
      const MAX_INTERACTIVE = 2;

      const tryPass = (
        allowPreviouslySeen: boolean,
        allowSeenInQuest: boolean,
        enforceTopicDiversity: boolean
      ) => {
        for (const item of ranked) {
          if (chosen.length >= count) break;
          if (chosen.some(c => c.id === item.id)) continue;
          if (!allowSeenInQuest && localAvoid.has(item.id)) continue;
          if (!allowPreviouslySeen && seenOrder.has(item.id)) continue;
          if (item.kind !== 'mcq' && interactiveCount >= MAX_INTERACTIVE) continue;
          if (enforceTopicDiversity && usedTopics.has(item.topic)) continue;
          chosen.push(item);
          localAvoid.add(item.id);
          usedTopics.add(item.topic);
          if (item.kind !== 'mcq') interactiveCount += 1;
        }
      };

      // 1. Unseen across sessions & quest, distinct topics (<=1 per topic & <=2 interactive)
      tryPass(false, false, true);
      // 2. Unseen across sessions & quest, relax topic diversity if needed
      tryPass(false, false, false);
      // 3. Previously seen (oldest first) but not yet in this quest, distinct topics
      tryPass(true, false, true);
      // 4. Previously seen (oldest first) but not yet in this quest, any topic
      tryPass(true, false, false);
      // 5. Only if crate group itself has fewer than `count` items, recycle oldest-seen from final-crate
      tryPass(true, true, true);
      tryPass(true, true, false);

      return chosen.slice(0, count).map((item, i) => {
        avoidIds.add(item.id);
        return shuffleActivityOptions(
          { ...item, checkpointId: 'final-crate' },
          seed + seedOffset + i
        );
      });
    };

    const trailGate = buildFixedSlotCheckpoint('trail-gate');
    const puzzleRuins = buildFixedSlotCheckpoint('puzzle-ruins');
    const guardianBridge = buildFixedSlotCheckpoint('guardian-bridge');
    const finalCrate = buildCrateSet(5, usedIdsInQuest, 40);

    // Crate retry pool strictly uses final-crate group, same tier, mostly mcq (<=2 interactive),
    // excluding ALL IDs seen in this quest (or explicit excludeCrateIds).
    const retryExclude = new Set<string>(
      adaptive?.excludeCrateIds && adaptive.excludeCrateIds.length > 0
        ? adaptive.excludeCrateIds
        : [...usedIdsInQuest]
    );
    const retryPool = buildCrateSet(5, retryExclude, 100);

    return {
      subjectId,
      islandId,
      reviewNote: `${islandId} draft bilingual tier-distinct pools (draft-kicd-review).`,
      hasTierPools: true,
      tierPools,
      checkpoints: {
        'trail-gate': trailGate,
        'puzzle-ruins': puzzleRuins,
        'guardian-bridge': guardianBridge,
        'final-crate': finalCrate,
      },
      retryPool,
    };
  }

  if (islandId === 'harbour' && subjectId === 'science') {
    const shuffleList = (list: QuestActivityItem[], offset: number) =>
      list.map((item, i) => shuffleActivityOptions(item, seed + offset + i));
    const dhTrail = DISCOVERY_HARBOUR_QUEST.checkpoints['trail-gate']
      .filter(i => i.kind === 'mcq')
      .slice(0, 3);
    const dhOrder = DISCOVERY_HARBOUR_QUEST.checkpoints['puzzle-ruins'].find(i => i.kind === 'order')!;
    const dhMatch = DISCOVERY_HARBOUR_QUEST.checkpoints['puzzle-ruins'].find(i => i.kind === 'match')!;
    const dhShort = DISCOVERY_HARBOUR_QUEST.checkpoints['puzzle-ruins'].find(i => i.kind === 'short-problem')!;
    const dhRuins = [dhOrder, dhMatch, dhShort];
    const dhBridge = DISCOVERY_HARBOUR_QUEST.checkpoints['guardian-bridge'].slice(0, 3);
    const dhCrate = DISCOVERY_HARBOUR_QUEST.checkpoints['final-crate'].slice(0, 5);
    const allHarbour = [
      ...dhTrail,
      ...dhRuins,
      ...dhBridge,
      ...dhCrate,
      ...DISCOVERY_HARBOUR_QUEST.retryPool,
    ];
    return {
      ...DISCOVERY_HARBOUR_QUEST,
      hasTierPools: true,
      tierPools: {
        gentle: allHarbour.filter(item => (item.difficulty ?? 1) <= 2),
        standard: allHarbour,
        challenge: [...allHarbour].sort((a, b) => (b.difficulty ?? 2) - (a.difficulty ?? 2)),
      },
      checkpoints: {
        'trail-gate': shuffleList(dhTrail, 10),
        'puzzle-ruins': shuffleList(dhRuins, 20),
        'guardian-bridge': shuffleList(dhBridge, 30),
        'final-crate': shuffleList(dhCrate, 40),
      },
      retryPool: shuffleList(DISCOVERY_HARBOUR_QUEST.retryPool, 90),
    };
  }
  if (pool.length === 0) return null;

  const toItem = (
    q: CurriculumQuestion,
    cp: QuestCheckpointId,
    suffix: string,
    tier: AdaptiveTier
  ): QuestActivityItem => ({
    id: `${q.questionId}-${tier}-${cp}-${suffix}`,
    checkpointId: cp,
    kind: 'mcq',
    objectiveId: q.objectiveId,
    topic: q.topic,
    topicSw: q.topic,
    prompt: q.questionText,
    promptSw: q.questionText,
    hint: q.hint,
    hintSw: q.hintSw ?? q.hint,
    explanation: q.explanation,
    explanationSw: q.explanationSw ?? q.explanation,
    options: q.options,
    optionsSw: q.options,
    correctAnswer: q.correctAnswer,
    reviewStatus: 'authored',
    difficulty: q.difficulty,
    tier,
  });

  // Build real difficulty-separated tier pools from the island's curriculum bank
  // so the adaptive engine (Guided / Standard / Challenge drop & promotion) works
  // identically on every island across the platform.
  const gentleBank = [...pool].filter(q => q.difficulty <= 2).sort((a, b) => a.difficulty - b.difficulty);
  const standardBank = [...pool].filter(q => q.difficulty === 2 || q.difficulty === 3).sort((a, b) => a.difficulty - b.difficulty);
  const challengeBank = [...pool].filter(q => q.difficulty >= 3).sort((a, b) => b.difficulty - a.difficulty);

  const builtTierPools: Record<AdaptiveTier, QuestActivityItem[]> = {
    gentle: (gentleBank.length > 0 ? gentleBank : pool).map((q, i) =>
      toItem(q, i < 4 ? 'trail-gate' : i < 8 ? 'puzzle-ruins' : 'guardian-bridge', String(i), 'gentle')
    ),
    standard: (standardBank.length > 0 ? standardBank : pool).map((q, i) =>
      toItem(q, i < 4 ? 'trail-gate' : i < 8 ? 'puzzle-ruins' : 'guardian-bridge', String(i), 'standard')
    ),
    challenge: (challengeBank.length > 0 ? challengeBank : pool).map((q, i) =>
      toItem(q, i < 4 ? 'trail-gate' : i < 8 ? 'puzzle-ruins' : 'guardian-bridge', String(i), 'challenge')
    ),
  };

  const activeTier: AdaptiveTier = adaptive?.targetTier ?? 'standard';
  const activeTierSource =
    activeTier === 'gentle'
      ? (gentleBank.length > 0 ? gentleBank : pool)
      : activeTier === 'challenge'
        ? (challengeBank.length > 0 ? challengeBank : pool)
        : (standardBank.length > 0 ? standardBank : pool);
  const reviewIds = new Set(adaptive?.reviewObjectiveIds ?? []);
  const persistentSeen = adaptive?.seenQuestionIds ?? new Set<string>();

  const pick = (arr: CurriculumQuestion[], count: number, cp: QuestCheckpointId) => {
    const unseen = arr.filter(q => !persistentSeen.has(q.questionId));
    const source = unseen.length >= count ? unseen : arr;
    const candidates = [...source].sort((a, b) => {
      const aReview = reviewIds.has(a.objectiveId) ? -1.5 : 0;
      const bReview = reviewIds.has(b.objectiveId) ? -1.5 : 0;
      const tierBias = activeTier === 'gentle'
        ? a.difficulty - b.difficulty
        : activeTier === 'challenge'
          ? b.difficulty - a.difficulty
          : Math.abs(a.difficulty - 2) - Math.abs(b.difficulty - 2);
      return (tierBias + aReview) - bReview;
    });
    return Array.from({ length: count }, (_, i) => {
      const question = candidates[i % candidates.length];
      return shuffleActivityOptions(
        toItem(question, cp, String(i), activeTier),
        seed + i + cp.length
      );
    });
  };

  // Build 3 distinct interactive items for Puzzle Ruins on non-Maths islands too
  const ruinsSource = [...activeTierSource];
  const ordQ = ruinsSource[0] ?? pool[0];
  const matchSource = ruinsSource.length >= 3 ? ruinsSource.slice(0, 3) : pool.slice(0, Math.min(3, pool.length));
  const shortQ = ruinsSource[1] ?? ruinsSource[0] ?? pool[0];

  const orderItem: QuestActivityItem = {
    id: `${ordQ.questionId}-${activeTier}-puzzle-ruins-ord`,
    checkpointId: 'puzzle-ruins',
    kind: 'order',
    objectiveId: ordQ.objectiveId,
    topic: ordQ.topic,
    topicSw: ordQ.topic,
    prompt: `Put the learning steps for "${ordQ.topic}" in order:`,
    promptSw: `Panga hatua za kujifunza "${ordQ.topic}" kwa mpangilio sahihi:`,
    orderSteps: [
      'Spot the main idea in the question',
      'Connect the clue to what you learned',
      'Check your answer against the facts',
    ],
    orderStepsSw: [
      'Tambua wazo kuu kwenye swali',
      'Unganisha dokezo na ulichojifunza',
      'Hakikisha jibu lako na ukweli',
    ],
    hint: ordQ.hint,
    hintSw: ordQ.hintSw ?? ordQ.hint,
    explanation: ordQ.explanation,
    explanationSw: ordQ.explanationSw ?? ordQ.explanation,
    reviewStatus: 'authored',
    difficulty: ordQ.difficulty,
    tier: activeTier,
  };

  const matchItem: QuestActivityItem = {
    id: `${ordQ.questionId}-${activeTier}-puzzle-ruins-mat`,
    checkpointId: 'puzzle-ruins',
    kind: 'match',
    objectiveId: ordQ.objectiveId,
    topic: 'Concept Match',
    topicSw: 'Linganisha Dhana',
    prompt: 'Match each topic to its correct answer:',
    promptSw: 'Linganisha kila mada na jibu lake sahihi:',
    matchPairs: matchSource.map(q => ({
      left: q.topic,
      leftSw: q.topic,
      right: q.options[q.correctAnswer] ?? q.options[0] ?? 'Answer',
      rightSw: q.options[q.correctAnswer] ?? q.options[0] ?? 'Jibu',
    })),
    hint: 'Read each topic carefully and connect it with its matching answer.',
    hintSw: 'Soma kila mada kwa makini na uiunganishe na jibu sahihi.',
    explanation: matchSource.map(q => `${q.topic}: ${q.options[q.correctAnswer]}`).join(' · '),
    explanationSw: matchSource.map(q => `${q.topic}: ${q.options[q.correctAnswer]}`).join(' · '),
    reviewStatus: 'authored',
    difficulty: ordQ.difficulty,
    tier: activeTier,
  };

  const shortAns = shortQ.options[shortQ.correctAnswer] ?? shortQ.options[0] ?? '';
  const shortItem: QuestActivityItem = {
    id: `${shortQ.questionId}-${activeTier}-puzzle-ruins-shp`,
    checkpointId: 'puzzle-ruins',
    kind: 'short-problem',
    objectiveId: shortQ.objectiveId,
    topic: shortQ.topic,
    topicSw: shortQ.topic,
    prompt: shortQ.questionText,
    promptSw: shortQ.questionText,
    acceptedAnswers: [shortAns],
    hint: shortQ.hint,
    hintSw: shortQ.hintSw ?? shortQ.hint,
    explanation: shortQ.explanation,
    explanationSw: shortQ.explanationSw ?? shortQ.explanation,
    reviewStatus: 'authored',
    difficulty: shortQ.difficulty,
    tier: activeTier,
  };

  return {
    subjectId,
    islandId,
    reviewNote: 'Auto-mapped from existing curriculum bank with adaptive Guided/Standard/Challenge tiers.',
    hasTierPools: true,
    tierPools: builtTierPools,
    checkpoints: {
      'trail-gate': pick(activeTierSource, 3, 'trail-gate'),
      'puzzle-ruins': [orderItem, matchItem, shortItem],
      'guardian-bridge': pick(activeTierSource, 3, 'guardian-bridge'),
      'final-crate': pick(activeTierSource, 5, 'final-crate'),
    },
    retryPool: pick(activeTierSource, 5, 'final-crate'),
  };
}

/**
 * Strict exact-match grader for typed (`short-problem`) answers.
 * Trims spaces and strips common trailing/leading units (e.g. `cm`, `m³`, `ksh`, `°c`, `k`)
 * so `"12345"` or `"not 5"` never falsely matches `"5"`.
 */
export function normalizeShortAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/,/g, '')
    .replace(/^ksh\s*/i, '')
    .replace(/\s*(cm³|cm²|cm|m³|m²|m|dm|hm|km\/h|km|m\/s|°c|°|deg(?:rees)?|k|packs?|vifurushi|min(?:utes?)?|dakika|stars?|nyota|books?|vitabu|trees?|miti|items?|vitu|litres?|lita|%)\s*$/i, '')
    .trim();
}

export function matchesExactShortAnswer(input: string, acceptedAnswers: string[]): boolean {
  const normInput = normalizeShortAnswer(input);
  if (!normInput) return false;
  return acceptedAnswers.some(ans => normalizeShortAnswer(ans) === normInput);
}

/**
 * Rebuilds a checkpoint's exact activity sequence from saved IDs (e.g. after a page reload)
 * so answering step 0 or updating seenQuestionIds can never shift mid-checkpoint questions.
 */
export function restoreActivitiesByIds(
  savedIds: string[] | undefined,
  candidates: QuestActivityItem[],
  checkpointId: QuestCheckpointId,
  shuffleSeed = 0
): QuestActivityItem[] | null {
  if (!savedIds || savedIds.length === 0) return null;
  const byId = new Map(candidates.map(item => [item.id, item]));
  const restored: QuestActivityItem[] = [];
  for (let i = 0; i < savedIds.length; i += 1) {
    const found = byId.get(savedIds[i]);
    if (!found) return null;
    restored.push(shuffleActivityOptions({ ...found, checkpointId }, shuffleSeed + i + checkpointId.length));
  }
  return restored;
}

export function getActivityText(item: QuestActivityItem, lang: Language) {
  const sw = lang === 'sw';
  return {
    topic: sw ? item.topicSw : item.topic,
    prompt: sw ? item.promptSw : item.prompt,
    hint: sw ? item.hintSw : item.hint,
    explanation: sw ? item.explanationSw : item.explanation,
    options: sw && item.optionsSw ? item.optionsSw : item.options ?? [],
    orderSteps: sw && item.orderStepsSw ? item.orderStepsSw : item.orderSteps ?? [],
  };
}
