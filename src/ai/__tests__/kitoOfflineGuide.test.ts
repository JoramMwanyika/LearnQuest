import { describe, expect, it } from 'vitest';
import {
  createKitoGreeting,
  generateKitoReply,
  type KitoMessage,
  type KitoTutorContext,
} from '../kitoConversation';
import type { Island } from '../../types';

const mockIsland: Island = {
  id: 'fraction-falls',
  name: 'Fraction Falls',
  subtitle: 'Fractions & Decimals',
  lessonTitle: 'Equivalent Fractions',
  lessonIntro: 'Fractions name parts of a whole.',
  question: 'LEGACY FIRST QUESTION: What is 1/2?',
  options: ['0.5', '0.2', '0.8'],
  answer: 0,
  explanation: 'Legacy explanation that should not override the active question.',
  requiredXp: 40,
  x: 0,
  y: 0,
  emoji: '💧',
  color: '#0ea5e9',
} as Island;

function makeContext(overrides: Partial<KitoTutorContext> = {}): KitoTutorContext {
  return {
    subjectId: 'maths',
    subjectName: 'Mathematics',
    island: mockIsland,
    grade: 7,
    language: 'en',
    playMode: 'lesson',
    playerName: 'Amina',
    activeActivity: {
      id: 'ff-q7',
      kind: 'mcq',
      topic: 'Adding Unlike Fractions',
      topicSw: 'Kujumlisha Sehemu Tofauti',
      prompt: 'Work out 1/3 + 1/6 in simplest form.',
      options: ['1/2', '2/9', '1/9'],
      correctAnswer: 0,
      hint: 'Convert 1/3 into sixths before adding the numerators.',
      explanation: '1/3 = 2/6, so 2/6 + 1/6 = 3/6 = 1/2.',
      wrongOptionFeedback: {
        1: {
          explanation: 'Do not add the denominators together.',
          explanationSw: 'Usijumlishe viashiria vya chini pamoja.',
        },
        2: {
          explanation: 'Remember to multiply the numerator when renaming 1/3.',
          explanationSw: 'Kumbuka kuzidisha namba ya juu ukibadili 1/3.',
        },
      },
      wrongAttemptsOnStep: 1,
      lastWrongOptionIndex: 1,
    },
    ...overrides,
  };
}

