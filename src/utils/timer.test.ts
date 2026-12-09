import { describe, expect, it } from 'vitest';
import { calculateRemainingSeconds } from './timer';

describe('timer utilities', () => {
  it('returns 0 when endTimeMs is null or in the past', () => {
    expect(calculateRemainingSeconds(null, 1000)).toBe(0);
    expect(calculateRemainingSeconds(1000, 1000)).toBe(0);
    expect(calculateRemainingSeconds(900, 1000)).toBe(0);
  });

  it('rounds up remaining seconds accurately based on wall-clock timestamps', () => {
    const now = 100_000;
    expect(calculateRemainingSeconds(now + 90_000, now)).toBe(90);
    expect(calculateRemainingSeconds(now + 89_100, now)).toBe(90);
    expect(calculateRemainingSeconds(now + 500, now)).toBe(1);
  });
});
