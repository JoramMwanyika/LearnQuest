import { expandedIslandSets, localLessons } from '../curriculum';
import {
  generateOfflineRandomQuestions,
  shuffleQuestionBatch,
  shuffleQuestionOptions,
} from '../ai/questionGenerator';
import type {
  CurriculumQuestion,
  DifficultyName,
  DifficultyTier,
  LearningMode,
  LearningObjective,
  SubjectId,
} from '../types';

export const DIFFICULTY_NAMES: Record<DifficultyTier, DifficultyName> = {
  1: 'Recall',
  2: 'Understanding',
  3: 'Application',
  4: 'Mastery',
};

const authoredQuestionsByIsland: Record<string, Omit<CurriculumQuestion, 'grade' | 'subject' | 'islandId'>[]> = {
  harbour: [
    {
      questionId: 'sci-harbour-q1-recall',
      topic: 'Simple Electrical Circuits',
      learningObjective: 'Identify the components required for a complete electrical circuit',
      objectiveId: 'obj-sci-harbour',
      difficulty: 1,
      difficultyLabel: 'Recall',
      questionText: 'Which set of components is needed to make a simple complete circuit?',
      options: [
        'A battery, wires and a bulb connected in a closed loop',
        'A bulb and one loose wire',
        'A battery placed next to a bulb',
      ],
      correctAnswer: 0,
      explanation: 'A complete circuit needs an energy source (battery), conducting wires, and a load (bulb) connected in a closed loop.',
      explanationSw: 'Sakiti kamili inahitaji chanzo cha nishati (betri), waya za kupitisha umeme, na balbu iliyounganishwa kwa mduara uliofungwa.',
      hint: 'Check whether electric charges can travel from one terminal of the cell, through the bulb, and back again.',
      hintSw: 'Angalia kama umeme unaweza kusafiri kutoka ncha moja ya betri kupitia balbu hadi ncha nyingine bila kukatika.',
      misconceptionTag: 'open-vs-closed-loop',
      masteryClassification: 'foundational',
    },
    {
      questionId: 'sci-harbour-q2-understand',
      topic: 'Conductors & Circuit Paths',
      learningObjective: 'Explain why a bulb goes off when a wire detaches or switch opens',
      objectiveId: 'obj-sci-harbour',
      difficulty: 2,
      difficultyLabel: 'Understanding',
      questionText: 'In the lighthouse lamp, why does replacing a metal connecting wire with a dry cotton string stop the bulb from lighting?',
      options: [
        'Dry cotton is an insulator and blocks current flow around the loop',
        'Cotton absorbs electricity and turns it into sound',
        'The bulb can only glow when touched by wood',
      ],
      correctAnswer: 0,
      explanation: 'Metals such as copper are electrical conductors that allow current to flow; dry cotton is an insulator that breaks the conducting path.',
      explanationSw: 'Metali kama shaba huruhusu umeme kupita, ilhali uzi wa pamba kavu ni kihami kinachozuia mtiririko wa umeme.',
      hint: 'Compare materials that let charges flow (conductors) with materials that stop charges (insulators).',
      hintSw: 'Linganisha vifaa vinavyopitisha umeme (vipitishi) na vile vinavyozuia (vihami).',
      misconceptionTag: 'conductors-vs-insulators',
      masteryClassification: 'conceptual',
    },
    {
      questionId: 'sci-harbour-q3-apply',
      topic: 'Testing Circuit Faults',
      learningObjective: 'Diagnose and fix an incomplete harbour beacon circuit',
      objectiveId: 'obj-sci-harbour',
      difficulty: 3,
      difficultyLabel: 'Application',
      questionText: 'A student builds a circuit with a good battery and bulb, but leaves one clip touching plastic insulation instead of bare copper. What should they do next?',
      options: [
        'Strip the plastic tip and clamp the metal clip directly onto bare copper wire',
        'Add two more plastic covers to trap the electricity',
        'Turn the bulb upside down without touching the wires',
      ],
      correctAnswer: 0,
      explanation: 'Plastic sleeves are insulators for safety. Metal clips must contact bare copper conductors to complete the closed loop.',
      explanationSw: 'Plastiki ni kihami; klipu za chuma lazima ziguse shaba wazi ili sakiti ikamilike.',
      hint: 'Only bare metal parts conduct current from the clip into the wire.',
      hintSw: 'Sehemu za metali zilizo wazi pekee ndizo zinazopitisha umeme kutoka kwa klipu hadi kwa waya.',
      misconceptionTag: 'wire-contact-insulation',
      masteryClassification: 'applied',
    },
    {
      questionId: 'sci-harbour-q4-mastery',
      topic: 'Circuit Troubleshooting & Safety',
      learningObjective: 'Combine knowledge of closed loops, switches, and cell orientation to power a multi-part beacon',
      objectiveId: 'obj-sci-harbour',
      difficulty: 4,
      difficultyLabel: 'Mastery',
      questionText: 'Two cells are placed inside the lighthouse holder, a switch is closed, and a bulb is wired in a loop — yet it stays dim and flickers. Which two-step diagnostic plan solves it?',
      options: [
        'Check that cells face head-to-tail (+ to -) and tighten all metal-to-metal contacts',
        'Remove one wire so only the positive terminal connects, then test another plastic rod',
        'Replace the switch with cardboard and reverse both cells',
      ],
      correctAnswer: 0,
      explanation: 'Cells in series must align positive-to-negative to add voltage cleanly, and loose or corroded metal contacts cause flickering resistance.',
      explanationSw: 'Seli mbili lazima ziunganishwe chanya kwa hasi (+ kwa -) na miunganisho yote ya chuma ikazwe vizuri.',
      hint: 'Think about BOTH cell polarity alignment and firm conductor contact.',
      hintSw: 'Fikiria kuhusu mpangilio sahihi wa betri (+ kwa -) na kukaza miunganisho ya chuma.',
      misconceptionTag: 'series-polarity-troubleshooting',
      masteryClassification: 'synthesis',
    },
  ],
  'circuit-cove': [
    {
      questionId: 'sci-cove-q1-recall',
      topic: 'Switches in Circuits',
      learningObjective: 'Describe what happens when a switch is opened or closed',
      objectiveId: 'obj-sci-cove',
      difficulty: 1,
      difficultyLabel: 'Recall',
      questionText: 'What happens when a switch is open?',
      options: [
        'The circuit is broken and current stops',
        'The bulb becomes brighter',
        'The battery creates more energy',
      ],
      correctAnswer: 0,
      explanation: 'An open switch creates an air gap in the conducting path, stopping electrical current.',
      hint: 'An open drawbridge stops cars from crossing; an open switch stops charges.',
      misconceptionTag: 'open-switch-state',
      masteryClassification: 'foundational',
    },
    {
      questionId: 'sci-cove-q2-understand',
      topic: 'Energy Flow & Switches',
      learningObjective: 'Predict bulb behaviour in series vs controlled switch loops',
      objectiveId: 'obj-sci-cove',
      difficulty: 2,
      difficultyLabel: 'Understanding',
      questionText: 'Why do classroom lights use a switch instead of unplugging wires every lesson?',
      options: [
        'A switch safely opens and closes a conducting gap inside an insulated casing',
        'Switches create new electrical energy whenever pressed',
        'Switches cool down bulbs by blowing air',
      ],
      correctAnswer: 0,
      explanation: 'Switches provide a safe, insulated mechanical contact to interrupt or restore the circuit path on demand.',
      hint: 'Focus on safety and controlling whether the loop is open or closed.',
      misconceptionTag: 'switch-purpose',
      masteryClassification: 'conceptual',
    },
    {
      questionId: 'sci-cove-q3-apply',
      topic: 'Practical Switch Control',
      learningObjective: 'Design a circuit switch placement for independent branch control',
      objectiveId: 'obj-sci-cove',
      difficulty: 3,
      difficultyLabel: 'Application',
      questionText: 'You want one buzzer switch and one lamp switch so either device can work independently from the same battery. How should you wire them?',
      options: [
        'Place them in two parallel branches, each with its own switch',
        'Put both devices and one switch in one single loop',
        'Connect both ends of the wire to the same battery terminal',
      ],
      correctAnswer: 0,
      explanation: 'Parallel branches give each load its own independent path back to the battery, controlled by its own branch switch.',
      hint: 'If both share one single loop (series), opening a switch turns off everything.',
      misconceptionTag: 'parallel-branch-control',
      masteryClassification: 'applied',
    },
    {
      questionId: 'sci-cove-q4-mastery',
      topic: 'Series & Parallel Diagnostics',
      learningObjective: 'Reason about multi-bulb circuit failure and fuse/switch protection',
      objectiveId: 'obj-sci-cove',
      difficulty: 4,
      difficultyLabel: 'Mastery',
      questionText: 'In a Cove security grid, Bulb A blows out and Bulb B goes off too, while Bulb C on another branch stays bright. What does this tell you?',
      options: [
        'Bulbs A and B are wired in series on one branch, while Bulb C is in a parallel branch',
        'All three bulbs must be disconnected from the battery',
        'Bulb C uses air instead of electric current',
      ],
      correctAnswer: 0,
      explanation: 'Breaking one series component interrupts its branch (A & B), whereas a parallel branch (C) keeps an intact closed loop to the source.',
      hint: 'Ask which bulbs share the same single path versus which bulb has its own branch.',
      misconceptionTag: 'mixed-series-parallel-reasoning',
      masteryClassification: 'synthesis',
    },
  ],
  'number-dock': [
    {
      questionId: 'math-dock-q1-recall',
      topic: 'Number Sequences',
      learningObjective: 'Extend an arithmetic number sequence with a constant difference',
      objectiveId: 'obj-math-dock',
      difficulty: 1,
      difficultyLabel: 'Recall',
      questionText: 'What is the next number in 3, 6, 9, 12, ...?',
      options: ['15', '14', '18'],
      correctAnswer: 0,
      explanation: 'Each term increases by +3. Adding 3 to 12 gives 15.',
      hint: 'Find the difference between 3 and 6, and between 6 and 9.',
      misconceptionTag: 'constant-difference-sequence',
      masteryClassification: 'foundational',
    },
    {
      questionId: 'math-dock-q2-understand',
      topic: 'Pattern Rules',
      learningObjective: 'Identify and explain the rule generating a harbour crate pattern',
      objectiveId: 'obj-math-dock',
      difficulty: 2,
      difficultyLabel: 'Understanding',
      questionText: 'Dock crates are stacked as 5, 9, 13, 17, ... Which rule describes how each stack grows?',
      options: [
        'Start at 5 and add 4 crates each step',
        'Multiply each stack by 2',
        'Add 3 crates on the first step and 5 after',
      ],
      correctAnswer: 0,
      explanation: '9 − 5 = 4, 13 − 9 = 4, and 17 − 13 = 4, so the constant rule is +4 each step.',
      hint: 'Subtract consecutive terms: 9 − 5 and 13 − 9.',
      misconceptionTag: 'identify-sequence-rule',
      masteryClassification: 'conceptual',
    },
    {
      questionId: 'math-dock-q3-apply',
      topic: 'Applying Number Rules',
      learningObjective: 'Compute a later term in a sequence using repeated addition or algebra',
      objectiveId: 'obj-math-dock',
      difficulty: 3,
      difficultyLabel: 'Application',
      questionText: 'A ferry carries 8 passengers on Trip 1, 13 on Trip 2, and 18 on Trip 3 (increasing by 5 each trip). How many passengers ride on Trip 6?',
      options: ['33 passengers', '28 passengers', '38 passengers'],
      correctAnswer: 0,
      explanation: 'From Trip 1 (8) to Trip 6 is 5 jumps of +5: 8 + (5 × 5) = 8 + 25 = 33 passengers.',
      hint: 'Count carefully: Trip 4 = 23, Trip 5 = 28, Trip 6 = ...',
      misconceptionTag: 'nth-term-counting',
      masteryClassification: 'applied',
    },
    {
      questionId: 'math-dock-q4-mastery',
      topic: 'Generalising Sequences',
      learningObjective: 'Synthesise sequence formula and total capacity over multiple steps',
      objectiveId: 'obj-math-dock',
      difficulty: 4,
      difficultyLabel: 'Mastery',
      questionText: 'A pattern follows the rule 4n + 2 (where n is the crate number: n = 1 gives 6). What is the sum of Crate 4 and Crate 5?',
      options: ['40', '36', '42'],
      correctAnswer: 0,
      explanation: 'Crate 4 = 4(4) + 2 = 18. Crate 5 = 4(5) + 2 = 22. Their sum is 18 + 22 = 40.',
      hint: 'First substitute n = 4 and n = 5 into 4n + 2, then add both results.',
      misconceptionTag: 'algebraic-sequence-sum',
      masteryClassification: 'synthesis',
    },
  ],
  'word-wharf': [
    {
      questionId: 'eng-wharf-q1-recall',
      topic: 'Synonyms & Vocabulary',
      learningObjective: 'Identify accurate synonyms in adventure contexts',
      objectiveId: 'obj-eng-wharf',
      difficulty: 1,
      difficultyLabel: 'Recall',
      questionText: 'Which word is closest in meaning to “brave”?',
      options: ['Courageous', 'Careless', 'Silent'],
      correctAnswer: 0,
      explanation: 'Courageous means brave — facing challenge without letting fear stop you.',
      hint: 'Someone who shows courage is called...',
      misconceptionTag: 'synonym-precision',
      masteryClassification: 'foundational',
    },
    {
      questionId: 'eng-wharf-q2-understand',
      topic: 'Context Clues',
      learningObjective: 'Determine word meaning from surrounding sentence clues',
      objectiveId: 'obj-eng-wharf',
      difficulty: 2,
      difficultyLabel: 'Understanding',
      questionText: '“Though the storm rattled the harbour shutters, the captain remained serene and guided the crew safely.” What does “serene” mean?',
      options: ['Calm and peaceful', 'Angry and loud', 'Lost and confused'],
      correctAnswer: 0,
      explanation: 'The contrast word “Though” signals that unlike the loud storm, the captain stayed calm and steady.',
      hint: 'Notice how “guided the crew safely” gives a clue about the captain’s mood.',
      misconceptionTag: 'contrast-context-clues',
      masteryClassification: 'conceptual',
    },
    {
      questionId: 'eng-wharf-q3-apply',
      topic: 'Precise Word Choice',
      learningObjective: 'Select the strongest verb/adjective for clear descriptive writing',
      objectiveId: 'obj-eng-wharf',
      difficulty: 3,
      difficultyLabel: 'Application',
      questionText: 'Choose the clearest sentence to show a student carefully checking data during an experiment:',
      options: [
        'Amina inspected every measurement twice before recording it.',
        'Amina looked sort of fast at things on the desk.',
        'Amina did the paper somehow before leaving.',
      ],
      correctAnswer: 0,
      explanation: 'Specific verbs (“inspected”, “recording”) and exact details communicate meaning clearly and professionally.',
      hint: 'Look for specific action verbs rather than vague words like “things” or “somehow”.',
      misconceptionTag: 'precise-diction',
      masteryClassification: 'applied',
    },
    {
      questionId: 'eng-wharf-q4-mastery',
      topic: 'Tone, Inference & Revision',
      learningObjective: 'Combine vocabulary nuance and sentence structure to revise a weak passage',
      objectiveId: 'obj-eng-wharf',
      difficulty: 4,
      difficultyLabel: 'Mastery',
      questionText: 'A notice reads: “The dock got messed up, so boats should go somewhere else.” Which revision best suits an official harbour bulletin?',
      options: [
        'Harbour Notice: Repairs are underway at Pier 2; please moor vessels at North Cove until Friday.',
        'Hey sailors, the dock broke bad today so stay far away please.',
        'Boats are not allowed because something happened to the wood.',
      ],
      correctAnswer: 0,
      explanation: 'Effective formal communication states the exact location, reason, and clear instruction in a respectful tone.',
      hint: 'Check which version gives the exact location, action, and formal tone.',
      misconceptionTag: 'audience-register-clarity',
      masteryClassification: 'synthesis',
    },
  ],
};

