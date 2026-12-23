import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { SEED_EXERCISES } from '../data/seedExercises';
import {
  loadActiveWorkoutLocal,
  saveActiveWorkoutLocal,
} from '../lib/offlineQueue';
import {
  flushPendingMutations,
  loadHydratedData,
  persistLocalCaches,
  queueAndSyncMutation,
} from '../lib/syncEngine';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  ActiveExerciseEntry,
  ActiveSet,
  ActiveWorkout,
  BodyWeightRecord,
  Exercise,
  NutritionLog,
  NutritionTarget,
  Routine,
  SetType,
  WeightUnit,
  WorkoutRecord,
  WorkoutSetRecord,
} from '../types/database';

const DEFAULT_NUTRITION_TARGET: NutritionTarget = {
  user_id: 'local',
  calories: 2200,
  protein_g: 150,
  carbs_g: 240,
  fat_g: 70,
  updated_at: '',
};

function uid(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const SET_TYPE_CYCLE: SetType[] = ['working', 'warmup', 'dropset', 'failure'];

interface RestTimerState {
  endTimeMs: number | null;
  totalSeconds: number;
  exerciseName: string | null;
}

interface AppState {
  user: User | null;
  isGuestMode: boolean;
  isAuthReady: boolean;
  isHydrating: boolean;
  isOnline: boolean;
  pendingSyncCount: number;

  unit: WeightUnit;
  defaultRestSeconds: number;

  exercises: Exercise[];
  routines: Routine[];
  workouts: WorkoutRecord[];
  bodyWeights: BodyWeightRecord[];
  nutritionTarget: NutritionTarget;
  nutritionLogs: NutritionLog[];

  activeWorkout: ActiveWorkout | null;
  restTimer: RestTimerState;

  // Init & Auth
  setUser: (user: User | null) => void;
  setGuestMode: (guest: boolean) => void;
  setOnline: (online: boolean) => void;
  hydrate: (userId: string | null) => Promise<void>;
  syncNow: () => Promise<void>;
  updatePreferences: (unit: WeightUnit, defaultRestSeconds: number) => Promise<void>;

  // Active Workout Actions
  startEmptyWorkout: (name?: string) => void;
  startRoutineWorkout: (routine: Routine) => void;
  addExerciseToWorkout: (exercise: Exercise) => void;
  removeExerciseFromWorkout: (instanceId: string) => void;
  updateExerciseNotes: (instanceId: string, notes: string) => void;
  addSet: (instanceId: string) => void;
  removeSet: (instanceId: string, setId: string) => void;
  updateSet: (instanceId: string, setId: string, patch: Partial<Pick<ActiveSet, 'weight_kg' | 'reps'>>) => void;
  cycleSetType: (instanceId: string, setId: string) => void;
  toggleSetComplete: (instanceId: string, setId: string) => void;
  finishWorkout: (notes?: string) => Promise<WorkoutRecord | null>;
  discardWorkout: () => void;

  // Rest Timer
  startRestTimer: (seconds: number, exerciseName?: string) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  skipRestTimer: () => void;

  // CRUD Routines, Exercises, Workouts, Body Weights
  saveRoutine: (routine: Omit<Routine, 'id' | 'user_id' | 'created_at'> & { id?: string }) => Promise<void>;
  deleteRoutine: (id: string) => Promise<void>;
  deleteWorkout: (id: string) => Promise<void>;
  upsertExercise: (exercise: Exercise) => Promise<void>;
  deleteExercise: (id: string) => Promise<void>;
  logBodyWeight: (weightKg: number, loggedAt: string, notes?: string) => Promise<void>;

  // Nutrition
  saveNutritionTarget: (target: Omit<NutritionTarget, 'user_id' | 'updated_at'>) => Promise<void>;
  addNutritionLog: (log: Omit<NutritionLog, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  deleteNutritionLog: (id: string) => Promise<void>;

  // Helpers
  getLastExerciseSets: (exerciseId: string) => WorkoutSetRecord[];
}

function getPreviousSetsMap(workouts: WorkoutRecord[], exerciseId: string): WorkoutSetRecord[] {
  for (const w of workouts) {
    const sets = w.sets
      .filter((s) => s.exercise_id === exerciseId && s.is_completed)
      .sort((a, b) => a.set_order - b.set_order);
    if (sets.length > 0) return sets;
  }
  return [];
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  isGuestMode: false,
  isAuthReady: false,
  isHydrating: false,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  pendingSyncCount: 0,

  unit: 'kg',
  defaultRestSeconds: 90,

  exercises: SEED_EXERCISES,
  routines: [],
  workouts: [],
  bodyWeights: [],
  nutritionTarget: DEFAULT_NUTRITION_TARGET,
  nutritionLogs: [],

  activeWorkout: null,
  restTimer: {
    endTimeMs: null,
    totalSeconds: 90,
    exerciseName: null,
  },

  setUser: (user) => set({ user, isAuthReady: true }),
  setGuestMode: (isGuestMode) => set({ isGuestMode, isAuthReady: true }),
  setOnline: (isOnline) => {
    set({ isOnline });
    if (isOnline) {
      void get().syncNow();
    }
  },

  hydrate: async (userId) => {
    set({ isHydrating: true });
    try {
      const [data, savedActive] = await Promise.all([
        loadHydratedData(userId),
        loadActiveWorkoutLocal(),
      ]);
      set({
        exercises: data.exercises.length > 0 ? data.exercises : SEED_EXERCISES,
        routines: data.routines,
        workouts: data.workouts,
        bodyWeights: data.bodyWeights,
        nutritionTarget: data.nutritionTarget ?? DEFAULT_NUTRITION_TARGET,
        nutritionLogs: data.nutritionLogs,
        unit: data.profile?.unit_preference ?? 'kg',
        defaultRestSeconds: data.profile?.default_rest_seconds ?? 90,
        activeWorkout: savedActive,
        isHydrating: false,
      });
    } catch {
      set({ isHydrating: false });
    }
  },

  syncNow: async () => {
    const userId = get().user?.id ?? null;
    const remaining = await flushPendingMutations(userId);
    set({ pendingSyncCount: remaining });
  },

  updatePreferences: async (unit, defaultRestSeconds) => {
    const userId = get().user?.id ?? null;
    const profile = {
      id: userId ?? 'local',
      unit_preference: unit,
      default_rest_seconds: defaultRestSeconds,
      updated_at: new Date().toISOString(),
    };
    set({ unit, defaultRestSeconds });
    await persistLocalCaches({ profile });
    if (userId && isSupabaseConfigured && navigator.onLine) {
      await supabase.from('profiles').upsert(profile);
    }
  },

  startEmptyWorkout: (name = 'Buổi tập mới') => {
    const workout: ActiveWorkout = {
      id: uid(),
      routine_id: null,
      name,
      started_at: new Date().toISOString(),
      notes: '',
      exercises: [],
    };
    set({ activeWorkout: workout });
    void saveActiveWorkoutLocal(workout);
  },

  startRoutineWorkout: (routine) => {
    const { exercises, workouts, defaultRestSeconds } = get();
    const exMap = new Map(exercises.map((e) => [e.id, e]));

    const entries: ActiveExerciseEntry[] = routine.exercises.map((re) => {
      const ex = exMap.get(re.exercise_id);
      const prevSets = getPreviousSetsMap(workouts, re.exercise_id);
      const count = Math.max(1, re.target_sets || 3);

      const sets: ActiveSet[] = Array.from({ length: count }).map((_, idx) => {
        const prev = prevSets[idx];
        return {
          id: uid(),
          set_type: 'working',
          weight_kg: prev ? prev.weight_kg : '',
          reps: prev ? prev.reps : '',
          is_completed: false,
          completed_at: null,
          previous_weight_kg: prev?.weight_kg,
          previous_reps: prev?.reps,
        };
      });

      return {
        instanceId: uid(),
        exercise_id: re.exercise_id,
        exercise_name: ex?.name ?? re.exercise_id,
        equipment: ex?.equipment ?? 'Barbell',
        rest_seconds: re.rest_seconds || ex?.default_rest_seconds || defaultRestSeconds,
        target_rep_min: re.target_rep_min || 8,
        target_rep_max: re.target_rep_max || 12,
        notes: re.notes || '',
        sets,
      };
    });

    const workout: ActiveWorkout = {
      id: uid(),
      routine_id: routine.id,
      name: routine.name,
      started_at: new Date().toISOString(),
      notes: '',
      exercises: entries,
    };
    set({ activeWorkout: workout });
    void saveActiveWorkoutLocal(workout);
  },

  addExerciseToWorkout: (exercise) => {
    const { activeWorkout, workouts, defaultRestSeconds } = get();
    if (!activeWorkout) return;

    const prevSets = getPreviousSetsMap(workouts, exercise.id);
    const initialSets: ActiveSet[] =
      prevSets.length > 0
        ? prevSets.map((prev) => ({
            id: uid(),
            set_type: prev.set_type,
            weight_kg: prev.weight_kg,
            reps: prev.reps,
            is_completed: false,
            completed_at: null,
            previous_weight_kg: prev.weight_kg,
            previous_reps: prev.reps,
          }))
        : [
            {
              id: uid(),
              set_type: 'working',
              weight_kg: '',
              reps: '',
              is_completed: false,
              completed_at: null,
            },
          ];

    const entry: ActiveExerciseEntry = {
      instanceId: uid(),
      exercise_id: exercise.id,
      exercise_name: exercise.name,
      equipment: exercise.equipment,
      rest_seconds: exercise.default_rest_seconds || defaultRestSeconds,
      target_rep_min: 8,
      target_rep_max: 12,
      notes: '',
      sets: initialSets,
    };

    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: [...activeWorkout.exercises, entry],
    };
    set({ activeWorkout: updated });
    void saveActiveWorkoutLocal(updated);
  },

  removeExerciseFromWorkout: (instanceId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.filter((e) => e.instanceId !== instanceId),
    };
    set({ activeWorkout: updated });
    void saveActiveWorkoutLocal(updated);
  },

  updateExerciseNotes: (instanceId, notes) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((e) =>
        e.instanceId === instanceId ? { ...e, notes } : e,
      ),
    };
    set({ activeWorkout: updated });
    void saveActiveWorkoutLocal(updated);
  },

  addSet: (instanceId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((e) => {
        if (e.instanceId !== instanceId) return e;
        const last = e.sets[e.sets.length - 1];
        const nextSet: ActiveSet = {
          id: uid(),
          set_type: 'working',
          weight_kg: last ? last.weight_kg : '',
          reps: last ? last.reps : '',
          is_completed: false,
          completed_at: null,
        };
        return { ...e, sets: [...e.sets, nextSet] };
      }),
    };
    set({ activeWorkout: updated });
    void saveActiveWorkoutLocal(updated);
  },

  removeSet: (instanceId, setId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((e) =>
        e.instanceId === instanceId
          ? { ...e, sets: e.sets.filter((s) => s.id !== setId) }
          : e,
      ),
    };
    set({ activeWorkout: updated });
    void saveActiveWorkoutLocal(updated);
  },

  updateSet: (instanceId, setId, patch) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((e) =>
        e.instanceId === instanceId
          ? {
              ...e,
              sets: e.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            }
          : e,
      ),
    };
    set({ activeWorkout: updated });
    void saveActiveWorkoutLocal(updated);
  },

  cycleSetType: (instanceId, setId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;
    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((e) =>
        e.instanceId === instanceId
          ? {
              ...e,
              sets: e.sets.map((s) => {
                if (s.id !== setId) return s;
                const nextIdx = (SET_TYPE_CYCLE.indexOf(s.set_type) + 1) % SET_TYPE_CYCLE.length;
                return { ...s, set_type: SET_TYPE_CYCLE[nextIdx] };
              }),
            }
          : e,
      ),
    };
    set({ activeWorkout: updated });
    void saveActiveWorkoutLocal(updated);
  },

  toggleSetComplete: (instanceId, setId) => {
    const { activeWorkout, startRestTimer } = get();
    if (!activeWorkout) return;

    let completedExerciseName: string | null = null;
    let restDuration = 0;

    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((e) => {
        if (e.instanceId !== instanceId) return e;
        return {
          ...e,
          sets: e.sets.map((s) => {
            if (s.id !== setId) return s;
            const nextDone = !s.is_completed;
            if (nextDone) {
              completedExerciseName = e.exercise_name;
              restDuration = e.rest_seconds;
            }
            return {
              ...s,
              is_completed: nextDone,
              completed_at: nextDone ? new Date().toISOString() : null,
              weight_kg: s.weight_kg === '' ? 0 : s.weight_kg,
              reps: s.reps === '' ? 0 : s.reps,
            };
          }),
        };
      }),
    };

    set({ activeWorkout: updated });
    void saveActiveWorkoutLocal(updated);

    if (completedExerciseName && restDuration > 0) {
      startRestTimer(restDuration, completedExerciseName);
    }
  },

  finishWorkout: async (notes = '') => {
    const { activeWorkout, workouts, user } = get();
    if (!activeWorkout) return null;

    const userId = user?.id ?? 'local';
    const endedAt = new Date().toISOString();

    const completedSets: WorkoutSetRecord[] = [];
    let totalVolumeKg = 0;

    activeWorkout.exercises.forEach((ex, exIdx) => {
      ex.sets.forEach((s, setIdx) => {
        if (!s.is_completed) return;
        const w = typeof s.weight_kg === 'number' ? s.weight_kg : 0;
        const r = typeof s.reps === 'number' ? s.reps : 0;
        if (s.set_type !== 'warmup') {
          totalVolumeKg += w * r;
        }
        completedSets.push({
          id: s.id,
          workout_id: activeWorkout.id,
          exercise_id: ex.exercise_id,
          exercise_name: ex.exercise_name,
          exercise_order: exIdx,
          set_order: setIdx,
          set_type: s.set_type,
          weight_kg: w,
          reps: r,
          is_completed: true,
          completed_at: s.completed_at ?? endedAt,
          notes: ex.notes,
        });
      });
    });

    const record: WorkoutRecord = {
      id: activeWorkout.id,
      user_id: userId,
      routine_id: activeWorkout.routine_id,
      name: activeWorkout.name,
      started_at: activeWorkout.started_at,
      ended_at: endedAt,
      notes: notes || activeWorkout.notes,
      total_volume_kg: Math.round(totalVolumeKg * 100) / 100,
      sets: completedSets,
    };

    const nextWorkouts = [record, ...workouts];
    set({
      workouts: nextWorkouts,
      activeWorkout: null,
      restTimer: { endTimeMs: null, totalSeconds: get().defaultRestSeconds, exerciseName: null },
    });
    await saveActiveWorkoutLocal(null);
    await persistLocalCaches({ workouts: nextWorkouts });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'FINISH_WORKOUT', payload: record, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
    return record;
  },

  discardWorkout: () => {
    set({
      activeWorkout: null,
      restTimer: { endTimeMs: null, totalSeconds: get().defaultRestSeconds, exerciseName: null },
    });
    void saveActiveWorkoutLocal(null);
  },

  startRestTimer: (seconds, exerciseName) => {
    set({
      restTimer: {
        endTimeMs: Date.now() + seconds * 1000,
        totalSeconds: seconds,
        exerciseName: exerciseName ?? null,
      },
    });
  },

  adjustRestTimer: (deltaSeconds) => {
    const { restTimer } = get();
    if (!restTimer.endTimeMs) return;
    const nextEnd = Math.max(Date.now() + 1000, restTimer.endTimeMs + deltaSeconds * 1000);
    set({
      restTimer: {
        ...restTimer,
        endTimeMs: nextEnd,
        totalSeconds: Math.max(15, restTimer.totalSeconds + deltaSeconds),
      },
    });
  },

  skipRestTimer: () => {
    set((state) => ({
      restTimer: {
        ...state.restTimer,
        endTimeMs: null,
        exerciseName: null,
      },
    }));
  },

  saveRoutine: async (input) => {
    const { routines, user } = get();
    const userId = user?.id ?? 'local';
    const existingIdx = input.id ? routines.findIndex((r) => r.id === input.id) : -1;

    const routine: Routine = {
      id: input.id ?? uid(),
      user_id: userId,
      name: input.name,
      description: input.description,
      sort_order: input.sort_order,
      created_at: existingIdx >= 0 ? routines[existingIdx].created_at : new Date().toISOString(),
      exercises: input.exercises.map((e, i) => ({
        ...e,
        id: e.id || uid(),
        routine_id: input.id ?? '',
        sort_order: i,
      })),
    };
    routine.exercises = routine.exercises.map((e) => ({ ...e, routine_id: routine.id }));

    const nextRoutines =
      existingIdx >= 0
        ? routines.map((r) => (r.id === routine.id ? routine : r))
        : [...routines, routine];

    set({ routines: nextRoutines });
    await persistLocalCaches({ routines: nextRoutines });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'SAVE_ROUTINE', payload: routine, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  deleteRoutine: async (id) => {
    const { routines, user } = get();
    const nextRoutines = routines.filter((r) => r.id !== id);
    set({ routines: nextRoutines });
    await persistLocalCaches({ routines: nextRoutines });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'DELETE_ROUTINE', payload: { id }, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  deleteWorkout: async (id) => {
    const { workouts, user } = get();
    const nextWorkouts = workouts.filter((w) => w.id !== id);
    set({ workouts: nextWorkouts });
    await persistLocalCaches({ workouts: nextWorkouts });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'DELETE_WORKOUT', payload: { id }, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  upsertExercise: async (exercise) => {
    const { exercises, user } = get();
    const exists = exercises.some((e) => e.id === exercise.id);
    const nextExercises = exists
      ? exercises.map((e) => (e.id === exercise.id ? exercise : e))
      : [exercise, ...exercises];
    set({ exercises: nextExercises });
    await persistLocalCaches({ exercises: nextExercises });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'UPSERT_EXERCISE', payload: exercise, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  deleteExercise: async (id) => {
    const { exercises, user } = get();
    const nextExercises = exercises.filter((e) => e.id !== id);
    set({ exercises: nextExercises });
    await persistLocalCaches({ exercises: nextExercises });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'DELETE_EXERCISE', payload: { id }, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  logBodyWeight: async (weightKg, loggedAt, notes = '') => {
    const { bodyWeights, user } = get();
    const userId = user?.id ?? 'local';
    const existing = bodyWeights.find((b) => b.logged_at === loggedAt);

    const record: BodyWeightRecord = {
      id: existing?.id ?? uid(),
      user_id: userId,
      weight_kg: Math.round(weightKg * 100) / 100,
      logged_at: loggedAt,
      notes,
    };

    const nextList = [...bodyWeights.filter((b) => b.logged_at !== loggedAt), record].sort(
      (a, b) => a.logged_at.localeCompare(b.logged_at),
    );
    set({ bodyWeights: nextList });
    await persistLocalCaches({ bodyWeights: nextList });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'UPSERT_BODY_WEIGHT', payload: record, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  saveNutritionTarget: async (target) => {
    const { user, nutritionTarget: currentTarget } = get();
    const userId = user?.id ?? 'local';
    const nextTdee = target.tdee_calories ?? currentTarget.tdee_calories;
    const nextGoal = target.goal_type ?? currentTarget.goal_type;
    const nextTarget: NutritionTarget = {
      user_id: userId,
      calories: target.calories,
      protein_g: target.protein_g,
      carbs_g: target.carbs_g,
      fat_g: target.fat_g,
      tdee_calories: nextTdee,
      goal_type: nextGoal,
      updated_at: new Date().toISOString(),
    };
    set({ nutritionTarget: nextTarget });
    try {
      if (typeof localStorage !== 'undefined' && (nextTdee !== undefined || nextGoal !== undefined)) {
        const raw = localStorage.getItem('ironlog_tdee_meta');
        const prev = raw ? (JSON.parse(raw) as { tdee?: number; goal?: string }) : {};
        localStorage.setItem(
          'ironlog_tdee_meta',
          JSON.stringify({
            tdee: nextTdee ?? prev.tdee,
            goal: nextGoal ?? prev.goal,
          }),
        );
      }
    } catch {
      // Ignore storage errors (quota/private mode)
    }
    await persistLocalCaches({ nutritionTarget: nextTarget });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'UPSERT_NUTRITION_TARGET', payload: nextTarget, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  addNutritionLog: async (log) => {
    const { nutritionLogs, user } = get();
    const userId = user?.id ?? 'local';
    const record: NutritionLog = {
      id: uid(),
      user_id: userId,
      logged_at: log.logged_at,
      meal_type: log.meal_type,
      food_name: log.food_name,
      grams: log.grams,
      calories: log.calories,
      protein_g: log.protein_g,
      carbs_g: log.carbs_g,
      fat_g: log.fat_g,
      created_at: new Date().toISOString(),
    };
    const nextLogs = [record, ...nutritionLogs];
    set({ nutritionLogs: nextLogs });
    await persistLocalCaches({ nutritionLogs: nextLogs });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'UPSERT_NUTRITION_LOG', payload: record, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  deleteNutritionLog: async (id) => {
    const { nutritionLogs, user } = get();
    const nextLogs = nutritionLogs.filter((l) => l.id !== id);
    set({ nutritionLogs: nextLogs });
    await persistLocalCaches({ nutritionLogs: nextLogs });

    const pendingCount = await queueAndSyncMutation(
      { id: uid(), type: 'DELETE_NUTRITION_LOG', payload: { id }, createdAt: Date.now() },
      user?.id ?? null,
    );
    set({ pendingSyncCount: pendingCount });
  },

  getLastExerciseSets: (exerciseId) => {
    return getPreviousSetsMap(get().workouts, exerciseId);
  },
}));
