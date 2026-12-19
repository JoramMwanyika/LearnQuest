import { expandedIslandSets, localLessons } from '../curriculum';
import type {
  CurriculumQuestion,
  DifficultyName,
  DifficultyTier,
  Island,
  Language,
  SubjectId,
} from '../types';

export type QuestionSource = 'bank' | 'ai-live' | 'ai-offline';

export interface GeneratedQuestionBatch {
  questions: CurriculumQuestion[];
  source: QuestionSource;
}

const DIFFICULTY_LABELS: Record<DifficultyTier, DifficultyName> = {
  1: 'Recall',
  2: 'Understanding',
  3: 'Application',
  4: 'Mastery',
};

const MAX_RECENT = 40;
const recentTexts: string[] = [];

function rememberText(text: string): void {
  const key = text.trim().toLowerCase();
  if (!recentTexts.includes(key)) {
    recentTexts.push(key);
    if (recentTexts.length > MAX_RECENT) recentTexts.shift();
  }
}

function wasRecentlySeen(text: string): boolean {
  return recentTexts.includes(text.trim().toLowerCase());
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Randomly shuffles a question's options while keeping `correctAnswer` accurate.
 * Optionally forces the correct answer to land on `preferredIndex` so a batch
 * spreads answers evenly across A, B, C, and D instead of repeating A.
 */
export function shuffleQuestionOptions(
  q: CurriculumQuestion,
  preferredIndex?: number
): CurriculumQuestion {
  const validIndex =
    q.correctAnswer >= 0 && q.correctAnswer < q.options.length ? q.correctAnswer : 0;
  const correctText = q.options[validIndex];

  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === validIndex }));
  // Fisher-Yates shuffle
  for (let i = indexed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }

  let newCorrectIndex = indexed.findIndex(item => item.isCorrect);
  if (
    preferredIndex !== undefined &&
    preferredIndex >= 0 &&
    preferredIndex < indexed.length &&
    newCorrectIndex !== preferredIndex
  ) {
    const temp = indexed[preferredIndex];
    indexed[preferredIndex] = indexed[newCorrectIndex];
    indexed[newCorrectIndex] = temp;
    newCorrectIndex = preferredIndex;
  }

  return {
    ...q,
    options: indexed.map(item => item.text),
    correctAnswer: newCorrectIndex >= 0 ? newCorrectIndex : q.options.indexOf(correctText),
  };
}

/**
 * Shuffles every question in a batch and distributes correct answer positions
 * evenly across A, B, C, (and D when present).
 */