function buildGeneratedBankForLesson(
  subjectId: SubjectId,
  islandId: string
): CurriculumQuestion[] {
  const islands = expandedIslandSets[subjectId];
  const island = islands.find(i => i.id === islandId) ?? islands[0];
  const lesson = localLessons.find(l => l.id === island.id);
  const topic = island.subtitle || island.lessonTitle;
  const objId = `obj-${subjectId}-${island.id}`;
  const objective = lesson?.objective ?? `Explain and apply ${island.lessonTitle}`;

  const q1: CurriculumQuestion = {
    questionId: `${subjectId}-${island.id}-q1-recall`,
    grade: 7,
    subject: subjectId,
    islandId: island.id,
    topic,
    learningObjective: objective,
    objectiveId: objId,
    difficulty: 1,
    difficultyLabel: 'Recall',
    questionText: island.question,
    options: island.options,
    correctAnswer: island.answer,
    explanation: island.explanation,
    explanationSw: `Maelezo: ${island.explanation}`,
    hint: `Focus on the key rule in “${island.lessonTitle}”.`,
    hintSw: `Zingatia wazo kuu katika “${island.lessonTitle}”.`,
    misconceptionTag: `${island.id}-recall`,
    masteryClassification: 'foundational',
  };

  const q2: CurriculumQuestion = {
    questionId: `${subjectId}-${island.id}-q2-understand`,
    grade: 7,
    subject: subjectId,
    islandId: island.id,
    topic,
    learningObjective: objective,
    objectiveId: objId,
    difficulty: 2,
    difficultyLabel: 'Understanding',
    questionText: `Why is the principle in “${island.lessonTitle}” true? (${island.lessonIntro})`,
    options: [
      island.explanation,
      `It works purely by guessing without checking evidence about ${topic.toLowerCase()}.`,
      `It only applies when ignoring all steps in ${island.lessonTitle.toLowerCase()}.`,
    ],
    correctAnswer: 0,
    explanation: `Correct understanding: ${island.explanation}`,
    explanationSw: `Ufahamu sahihi: ${island.explanation}`,
    hint: `Look for the option that states the actual scientific/conceptual reason behind ${island.lessonTitle}.`,
    hintSw: `Tafuta jibu linaloeleza sababu halisi nyuma ya somo hili.`,
    misconceptionTag: `${island.id}-understanding`,
    masteryClassification: 'conceptual',
  };

  const q3: CurriculumQuestion = {
    questionId: `${subjectId}-${island.id}-q3-apply`,
    grade: 8,
    subject: subjectId,
    islandId: island.id,
    topic,
    learningObjective: objective,
    objectiveId: objId,
    difficulty: 3,
    difficultyLabel: 'Application',
    questionText: `Application Challenge (${island.name}): You face a real task involving ${topic.toLowerCase()}. Which action applies what you learned in “${island.lessonTitle}”?`,
    options: [
      `Apply the principle directly: ${island.options[island.answer]}`,
      `Skip planning and use random guesses for ${topic.toLowerCase()}.`,
      `Do the opposite of ${island.options[island.answer]}.`,
    ],
    correctAnswer: 0,
    explanation: `Great application! Using “${island.options[island.answer]}” solves practical problems in ${topic}. ${island.explanation}`,
    explanationSw: `Matumizi bora! Kutumia wazo la somo kunatatua changamoto za ${topic}.`,
    hint: `Connect the correct answer from Stage 1 directly to the real task in ${island.name}.`,
    hintSw: `Unganisha kanuni uliyojifunza na kazi halisi kisiwani ${island.name}.`,
    misconceptionTag: `${island.id}-application`,
    masteryClassification: 'applied',
  };

  const q4: CurriculumQuestion = {
    questionId: `${subjectId}-${island.id}-q4-mastery`,
    grade: 9,
    subject: subjectId,
    islandId: island.id,
    topic,
    learningObjective: objective,
    objectiveId: objId,
    difficulty: 4,
    difficultyLabel: 'Mastery',
    questionText: `Dungeon Mastery Challenge (${island.name}): When a complex problem tests “${island.lessonTitle}” under changing conditions, which two-step strategy guarantees accuracy?`,
    options: [
      `Verify the core condition (${island.options[island.answer]}), test the outcome systematically, and confirm against evidence.`,
      `Change every condition at the same time and never check the result.`,
      `Assume the first guess is always right without checking ${topic.toLowerCase()}.`,
    ],
    correctAnswer: 0,
    explanation: `Mastery achieved! Combining conceptual verification with systematic evidence checks confirms mastery of ${island.lessonTitle}. ${island.explanation}`,
    explanationSw: `Umefaulu kiwango cha juu! Kuthibitisha wazo na kupima matokeo kunahakikisha umilisi.`,
    hint: `Mastery always pairs the core concept with testing and evidence.`,
    hintSw: `Umilisi unahitaji kuchanganya kanuni kuu na ushahidi wa majaribio.`,
    misconceptionTag: `${island.id}-mastery`,
    masteryClassification: 'synthesis',
  };

  return [q1, q2, q3, q4];
}

