import { describe, expect, it } from 'vitest';
import {
  calculateEstimated1RM,
  displayWeight,
  formatDuration,
  parseInputToKg,
  suggestProgressiveOverload,
} from './progression';

describe('progression utilities', () => {
  it('calculates Epley Estimated 1RM accurately', () => {
    expect(calculateEstimated1RM(100, 1)).toBe(100);
    expect(calculateEstimated1RM(100, 10)).toBe(133.3);
    expect(calculateEstimated1RM(0, 10)).toBe(0);
  });

  it('converts between kg and lbs consistently', () => {
    expect(displayWeight(100, 'kg')).toBe(100);
    expect(displayWeight(100, 'lbs')).toBe(220.5);
    expect(parseInputToKg(220.46, 'lbs')).toBeCloseTo(100, 1);
  });

  it('suggests weight increase when all working sets hit targetRepMax', () => {
    const sets = [
      { set_type: 'warmup' as const, weight_kg: 40, reps: 10, is_completed: true },
      { set_type: 'working' as const, weight_kg: 60, reps: 12, is_completed: true },
      { set_type: 'working' as const, weight_kg: 60, reps: 12, is_completed: true },
      { set_type: 'working' as const, weight_kg: 60, reps: 12, is_completed: true },
    ];
    const suggestion = suggestProgressiveOverload(sets, 'Barbell', 8, 12);
    expect(suggestion?.type).toBe('increase_weight');
    expect(suggestion?.suggestedWeightKg).toBe(62.5);
  });

  it('suggests rep increase when working sets are within rep range but below max', () => {
    const sets = [
      { set_type: 'working' as const, weight_kg: 20, reps: 9, is_completed: true },
      { set_type: 'working' as const, weight_kg: 20, reps: 9, is_completed: true },
    ];
    const suggestion = suggestProgressiveOverload(sets, 'Dumbbell', 8, 12);
    expect(suggestion?.type).toBe('increase_reps');
    expect(suggestion?.suggestedWeightKg).toBe(20);
    expect(suggestion?.suggestedRepsText).toBe('10');
  });

  it('ignores warmup and incomplete sets', () => {
    const sets = [
      { set_type: 'warmup' as const, weight_kg: 40, reps: 15, is_completed: true },
      { set_type: 'working' as const, weight_kg: 80, reps: 10, is_completed: false },
    ];
    expect(suggestProgressiveOverload(sets, 'Barbell', 8, 12)).toBeNull();
  });

  it('formats durations cleanly', () => {
    expect(formatDuration(90)).toBe('01:30');
    expect(formatDuration(3665)).toBe('1:01:05');
  });
});
