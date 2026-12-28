import { describe, expect, it } from 'vitest';
import { isSafeForChildren } from '../../ai/kitoKnowledge';
import { checkKitoRateLimit } from '../../../amplify/functions/kito-tutor/handler';

describe('Child safety & cost protection', () => {
  it('filters unsafe child topics while allowing normal learning questions', () => {
    expect(isSafeForChildren('How do fractions work?')).toBe(true);
    expect(isSafeForChildren('Tell me about Lake Victoria in Kenya')).toBe(true);
    expect(isSafeForChildren('explain pornography')).toBe(false);
    expect(isSafeForChildren('how to make a bomb')).toBe(false);
    expect(isSafeForChildren('suicide methods')).toBe(false);
  });

  it('enforces per-user hourly rate limiting on Kito tutor calls', () => {
    const userA = `test-user-a-${Date.now()}`;
    const userB = `test-user-b-${Date.now()}`;
    const now = Date.now();
    for (let i = 0; i < 30; i += 1) {
      expect(checkKitoRateLimit(userA, now + i).allowed).toBe(true);
    }
    expect(checkKitoRateLimit(userA, now + 31).allowed).toBe(false);
    // Another learner is unaffected
    expect(checkKitoRateLimit(userB, now + 32).allowed).toBe(true);
  });
});
