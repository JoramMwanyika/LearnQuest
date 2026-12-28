import type { QuestActivityItem } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import { normalizeQuestionSignature } from './numberDockGenerator';
import {
  CHECKPOINTS,
  NAMES,
  TOWNS,
  makeActivity,
  makeUniqueMcq,
  seededRand,
} from './shared';

/**
 * Data Dunes (Grade 7 Mathematics — KICD 2021 DRAFT)
 * Strand 5.0: Data Handling and Probability
 *   - 5.1 Data Handling (5.1a–5.1k: meaning, collecting, frequency tables,
 *     scales, pictographs, bar graphs, pie charts, line graphs, travel graphs)
 * NOTE: The 2021 draft body has NO Probability sub-strand under Strand 5.0.
 */
const STRAND = '5.0 Data Handling and Probability';
const SUB = '5.1 Data Handling';

type OutcomeTag =
  | '5.1a' | '5.1b' | '5.1c' | '5.1d' | '5.1e' | '5.1f' | '5.1g' | '5.1h' | '5.1i' | '5.1j' | '5.1k';

const OUTCOME_TEXT: Record<OutcomeTag, string> = {
  '5.1a': 'State the meaning of data in learning situations',
  '5.1b': 'Collect data from different situations',
  '5.1c': 'Draw frequency distribution table of data from different situations',
  '5.1d': 'Determine suitable scale for graphs',
  '5.1e': 'Draw pictographs of data from real life situations',
  '5.1f': 'Draw bar graphs of data from different situations',
  '5.1g': 'Interpret bar graphs of data from real life situations',
  '5.1h': 'Draw pie charts of data from real life situations',
  '5.1i': 'Interpret pie charts of data from real life situations',
  '5.1j': 'Draw a line graph of data from different situations',
  '5.1k': 'Interpret travel graphs from real life situations',
};

const OUTCOMES: OutcomeTag[] = [
  '5.1a', '5.1b', '5.1c', '5.1d', '5.1e', '5.1f', '5.1g', '5.1h', '5.1i', '5.1j', '5.1k',
];