describe('Offline Kito voice guide — active question awareness & Socratic hints', () => {
  it('greets with the exact active question instead of the legacy first island question', () => {
    const en = createKitoGreeting(makeContext({ language: 'en' }));
    expect(en.text).toContain('Work out 1/3 + 1/6');
    expect(en.text).not.toContain('LEGACY FIRST QUESTION');

    const sw = createKitoGreeting(makeContext({ language: 'sw' }));
    expect(sw.text).toContain('Kujumlisha Sehemu Tofauti');
    expect(sw.text).not.toContain('LEGACY FIRST QUESTION');
  });

  it('answers "which question are we on?" with the current question prompt', async () => {
    const reply = await generateKitoReply({
      userText: 'Which question are we on?',
      history: [],
      context: makeContext(),
      wasInterrupted: false,
    });
    expect(reply.text).toContain('Work out 1/3 + 1/6');
    expect(reply.text).not.toContain('LEGACY FIRST QUESTION');
  });

  it('gives 3 different, non-spoiling hints when asked repeatedly on the same question', async () => {
    const ctx = makeContext();
    const history: KitoMessage[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < 3; i += 1) {
      const reply = await generateKitoReply({
        userText: i === 0 ? 'give me a hint' : 'another hint please',
        history,
        context: ctx,
        wasInterrupted: false,
      });
      expect(seen.has(reply.text), `Repeated hint on turn ${i + 1}: ${reply.text}`).toBe(false);
      expect(reply.text).not.toMatch(/(^|[^0-9/])1\/2([^0-9/]|$)/);
      seen.add(reply.text);
      history.push({ id: `k-${i}`, role: 'kito', text: reply.text, timestamp: Date.now() });
    }
    expect(seen.size).toBe(3);
  });

  it('never spoils the answer when asked directly in EN or SW', async () => {
    const en = await generateKitoReply({
      userText: "what's the answer?",
      history: [],
      context: makeContext({ language: 'en' }),
      wasInterrupted: false,
    });
    expect(en.text).not.toMatch(/(^|[^0-9/])1\/2([^0-9/]|$)/);

    const sw = await generateKitoReply({
      userText: 'nipe jibu',
      history: [],
      context: makeContext({ language: 'sw' }),
      wasInterrupted: false,
    });
    expect(sw.text).not.toMatch(/(^|[^0-9/])1\/2([^0-9/]|$)/);
  });

  it('gives specific misconception feedback when learner guesses a wrong MCQ option', async () => {
    const reply = await generateKitoReply({
      userText: 'option B',
      history: [],
      context: makeContext({ language: 'en' }),
      wasInterrupted: false,
    });
    expect(reply.text).toContain('Do not add the denominators together.');
    expect(reply.text).not.toMatch(/(^|[^0-9/])1\/2([^0-9/]|$)/);
  });

  it('coaches interactive order, match, and short-problem questions without spoiling', async () => {
    const orderReply = await generateKitoReply({
      userText: 'I am stuck, help me',
      history: [],
      context: makeContext({
        activeActivity: {
          id: 'nd-order',
          kind: 'order',
          topic: 'Ordering Numbers',
          prompt: 'Arrange from smallest to largest.',
          orderSteps: ['400', '405', '450'],
          hint: 'Compare the tens digit after the hundreds match.',
          explanation: '400 < 405 < 450.',
        },
      }),
      wasInterrupted: false,
    });
    expect(orderReply.text.length).toBeGreaterThan(20);
    expect(orderReply.text).not.toContain('400 < 405 < 450');

    const matchReply = await generateKitoReply({
      userText: 'give me a clue',
      history: [],
      context: makeContext({
        activeActivity: {
          id: 'nd-match',
          kind: 'match',
          topic: 'Prime Factors',
          prompt: 'Match each number to its factors.',
          matchPairs: [{ left: '12', right: '2×2×3' }],
          hint: 'Test small primes first.',
          explanation: '12 = 2×2×3.',
        },
      }),
      wasInterrupted: false,
    });
    expect(matchReply.text.length).toBeGreaterThan(20);
    expect(matchReply.text).not.toContain('2×2×3');

    const shortReply = await generateKitoReply({
      userText: "what's the answer?",
      history: [],
      context: makeContext({
        activeActivity: {
          id: 'nd-short',
          kind: 'short-problem',
          topic: 'LCM',
          prompt: 'Find the LCM of 4 and 6.',
          acceptedAnswers: ['12'],
          hint: 'List multiples of 6 until one divides evenly by 4.',
          explanation: 'LCM of 4 and 6 is 12.',
        },
      }),
      wasInterrupted: false,
    });
    expect(shortReply.text).not.toMatch(/(^|[^0-9])12([^0-9]|$)/);
  });

  it('uses real-life Kenyan analogies (chapati, matatu, mangoes) and never says "eliminate"', async () => {
    const compareReply = await generateKitoReply({
      userText: 'which one is bigger, give me a hint',
      history: [],
      context: makeContext({
        activeActivity: {
          id: 'ff-cmp',
          kind: 'mcq',
          topic: 'Comparing Fractions',
          topicSw: 'Kulinganisha Sehemu',
          prompt: 'Which fraction is larger: 3/5 or 2/7?',
          options: ['3/5', '2/7', 'They are equal'],
          correctAnswer: 0,
          hint: 'Rewrite with denominator 35.',
          explanation: '21/35 > 10/35.',
        },
      }),
      wasInterrupted: false,
    });
    expect(compareReply.text.toLowerCase()).not.toContain('eliminate');
    expect(compareReply.text.toLowerCase()).toMatch(/chapati|half|denominator/);

    const lcmReply = await generateKitoReply({
      userText: 'help me solve this',
      history: [],
      context: makeContext({
        island: { ...mockIsland, id: 'number-dock' },
        activeActivity: {
          id: 'nd-lcm',
          kind: 'short-problem',
          topic: 'LCM Timetable',
          prompt: 'Two buses leave every 8 and 10 minutes. When do they leave together?',
          acceptedAnswers: ['40'],
          hint: 'List multiples of 8 and 10.',
          explanation: 'LCM is 40.',
        },
      }),
      wasInterrupted: false,
    });
    expect(lcmReply.text.toLowerCase()).toMatch(/matatu|timetable|multiple/);
    expect(lcmReply.text).not.toMatch(/(^|[^0-9])40([^0-9]|$)/);
  });

  it('gives dedicated EN & SW analogies for every Number Dock topic (including words, ordering, power form, GCD, BODMAS)', async () => {
    const { getSmartAnalogiesForActivity } = await import('../kitoSmartHints');
    const topics: Array<{ topic: string; topicSw: string; prompt: string; matchEn: RegExp }> = [
      { topic: 'Place Value', topicSw: 'Thamani ya Nafasi', prompt: 'Total value of 6 in 69,158', matchEn: /bundle|ksh|column/i },
      { topic: 'Words and Figures', topicSw: 'Maneno na Tarakimu', prompt: 'Write 4,005,012 in words', matchEn: /comma|threes|zero/i },
      { topic: 'Order Whole Numbers', topicSw: 'Panga Namba Nzima', prompt: 'Order from smallest to largest', matchEn: /count the digits|scoreboard/i },
      { topic: 'Rounding', topicSw: 'Kukadiria', prompt: 'Round to the nearest thousand', matchEn: /matatu road|halfway|5/i },
      { topic: 'Prime Factors Match', topicSw: 'Linganisha Vigawo Tasa', prompt: 'Match prime factors in power form', matchEn: /factor tree|sugarcane|index/i },
      { topic: 'Packing with GCD', topicSw: 'Kupakia kwa GCD', prompt: 'Find the GCD of 24 and 40', matchEn: /mangoes|largest|shared factor/i },
      { topic: 'LCM Typed', topicSw: 'Andika LCM', prompt: 'Find the LCM of 4 and 6', matchEn: /matatu|timetable/i },
      { topic: 'Divisibility', topicSw: 'Ugawanyikaji', prompt: 'Which divides evenly by 11?', matchEn: /alternating|digit|ends in 0/i },
      { topic: 'Money with BODMAS', topicSw: 'Pesa kwa BODMAS', prompt: 'Find 14 + 3 × 5', matchEn: /bodmas|recipe/i },
      { topic: 'Missing-Number Sequence', topicSw: 'Mfuatano Wenye Pengo', prompt: '5, 10, __, 20, 25', matchEn: /stepping stones|jump/i },
    ];

    for (const t of topics) {
      const set = getSmartAnalogiesForActivity(
        {
          id: `test-${t.topic}`,
          kind: 'mcq',
          topic: t.topic,
          topicSw: t.topicSw,
          prompt: t.prompt,
          hint: 'Hint',
          explanation: 'Exp',
        },
        'number-dock'
      );
      expect(set.en.length, `${t.topic} EN count`).toBeGreaterThanOrEqual(3);
      expect(set.sw.length, `${t.topic} SW count`).toBeGreaterThanOrEqual(3);
      expect(set.en[0], `${t.topic} EN analogy`).toMatch(t.matchEn);
    }
  });
});