export function shuffleQuestionBatch(questions: CurriculumQuestion[]): CurriculumQuestion[] {
  if (questions.length === 0) return [];
  const positions = questions.map((q, idx) => idx % Math.max(1, q.options.length));
  for (let i = positions.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return questions.map((q, idx) => shuffleQuestionOptions(q, positions[idx]));
}

function uniqueNumbers(correct: number, candidates: number[], count = 3): number[] {
  const seen = new Set<number>([correct]);
  const distractors: number[] = [];
  for (const c of candidates) {
    if (!seen.has(c) && c >= 0) {
      seen.add(c);
      distractors.push(c);
    }
    if (distractors.length >= count) break;
  }
  let step = 1;
  while (distractors.length < count) {
    const alt = correct + (step % 2 === 0 ? step : -step);
    if (alt >= 0 && !seen.has(alt)) {
      seen.add(alt);
      distractors.push(alt);
    }
    step += 1;
  }
  return distractors;
}

function makeMathsDynamicQuestion(
  island: Island,
  difficulty: DifficultyTier,
  grade: number,
  seedIdx: number
): CurriculumQuestion {
  const objId = `obj-maths-${island.id}`;
  const id = `ai-maths-${island.id}-${Date.now()}-${seedIdx}-${randInt(10, 99)}`;
  const gradeBoost = Math.max(0, grade - 7);

  if (difficulty === 1) {
    const a = randInt(2, 6 + gradeBoost);
    const b = randInt(3, 9 + gradeBoost);
    const correct = a * b;
    const wrong = uniqueNumbers(correct, [a + b, correct + a, Math.abs(correct - b)], 3);
    const item = pick(['solar lamps', 'seed packets', 'notebooks', 'water bottles', 'shells']);
    return {
      questionId: id,
      grade,
      subject: 'maths',
      islandId: island.id,
      topic: island.subtitle,
      learningObjective: `Compute equal-group totals accurately in ${island.lessonTitle}`,
      objectiveId: objId,
      difficulty,
      difficultyLabel: DIFFICULTY_LABELS[difficulty],
      questionText: `At ${island.name}, ${a} crates each hold ${b} ${item}. How many ${item} are there altogether?`,
      options: [`${correct}`, ...wrong.map(n => `${n}`)],
      correctAnswer: 0,
      explanation: `Multiply the number of crates by the items in each crate: ${a} × ${b} = ${correct}.`,
      explanationSw: `Zidisha idadi ya masanduku kwa vitu vilivyomo: ${a} × ${b} = ${correct}.`,
      hint: `Multiply ${a} by ${b} instead of adding them.`,
      hintSw: `Zidisha ${a} kwa ${b}.`,
      misconceptionTag: 'multiply-vs-add',
      masteryClassification: 'foundational',
    };
  }

  if (difficulty === 2) {
    const baseA = randInt(2, 5);
    const baseB = randInt(3, 7);
    const factor = randInt(2, 4 + gradeBoost);
    const scaledA = baseA * factor;
    const correct = baseB * factor;
    const wrong = uniqueNumbers(correct, [baseB + factor, baseB + (scaledA - baseA), correct + baseA], 3);
    return {
      questionId: id,
      grade,
      subject: 'maths',
      islandId: island.id,
      topic: island.subtitle,
      learningObjective: `Scale ratios proportionally in ${island.lessonTitle}`,
      objectiveId: objId,
      difficulty,
      difficultyLabel: DIFFICULTY_LABELS[difficulty],
      questionText: `A recipe mixes ${baseA} cups of mango juice with ${baseB} cups of water. If you use ${scaledA} cups of mango juice, how many cups of water keep the same taste?`,
      options: [`${correct} cups`, ...wrong.map(n => `${n} cups`)],
      correctAnswer: 0,
      explanation: `The mango juice is multiplied by ${factor} (${baseA} × ${factor} = ${scaledA}), so multiply the water by ${factor}: ${baseB} × ${factor} = ${correct} cups.`,
      explanationSw: `Kiwango kimezidishwa mara ${factor}, hivyo maji ni ${baseB} × ${factor} = ${correct} vikombe.`,
      hint: `Find how many times ${baseA} fits into ${scaledA}, then multiply ${baseB} by that same number.`,
      hintSw: `Tafuta ${scaledA} ÷ ${baseA}, kisha zidisha ${baseB} kwa namba hiyo.`,
      misconceptionTag: 'additive-vs-multiplicative-ratio',
      masteryClassification: 'conceptual',
    };
  }

  if (difficulty === 3) {
    const coeff = randInt(2, 5 + gradeBoost);
    const xVal = randInt(2, 9 + gradeBoost);
    const add = randInt(2, 12);
    const total = coeff * xVal + add;
    const wrong = uniqueNumbers(xVal, [xVal + 1, xVal + 2, total - add], 3);
    return {
      questionId: id,
      grade,
      subject: 'maths',
      islandId: island.id,
      topic: island.subtitle,
      learningObjective: `Solve two-step linear equations accurately`,
      objectiveId: objId,
      difficulty,
      difficultyLabel: DIFFICULTY_LABELS[difficulty],
      questionText: `Solve for x on ${island.name}: ${coeff}x + ${add} = ${total}. What is the value of x?`,
      options: [`x = ${xVal}`, ...wrong.map(n => `x = ${n}`)],
      correctAnswer: 0,
      explanation: `Subtract ${add} from both sides to get ${coeff}x = ${total - add}, then divide by ${coeff} to find x = ${xVal}.`,
      explanationSw: `Toa ${add} pande zote mbili kupata ${coeff}x = ${total - add}, kisha gawanya kwa ${coeff} kupata x = ${xVal}.`,
      hint: `First undo +${add} by subtracting ${add} from ${total}, then divide by ${coeff}.`,
      hintSw: `Kwanza toa ${add} kutoka ${total}, kisha gawanya kwa ${coeff}.`,
      misconceptionTag: 'two-step-equation-order',
      masteryClassification: 'applied',
    };
  }

  // Difficulty 4: percentage / discount / multi-step mastery
  const pct = pick([10, 20, 25, 40, 50]);
  const base = randInt(2, 8) * (pct === 25 ? 20 : 10);
  const part = (base * pct) / 100;
  const remaining = base - part;
  const wrong = uniqueNumbers(remaining, [part, base + part, remaining + 10], 3);
  return {
    questionId: id,
    grade,
    subject: 'maths',
    islandId: island.id,
    topic: island.subtitle,
    learningObjective: `Apply percentage change to real-world situations`,
    objectiveId: objId,
    difficulty,
    difficultyLabel: DIFFICULTY_LABELS[difficulty],
    questionText: `A solar kit at ${island.name} normally costs ${base} gems. During the Explorer Festival it gets a ${pct}% discount. How many gems do you pay?`,
    options: [`${remaining} gems`, ...wrong.map(n => `${n} gems`)],
    correctAnswer: 0,
    explanation: `${pct}% of ${base} is ${part} gems. Subtract the discount: ${base} − ${part} = ${remaining} gems.`,
    explanationSw: `${pct}% ya ${base} ni ${part}. Toa punguzo: ${base} − ${part} = ${remaining}.`,
    hint: `First calculate ${pct}% of ${base}, then subtract that amount from ${base}.`,
    hintSw: `Kwanza tafuta ${pct}% ya ${base}, kisha toa kutoka ${base}.`,
    misconceptionTag: 'discount-vs-remaining',
    masteryClassification: 'synthesis',
  };
}

const SCENARIO_FRAMES: Record<SubjectId, { actors: string[]; places: string[]; tasks: string[] }> = {
  science: {
    actors: ['Amina', 'Baraka', 'Kito', 'Zuri', 'Neema'],
    places: ['the school lab', 'the solar station', 'the coastal reserve', 'the weather post'],
    tasks: ['testing a hypothesis', 'explaining an observation', 'improving an experiment', 'solving a field problem'],
  },
  maths: {
    actors: ['Juma', 'Wanjiku', 'Otieno', 'Fatuma'],
    places: ['the harbour market', 'the supply depot', 'the boat yard', 'the island kiosk'],
    tasks: ['planning supplies', 'checking a calculation', 'comparing quantities', 'balancing a budget'],
  },
  english: {
    actors: ['Lina', 'Samir', 'Talia', 'David'],
    places: ['the island newspaper', 'the community noticeboard', 'the debate hall', 'the reading pier'],
    tasks: ['revising a paragraph', 'picking reliable evidence', 'clarifying meaning for readers', 'choosing the best tone'],
  },
  kiswahili: {
    actors: ['Asha', 'Musa', 'Rehema', 'Khamis'],
    places: ['ukumbi wa shule', 'baraza la kijiji', 'maktaba ya kisiwa', 'darasa la Kiswahili'],
    tasks: ['kujibu maswali ya ufahamu', 'kutunga sentensi sahihi', 'kueleza dhamira', 'kuboresha mawasiliano'],
  },
  social: {
    actors: ['Nia', 'Tariq', 'Grace', 'Kibet'],
    places: ['the map room', 'the town archive', 'the village council', 'the heritage pier'],
    tasks: ['reading a scale map', 'evaluating a source', 'planning a fair decision', 'comparing evidence'],
  },
  agriculture: {
    actors: ['Wema', 'Peter', 'Halima', 'Kiprop'],
    places: ['the school garden', 'the drip-fed plot', 'the seed nursery', 'the harvest store'],
    tasks: ['protecting soil health', 'saving irrigation water', 'caring for seedlings', 'preventing spoilage'],
  },
  pretech: {
    actors: ['Darius', 'Malaika', 'Kelvin', 'Sifa'],
    places: ['the workshop bench', 'the bridge model site', 'the maker shed', 'the design studio'],
    tasks: ['choosing safe tools', 'testing a prototype', 'comparing materials', 'checking design criteria'],
  },
  creative: {
    actors: ['Zainab', 'Leo', 'Mumbi', 'Eli'],
    places: ['the rehearsal deck', 'the poster studio', 'the open-air stage', 'the music pavilion'],
    tasks: ['keeping a steady beat', 'improving visual contrast', 'telling a clear story', 'directing a group scene'],
  },
  health: {
    actors: ['Salma', 'Noah', 'Faith', 'Omari'],
    places: ['the sports field', 'the study lounge', 'the school clinic', 'the wellness bay'],
    tasks: ['supporting daily energy', 'responding safely', 'managing big feelings', 'building healthy routines'],
  },
};

const DISTRACTOR_POOLS: Record<DifficultyTier, string[]> = {
  1: [
    'Ignoring the key clue in the lesson and choosing randomly',
    'Mixing up two unrelated ideas from a different topic',
    'Assuming the opposite of the stated rule always works',
    'Using only an unverified rumour instead of the concept',
  ],
  2: [
    'It happens purely by chance with no underlying cause',
    'The rule works only when none of the conditions are met',
    'Memorising words without checking what they mean fixes it',
    'Only unrelated tools or decorations control the outcome',
  ],
  3: [
    'Change every factor at once without recording what happened',
    'Leave out the most important step to save a few seconds',
    'Copy an answer from an unrelated problem without checking',
    'Ignore safety and evidence while guessing the result',
  ],
  4: [
    'Trust the first guess and skip checking evidence or conditions',
    'Remove the core step and repeat the same mistake twice',
    'Mix conflicting rules together without testing either one',
    'Assume changing conditions never require checking the outcome',
  ],
};

function buildRichOfflineQuestion(
  subjectId: SubjectId,
  island: Island,
  difficulty: DifficultyTier,
  grade: number,
  seedIdx: number
): CurriculumQuestion {
  if (subjectId === 'maths') {
    return makeMathsDynamicQuestion(island, difficulty, grade, seedIdx);
  }

  const lesson = localLessons.find(l => l.id === island.id);
  const frame = SCENARIO_FRAMES[subjectId] ?? SCENARIO_FRAMES.science;
  const actor = pick(frame.actors);
  const place = pick(frame.places);
  const task = pick(frame.tasks);
  const topic = island.subtitle || island.lessonTitle;
  const correctAnswerText = island.options[island.answer] ?? island.options[0];
  const baseDistractors = island.options.filter((_, idx) => idx !== island.answer);
  const extraDistractors = DISTRACTOR_POOLS[difficulty].filter(
    d => d !== correctAnswerText && !baseDistractors.includes(d)
  );
  const options = [correctAnswerText, ...baseDistractors, pick(extraDistractors)].slice(0, 4);

  const isSw = subjectId === 'kiswahili';
  let questionText: string;

  if (isSw) {
    questionText =
      difficulty === 1
        ? `${actor} yuko ${place} akisoma kuhusu “${island.lessonTitle}”. ${island.question}`
        : difficulty === 2
          ? `Wakati wa ${task} katika ${place}, kwa nini “${correctAnswerText}” ndilo wazo sahihi kuhusu ${topic}?`
          : difficulty === 3
            ? `${actor} anakumbana na changamoto ya ${topic} katika ${place}. Ni hatua ipi inaonyesha matumizi sahihi ya “${island.lessonTitle}”?`
            : `Katika ${task} kuhusu “${island.lessonTitle}”, ni mbinu ipi bora zaidi inayochanganya ufahamu na ushahidi?`;
  } else {
    questionText =
      difficulty === 1
        ? `At ${place}, ${actor} is reviewing “${island.lessonTitle}”. ${island.question}`
        : difficulty === 2
          ? `While ${task} at ${place}, ${actor} wants to explain why “${topic}” works. Which statement matches the core concept?`
          : difficulty === 3
            ? `${actor} is ${task} at ${place} using ideas from “${island.lessonTitle}”. Which action best applies what you learned?`
            : `In a complex Grade ${grade} challenge at ${place} on “${island.lessonTitle}”, which choice accurately applies the key principle?`;
  }

  const finalOptions =
    difficulty === 2 && !isSw
      ? [
          island.explanation,
          ...DISTRACTOR_POOLS[2].slice(0, 3),
        ]
      : options;

  return {
    questionId: `ai-offline-${subjectId}-${island.id}-d${difficulty}-${Date.now()}-${seedIdx}-${randInt(10, 99)}`,
    grade,
    subject: subjectId,
    islandId: island.id,
    topic,
    learningObjective: lesson?.objective ?? `Apply ${island.lessonTitle} in varied scenarios`,
    objectiveId: `obj-${subjectId}-${island.id}`,
    difficulty,
    difficultyLabel: DIFFICULTY_LABELS[difficulty],
    questionText,
    options: finalOptions,
    correctAnswer: 0,
    explanation: island.explanation,
    explanationSw: `Maelezo: ${island.explanation}`,
    hint: `Think about the main rule of “${island.lessonTitle}” as ${actor} works on ${task}.`,
    hintSw: `Zingatia kanuni kuu ya “${island.lessonTitle}”.`,
    misconceptionTag: `${island.id}-ai-d${difficulty}`,
    masteryClassification:
      difficulty === 1 ? 'foundational' : difficulty === 2 ? 'conceptual' : difficulty === 3 ? 'applied' : 'synthesis',
  };
}

/**
 * Generates a fresh, randomized, non-repeating batch of questions using the
 * smart offline synthesizer. Every question has 4 choices and shuffled answers.
 */
export function generateOfflineRandomQuestions(
  subjectId: SubjectId,
  islandId: string,
  grade = 7,
  count = 4
): CurriculumQuestion[] {
  const islands = expandedIslandSets[subjectId];
  const island = islands.find(i => i.id === islandId) ?? islands[0];
  const results: CurriculumQuestion[] = [];

  for (let i = 0; i < count; i += 1) {
    const diff = ((i % 4) + 1) as DifficultyTier;
    let candidate = buildRichOfflineQuestion(subjectId, island, diff, grade, i);
    // Try up to 4 times to avoid repeating a recently seen wording
    for (let attempt = 0; attempt < 4 && wasRecentlySeen(candidate.questionText); attempt += 1) {
      candidate = buildRichOfflineQuestion(subjectId, island, diff, grade, i + attempt * 10);
    }
    rememberText(candidate.questionText);
    results.push(candidate);
  }

  return shuffleQuestionBatch(results);
}

/**
 * Requests fresh AI-generated multiple-choice questions when an AI endpoint is
 * configured (`VITE_AI_QUESTIONS_ENDPOINT`), and seamlessly falls back to the
 * built-in randomized curriculum question generator when offline or unconfigured.
 */
export async function generateAIQuestionsForIsland(params: {
  subjectId: SubjectId;
  islandId: string;
  grade: number;
  language: Language;
  count?: number;
  excludeTexts?: string[];
}): Promise<GeneratedQuestionBatch> {
  const { subjectId, islandId, grade, language, count = 4, excludeTexts = [] } = params;
  const endpoint = import.meta.env.VITE_AI_QUESTIONS_ENDPOINT as string | undefined;
  const islands = expandedIslandSets[subjectId];
  const island = islands.find(i => i.id === islandId) ?? islands[0];

  if (endpoint && navigator.onLine) {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          subjectId,
          islandId,
          islandName: island.name,
          topic: island.subtitle,
          lessonTitle: island.lessonTitle,
          lessonIntro: island.lessonIntro,
          grade,
          language,
          count,
          excludeTexts: [...excludeTexts, ...recentTexts.slice(-10)],
          instructions:
            'Return JSON { "questions": [{ "questionText": string, "options": string[4], "correctAnswer": 0|1|2|3, "explanation": string, "hint": string, "difficulty": 1|2|3|4 }] }. Vary correctAnswer across 0, 1, 2, 3.',
        }),
      });
      window.clearTimeout(timeout);

      if (response.ok) {
        const data = (await response.json()) as { questions?: Array<Record<string, unknown>> };
        const raw = Array.isArray(data?.questions) ? data.questions : [];
        const parsed: CurriculumQuestion[] = raw
          .filter(
            item =>
              typeof item.questionText === 'string' &&
              Array.isArray(item.options) &&
              item.options.length >= 3 &&
              typeof item.correctAnswer === 'number'
          )
          .slice(0, count)
          .map((item, idx) => {
            const diff = Math.min(4, Math.max(1, Number(item.difficulty) || ((idx % 4) + 1))) as DifficultyTier;
            return {
              questionId: `ai-live-${subjectId}-${islandId}-${Date.now()}-${idx}`,
              grade,
              subject: subjectId,
              islandId,
              topic: island.subtitle,
              learningObjective: island.lessonTitle,
              objectiveId: `obj-${subjectId}-${islandId}`,
              difficulty: diff,
              difficultyLabel: DIFFICULTY_LABELS[diff],
              questionText: String(item.questionText),
              options: (item.options as unknown[]).map(o => String(o)),
              correctAnswer: Number(item.correctAnswer),
              explanation: typeof item.explanation === 'string' ? item.explanation : island.explanation,
              hint: typeof item.hint === 'string' ? item.hint : `Think carefully about ${island.subtitle}.`,
              misconceptionTag: `${islandId}-ai-live`,
              masteryClassification:
                diff === 1 ? 'foundational' : diff === 2 ? 'conceptual' : diff === 3 ? 'applied' : 'synthesis',
            };
          });

        if (parsed.length > 0) {
          parsed.forEach(q => rememberText(q.questionText));
          return { questions: shuffleQuestionBatch(parsed), source: 'ai-live' };
        }
      }
    } catch {
      // Fall back silently to offline randomized question generation.
    }
  }

  return {
    questions: generateOfflineRandomQuestions(subjectId, islandId, grade, count),
    source: 'ai-offline',
  };
}
