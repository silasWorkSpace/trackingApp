import type {
  BodyWeightRecord,
  NutritionGoalType,
  NutritionLog,
  NutritionTarget,
} from '../types/database';

export type CalorieDayStatus = 'on_track' | 'slight' | 'off_track';

export interface CalorieDayEvaluation {
  balance: number;
  deviation: number;
  status: CalorieDayStatus;
  statusLabel: string;
}

export interface DeficitSeriesDay {
  date: string;
  label: string;
  isToday: boolean;
  intake: number | null;
  tdee: number;
  targetCalories: number;
  balance: number | null;
  deviation: number | null;
  status: CalorieDayStatus | 'missing';
  statusLabel: string;
  weightKg: number | null;
}

export interface DeficitSeriesSummary {
  avgIntake: number | null;
  totalBalance: number;
  loggedDays: number;
  onTrackDays: number;
  estWeightChangeKg: number;
  actualWeightChangeKg: number | null;
}

export interface DeficitSeriesResult {
  days: DeficitSeriesDay[];
  summary: DeficitSeriesSummary;
}

export interface BuildDeficitSeriesParams {
  logs: NutritionLog[];
  target: NutritionTarget | null | undefined;
  bodyWeights: BodyWeightRecord[];
  rangeDays: number;
  includeToday?: boolean;
  todayStr?: string;
}

export function toLocalDateStr(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + deltaDays);
  return toLocalDateStr(date);
}

export function formatShortDate(dateStr: string): string {
  const [, month, day] = dateStr.split('-');
  return `${day}/${month}`;
}

export function getGoalLabel(goalType: NutritionGoalType): string {
  switch (goalType) {
    case 'cut':
      return 'Cutting';
    case 'maintain':
      return 'Maintain';
    case 'bulk':
      return 'Bulking';
  }
}

export function evaluateCalorieDayStatus(
  intake: number,
  tdee: number,
  targetCalories: number,
  goalType: NutritionGoalType
): CalorieDayEvaluation {
  const balance = Math.round(intake - tdee);
  const deviation = Math.round(intake - targetCalories);
  const absDev = Math.abs(deviation);

  if (absDev <= 100) {
    return {
      balance,
      deviation,
      status: 'on_track',
      statusLabel: 'On track',
    };
  }

  if (absDev <= 250) {
    let statusLabel = 'Slight variance';
    if (goalType === 'cut') {
      statusLabel = deviation > 0 ? 'Slightly over' : 'Deep deficit';
    } else if (goalType === 'bulk') {
      statusLabel = deviation < 0 ? 'Slightly under' : 'High surplus';
    }
    return {
      balance,
      deviation,
      status: 'slight',
      statusLabel,
    };
  }

  let statusLabel = deviation > 0 ? 'Above maintenance' : 'Below maintenance';
  if (goalType === 'cut') {
    statusLabel = deviation > 0 ? 'Over target' : 'Too low';
  } else if (goalType === 'bulk') {
    statusLabel = deviation < 0 ? 'Under target' : 'Excess surplus';
  }

  return {
    balance,
    deviation,
    status: 'off_track',
    statusLabel,
  };
}

export function buildDeficitSeries({
  logs,
  target,
  bodyWeights,
  rangeDays,
  includeToday = false,
  todayStr = toLocalDateStr(new Date()),
}: BuildDeficitSeriesParams): DeficitSeriesResult {
  const tdee = target?.tdee_calories ?? target?.calories ?? 2000;
  const targetCalories = target?.calories ?? tdee;
  const goalType: NutritionGoalType = target?.goal_type ?? 'maintain';

  const intakeByDate = new Map<string, number>();
  for (const log of logs) {
    const prev = intakeByDate.get(log.logged_at) ?? 0;
    intakeByDate.set(log.logged_at, prev + log.calories);
  }

  const weightByDate = new Map<string, number>();
  for (const bw of bodyWeights) {
    weightByDate.set(bw.logged_at, bw.weight_kg);
  }

  const days: DeficitSeriesDay[] = [];
  for (let i = rangeDays - 1; i >= 0; i--) {
    const date = shiftDateStr(todayStr, -i);
    const isToday = date === todayStr;
    const rawIntake = intakeByDate.get(date);
    const weightKg = weightByDate.get(date) ?? null;

    if (rawIntake === undefined) {
      days.push({
        date,
        label: formatShortDate(date),
        isToday,
        intake: null,
        tdee,
        targetCalories,
        balance: null,
        deviation: null,
        status: 'missing',
        statusLabel: 'No data',
        weightKg,
      });
    } else {
      const intake = Math.round(rawIntake);
      const evaluation = evaluateCalorieDayStatus(intake, tdee, targetCalories, goalType);
      days.push({
        date,
        label: formatShortDate(date),
        isToday,
        intake,
        tdee,
        targetCalories,
        balance: evaluation.balance,
        deviation: evaluation.deviation,
        status: evaluation.status,
        statusLabel: evaluation.statusLabel,
        weightKg,
      });
    }
  }

  const summaryDays = includeToday ? days : days.filter((d) => !d.isToday);
  let totalIntake = 0;
  let totalBalance = 0;
  let loggedDays = 0;
  let onTrackDays = 0;

  for (const day of summaryDays) {
    if (day.intake !== null && day.balance !== null) {
      loggedDays += 1;
      totalIntake += day.intake;
      totalBalance += day.balance;
      if (day.status === 'on_track') {
        onTrackDays += 1;
      }
    }
  }

  const avgIntake = loggedDays > 0 ? Math.round(totalIntake / loggedDays) : null;
  const estWeightChangeKg = Number((totalBalance / 7700).toFixed(2));

  const weightsInRange = summaryDays
    .filter((d): d is DeficitSeriesDay & { weightKg: number } => d.weightKg !== null)
    .map((d) => d.weightKg);

  const actualWeightChangeKg =
    weightsInRange.length >= 2
      ? Number((weightsInRange[weightsInRange.length - 1] - weightsInRange[0]).toFixed(2))
      : null;

  return {
    days,
    summary: {
      avgIntake,
      totalBalance,
      loggedDays,
      onTrackDays,
      estWeightChangeKg,
      actualWeightChangeKg,
    },
  };
}