export function getQuestionsForIsland(
  subjectId: SubjectId,
  islandId: string,
  grade = 7
): CurriculumQuestion[] {
  const authored = authoredQuestionsByIsland[islandId];
  const base = authored
    ? authored.map(q => ({
        ...q,
        grade: Math.max(7, grade),
        subject: subjectId,
        islandId,
      }))
    : buildGeneratedBankForLesson(subjectId, islandId).map(q => ({
        ...q,
        grade: Math.max(q.grade, grade),
      }));

  // Shuffle options and distribute correct answers evenly across A, B, C, (and D)
  // so answers are never stuck on option A.
  return shuffleQuestionBatch(base);
}

export function getLearningObjectiveForIsland(subjectId: SubjectId, islandId: string): LearningObjective {
  const islands = expandedIslandSets[subjectId];
  const island = islands.find(i => i.id === islandId) ?? islands[0];
  const lesson = localLessons.find(l => l.id === island.id);
  const questions = getQuestionsForIsland(subjectId, island.id);
  return {
    objectiveId: questions[0]?.objectiveId ?? `obj-${subjectId}-${island.id}`,
    subjectId,
    islandId: island.id,
    grade: 7,
    topic: island.lessonTitle,
    strand: island.subtitle,
    statement: lesson?.objective ?? questions[0]?.learningObjective ?? island.lessonIntro,
    keywords: lesson?.vocabulary ?? [island.subtitle],
  };
}

