import { describe, expect, it } from 'vitest';
import type { BodyWeightRecord, NutritionLog, NutritionTarget } from '../types/database';
import {
  buildDeficitSeries,
  evaluateCalorieDayStatus,
  formatShortDate,
  getGoalLabel,
  shiftDateStr,
  toLocalDateStr,
} from './nutrition';

const makeLog = (logged_at: string, calories: number, id = logged_at): NutritionLog => ({
  id,
  user_id: 'u1',
  logged_at,
  meal_type: 'lunch',
  food_name: 'Meal',
  grams: 100,
  calories,
  protein_g: 20,
  carbs_g: 30,
  fat_g: 10,
});

const makeWeight = (logged_at: string, weight_kg: number): BodyWeightRecord => ({
  id: `w-${logged_at}`,
  user_id: 'u1',
  logged_at,
  weight_kg,
  notes: '',
});

describe('nutrition utils', () => {
  it('formats local date strings without UTC shift', () => {
    const date = new Date(2026, 0, 5, 0, 15, 0);
    expect(toLocalDateStr(date)).toBe('2026-01-05');
    expect(shiftDateStr('2026-01-05', -1)).toBe('2026-01-04');
    expect(formatShortDate('2026-01-05')).toBe('05/01');
  });

  it('returns readable goal labels', () => {
    expect(getGoalLabel('cut')).toBe('Cutting');
    expect(getGoalLabel('maintain')).toBe('Maintain');
    expect(getGoalLabel('bulk')).toBe('Bulking');
  });

  it('evaluates calorie day status for cut, maintain, and bulk', () => {
    expect(evaluateCalorieDayStatus(1850, 2400, 1900, 'cut')).toEqual({
      balance: -550,
      deviation: -50,
      status: 'on_track',
      statusLabel: 'On track',
    });
    expect(evaluateCalorieDayStatus(2050, 2400, 1900, 'cut')).toEqual({
      balance: -350,
      deviation: 150,
      status: 'slight',
      statusLabel: 'Slightly over',
    });
    expect(evaluateCalorieDayStatus(2500, 2400, 1900, 'cut').status).toBe('off_track');

    expect(evaluateCalorieDayStatus(2420, 2400, 2400, 'maintain').status).toBe('on_track');
    expect(evaluateCalorieDayStatus(2600, 2400, 2400, 'maintain').status).toBe('slight');
    expect(evaluateCalorieDayStatus(2800, 2400, 2400, 'maintain').status).toBe('off_track');

    expect(evaluateCalorieDayStatus(2750, 2400, 2800, 'bulk').status).toBe('on_track');
    expect(evaluateCalorieDayStatus(2600, 2400, 2800, 'bulk')).toEqual({
      balance: 200,
      deviation: -200,
      status: 'slight',
      statusLabel: 'Slightly under',
    });
    expect(evaluateCalorieDayStatus(2200, 2400, 2800, 'bulk').status).toBe('off_track');
  });

  it('builds deficit series with missing days and excludes today by default', () => {
    const target: NutritionTarget = {
      user_id: 'u1',
      calories: 1900,
      tdee_calories: 2400,
      goal_type: 'cut',
      protein_g: 150,
      carbs_g: 180,
      fat_g: 60,
    };

    const logs: NutritionLog[] = [
      makeLog('2026-12-20', 1900),
      makeLog('2026-12-22', 1900),
      makeLog('2026-12-23', 500), // today (incomplete)
    ];

    const bodyWeights: BodyWeightRecord[] = [
      makeWeight('2026-12-20', 80.0),
      makeWeight('2026-12-22', 79.6),
    ];

    const result = buildDeficitSeries({
      logs,
      target,
      bodyWeights,
      rangeDays: 4,
      todayStr: '2026-12-23',
    });

    expect(result.days).toHaveLength(4);
    expect(result.days[1]).toMatchObject({
      date: '2026-12-21',
      intake: null,
      balance: null,
      status: 'missing',
    });
    expect(result.days[3].isToday).toBe(true);

    // Today excluded by default: only Dec 20 & Dec 22 count
    expect(result.summary.loggedDays).toBe(2);
    expect(result.summary.avgIntake).toBe(1900);
    expect(result.summary.totalBalance).toBe(-1000);
    expect(result.summary.onTrackDays).toBe(2);
    expect(result.summary.estWeightChangeKg).toBe(Number((-1000 / 7700).toFixed(2)));
    expect(result.summary.actualWeightChangeKg).toBe(-0.4);
  });

  it('includes today in summary when includeToday is true', () => {
    const target: NutritionTarget = {
      user_id: 'u1',
      calories: 2000,
      tdee_calories: 2500,
      goal_type: 'cut',
      protein_g: 150,
      carbs_g: 200,
      fat_g: 65,
    };

    const logs: NutritionLog[] = [
      makeLog('2026-12-22', 2000),
      makeLog('2026-12-23', 3000), // surplus +500
    ];

    const result = buildDeficitSeries({
      logs,
      target,
      bodyWeights: [],
      rangeDays: 2,
      includeToday: true,
      todayStr: '2026-12-23',
    });

    expect(result.summary.loggedDays).toBe(2);
    expect(result.summary.avgIntake).toBe(2500);
    expect(result.summary.totalBalance).toBe(0);
    expect(result.summary.estWeightChangeKg).toBe(0);
    expect(result.summary.actualWeightChangeKg).toBeNull();
  });
});
