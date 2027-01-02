import type { QuestActivityItem } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import { normalizeQuestionSignature } from './numberDockGenerator';
import {
  CHECKPOINTS,
  TOWNS,
  fmt,
  makeActivity,
  makeUniqueMcq,
  seededRand,
} from './shared';

/**
 * Ratio Reef (name kept) — Grade 7 Mathematics, KICD 2021 DRAFT
 * Strand 3.0: Measurements
 *   - 3.1 Pythagorean Relationship
 *   - 3.2 Length
 *   - 3.3 Area
 *   - 3.4 Volume and Capacity
 *   - 3.5 Time, Distance and Speed
 *   - 3.6 Temperature
 *   - 3.7 Money
 */
const STRAND = '3.0 Measurements';

type OutcomeTag =
  | '3.1c' | '3.2a' | '3.2c' | '3.3b' | '3.3c' | '3.4b' | '3.4c'
  | '3.5e' | '3.5f' | '3.6d' | '3.7a' | '3.7b' | '3.7c' | '3.7d';

const META: Record<OutcomeTag, { sub: string; text: string }> = {
  '3.1c': { sub: '3.1 Pythagorean Relationship', text: 'Apply Pythagorean relationship to real life situations' },
  '3.2a': { sub: '3.2 Length', text: 'Convert units of length involving cm, dm, m, Dm, Hm' },
  '3.2c': { sub: '3.2 Length', text: 'Work out the perimeter of plane figures' },
  '3.3b': { sub: '3.3 Area', text: 'Work out area of rectangle, parallelogram, rhombus and trapezium' },
  '3.3c': { sub: '3.3 Area', text: 'Work out the area of circles' },
  '3.4b': { sub: '3.4 Volume and Capacity', text: 'Convert metre cube (m³) into centimetre cube (cm³) and vice versa' },
  '3.4c': { sub: '3.4 Volume and Capacity', text: 'Work out the volume of cubes, cuboids and cylinders' },
  '3.5e': { sub: '3.5 Time, Distance and Speed', text: 'Work out speed in km/h and m/s' },
  '3.5f': { sub: '3.5 Time, Distance and Speed', text: 'Convert speed between km/h and m/s' },
  '3.6d': { sub: '3.6 Temperature', text: 'Convert temperature from degrees Celsius to Kelvin and vice versa' },
  '3.7a': { sub: '3.7 Money', text: 'Work out profit and loss in real life situations' },
  '3.7b': { sub: '3.7 Money', text: 'Calculate percentage profit and loss in different situations' },
  '3.7c': { sub: '3.7 Money', text: 'Calculate discount and percentage discount' },
  '3.7d': { sub: '3.7 Money', text: 'Calculate commission and percentage commission' },
};

const OUTCOMES = Object.keys(META) as OutcomeTag[];
const TRIPLES: Array<[number, number, number]> = [
  [3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17],
  [12, 16, 20], [15, 20, 25], [10, 24, 26], [7, 24, 25], [18, 24, 30],
];