export function getQuestionForDifficulty(
  subjectId: SubjectId,
  islandId: string,
  difficulty: DifficultyTier,
  grade: number,
  excludeIds: string[] = [],
  _mode: LearningMode = 'combat'
): CurriculumQuestion {
  const bank = getQuestionsForIsland(subjectId, islandId, grade);
  const exactPool = bank.filter(q => q.difficulty === difficulty && !excludeIds.includes(q.questionId));
  if (exactPool.length > 0) {
    const pick = exactPool[Math.floor(Math.random() * exactPool.length)];
    return shuffleQuestionOptions(pick);
  }

  const unused = bank.filter(q => !excludeIds.includes(q.questionId));
  if (unused.length > 0) {
    // Pick randomly among the closest difficulty options
    const sorted = [...unused].sort((a, b) => Math.abs(a.difficulty - difficulty) - Math.abs(b.difficulty - difficulty));
    const bestDiff = Math.abs(sorted[0].difficulty - difficulty);
    const closest = sorted.filter(q => Math.abs(q.difficulty - difficulty) === bestDiff);
    const pick = closest[Math.floor(Math.random() * closest.length)];
    return shuffleQuestionOptions(pick);
  }

  // Once the curated questions have been seen in a long battle or replay,
  // generate a fresh randomized question variation automatically!
  const fresh = generateOfflineRandomQuestions(subjectId, islandId, grade, 1);
  if (fresh.length > 0) return shuffleQuestionOptions(fresh[0]);

  return shuffleQuestionOptions(bank.find(q => q.difficulty === difficulty) ?? bank[0]);
}
