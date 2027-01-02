import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearHintMemoryForTests,
  getHintMemoryStats,
  getPendingHintSyncItems,
  recordHintSignal,
  saveImprovedHintPacks,
} from '../../offline/hintMemory';
import { getSmartAnalogiesForActivity } from '../kitoSmartHints';

describe('Self-improving offline Kito hint memory', () => {
  beforeEach(() => {
    clearHintMemoryForTests();
  });

  it('records anonymous wrong answers and Kito help requests with zero personal data', () => {
    recordHintSignal({
      questionId: 'nd-lcm-1',
      islandId: 'number-dock',
      topic: 'Matatu Timetable LCM',
      topicSw: 'Ratiba ya Matatu (LCM)',
      prompt: 'Two matatus leave every 6 and 8 minutes.',
      kind: 'short-problem',
      reason: 'wrong-answer',
      misconceptionId: 'added-intervals',
      now: 1000,
    });
    const updated = recordHintSignal({
      questionId: 'nd-lcm-1',
      islandId: 'number-dock',
      topic: 'Matatu Timetable LCM',
      prompt: 'Two matatus leave every 6 and 8 minutes.',
      kind: 'short-problem',
      reason: 'kito-help',
      now: 2000,
    });

    expect(updated.wrongCount).toBe(1);
    expect(updated.kitoHelpCount).toBe(1);
    expect(updated.misconceptionIds).toEqual(['added-intervals']);
    expect('email' in updated).toBe(false);
    expect('userId' in updated).toBe(false);
    expect('ownerId' in updated).toBe(false);
    expect('playerName' in updated).toBe(false);
  });

  it('prioritizes highest-need items and caps sync batch at 6', () => {
    for (let i = 1; i <= 8; i += 1) {
      recordHintSignal({
        questionId: `q-${i}`,
        islandId: 'number-dock',
        topic: 'Place Value',
        prompt: `Question ${i}`,
        kind: 'mcq',
        reason: 'wrong-answer',
        now: 1000 + i,
      });
    }
    // Give q-3 extra misses so it ranks #1
    recordHintSignal({
      questionId: 'q-3',
      islandId: 'number-dock',
      topic: 'Place Value',
      prompt: 'Question 3',
      kind: 'mcq',
      reason: 'wrong-answer',
      now: 2000,
    });

    const pending = getPendingHintSyncItems(10);
    expect(pending.length).toBe(6);
    expect(pending[0].questionId).toBe('q-3');
  });

  it('serves Bedrock-upgraded offline hints FIRST while keeping built-in analogies as follow-up variety', () => {
    recordHintSignal({
      questionId: 'ff-cmp-7',
      islandId: 'fraction-falls',
      topic: 'Comparing Fractions',
      prompt: 'Which is larger: 2/3 or 3/5?',
      kind: 'mcq',
      reason: 'wrong-answer',
      now: 1000,
    });

    const saved = saveImprovedHintPacks(
      [
        {
          questionId: 'ff-cmp-7',
          islandId: 'fraction-falls',
          topic: 'Comparing Fractions',
          en: ['Think of two equal chapatis cut into 15 equal slices each — compare the top counts!'],
          sw: ['Fikiria chapati mbili sawa zilizokatwa vipande 15 — linganisha namba za juu!'],
          source: 'bedrock',
          generatedAt: 1500,
        },
      ],
      1500
    );
    expect(saved).toBe(1);
    expect(getPendingHintSyncItems().length).toBe(0);

    const hints = getSmartAnalogiesForActivity(
      {
        id: 'ff-cmp-7',
        kind: 'mcq',
        topic: 'Comparing Fractions',
        prompt: 'Which is larger: 2/3 or 3/5?',
        hint: 'Use denominator 15.',
        explanation: '10/15 > 9/15.',
      },
      'fraction-falls'
    );

    expect(hints.en[0]).toContain('15 equal slices');
    expect(hints.sw[0]).toContain('vipande 15');
    // Built-in analogies remain available for repeated hint requests
    expect(hints.en.length).toBeGreaterThanOrEqual(3);

    // Re-missing after upgrade re-queues it for the next online sync
    recordHintSignal({
      questionId: 'ff-cmp-7',
      islandId: 'fraction-falls',
      topic: 'Comparing Fractions',
      prompt: 'Which is larger: 2/3 or 3/5?',
      kind: 'mcq',
      reason: 'wrong-answer',
      now: 2500,
    });
    const stats = getHintMemoryStats();
    expect(stats.pendingSyncCount).toBe(1);
    expect(stats.upgradedHintPacks).toBe(1);
  });
});