function buildTierItems(tier: AdaptiveTier, targetPerOutcome = 10): QuestActivityItem[] {
  const seed = tier === 'gentle' ? 11111 : tier === 'standard' ? 12227 : 13337;
  const rand = seededRand(seed);
  const diff = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const prefix = tier === 'gentle' ? 'dd-g' : tier === 'standard' ? 'dd-s' : 'dd-c';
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

  const datasets = ['attendance', 'rainfall', 'mango harvest', 'book loans', 'tree seedlings', 'milk litres', 'bus fares', 'quiz marks', 'steps walked', 'bottles recycled'];
  const datasetsSw = ['mahudhurio', 'mvua', 'mavuno ya maembe', 'vitabu vilivyoazimwa', 'miche ya miti', 'lita za maziwa', 'nauli za basi', 'alama za jaribio', 'hatua zilizotembelewa', 'chupa zilizorejelewa'];

  for (const outcome of OUTCOMES) {
    let count = 0;
    let guard = 0;
    while (count < targetPerOutcome && guard < 400) {
      guard += 1;
      const cp = CHECKPOINTS[items.length % CHECKPOINTS.length];
      const name = NAMES[(count + seq) % NAMES.length];
      const town = TOWNS[(count + seq * 2) % TOWNS.length];
      const ds = datasets[count % datasets.length];
      const dsSw = datasetsSw[count % datasetsSw.length];
      const id = `${prefix}-${seq}`;
      let candidate: QuestActivityItem | null = null;

      if (outcome === '5.1a') {
        const val = 10 + count * 3;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Meaning of Data', topicSw: 'Maana ya Data',
          prompt: `${name} records ${val} daily values of ${ds} in ${town}. What are these collected facts and figures called?`,
          promptSw: `${name} anaandika thamani ${val} za ${dsSw} mjini ${town}. Taarifa na namba hizi zilizokusanywa huitwa nini?`,
          hint: 'Collected facts, counts, or measurements used for study are called...',
          hintSw: 'Taarifa, hesabu, au vipimo vilivyokusanywa huitwa...',
          explanation: 'Data is a collection of facts, observations, or numbers gathered for analysis.',
          explanationSw: 'Data ni mkusanyiko wa taarifa au namba zilizokusanywa kwa ajili ya uchambuzi.',
          mcq: makeUniqueMcq('Data', 'Data', [
            { en: 'Perimeter', sw: 'Mzingo', id: 'confused-data-perimeter', whyEn: 'Perimeter measures distance around a shape, not collected facts.', whySw: 'Mzingo ni urefu kuzunguka umbo, si data.' },
            { en: 'Quotient', sw: 'Hisa (Quotient)', id: 'confused-data-quotient', whyEn: 'Quotient is the result of division.', whySw: 'Hisa ni matokeo ya kugawanya.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1b') {
        const n1 = 5 + count * 2;
        const n2 = 7 + count;
        const n3 = 4 + (count % 5);
        const total = n1 + n2 + n3;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Collecting Data', topicSw: 'Kukusanya Data',
          prompt: `A class records ${ds} over 3 days: ${n1}, ${n2}, and ${n3}. How many items were recorded in total?`,
          promptSw: `Darasa linaandika ${dsSw} kwa siku 3: ${n1}, ${n2}, na ${n3}. Jumla ni vitu vingapi?`,
          hint: 'Add the three daily counts together.',
          hintSw: 'Jumlisha hesabu za siku zote tatu.',
          explanation: `${n1} + ${n2} + ${n3} = ${total}.`,
          explanationSw: `${n1} + ${n2} + ${n3} = ${total}.`,
          mcq: makeUniqueMcq(String(total), String(total), [
            { en: String(total - n3), sw: String(total - n3), id: 'missed-last-entry', whyEn: 'Include all three days when finding the total.', whySw: 'Jumuisha siku zote tatu.' },
            { en: String(total + 2), sw: String(total + 2), id: 'tally-count-error', whyEn: 'Recount the sum carefully.', whySw: 'Hesabu tena jumla kwa makini.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1c') {
        const target = 2 + (guard % 4);
        const freq = 3 + (guard % 4);
        const sample: number[] = Array.from({ length: freq }, () => target);
        for (let i = 0; i < 4 + (guard % 3); i += 1) sample.push(target + 1 + ((i + guard) % 3));
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Frequency Tables', topicSw: 'Jedwali la Marudio',
          prompt: `In the tally list [${sample.join(', ')}], what is the frequency of ${target}?`,
          promptSw: `Katika orodha [${sample.join(', ')}], marudio (frequency) ya ${target} ni mangapi?`,
          hint: 'Frequency means how many times a value appears in the list.',
          hintSw: 'Marudio ni mara ngapi thamani fulani inaonekana.',
          explanation: `The number ${target} appears ${freq} times.`,
          explanationSw: `Namba ${target} inaonekana mara ${freq}.`,
          mcq: makeUniqueMcq(String(freq), String(freq), [
            { en: String(sample.length), sw: String(sample.length), id: 'total-instead-of-frequency', whyEn: 'That is the total count of all values, not the frequency of one value.', whySw: 'Hiyo ni jumla ya data zote, si marudio ya thamani moja.' },
            { en: String(freq + 1), sw: String(freq + 1), id: 'frequency-off-by-one', whyEn: `Count each occurrence of ${target} one by one.`, whySw: `Hesabu ${target} moja moja.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1d') {
        const maxVal = (tier === 'gentle' ? 40 : tier === 'standard' ? 100 : 250) + count * 10;
        const unit = tier === 'gentle' ? 10 : tier === 'standard' ? 20 : 50;
        const steps = Math.ceil(maxVal / unit);
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Choosing Graph Scales', topicSw: 'Kuchagua Kipimo cha Grafu',
          prompt: `A bar graph axis must show ${ds} up to ${maxVal} using a scale of 1 cm = ${unit} units. At least how many cm high must the axis be?`,
          promptSw: `Mhimili wa grafu ya mihimili unaonyesha ${dsSw} hadi ${maxVal} kwa kipimo 1 cm = ${unit}. Mhimili unapaswa kuwa na urefu wa angalau cm ngapi?`,
          hint: `Divide ${maxVal} by ${unit}.`,
          hintSw: `Gawanya ${maxVal} kwa ${unit}.`,
          explanation: `${maxVal} ÷ ${unit} = ${steps} cm.`,
          explanationSw: `${maxVal} ÷ ${unit} = ${steps} cm.`,
          mcq: makeUniqueMcq(`${steps} cm`, `${steps} cm`, [
            { en: `${steps + 3} cm`, sw: `${steps + 3} cm`, id: 'scale-division-high', whyEn: 'Check how many full steps of the scale reach the maximum value.', whySw: 'Gawanya thamani kubwa kwa kipimo.' },
            { en: `${Math.max(1, steps - 2)} cm`, sw: `${Math.max(1, steps - 2)} cm`, id: 'scale-too-short', whyEn: 'That axis is too short to fit the largest value.', whySw: 'Mhimili huo ni mfupi sana.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1e') {
        const iconVal = 2 + (count % 5);
        const icons = 3 + (count % 6);
        const ans = iconVal * icons;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Reading Pictographs', topicSw: 'Kusoma Piktografu',
          prompt: `On a pictograph of ${ds} in ${town}, 1 symbol represents ${iconVal} items. How many items do ${icons} symbols represent?`,
          promptSw: `Kwenye piktografu ya ${dsSw} mjini ${town}, alama 1 inawakilisha vitu ${iconVal}. Alama ${icons} zinawakilisha vitu vingapi?`,
          hint: 'Multiply the number of symbols by the value of one symbol.',
          hintSw: 'Zidisha idadi ya alama kwa thamani ya alama moja.',
          explanation: `${icons} × ${iconVal} = ${ans} items.`,
          explanationSw: `${icons} × ${iconVal} = vitu ${ans}.`,
          mcq: makeUniqueMcq(String(ans), String(ans), [
            { en: String(icons + iconVal), sw: String(icons + iconVal), id: 'added-pictograph-key', whyEn: 'Multiply by the key value, do not add it.', whySw: 'Zidisha kwa thamani ya ufunguo, usijumlishe.' },
            { en: String(ans + iconVal), sw: String(ans + iconVal), id: 'extra-symbol-counted', whyEn: `Count exactly ${icons} symbols.`, whySw: `Hesabu alama ${icons} pekee.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1f') {
        const val = 10 + count * 5;
        const unit = 5;
        const height = val / unit;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Drawing Bar Graphs', topicSw: 'Kuchora Grafu za Mihimili',
          prompt: `Using 1 cm = ${unit} units on a bar graph for ${ds}, how tall is a bar representing ${val}?`,
          promptSw: `Kwa kipimo 1 cm = ${unit} kwenye grafu ya mihimili ya ${dsSw}, mhimili wa thamani ${val} utakuwa na urefu gani?`,
          hint: `Divide ${val} by ${unit}.`,
          hintSw: `Gawanya ${val} kwa ${unit}.`,
          explanation: `${val} ÷ ${unit} = ${height} cm.`,
          explanationSw: `${val} ÷ ${unit} = ${height} cm.`,
          mcq: makeUniqueMcq(`${height} cm`, `${height} cm`, [
            { en: `${val * unit} cm`, sw: `${val * unit} cm`, id: 'multiplied-instead-of-scale-div', whyEn: 'Divide by the scale unit to get bar height in cm.', whySw: 'Gawanya kwa kipimo kupata urefu kwa cm.' },
            { en: `${height + 2} cm`, sw: `${height + 2} cm`, id: 'bar-height-slip', whyEn: `Check ${val} ÷ ${unit}.`, whySw: `Angalia ${val} ÷ ${unit}.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1g') {
        const mon = 12 + count * 2;
        const tue = mon + 4 + (count % 5);
        const diffVal = tue - mon;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Interpreting Bar Graphs', topicSw: 'Kutafsiri Grafu za Mihimili',
          prompt: `A bar graph shows ${ds}: Monday = ${mon}, Tuesday = ${tue}. How many more were recorded on Tuesday than Monday?`,
          promptSw: `Grafu inaonyesha ${dsSw}: Jumatatu = ${mon}, Jumanne = ${tue}. Jumanne ilizidi Jumatatu kwa ngapi?`,
          hint: 'Subtract Monday from Tuesday.',
          hintSw: 'Toa Jumatatu kutoka Jumanne.',
          explanation: `${tue} − ${mon} = ${diffVal}.`,
          explanationSw: `${tue} − ${mon} = ${diffVal}.`,
          mcq: makeUniqueMcq(String(diffVal), String(diffVal), [
            { en: String(mon + tue), sw: String(mon + tue), id: 'added-instead-of-diff', whyEn: 'Find the difference by subtracting, not adding.', whySw: 'Tafuta tofauti kwa kutoa, si kujumlisha.' },
            { en: String(diffVal + 3), sw: String(diffVal + 3), id: 'bar-diff-slip', whyEn: `Recalculate ${tue} − ${mon}.`, whySw: `Kokotoa tena ${tue} − ${mon}.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1h') {
        const total = 36 + count * 12;
        const part = Math.max(3, Math.floor(total / (3 + (count % 4))));
        const angle = Number(((part / total) * 360).toFixed(1));
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Drawing Pie Charts', topicSw: 'Kuchora Chati za Pai',
          prompt: `In a survey of ${total} learners, ${part} chose ${ds}. What sector angle represents them on a pie chart?`,
          promptSw: `Katika utafiti wa wanafunzi ${total}, ${part} walichagua ${dsSw}. Pembe ya sekta kwenye chati ya pai ni ipi?`,
          hint: 'Sector angle = (part ÷ total) × 360°.',
          hintSw: 'Pembe = (sehemu ÷ jumla) × 360°.',
          explanation: `(${part} ÷ ${total}) × 360° = ${angle}°.`,
          explanationSw: `(${part} ÷ ${total}) × 360° = ${angle}°.`,
          mcq: makeUniqueMcq(`${angle}°`, `${angle}°`, [
            { en: `${Number(((part / total) * 180).toFixed(1))}°`, sw: `${Number(((part / total) * 180).toFixed(1))}°`, id: 'used-180-for-pie', whyEn: 'A full pie chart circle is 360°, not 180°.', whySw: 'Chati ya pai kamili ni 360°, si 180°.' },
            { en: `${Number((angle + 15).toFixed(1))}°`, sw: `${Number((angle + 15).toFixed(1))}°`, id: 'pie-angle-calc-error', whyEn: 'Check (part / total) × 360° carefully.', whySw: 'Angalia tena (sehemu / jumla) × 360°.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1i') {
        const angles = [30, 45, 60, 72, 90, 120, 150, 180, 108, 144];
        const ang = angles[guard % angles.length];
        const total = 120 + guard * 20;
        const ans = Number(((ang / 360) * total).toFixed(1));
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Interpreting Pie Charts', topicSw: 'Kutafsiri Chati za Pai',
          prompt: `A pie chart represents ${total} items of ${ds}. How many items are in a sector of ${ang}°?`,
          promptSw: `Chati ya pai inawakilisha vitu ${total} vya ${dsSw}. Kuna vitu vingapi katika sekta ya ${ang}°?`,
          hint: 'Items = (sector angle ÷ 360°) × total.',
          hintSw: 'Vitu = (pembe ÷ 360°) × jumla.',
          explanation: `(${ang} ÷ 360) × ${total} = ${ans}.`,
          explanationSw: `(${ang} ÷ 360) × ${total} = ${ans}.`,
          mcq: makeUniqueMcq(String(ans), String(ans), [
            { en: String(Number(((ang / 180) * total).toFixed(1))), sw: String(Number(((ang / 180) * total).toFixed(1))), id: 'pie-interp-used-180', whyEn: 'Divide the sector angle by 360°, not 180°.', whySw: 'Gawanya pembe kwa 360°, si 180°.' },
            { en: String(ang), sw: String(ang), id: 'angle-mistaken-for-count', whyEn: 'Do not confuse degrees with the number of items.', whySw: 'Usichanganye nyuzi na idadi ya vitu.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '5.1j') {
        const y1 = 10 + count * 3;
        const y2 = y1 + 8 + Math.floor(rand() * 6);
        const inc = y2 - y1;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Line Graphs', topicSw: 'Grafu za Mistari',
          prompt: `A line graph for ${ds} rises from ${y1} at 8:00 AM to ${y2} at 10:00 AM. By how much did it increase?`,
          promptSw: `Grafu ya mstari ya ${dsSw} inapanda kutoka ${y1} saa 2 asubuhi hadi ${y2} saa 4 asubuhi. Iliongezeka kwa kiasi gani?`,
          hint: 'Subtract the earlier reading from the later reading.',
          hintSw: 'Toa usomaji wa awali kutoka wa mwisho.',
          explanation: `${y2} − ${y1} = ${inc}.`,
          explanationSw: `${y2} − ${y1} = ${inc}.`,
          mcq: makeUniqueMcq(String(inc), String(inc), [
            { en: String(y1 + y2), sw: String(y1 + y2), id: 'added-line-readings', whyEn: 'Increase is the difference (later − earlier).', whySw: 'Ongezeko ni tofauti (mwisho − awali).' },
            { en: String(inc + 2), sw: String(inc + 2), id: 'line-graph-slip', whyEn: `Recalculate ${y2} − ${y1}.`, whySw: `Kokotoa tena ${y2} − ${y1}.` },
          ]),
          difficulty: diff,
        });
      } else {
        // 5.1k Travel graphs
        const dist = 40 + count * 15;
        const hrs = 2 + (count % 3);
        const speed = Number((dist / hrs).toFixed(1));
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: SUB, outcomeCode: outcome, outcomeText: OUTCOME_TEXT[outcome],
          topic: 'Interpreting Travel Graphs', topicSw: 'Kutafsiri Grafu za Safari',
          prompt: `On a travel graph from ${town}, a bus moves steadily ${dist} km in ${hrs} hours. What is its speed?`,
          promptSw: `Kwenye grafu ya safari kutoka ${town}, basi linasafiri ${dist} km kwa saa ${hrs}. Kasi yake ni ipi?`,
          hint: 'Speed = distance ÷ time.',
          hintSw: 'Kasi = umbali ÷ muda.',
          explanation: `${dist} ÷ ${hrs} = ${speed} km/h.`,
          explanationSw: `${dist} ÷ ${hrs} = ${speed} km/h.`,
          mcq: makeUniqueMcq(`${speed} km/h`, `${speed} km/h`, [
            { en: `${dist * hrs} km/h`, sw: `${dist * hrs} km/h`, id: 'multiplied-dist-time', whyEn: 'Divide distance by time to find speed.', whySw: 'Gawanya umbali kwa muda kupata kasi.' },
            { en: `${Number((speed + 5).toFixed(1))} km/h`, sw: `${Number((speed + 5).toFixed(1))} km/h`, id: 'travel-speed-slip', whyEn: `Check ${dist} ÷ ${hrs}.`, whySw: `Angalia ${dist} ÷ ${hrs}.` },
          ]),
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

export const GENERATED_DATA_DUNES_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildTierItems('gentle', 10),
  standard: buildTierItems('standard', 10),
  challenge: buildTierItems('challenge', 10),
};
