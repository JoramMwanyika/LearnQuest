import type { QuestActivityItem, WrongOptionFeedback } from './discoveryHarbourQuest';
import type { AdaptiveTier } from './adaptive';

const STRAND = '5.0 Data Handling and Probability';
const SUB = '5.1 Data Handling';

const fb = (
  id1: string, en1: string, sw1: string,
  id2: string, en2: string, sw2: string
): Record<number, WrongOptionFeedback> => ({
  1: { misconceptionId: id1, explanation: en1, explanationSw: sw1 },
  2: { misconceptionId: id2, explanation: en2, explanationSw: sw2 },
});

function buildDataDunesExtras(tier: AdaptiveTier): QuestActivityItem[] {
  const p = tier === 'gentle' ? 'ddx-g' : tier === 'standard' ? 'ddx-s' : 'ddx-c';
  const d = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const s = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 3;

  const mcq = (
    suffix: string, cp: 'trail-gate' | 'guardian-bridge', outcome: string,
    topic: string, topicSw: string, prompt: string, promptSw: string,
    options: [string, string, string], optionsSw: [string, string, string],
    hint: string, hintSw: string, explanation: string, explanationSw: string,
    wrong: Record<number, WrongOptionFeedback>
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: cp, kind: 'mcq', objectiveId: `obj-math-dd-${outcome}`,
    topic, topicSw, prompt, promptSw, options, optionsSw, correctAnswer: 0,
    wrongOptionFeedback: wrong, hint, hintSw, explanation, explanationSw,
    difficulty: d, curriculumVersion: 'kicd-2021-draft', strand: STRAND, subStrand: SUB,
    learningOutcome: outcome, reviewStatus: 'draft-kicd-review', tier,
  });

  const ord = (
    suffix: string, topic: string, topicSw: string, prompt: string, promptSw: string,
    orderSteps: string[], orderStepsSw: string[], hint: string, hintSw: string,
    explanation: string, explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: 'puzzle-ruins', kind: 'order', objectiveId: 'obj-math-dd-5.1a',
    topic, topicSw, prompt, promptSw, orderSteps, orderStepsSw, hint, hintSw,
    explanation, explanationSw, difficulty: d, curriculumVersion: 'kicd-2021-draft',
    strand: STRAND, subStrand: SUB, learningOutcome: '5.1a', reviewStatus: 'draft-kicd-review', tier,
  });

  const mat = (
    suffix: string, topic: string, topicSw: string, prompt: string, promptSw: string,
    matchPairs: Array<{ left: string; leftSw: string; right: string; rightSw: string }>,
    hint: string, hintSw: string, explanation: string, explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: 'puzzle-ruins', kind: 'match', objectiveId: 'obj-math-dd-5.1b',
    topic, topicSw, prompt, promptSw, matchPairs, hint, hintSw, explanation, explanationSw,
    difficulty: d, curriculumVersion: 'kicd-2021-draft', strand: STRAND, subStrand: SUB,
    learningOutcome: '5.1b', reviewStatus: 'draft-kicd-review', tier,
  });

  const shp = (
    suffix: string, cp: 'puzzle-ruins' | 'guardian-bridge', outcome: string,
    topic: string, topicSw: string, prompt: string, promptSw: string,
    acceptedAnswers: string[], hint: string, hintSw: string,
    explanation: string, explanationSw: string
  ): QuestActivityItem => ({
    id: `${p}-${suffix}`, checkpointId: cp, kind: 'short-problem', objectiveId: `obj-math-dd-${outcome}`,
    topic, topicSw, prompt, promptSw, acceptedAnswers, hint, hintSw, explanation, explanationSw,
    difficulty: d, curriculumVersion: 'kicd-2021-draft', strand: STRAND, subStrand: SUB,
    learningOutcome: outcome, reviewStatus: 'draft-kicd-review', tier,
  });

  const totalLearners = 12 * s;
  const part = 3 * s;
  const pieAngle = Math.round((part / totalLearners) * 360);
  const symbolVal = 2 * s;
  const symbolCount = 3 + s;
  const tallyTotal = 5 * s + 2;
  const distKm = 20 * s;
  const timeHr = s;

  return [
    // Trail Gate (+6 MCQ)
    mcq('tg-1', 'trail-gate', '5.1a', 'Pictograph Key', 'Ufunguo wa Piktogramu',
      `On a pictograph, 1 mango picture stands for ${symbolVal} mangoes. What do ${symbolCount} pictures stand for?`,
      `Kwenye piktogramu, picha 1 ya embe inawakilisha maembe ${symbolVal}. Picha ${symbolCount} zinawakilisha maembe mangapi?`,
      [String(symbolVal * symbolCount), String(symbolVal + symbolCount), String(symbolCount)],
      [String(symbolVal * symbolCount), String(symbolVal + symbolCount), String(symbolCount)],
      `Multiply ${symbolCount} by ${symbolVal}.`, `Zidisha ${symbolCount} kwa ${symbolVal}.`,
      `${symbolCount} × ${symbolVal} = ${symbolVal * symbolCount} mangoes.`, `${symbolCount} × ${symbolVal} = maembe ${symbolVal * symbolCount}.`,
      fb('picto-add', 'Multiply by the key value instead of adding.', 'Zidisha kwa thamani ya ufunguo badala ya kujumlisha.', 'picto-ignore-key', 'Remember each picture stands for more than 1.', 'Kumbuka kila picha inawakilisha zaidi ya 1.')),
    mcq('tg-2', 'trail-gate', '5.1a', 'Frequency Table Meaning', 'Jedwali la Marudio',
      `In a tally table, a bundle of 4 vertical strokes crossed by 1 diagonal stroke counts as:`,
      `Katika jedwali la alama, mistari 4 iliyokatwa na mstari 1 wa mlalo huhesabiwa kama:`,
      ['5', '4', '6'], ['5', '4', '6'],
      'A crossed tally gate groups 4 vertical lines + 1 diagonal line.', 'Fungu lililokatwa linakusanya mistari 4 + mstari 1.',
      'Each tally gate equals 5.', 'Kila fungu la alama ni 5.',
      fb('tally-miss-diag', 'Include the diagonal stroke in the count.', 'Jumuisha mstari wa mlalo kwenye hesabu.', 'tally-overcount', 'Four upright plus one across equals 5.', 'Mistari 4 na 1 wa mlalo ni 5.')),
    mcq('tg-3', 'trail-gate', '5.1b', 'Choosing a Pie Chart', 'Chati ya Duara',
      'Which graph best shows how a monthly budget is shared into parts of a whole?',
      'Ni grafu ipi inayofaa zaidi kuonyesha jinsi bajeti ya mwezi inavyogawanywa katika sehemu za jumla?',
      ['Pie chart', 'Travel graph', 'Number line'], ['Chati ya duara', 'Grafu ya safari', 'Mstari wa namba'],
      'Think of a circle split into sectors adding up to 360°.', 'Fikiria duara iliyogawanywa katika vipande vya 360°.',
      'Pie charts display parts of a whole clearly as sectors.', 'Chati ya duara huonyesha sehemu za jumla kama vipande.',
      fb('graph-travel', 'Travel graphs show distance against time.', 'Grafu ya safari huonyesha umbali na muda.', 'graph-numberline', 'Number lines order values, not budget shares.', 'Mstari wa namba hupanga namba, si mgawanyo wa bajeti.')),
    mcq('tg-4', 'trail-gate', '5.1c', 'Pie Chart Total Angle', 'Jumla ya Pembe za Duara',
      'All sectors of a pie chart added together always make:',
      'Vipande vyote vya chati ya duara vikijumlishwa vinatoa:',
      ['360°', '180°', '100°'], ['360°', '180°', '100°'],
      'A full circle contains 360 degrees.', 'Duara kamili ina nyuzi 360.',
      'The angles around the centre of a pie chart sum to 360°.', 'Pembe za katikati ya duara zinajumlisha 360°.',
      fb('pie-180', '180° is only a semicircle.', '180° ni nusu duara tu.', 'pie-100', 'Percentages sum to 100%, while angles sum to 360°.', 'Asilimia ni 100%, lakini pembe ni 360°.')),
    mcq('tg-5', 'trail-gate', '5.1d', 'Travel Graph Flat Line', 'Mstari Mlalo Kwenye Grafu',
      'On a distance–time graph, what does a flat (horizontal) line mean?',
      'Kwenye grafu ya umbali na muda, mstari mlalo unamaanisha nini?',
      ['The object is stopped (stationary)', 'The object is speeding up', 'The object is going downhill'],
      ['Kitu kimesimama', 'Kitu kinaongeza kasi', 'Kitu kinashuka mlima'],
      'Distance does not change as time moves forward.', 'Umbali haubadiliki muda unavyoendelea.',
      'A horizontal segment shows zero change in distance, so the object stopped.', 'Mstari mlalo unaonyesha kitu kimesimama.',
      fb('travel-speed', 'A steeper slope means faster speed, not a flat line.', 'Mteremko mkali humaanisha kasi kubwa, si mstari mlalo.', 'travel-hill', 'Distance–time graphs do not show hills.', 'Grafu ya umbali–muda haionyeshi vilima.')),
    mcq('tg-6', 'trail-gate', '5.1a', 'Bar Graph Axis', 'Mhimili wa Grafu ya Mipau',
      'On a bar graph showing learners’ favourite fruits, the bar heights represent:',
      'Kwenye grafu ya mipau ya matunda yanayopendwa, urefu wa kila mpau unawakilisha:',
      ['Frequency (number of learners)', 'Fruit colour', 'Alphabetical order'],
      ['Marudio (idadi ya wanafunzi)', 'Rangi ya tunda', 'Mpangilio wa alfabeti'],
      'Taller bars mean more learners chose that fruit.', 'Mipau mirefu zaidi humaanisha wanafunzi wengi zaidi.',
      'Bar height shows frequency (count).', 'Urefu wa mpau huonyesha marudio (idadi).',
      fb('bar-colour', 'Colour is just styling, not data height.', 'Rangi ni mapambo tu.', 'bar-alpha', 'Categories are labels along the bottom axis.', 'Aina huandikwa chini kwenye mhimili.')),

    // Puzzle Ruins (+2 ORDER, +2 MATCH, +2 SHORT-PROBLEM)
    ord('pr-ord-1', 'Data Handling Cycle', 'Mzunguko wa Data',
      'Order the steps of a simple class survey:', 'Panga hatua za utafiti rahisi wa darasa:',
      ['Collect data', 'Organise in a frequency table', 'Represent on a chart', 'Interpret the results'],
      ['Kusanya data', 'Panga kwenye jedwali la marudio', 'Onyesha kwenye chati', 'Tafsiri matokeo'],
      'Start by gathering information and end by explaining what it means.', 'Anza kwa kukusanya data na umalize kwa kueleza maana.',
      'Collect → organise → represent → interpret.', 'Kusanya → panga → onyesha → tafsiri.'),
    ord('pr-ord-2', 'Order Pie Chart Steps', 'Hatua za Chati ya Duara',
      'Order the steps to draw a pie chart sector angle:', 'Panga hatua za kupata pembe ya kipande cha chati ya duara:',
      ['Find the total frequency', 'Divide the item frequency by the total', 'Multiply by 360°'],
      ['Tafuta jumla ya marudio', 'Gawanya marudio ya kitu kwa jumla', 'Zidisha kwa 360°'],
      'You need the total before computing a fraction of 360°.', 'Unahitaji jumla kabla ya kukokotoa sehemu ya 360°.',
      'Sector angle = (frequency ÷ total) × 360°.', 'Pembe = (marudio ÷ jumla) × 360°.'),
    mat('pr-mat-1', 'Graph Type Match', 'Linganisha Aina za Grafu',
      'Match each chart to what it uses to show data:', 'Linganisha kila chati na kinachotumika kuonyesha data:',
      [
        { left: 'Pictograph', leftSw: 'Piktogramu', right: 'Symbols / pictures', rightSw: 'Alama / picha' },
        { left: 'Bar graph', leftSw: 'Grafu ya mipau', right: 'Rectangular bars', rightSw: 'Mipau ya mstatili' },
        { left: 'Pie chart', leftSw: 'Chati ya duara', right: 'Circle sectors', rightSw: 'Vipande vya duara' },
      ],
      'Look at the shape each chart draws.', 'Tazama umbo la kila chati.',
      'Pictographs use pictures, bar graphs use bars, pie charts use sectors.', 'Piktogramu picha, mipau mipau, duara vipande.'),
    mat('pr-mat-2', 'Measure Match', 'Linganisha Vipimo vya Data',
      'Match each data term to its meaning:', 'Linganisha kila neno la data na maana yake:',
      [
        { left: 'Frequency', leftSw: 'Marudio', right: 'How many times it occurs', rightSw: 'Mara ngapi inatokea' },
        { left: 'Key', leftSw: 'Ufunguo', right: 'Value of one symbol', rightSw: 'Thamani ya alama moja' },
        { left: 'Full circle', leftSw: 'Duara kamili', right: '360°', rightSw: '360°' },
      ],
      'Connect each label to its everyday classroom meaning.', 'Unganisha kila jina na maana yake.',
      'Frequency = count, key = symbol scale, full circle = 360°.', 'Marudio = idadi, ufunguo = kipimo, duara = 360°.'),
    shp('pr-shp-1', 'puzzle-ruins', '5.1c', 'Quarter Pie Chart Angle', 'Pembe ya Robo ya Duara',
      'A pie chart sector represents one quarter (1/4) of the circle. What is its angle in degrees?',
      'Kipande cha chati ya duara kinawakilisha robo (1/4) ya duara. Pembe yake ni nyuzi ngapi?',
      ['90', '90°'],
      'Compute 1/4 of 360°.', 'Kokotoa 1/4 ya 360°.',
      '360° ÷ 4 = 90°.', '360° ÷ 4 = 90°.'),
    shp('pr-shp-2', 'puzzle-ruins', '5.1a', 'Tally Count Total', 'Jumla ya Alama',
      `A survey records ${s === 1 ? '1 full tally bundle' : `${s} full tally bundles`} of 5 plus 2 single marks. What is the total frequency?`,
      `Utafiti una ${s === 1 ? 'fungu 1' : `mafungu ${s}`} ya alama 5 pamoja na alama 2 za ziada. Jumla ya marudio ni ngapi?`,
      [String(tallyTotal)],
      `Multiply ${s} × 5 and add 2.`, `Zidisha ${s} × 5 kisha ongeza 2.`,
      `${s} × 5 + 2 = ${tallyTotal}.`, `${s} × 5 + 2 = ${tallyTotal}.`),

    // Guardian Bridge (+4 MCQ, +2 SHORT-PROBLEM)
    mcq('gb-1', 'guardian-bridge', '5.1c', 'Class Pie Sector', 'Kipande cha Darasa',
      `In a class of ${totalLearners} learners, ${part} walk to school. What angle represents walkers on a pie chart?`,
      `Katika darasa la wanafunzi ${totalLearners}, ${part} hutembea kwenda shule. Pembe yao kwenye chati ya duara ni ipi?`,
      [`${pieAngle}°`, `${pieAngle * 2}°`, `${Math.round(pieAngle / 2)}°`],
      [`${pieAngle}°`, `${pieAngle * 2}°`, `${Math.round(pieAngle / 2)}°`],
      `Use (${part}/${totalLearners}) × 360°.`, `Tumia (${part}/${totalLearners}) × 360°.`,
      `(${part}/${totalLearners}) × 360° = ${pieAngle}°.`, `(${part}/${totalLearners}) × 360° = ${pieAngle}°.`,
      fb('pie-double', 'Check your fraction before multiplying by 360°.', 'Hakikisha sehemu yako kabla ya kuzidisha kwa 360°.', 'pie-half', 'Simplify the fraction carefully.', 'Rahisisha sehemu kwa makini.')),
    mcq('gb-2', 'guardian-bridge', '5.1b', 'Rainfall Bar Difference', 'Tofauti ya Mvua',
      `A bar graph shows April had ${40 * s} mm of rain and June had ${15 * s} mm. How much more rain fell in April?`,
      `Grafu inaonyesha Aprili kulikuwa na mm ${40 * s} za mvua na Juni mm ${15 * s}. Aprili ilizidi kwa mm ngapi?`,
      [`${25 * s} mm`, `${55 * s} mm`, `${20 * s} mm`],
      [`mm ${25 * s}`, `mm ${55 * s}`, `mm ${20 * s}`],
      'Subtract June from April.', 'Toa Juni kutoka Aprili.',
      `${40 * s} − ${15 * s} = ${25 * s} mm.`, `${40 * s} − ${15 * s} = mm ${25 * s}.`,
      fb('bar-add', 'Difference means subtract, not add.', 'Tofauti ni kutoa, si kujumlisha.', 'bar-arith', 'Recheck the subtraction.', 'Kagua utoaji tena.')),
    mcq('gb-3', 'guardian-bridge', '5.1d', 'Travel Graph Speed', 'Kasi Kwenye Grafu ya Safari',
      `A bus covers ${distKm} km in ${timeHr === 1 ? '1 hour' : `${timeHr} hours`} on a travel graph. What is its average speed?`,
      `Basi linasafiri km ${distKm} kwa saa ${timeHr} kwenye grafu. Kasi yake ya wastani ni ipi?`,
      [
        `${Math.round(distKm / timeHr)} km/h`,
        `${timeHr === 1 ? Math.round(distKm / 2) : distKm * timeHr} km/h`,
        `${distKm + timeHr} km/h`,
      ],
      [
        `km/h ${Math.round(distKm / timeHr)}`,
        `km/h ${timeHr === 1 ? Math.round(distKm / 2) : distKm * timeHr}`,
        `km/h ${distKm + timeHr}`,
      ],
      'Speed = distance ÷ time.', 'Kasi = umbali ÷ muda.',
      `${distKm} ÷ ${timeHr} = ${Math.round(distKm / timeHr)} km/h.`, `${distKm} ÷ ${timeHr} = km/h ${Math.round(distKm / timeHr)}.`,
      fb(
        timeHr === 1 ? 'speed-halved' : 'speed-mul',
        timeHr === 1 ? 'For 1 hour, speed equals distance — do not halve it.' : 'Divide distance by time.',
        timeHr === 1 ? 'Kwa saa 1, kasi ni sawa na umbali — usiigawe nusu.' : 'Gawanya umbali kwa muda.',
        'speed-add',
        'Do not add distance and time.',
        'Usijumlishe umbali na muda.'
      )),
    mcq('gb-4', 'guardian-bridge', '5.1a', 'Library Pictograph Total', 'Jumla ya Vitabu',
      `Each book icon on a chart represents ${5 * s} books. How many books do 4 icons represent?`,
      `Kila picha ya kitabu inawakilisha vitabu ${5 * s}. Picha 4 zinawakilisha vitabu vingapi?`,
      [String(20 * s), String(5 * s + 4), String(15 * s)],
      [String(20 * s), String(5 * s + 4), String(15 * s)],
      'Multiply 4 by the key value.', 'Zidisha 4 kwa thamani ya ufunguo.',
      `4 × ${5 * s} = ${20 * s} books.`, `4 × ${5 * s} = vitabu ${20 * s}.`,
      fb('picto-add', 'Multiply instead of adding.', 'Zidisha badala ya kujumlisha.', 'picto-3', 'There are 4 icons, not 3.', 'Kuna picha 4, si 3.')),
    shp('gb-shp-1', 'guardian-bridge', '5.1c', 'Half Circle Angle', 'Pembe ya Nusu Duara',
      `On a pie chart, half of the farm grows maize. How many degrees is the maize sector?`,
      `Kwenye chati ya duara, nusu ya shamba inalimwa mahindi. Kipande cha mahindi kina nyuzi ngapi?`,
      ['180', '180°'],
      'Find 1/2 of 360°.', 'Tafuta 1/2 ya 360°.',
      '360° ÷ 2 = 180°.', '360° ÷ 2 = 180°.'),
    shp('gb-shp-2', 'guardian-bridge', '5.1a', 'Missing Frequency', 'Marudio Yaliyokosekana',
      `Total learners surveyed is ${30 * s}. If ${12 * s} chose football and ${8 * s} chose netball, how many chose volleyball?`,
      `Jumla ya wanafunzi ni ${30 * s}. Kama ${12 * s} walichagua mpira wa miguu na ${8 * s} netiboli, wangapi walichagua voliboli?`,
      [String(10 * s)],
      'Add the two known counts and subtract from the total.', 'Jumlisha idadi mbili zinazojulikana kisha utoe kutoka jumla.',
      `${30 * s} − (${12 * s} + ${8 * s}) = ${10 * s}.`, `${30 * s} − (${12 * s} + ${8 * s}) = ${10 * s}.`),
  ];
}

export const DATA_DUNES_EXTRA_GATE_ITEMS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildDataDunesExtras('gentle'),
  standard: buildDataDunesExtras('standard'),
  challenge: buildDataDunesExtras('challenge'),
};
