import type { QuestActivityItem } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import { normalizeQuestionSignature } from './numberDockGenerator';
import {
  CHECKPOINTS,
  NAMES,
  makeActivity,
  makeUniqueMcq,
  seededRand,
} from './shared';

/**
 * Algebra Atoll — Grade 7 Mathematics, KICD 2021 DRAFT
 * Strand 2.0: Algebra
 *   - 2.1 Algebraic Expressions (2.1a–2.1c)
 *   - 2.2 Linear Equations (2.2a–2.2c)
 *   - 2.3 Linear Inequalities (2.3a–2.3e)
 */
const STRAND = '2.0 Algebra';

type OutcomeTag =
  | '2.1a' | '2.1b' | '2.1c'
  | '2.2a' | '2.2b' | '2.2c'
  | '2.3a' | '2.3b' | '2.3c' | '2.3d' | '2.3e';

const META: Record<OutcomeTag, { sub: string; text: string }> = {
  '2.1a': { sub: '2.1 Algebraic Expressions', text: 'Form algebraic expressions from real life situations' },
  '2.1b': { sub: '2.1 Algebraic Expressions', text: 'Form algebraic expressions from simple algebraic statements' },
  '2.1c': { sub: '2.1 Algebraic Expressions', text: 'Simplify algebraic expressions in real life situations' },
  '2.2a': { sub: '2.2 Linear Equations', text: 'Form linear equations in one unknown' },
  '2.2b': { sub: '2.2 Linear Equations', text: 'Solve linear equations in one unknown' },
  '2.2c': { sub: '2.2 Linear Equations', text: 'Apply linear equations in one unknown to real life situations' },
  '2.3a': { sub: '2.3 Linear Inequalities', text: 'Apply inequality symbols to inequality statements' },
  '2.3b': { sub: '2.3 Linear Inequalities', text: 'Form simple linear inequalities in one unknown' },
  '2.3c': { sub: '2.3 Linear Inequalities', text: 'Illustrate simple inequalities on a number line' },
  '2.3d': { sub: '2.3 Linear Inequalities', text: 'Form compound inequality statements in one unknown' },
  '2.3e': { sub: '2.3 Linear Inequalities', text: 'Illustrate compound inequalities in one unknown on a number line' },
};

const OUTCOMES = Object.keys(META) as OutcomeTag[];
const VARS = ['x', 'y', 'p', 'm', 'n', 'k'];

