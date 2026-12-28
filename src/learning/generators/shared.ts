import type { QuestActivityItem, WrongOptionFeedback } from '../discoveryHarbourQuest';
import type { AdaptiveTier } from '../adaptive';
import type { QuestCheckpointId } from '../../types';

export const CURRICULUM_VERSION_2021 = 'kicd-2021-draft' as const;

export const CHECKPOINTS: QuestCheckpointId[] = [
  'trail-gate',
  'puzzle-ruins',
  'guardian-bridge',
  'final-crate',
];

export const TOWNS = ['Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Nyeri', 'Machakos', 'Thika', 'Garissa'];
export const NAMES = ['Amani', 'Baraka', 'Wanjiku', 'Otieno', 'Fatuma', 'Juma', 'Chebet', 'Mutua'];

export function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function seededRand(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function simplifyFraction(num: number, den: number): [number, number] {
  const g = gcd(num, den);
  return [num / g, den / g];
}

export function fmtFrac(num: number, den: number): string {
  const [n, d] = simplifyFraction(num, den);
  return d === 1 ? `${n}` : `${n}/${d}`;
}

export interface DistractorSpec {
  en: string;
  sw: string;
  id: string;
  whyEn: string;
  whySw: string;
}

export function makeUniqueMcq(
  correctEn: string,
  correctSw: string,
  distractors: DistractorSpec[]
): {
  options: string[];
  optionsSw: string[];
  correctAnswer: number;
  wrongOptionFeedback: Record<number, WrongOptionFeedback>;
} {
  const seen = new Set<string>([correctEn.trim().toLowerCase()]);
  const picked: DistractorSpec[] = [];
  for (const d of distractors) {
    const k = d.en.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    picked.push(d);
    if (picked.length === 2) break;
  }
  const options = [correctEn, ...picked.map(p => p.en)];
  const optionsSw = [correctSw, ...picked.map(p => p.sw)];
  const wrongOptionFeedback: Record<number, WrongOptionFeedback> = {};
  picked.forEach((p, idx) => {
    wrongOptionFeedback[idx + 1] = {
      misconceptionId: p.id,
      explanation: p.whyEn,
      explanationSw: p.whySw,
    };
  });
  return { options, optionsSw, correctAnswer: 0, wrongOptionFeedback };
}

export function makeActivity(params: {
  id: string;
  tier: AdaptiveTier;
  checkpointId: QuestCheckpointId;
  strand: string;
  subStrand: string;
  outcomeCode: string;
  outcomeText: string;
  topic: string;
  topicSw: string;
  prompt: string;
  promptSw: string;
  hint: string;
  hintSw: string;
  explanation: string;
  explanationSw: string;
  mcq: ReturnType<typeof makeUniqueMcq>;
  difficulty: number;
}): QuestActivityItem {
  return {
    id: params.id,
    checkpointId: params.checkpointId,
    kind: 'mcq',
    objectiveId: `obj-math-${params.outcomeCode.replace('.', '-')}`,
    topic: params.topic,
    topicSw: params.topicSw,
    prompt: params.prompt,
    promptSw: params.promptSw,
    hint: params.hint,
    hintSw: params.hintSw,
    explanation: params.explanation,
    explanationSw: params.explanationSw,
    options: params.mcq.options,
    optionsSw: params.mcq.optionsSw,
    correctAnswer: params.mcq.correctAnswer,
    wrongOptionFeedback: params.mcq.wrongOptionFeedback,
    reviewStatus: 'draft-kicd-review',
    difficulty: params.difficulty,
    curriculumVersion: CURRICULUM_VERSION_2021,
    strand: params.strand,
    subStrand: params.subStrand,
    learningOutcome: `${params.outcomeCode}: ${params.outcomeText}`,
    tier: params.tier,
  };
}
