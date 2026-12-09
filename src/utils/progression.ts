import type {
  EquipmentType,
  OverloadSuggestion,
  WeightUnit,
  WorkoutSetRecord,
} from '../types/database';

const KG_TO_LBS = 2.2046226218;

export function kgToLbs(kg: number): number {
  return Math.round(kg * KG_TO_LBS * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / KG_TO_LBS) * 100) / 100;
}

export function displayWeight(weightKg: number, unit: WeightUnit): number {
  if (unit === 'lbs') {
    return kgToLbs(weightKg);
  }
  return Math.round(weightKg * 100) / 100;
}

export function parseInputToKg(value: number, unit: WeightUnit): number {
  if (unit === 'lbs') {
    return lbsToKg(value);
  }
  return Math.round(value * 100) / 100;
}

export function formatWeightLabel(weightKg: number, unit: WeightUnit): string {
  return `${displayWeight(weightKg, unit)} ${unit}`;
}

/**
 * Epley formula for Estimated 1RM.
 */
export function calculateEstimated1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const e1rm = weightKg * (1 + reps / 30);
  return Math.round(e1rm * 10) / 10;
}

/**
 * Computes a Progressive Overload suggestion from the most recent completed session
 * for a given exercise. Warm-up sets are excluded from progression evaluation.
 */
export function suggestProgressiveOverload(
  lastSessionSets: Pick<WorkoutSetRecord, 'set_type' | 'weight_kg' | 'reps' | 'is_completed'>[],
  equipment: EquipmentType,
  targetRepMin = 8,
  targetRepMax = 12,
): OverloadSuggestion | null {
  const workingSets = lastSessionSets.filter(
    (s) => s.is_completed && s.set_type === 'working' && s.reps > 0 && s.weight_kg >= 0,
  );

  if (workingSets.length === 0) {
    return null;
  }

  const maxWeight = Math.max(...workingSets.map((s) => s.weight_kg));
  const setsAtTopWeight = workingSets.filter((s) => s.weight_kg === maxWeight);
  const allHitMaxTarget = setsAtTopWeight.every((s) => s.reps >= targetRepMax);
  const avgReps = Math.round(
    setsAtTopWeight.reduce((acc, s) => acc + s.reps, 0) / setsAtTopWeight.length,
  );

  const weightIncrementKg =
    equipment === 'Barbell' || equipment === 'Machine' ? 2.5 : 1.25;

  if (allHitMaxTarget) {
    const nextWeight = Math.round((maxWeight + weightIncrementKg) * 100) / 100;
    return {
      type: 'increase_weight',
      suggestedWeightKg: nextWeight,
      suggestedRepsText: `${targetRepMin}-${targetRepMax}`,
      reason: `Buổi trước bạn đạt đủ ${targetRepMax}+ reps ở ${maxWeight}kg → Gợi ý tăng +${weightIncrementKg}kg`,
    };
  }

  if (avgReps >= targetRepMin) {
    const nextRep = Math.min(avgReps + 1, targetRepMax);
    return {
      type: 'increase_reps',
      suggestedWeightKg: maxWeight,
      suggestedRepsText: `${nextRep}`,
      reason: `Giữ mức ${maxWeight}kg và cố gắng đạt ${nextRep} reps mỗi set (mục tiêu ${targetRepMax} reps)`,
    };
  }

  return {
    type: 'maintain',
    suggestedWeightKg: maxWeight,
    suggestedRepsText: `${targetRepMin}`,
    reason: `Củng cố form ở ${maxWeight}kg để đạt tối thiểu ${targetRepMin} reps`,
  };
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