function buildTierItems(tier: AdaptiveTier, targetPerOutcome = 8): QuestActivityItem[] {
  const seed = tier === 'gentle' ? 14111 : tier === 'standard' ? 15227 : 16337;
  const rand = seededRand(seed);
  const diff = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const prefix = tier === 'gentle' ? 'rr-g' : tier === 'standard' ? 'rr-s' : 'rr-c';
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
    const info = META[outcome];
    while (count < targetPerOutcome && guard < 400) {
      guard += 1;
      const cp = CHECKPOINTS[items.length % CHECKPOINTS.length];
      const town = TOWNS[(count + seq) % TOWNS.length];
      const id = `${prefix}-${seq}`;
      let candidate: QuestActivityItem | null = null;

      if (outcome === '3.1c') {
        const [a, b, c] = TRIPLES[(count + guard) % TRIPLES.length];
        const scale = 1 + Math.floor(guard / TRIPLES.length);
        const sa = a * scale;
        const sb = b * scale;
        const sc = c * scale;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Pythagorean Relationship', topicSw: 'Uhusiano wa Pythagoras',
          prompt: `A support wire in ${town} stretches from a wall forming a right triangle with base ${sa} m and height ${sb} m. What is the length of the support wire (hypotenuse)?`,
          promptSw: `Waya wa tegemeo mjini ${town} umetegemezwa ukutani na kuunda pembetatu mraba yenye kitako ${sa} m na kimo ${sb} m. Urefu wa waya huo ni upi?`,
          hint: 'Use a² + b² = c² and take the square root.',
          hintSw: 'Tumia a² + b² = c² kisha uchukue kipeuo cha pili.',
          explanation: `${sa}² + ${sb}² = ${sa * sa + sb * sb} = ${sc}², so hypotenuse = ${sc} m.`,
          explanationSw: `${sa}² + ${sb}² = ${sc}², hivyo waya wa tegemeo = ${sc} m.`,
          mcq: makeUniqueMcq(`${sc} m`, `${sc} m`, [
            { en: `${sa + sb} m`, sw: `${sa + sb} m`, id: 'added-sides-pythagoras', whyEn: 'Square the sides and add before taking the square root.', whySw: 'Piga mraba pande kwanza kabla ya kujumlisha.' },
            { en: `${sc + 2} m`, sw: `${sc + 2} m`, id: 'hypotenuse-estimate-error', whyEn: 'Check √(a² + b²).', whySw: 'Angalia √(a² + b²).' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.2a') {
        const m = 2 + count * 3 + (tier === 'challenge' ? 15 : 0);
        const cm = m * 100;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Converting Length', topicSw: 'Kubadili Vipimo vya Urefu',
          prompt: `Convert ${m} m into centimetres (cm).`,
          promptSw: `Badili ${m} m kuwa sentimita (cm).`,
          hint: '1 metre = 100 centimetres.',
          hintSw: 'Mita 1 = sentimita 100.',
          explanation: `${m} × 100 = ${fmt(cm)} cm.`,
          explanationSw: `${m} × 100 = ${fmt(cm)} cm.`,
          mcq: makeUniqueMcq(`${fmt(cm)} cm`, `${fmt(cm)} cm`, [
            { en: `${fmt(m * 10)} cm`, sw: `${fmt(m * 10)} cm`, id: 'used-10-for-m-cm', whyEn: '1 m is 100 cm, not 10 cm (10 dm = 1 m).', whySw: 'Mita 1 ni 100 cm, si 10 cm.' },
            { en: `${fmt(m * 1000)} cm`, sw: `${fmt(m * 1000)} cm`, id: 'used-1000-for-m-cm', whyEn: '1 m is 100 cm, not 1,000 cm.', whySw: 'Mita 1 ni 100 cm, si 1,000 cm.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.2c') {
        const l = 8 + count * 3;
        const w = 5 + count;
        const p = 2 * (l + w);
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Perimeter', topicSw: 'Mzingo',
          prompt: `A rectangular garden in ${town} measures ${l} m by ${w} m. Find its perimeter.`,
          promptSw: `Bustani ya mstatili mjini ${town} ina urefu ${l} m na upana ${w} m. Tafuta mzingo wake.`,
          hint: 'Perimeter of a rectangle = 2 × (length + width).',
          hintSw: 'Mzingo wa mstatili = 2 × (urefu + upana).',
          explanation: `2 × (${l} + ${w}) = ${p} m.`,
          explanationSw: `2 × (${l} + ${w}) = ${p} m.`,
          mcq: makeUniqueMcq(`${p} m`, `${p} m`, [
            { en: `${l * w} m`, sw: `${l * w} m`, id: 'area-instead-of-perimeter', whyEn: 'That is the area (l × w), not the perimeter.', whySw: 'Hilo ni eneo, si mzingo.' },
            { en: `${l + w} m`, sw: `${l + w} m`, id: 'half-perimeter', whyEn: 'Remember to include all four sides.', whySw: 'Kumbuka pande zote nne.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.3b') {
        const b = 6 + count * 2;
        const h = 4 + count;
        const area = b * h;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Area of Parallelogram', topicSw: 'Eneo la Msambamba',
          prompt: `Find the area of a parallelogram with base ${b} cm and perpendicular height ${h} cm.`,
          promptSw: `Tafuta eneo la msambamba wenye kitako ${b} cm na kimo ${h} cm.`,
          hint: 'Area of parallelogram = base × height.',
          hintSw: 'Eneo la msambamba = kitako × kimo.',
          explanation: `${b} × ${h} = ${area} cm².`,
          explanationSw: `${b} × ${h} = ${area} cm².`,
          mcq: makeUniqueMcq(`${area} cm²`, `${area} cm²`, [
            { en: `${2 * (b + h)} cm²`, sw: `${2 * (b + h)} cm²`, id: 'perimeter-instead-of-area', whyEn: 'Multiply base by height to find area.', whySw: 'Zidisha kitako kwa kimo kupata eneo.' },
            { en: `${area / 2} cm²`, sw: `${area / 2} cm²`, id: 'halved-parallelogram-area', whyEn: 'Do not divide by 2 — that is for triangles.', whySw: 'Usigawanye kwa 2; hiyo ni ya pembetatu.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.3c') {
        const rad = 7 * (1 + (guard % 12));
        const area = (22 / 7) * rad * rad;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Area of Circles', topicSw: 'Eneo la Duara',
          prompt: `Using π = 22/7, find the area of a circular mat of radius ${rad} cm.`,
          promptSw: `Kwa kutumia π = 22/7, tafuta eneo la mkeka wa duara wenye nusu kipenyo ${rad} cm.`,
          hint: 'Area of a circle = πr².',
          hintSw: 'Eneo la duara = πr².',
          explanation: `(22/7) × ${rad} × ${rad} = ${fmt(area)} cm².`,
          explanationSw: `(22/7) × ${rad} × ${rad} = ${fmt(area)} cm².`,
          mcq: makeUniqueMcq(`${fmt(area)} cm²`, `${fmt(area)} cm²`, [
            { en: `${fmt(2 * (22 / 7) * rad)} cm²`, sw: `${fmt(2 * (22 / 7) * rad)} cm²`, id: 'circumference-instead-of-area', whyEn: '2πr is circumference; area is πr².', whySw: '2πr ni mzingo; eneo ni πr².' },
            { en: `${fmt(area + 22)} cm²`, sw: `${fmt(area + 22)} cm²`, id: 'circle-area-slip', whyEn: 'Recalculate (22/7) × r × r.', whySw: 'Kokotoa tena (22/7) × r × r.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.4b') {
        const m3 = 1 + count;
        const cm3 = m3 * 1_000_000;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Converting Volume Units', topicSw: 'Kubadili Vipimo vya Ujazo',
          prompt: `Convert ${m3} m³ into cm³.`,
          promptSw: `Badili ${m3} m³ kuwa cm³.`,
          hint: '1 m³ = 100 × 100 × 100 = 1,000,000 cm³.',
          hintSw: '1 m³ = 1,000,000 cm³.',
          explanation: `${m3} × 1,000,000 = ${fmt(cm3)} cm³.`,
          explanationSw: `${m3} × 1,000,000 = ${fmt(cm3)} cm³.`,
          mcq: makeUniqueMcq(`${fmt(cm3)} cm³`, `${fmt(cm3)} cm³`, [
            { en: `${fmt(m3 * 100)} cm³`, sw: `${fmt(m3 * 100)} cm³`, id: 'used-100-for-volume', whyEn: 'Volume uses 100³, not 100.', whySw: 'Ujazo hutumia 100³, si 100.' },
            { en: `${fmt(m3 * 10_000)} cm³`, sw: `${fmt(m3 * 10_000)} cm³`, id: 'used-area-factor-for-volume', whyEn: '10,000 is for area (m² to cm²), not volume.', whySw: '10,000 ni ya eneo, si ujazo.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.4c') {
        const l = 3 + guard;
        const w = 2 + (guard % 5);
        const h = 4 + (guard % 4);
        const vol = l * w * h;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Volume of Cuboids', topicSw: 'Ujazo wa Mche Mstatili',
          prompt: `Find the volume of a water tank cuboid measuring ${l} m × ${w} m × ${h} m.`,
          promptSw: `Tafuta ujazo wa tanki la maji lenye vipimo ${l} m × ${w} m × ${h} m.`,
          hint: 'Volume = length × width × height.',
          hintSw: 'Ujazo = urefu × upana × kimo.',
          explanation: `${l} × ${w} × ${h} = ${vol} m³.`,
          explanationSw: `${l} × ${w} × ${h} = ${vol} m³.`,
          mcq: makeUniqueMcq(`${vol} m³`, `${vol} m³`, [
            { en: `${l + w + h} m³`, sw: `${l + w + h} m³`, id: 'added-dimensions-volume', whyEn: 'Multiply the three dimensions instead of adding.', whySw: 'Zidisha vipimo vitatu, usijumlishe.' },
            { en: `${l * w} m³`, sw: `${l * w} m³`, id: 'forgot-height-volume', whyEn: 'Remember to multiply by height as well.', whySw: 'Kumbuka kuzidisha kwa kimo pia.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.5e') {
        const hrs = 2 + (count % 4);
        const speed = 30 + count * 10;
        const dist = speed * hrs;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Speed in km/h', topicSw: 'Kasi kwa km/h',
          prompt: `A matatu travels ${dist} km from ${town} in ${hrs} hours. What is its average speed?`,
          promptSw: `Matatu inasafiri ${dist} km kutoka ${town} kwa saa ${hrs}. Kasi yake ya wastani ni ipi?`,
          hint: 'Speed = distance ÷ time.',
          hintSw: 'Kasi = umbali ÷ muda.',
          explanation: `${dist} ÷ ${hrs} = ${speed} km/h.`,
          explanationSw: `${dist} ÷ ${hrs} = ${speed} km/h.`,
          mcq: makeUniqueMcq(`${speed} km/h`, `${speed} km/h`, [
            { en: `${dist * hrs} km/h`, sw: `${dist * hrs} km/h`, id: 'multiplied-d-t', whyEn: 'Divide distance by time.', whySw: 'Gawanya umbali kwa muda.' },
            { en: `${speed + 10} km/h`, sw: `${speed + 10} km/h`, id: 'speed-calc-slip', whyEn: `Check ${dist} ÷ ${hrs}.`, whySw: `Angalia ${dist} ÷ ${hrs}.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.5f') {
        const ms = 5 + count * 5;
        const kmh = Number(((ms * 18) / 5).toFixed(1));
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Converting Speed', topicSw: 'Kubadili Vipimo vya Kasi',
          prompt: `Convert ${ms} m/s into km/h.`,
          promptSw: `Badili ${ms} m/s kuwa km/h.`,
          hint: 'To convert m/s to km/h, multiply by 18/5 (or 3.6).',
          hintSw: 'Kubadili m/s kuwa km/h, zidisha kwa 18/5 (au 3.6).',
          explanation: `${ms} × 18/5 = ${kmh} km/h.`,
          explanationSw: `${ms} × 18/5 = ${kmh} km/h.`,
          mcq: makeUniqueMcq(`${kmh} km/h`, `${kmh} km/h`, [
            { en: `${Number(((ms * 5) / 18).toFixed(1))} km/h`, sw: `${Number(((ms * 5) / 18).toFixed(1))} km/h`, id: 'inverted-speed-factor', whyEn: 'Use 18/5 to go from m/s to km/h.', whySw: 'Tumia 18/5 kwenda kutoka m/s hadi km/h.' },
            { en: `${ms * 10} km/h`, sw: `${ms * 10} km/h`, id: 'used-10-for-speed', whyEn: '1 m/s equals 3.6 km/h, not 10 km/h.', whySw: '1 m/s = 3.6 km/h, si 10 km/h.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.6d') {
        const c = 10 + count * 5 + (tier === 'challenge' ? 12 : 0);
        const k = c + 273;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Celsius to Kelvin', topicSw: 'Selsiasi hadi Kelvin',
          prompt: `The midday temperature in ${town} is ${c}°C. What is this in Kelvin (K)? (Use K = °C + 273)`,
          promptSw: `Joto la mchana mjini ${town} ni ${c}°C. Hii ni Kelvin (K) ngapi? (K = °C + 273)`,
          hint: 'Add 273 to the Celsius temperature.',
          hintSw: 'Ongeza 273 kwenye joto la Selsiasi.',
          explanation: `${c} + 273 = ${k} K.`,
          explanationSw: `${c} + 273 = ${k} K.`,
          mcq: makeUniqueMcq(`${k} K`, `${k} K`, [
            { en: `${Math.abs(c - 273)} K`, sw: `${Math.abs(c - 273)} K`, id: 'subtracted-273', whyEn: 'Add 273 when converting °C to K.', whySw: 'Ongeza 273 unapobadili °C kuwa K.' },
            { en: `${c + 100} K`, sw: `${c + 100} K`, id: 'wrong-kelvin-offset', whyEn: 'The Kelvin offset is 273, not 100.', whySw: 'Tofauti ya Kelvin ni 273, si 100.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.7a') {
        const bp = 200 + count * 50;
        const profit = 40 + count * 20;
        const sp = bp + profit;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Profit and Loss', topicSw: 'Faida na Hasara',
          prompt: `A trader in ${town} buys a bag for KSh ${fmt(bp)} and sells it for KSh ${fmt(sp)}. What is the profit?`,
          promptSw: `Mfanyabiashara mjini ${town} ananunua begi kwa KSh ${fmt(bp)} na kuliuza kwa KSh ${fmt(sp)}. Faida ni ipi?`,
          hint: 'Profit = selling price − buying price.',
          hintSw: 'Faida = bei ya kuuza − bei ya kununua.',
          explanation: `KSh ${fmt(sp)} − KSh ${fmt(bp)} = KSh ${fmt(profit)}.`,
          explanationSw: `KSh ${fmt(sp)} − KSh ${fmt(bp)} = KSh ${fmt(profit)}.`,
          mcq: makeUniqueMcq(`KSh ${fmt(profit)}`, `KSh ${fmt(profit)}`, [
            { en: `KSh ${fmt(sp + bp)}`, sw: `KSh ${fmt(sp + bp)}`, id: 'added-bp-sp', whyEn: 'Subtract buying price from selling price.', whySw: 'Toa bei ya kununua kutoka bei ya kuuza.' },
            { en: `KSh ${fmt(profit + 20)}`, sw: `KSh ${fmt(profit + 20)}`, id: 'profit-slip', whyEn: `Check ${fmt(sp)} − ${fmt(bp)}.`, whySw: `Angalia ${fmt(sp)} − ${fmt(bp)}.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.7b') {
        const bp = 200 + count * 100;
        const pct = 10 + (count % 4) * 5;
        const profit = (bp * pct) / 100;
        const sp = bp + profit;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Percentage Profit', topicSw: 'Asilimia ya Faida',
          prompt: `A trader buys goods for KSh ${fmt(bp)} and sells them for KSh ${fmt(sp)}. Calculate the percentage profit.`,
          promptSw: `Mfanyabiashara ananunua bidhaa kwa KSh ${fmt(bp)} na kuziuza kwa KSh ${fmt(sp)}. Kokotoa asilimia ya faida.`,
          hint: '% Profit = (profit ÷ buying price) × 100%.',
          hintSw: 'Asilimia ya faida = (faida ÷ bei ya kununua) × 100%.',
          explanation: `(${profit} ÷ ${bp}) × 100% = ${pct}%.`,
          explanationSw: `(${profit} ÷ ${bp}) × 100% = ${pct}%.`,
          mcq: makeUniqueMcq(`${pct}%`, `${pct}%`, [
            { en: `${profit}%`, sw: `${profit}%`, id: 'profit-amount-as-percent', whyEn: 'Divide profit by buying price and multiply by 100.', whySw: 'Gawanya faida kwa bei ya kununua kisha zidisha kwa 100.' },
            { en: `${pct + 5}%`, sw: `${pct + 5}%`, id: 'pct-profit-slip', whyEn: 'Check (profit / buying price) × 100.', whySw: 'Angalia (faida / bei ya kununua) × 100.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '3.7c') {
        const mp = 500 + count * 100;
        const pct = 10 + (count % 3) * 5;
        const disc = (mp * pct) / 100;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Discount', topicSw: 'Punguzo',
          prompt: `A school uniform has a marked price of KSh ${fmt(mp)} with a ${pct}% discount. How much is the discount?`,
          promptSw: `Sare ya shule ina bei ya KSh ${fmt(mp)} na punguzo la ${pct}%. Punguzo ni KSh ngapi?`,
          hint: `Discount = (${pct}/100) × marked price.`,
          hintSw: `Punguzo = (${pct}/100) × bei ya awali.`,
          explanation: `(${pct}/100) × ${mp} = KSh ${fmt(disc)}.`,
          explanationSw: `Punguzo ni KSh ${fmt(disc)}.`,
          mcq: makeUniqueMcq(`KSh ${fmt(disc)}`, `KSh ${fmt(disc)}`, [
            { en: `KSh ${fmt(mp - disc)}`, sw: `KSh ${fmt(mp - disc)}`, id: 'final-price-instead-of-discount', whyEn: 'That is the price after discount, not the discount itself.', whySw: 'Hiyo ni bei baada ya punguzo, si punguzo lenyewe.' },
            { en: `KSh ${fmt(disc + 10)}`, sw: `KSh ${fmt(disc + 10)}`, id: 'discount-calc-slip', whyEn: 'Check the percentage calculation.', whySw: 'Angalia hesabu ya asilimia.' },
          ]),
          difficulty: diff,
        });
      } else {
        // 3.7d Commission
        const sales = 1000 + count * 500;
        const rate = 5 + (count % 3) * 5;
        const comm = (sales * rate) / 100;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Commission', topicSw: 'Kamisheni',
          prompt: `An agent in ${town} sells items worth KSh ${fmt(sales)} at ${rate}% commission. How much commission is earned?`,
          promptSw: `Wakala mjini ${town} anauza bidhaa za KSh ${fmt(sales)} kwa kamisheni ya ${rate}%. Anapata kamisheni ya KSh ngapi?`,
          hint: `Commission = (${rate}/100) × total sales.`,
          hintSw: `Kamisheni = (${rate}/100) × mauzo jumla.`,
          explanation: `(${rate}/100) × ${sales} = KSh ${fmt(comm)}.`,
          explanationSw: `Kamisheni ni KSh ${fmt(comm)}.`,
          mcq: makeUniqueMcq(`KSh ${fmt(comm)}`, `KSh ${fmt(comm)}`, [
            { en: `KSh ${fmt(sales - comm)}`, sw: `KSh ${fmt(sales - comm)}`, id: 'sales-minus-commission', whyEn: 'Commission is just the percentage earned on sales.', whySw: 'Kamisheni ni asilimia ya mauzo pekee.' },
            { en: `KSh ${fmt(comm + 50)}`, sw: `KSh ${fmt(comm + 50)}`, id: 'commission-slip', whyEn: `Recalculate ${rate}% of ${fmt(sales)}.`, whySw: `Kokotoa tena ${rate}% ya ${fmt(sales)}.` },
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

export const GENERATED_RATIO_REEF_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildTierItems('gentle', 8),
  standard: buildTierItems('standard', 8),
  challenge: buildTierItems('challenge', 8),
};