function buildTierItems(tier: AdaptiveTier, targetPerOutcome = 10): QuestActivityItem[] {
  const seed = tier === 'gentle' ? 17111 : tier === 'standard' ? 18227 : 19337;
  const rand = seededRand(seed);
  const diff = tier === 'gentle' ? 1 : tier === 'standard' ? 2 : 4;
  const prefix = tier === 'gentle' ? 'aa-g' : tier === 'standard' ? 'aa-s' : 'aa-c';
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
      const name = NAMES[(count + seq) % NAMES.length];
      const v = VARS[count % VARS.length];
      const id = `${prefix}-${seq}`;
      let candidate: QuestActivityItem | null = null;

      if (outcome === '2.1a') {
        const extra = 2 + count;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Forming Expressions', topicSw: 'Kuunda Misemo ya Aljebra',
          prompt: `${name} has ${v} mangoes and buys ${extra} more. Which expression shows the total mangoes?`,
          promptSw: `${name} ana maembe ${v} na ananunua ${extra} zaidi. Msemo upi unaonyesha jumla ya maembe?`,
          hint: '“More” means addition.',
          hintSw: '“Zaidi” inamaanisha kujumlisha.',
          explanation: `Starting with ${v} and adding ${extra} gives ${v} + ${extra}.`,
          explanationSw: `Kuanza na ${v} na kuongeza ${extra} kunatoa ${v} + ${extra}.`,
          mcq: makeUniqueMcq(`${v} + ${extra}`, `${v} + ${extra}`, [
            { en: `${v} − ${extra}`, sw: `${v} − ${extra}`, id: 'subtracted-instead-of-more', whyEn: 'Buying more increases the count, so add.', whySw: 'Kununua zaidi kunaongeza, hivyo jumlisha.' },
            { en: `${extra}${v}`, sw: `${extra}${v}`, id: 'multiplied-instead-of-add', whyEn: `${extra}${v} means multiplying, not adding ${extra}.`, whySw: `${extra}${v} ni kuzidisha, si kujumlisha.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.1b') {
        const k = 2 + (count % 5);
        const sub = 1 + count;
        const ans = `${k}${v} − ${sub}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Algebraic Statements', topicSw: 'Kauli za Aljebra',
          prompt: `Write as an algebraic expression: “${sub} less than ${k} times ${v}”.`,
          promptSw: `Andika kama msemo wa aljebra: “${sub} pungufu ya mara ${k} ya ${v}”.`,
          hint: 'First multiply by ' + k + ', then subtract ' + sub + '.',
          hintSw: `Kwanza zidisha kwa ${k}, kisha utoe ${sub}.`,
          explanation: `“${k} times ${v}” is ${k}${v}; “${sub} less than” subtracts ${sub}: ${ans}.`,
          explanationSw: `Msemo sahihi ni ${ans}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: `${sub} − ${k}${v}`, sw: `${sub} − ${k}${v}`, id: 'reversed-less-than', whyEn: '“a less than b” means b − a, not a − b.', whySw: '“a pungufu ya b” ni b − a.' },
            { en: `${k}${v} + ${sub}`, sw: `${k}${v} + ${sub}`, id: 'added-for-less-than', whyEn: '“Less than” means subtract.', whySw: '“Pungufu ya” inamaanisha kutoa.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.1c') {
        const a = 2 + count;
        const b = 3 + (count % 5);
        const c = 1 + (count % 4);
        const coef = a + b;
        const ans = `${coef}${v} + ${c}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Simplifying Expressions', topicSw: 'Kurahisisha Misemo',
          prompt: `Simplify: ${a}${v} + ${b}${v} + ${c}.`,
          promptSw: `Rahisisha: ${a}${v} + ${b}${v} + ${c}.`,
          hint: 'Combine only like terms (the terms with ' + v + ').',
          hintSw: `Unganisha vifungu vinavyofanana pekee (vya ${v}).`,
          explanation: `${a}${v} + ${b}${v} = ${coef}${v}, so the simplified form is ${ans}.`,
          explanationSw: `Jibu rahisi ni ${ans}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: `${coef + c}${v}`, sw: `${coef + c}${v}`, id: 'combined-unlike-terms', whyEn: 'Do not combine the constant with the variable term.', whySw: 'Usiunganishe namba bila herufi na kifungu cha herufi.' },
            { en: `${a * b}${v} + ${c}`, sw: `${a * b}${v} + ${c}`, id: 'multiplied-coefficients', whyEn: 'Add the coefficients of like terms, do not multiply.', whySw: 'Jumlisha vizidishi vya vifungu vinavyofanana.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.2a') {
        const add = 3 + count;
        const total = 15 + count * 2;
        const ans = `${v} + ${add} = ${total}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Forming Linear Equations', topicSw: 'Kuunda Milinganyo',
          prompt: `When ${add} is added to a number ${v}, the result is ${total}. Which equation matches?`,
          promptSw: `Unapoongeza ${add} kwenye namba ${v}, unapata ${total}. Mlinganyo upi ni sahihi?`,
          hint: 'Translate “is” as “=”.',
          hintSw: 'Tafsiri “unapata” kama “=”.',
          explanation: `${v} + ${add} = ${total}.`,
          explanationSw: `${v} + ${add} = ${total}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: `${v} − ${add} = ${total}`, sw: `${v} − ${add} = ${total}`, id: 'wrong-sign-equation', whyEn: '“Added” uses +, not −.', whySw: '“Kuongeza” hutumia +, si −.' },
            { en: `${add}${v} = ${total}`, sw: `${add}${v} = ${total}`, id: 'mul-instead-of-add-eq', whyEn: 'Adding is +, not multiplication.', whySw: 'Kujumlisha ni +, si kuzidisha.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.2b') {
        const a = tier === 'gentle' ? 2 : 2 + (count % 4);
        const x = 3 + count;
        const b = 1 + (count % 6);
        const rhs = a * x + b;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Solving Linear Equations', topicSw: 'Kutatua Milinganyo',
          prompt: `Solve for ${v}: ${a}${v} + ${b} = ${rhs}.`,
          promptSw: `Tafuta thamani ya ${v}: ${a}${v} + ${b} = ${rhs}.`,
          hint: `Subtract ${b} from both sides, then divide by ${a}.`,
          hintSw: `Toa ${b} pande zote mbili, kisha gawanya kwa ${a}.`,
          explanation: `${a}${v} = ${rhs - b}, so ${v} = ${x}.`,
          explanationSw: `${a}${v} = ${rhs - b}, hivyo ${v} = ${x}.`,
          mcq: makeUniqueMcq(String(x), String(x), [
            { en: String(x + 2), sw: String(x + 2), id: 'equation-balance-error', whyEn: 'Check your subtraction and division on both sides.', whySw: 'Angalia kutoa na kugawanya pande zote mbili.' },
            { en: String(rhs - b), sw: String(rhs - b), id: 'forgot-to-divide-coeff', whyEn: `Remember to divide by ${a} at the end.`, whySw: `Kumbuka kugawanya kwa ${a}.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.2c') {
        const qty = 2 + (count % 4);
        const price = 15 + count * 5;
        const total = qty * price;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Applying Linear Equations', topicSw: 'Matumizi ya Milinganyo',
          prompt: `${name} buys ${qty} identical exercise books for a total of KSh ${total}. What is the price of one book?`,
          promptSw: `${name} ananunua madaftari ${qty} yanayofanana kwa jumla ya KSh ${total}. Bei ya daftari moja ni ipi?`,
          hint: `Solve ${qty}p = ${total}.`,
          hintSw: `Tatua ${qty}p = ${total}.`,
          explanation: `p = ${total} ÷ ${qty} = KSh ${price}.`,
          explanationSw: `Bei ni KSh ${price}.`,
          mcq: makeUniqueMcq(`KSh ${price}`, `KSh ${price}`, [
            { en: `KSh ${total - qty}`, sw: `KSh ${total - qty}`, id: 'subtracted-qty', whyEn: 'Divide the total cost by the number of books.', whySw: 'Gawanya jumla kwa idadi ya madaftari.' },
            { en: `KSh ${price + 5}`, sw: `KSh ${price + 5}`, id: 'unit-price-slip', whyEn: `Check ${total} ÷ ${qty}.`, whySw: `Angalia ${total} ÷ ${qty}.` },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.3a') {
        const a = 5 + count * 3;
        const b = a + 2 + (count % 5);
        const flip = count % 2 === 1;
        const sym = flip ? '>' : '<';
        const left = flip ? b : a;
        const right = flip ? a : b;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Inequality Symbols', topicSw: 'Alama za Usawa',
          prompt: `Choose the true symbol between ${left} and ${right}: ${left} ___ ${right}.`,
          promptSw: `Chagua alama sahihi kati ya ${left} na ${right}: ${left} ___ ${right}.`,
          hint: 'The open side of < or > always points to the larger number.',
          hintSw: 'Upande ulio wazi huelekea namba kubwa zaidi.',
          explanation: `${left} ${sym} ${right} is true.`,
          explanationSw: `${left} ${sym} ${right} ni kweli.`,
          mcq: makeUniqueMcq(sym, sym, [
            { en: sym === '<' ? '>' : '<', sw: sym === '<' ? '>' : '<', id: 'reversed-inequality-sign', whyEn: 'Check which number is larger.', whySw: 'Angalia ni namba ipi kubwa zaidi.' },
            { en: '=', sw: '=', id: 'used-equals-for-unequal', whyEn: 'These two numbers are not equal.', whySw: 'Namba hizi haziko sawa.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.3b') {
        const limit = 10 + count * 2;
        const ans = `${v} < ${limit}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Simple Linear Inequalities', topicSw: 'Kutokuwa Sawa Rahisi',
          prompt: `A container holds fewer than ${limit} litres (${v}). Write the inequality.`,
          promptSw: `Chombo kinabeba chini ya lita ${limit} (${v}). Andika kauli ya kutokuwa sawa.`,
          hint: '“Fewer than” uses the strict < symbol.',
          hintSw: '“Chini ya” hutumia alama <.',
          explanation: `${v} < ${limit}.`,
          explanationSw: `${v} < ${limit}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: `${v} > ${limit}`, sw: `${v} > ${limit}`, id: 'flipped-fewer-than', whyEn: 'Fewer than means less than (<).', whySw: 'Chini ya ni <, si >.' },
            { en: `${v} = ${limit}`, sw: `${v} = ${limit}`, id: 'equals-instead-of-lt', whyEn: 'It holds strictly fewer than the limit.', whySw: 'Ni chini ya kikomo hicho.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.3c') {
        const k = 2 + count;
        const strict = count % 2 === 0;
        const ans = strict ? 'Open circle at ' + k : 'Solid (closed) circle at ' + k;
        const ansSw = strict ? `Duara wazi kwenye ${k}` : `Duara lililojaa kwenye ${k}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Inequalities on Number Line', topicSw: 'Mstari wa Namba',
          prompt: `How do you mark the endpoint of ${v} ${strict ? '>' : '≥'} ${k} on a number line?`,
          promptSw: `Unaweka alama gani kwenye ${k} kwa ${v} ${strict ? '>' : '≥'} ${k} kwenye mstari wa namba?`,
          hint: 'Use an open circle for < or >; use a solid circle for ≤ or ≥.',
          hintSw: 'Duara wazi kwa < au >; duara lililojaa kwa ≤ au ≥.',
          explanation: strict
            ? `${k} is NOT included, so draw an open circle at ${k}.`
            : `${k} IS included, so draw a solid circle at ${k}.`,
          explanationSw: ansSw,
          mcq: makeUniqueMcq(ans, ansSw, [
            { en: strict ? `Solid (closed) circle at ${k}` : `Open circle at ${k}`, sw: strict ? `Duara lililojaa kwenye ${k}` : `Duara wazi kwenye ${k}`, id: 'wrong-endpoint-circle', whyEn: 'Check whether the boundary value is included.', whySw: 'Angalia kama thamani ya mpaka imejumuishwa.' },
            { en: `No circle at ${k}`, sw: `Hakuna duara kwenye ${k}`, id: 'missing-endpoint-marker', whyEn: 'Every ray inequality needs an endpoint circle.', whySw: 'Kila mshale unahitaji alama ya mwanzo.' },
          ]),
          difficulty: diff,
        });
      } else if (outcome === '2.3d') {
        const low = 2 + count;
        const high = low + 4 + (count % 3);
        const ans = `${low} < ${v} < ${high}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Compound Inequalities', topicSw: 'Kutokuwa Sawa Mchanganyiko',
          prompt: `Combine into one compound inequality: ${v} > ${low} and ${v} < ${high}.`,
          promptSw: `Unganisha kuwa kauli moja: ${v} > ${low} na ${v} < ${high}.`,
          hint: 'Place the variable between the lower and upper bounds.',
          hintSw: 'Weka herufi kati ya mpaka wa chini na wa juu.',
          explanation: `${low} < ${v} < ${high}.`,
          explanationSw: `${low} < ${v} < ${high}.`,
          mcq: makeUniqueMcq(ans, ans, [
            { en: `${high} < ${v} < ${low}`, sw: `${high} < ${v} < ${low}`, id: 'reversed-compound-bounds', whyEn: 'Put the smaller bound on the left.', whySw: 'Weka mpaka mdogo kushoto.' },
            { en: `${low} > ${v} > ${high}`, sw: `${low} > ${v} > ${high}`, id: 'wrong-compound-symbols', whyEn: 'Since the variable is above the low bound and below the high bound, use <.', whySw: 'Tumia alama <.' },
          ]),
          difficulty: diff,
        });
      } else {
        // 2.3e Illustrate compound inequalities on a number line
        const low = 1 + count;
        const high = low + 3 + (count % 4);
        const ints = Array.from({ length: high - low - 1 }, (_, i) => low + 1 + i);
        const ans = `${ints.length} integers`;
        const ansSw = `Namba kamili ${ints.length}`;
        candidate = makeActivity({
          id, tier, checkpointId: cp, strand: STRAND, subStrand: info.sub, outcomeCode: outcome, outcomeText: info.text,
          topic: 'Compound Number Line', topicSw: 'Mstari wa Namba Mchanganyiko',
          prompt: `On a number line showing ${low} < ${v} < ${high}, how many whole integers lie strictly between ${low} and ${high}?`,
          promptSw: `Kwenye mstari wa namba wa ${low} < ${v} < ${high}, kuna namba kamili ngapi kati ya ${low} na ${high}?`,
          hint: 'List integers strictly bigger than ' + low + ' and smaller than ' + high + '.',
          hintSw: `Orodhesha namba kubwa kuliko ${low} na ndogo kuliko ${high}.`,
          explanation: `The integers are ${ints.join(', ')} (${ints.length} integers).`,
          explanationSw: `Namba ni ${ints.join(', ')} (${ints.length}).`,
          mcq: makeUniqueMcq(ans, ansSw, [
            { en: `${ints.length + 2} integers`, sw: `Namba kamili ${ints.length + 2}`, id: 'included-both-endpoints', whyEn: 'Strict < excludes both endpoints.', whySw: 'Alama < haijumuishi namba za mipaka.' },
            { en: `${ints.length + 1} integers`, sw: `Namba kamili ${ints.length + 1}`, id: 'included-one-endpoint', whyEn: 'Both endpoints are open circles (excluded).', whySw: 'Mipaka yote miwili haijajumuishwa.' },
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

export const GENERATED_ALGEBRA_ATOLL_TIER_POOLS: Record<AdaptiveTier, QuestActivityItem[]> = {
  gentle: buildTierItems('gentle', 10),
  standard: buildTierItems('standard', 10),
  challenge: buildTierItems('challenge', 10),
};
