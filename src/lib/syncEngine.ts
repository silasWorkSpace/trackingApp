import { supabase, isSupabaseConfigured } from './supabase';
import {
  enqueueMutation,
  getLocalCache,
  getPendingMutations,
  removePendingMutation,
  setLocalCache,
  type PendingMutation,
} from './offlineQueue';
import { SEED_EXERCISES } from '../data/seedExercises';
import type {
  BodyWeightRecord,
  Exercise,
  NutritionLog,
  NutritionTarget,
  Profile,
  Routine,
  WorkoutRecord,
} from '../types/database';

export interface HydratedData {
  profile: Profile | null;
  exercises: Exercise[];
  routines: Routine[];
  workouts: WorkoutRecord[];
  bodyWeights: BodyWeightRecord[];
  nutritionTarget: NutritionTarget | null;
  nutritionLogs: NutritionLog[];
}

const CACHE_KEYS = {
  PROFILE: 'profile',
  EXERCISES: 'exercises',
  ROUTINES: 'routines',
  WORKOUTS: 'workouts',
  BODY_WEIGHTS: 'body_weights',
  NUTRITION_TARGET: 'nutrition_target',
  NUTRITION_LOGS: 'nutrition_logs',
};

const TDEE_META_STORAGE_KEY = 'ironlog_tdee_meta';

function mergeTdeeMetaFromStorage(target: NutritionTarget | null): NutritionTarget | null {
  if (!target) return null;
  if (target.tdee_calories !== undefined && target.goal_type !== undefined) {
    return target;
  }
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(TDEE_META_STORAGE_KEY) : null;
    if (!raw) return target;
    const parsed = JSON.parse(raw) as { tdee?: number; goal?: NutritionTarget['goal_type'] };
    return {
      ...target,
      tdee_calories:
        target.tdee_calories !== undefined
          ? target.tdee_calories
          : typeof parsed.tdee === 'number' && Number.isFinite(parsed.tdee)
            ? parsed.tdee
            : undefined,
      goal_type:
        target.goal_type !== undefined
          ? target.goal_type
          : parsed.goal === 'cut' || parsed.goal === 'maintain' || parsed.goal === 'bulk'
            ? parsed.goal
            : undefined,
    };
  } catch {
    return target;
  }
}

async function executeMutationOnSupabase(
  mutation: PendingMutation,
  userId: string,
): Promise<void> {
  switch (mutation.type) {
    case 'FINISH_WORKOUT': {
      const w = mutation.payload;
      const { error: wErr } = await supabase.from('workouts').upsert({
        id: w.id,
        user_id: userId,
        routine_id: w.routine_id,
        name: w.name,
        started_at: w.started_at,
        ended_at: w.ended_at,
        notes: w.notes,
        total_volume_kg: w.total_volume_kg,
      });
      if (wErr) throw wErr;

      if (w.sets.length > 0) {
        const setsPayload = w.sets.map((s) => ({
          id: s.id,
          user_id: userId,
          workout_id: w.id,
          exercise_id: s.exercise_id,
          exercise_name: s.exercise_name,
          exercise_order: s.exercise_order,
          set_order: s.set_order,
          set_type: s.set_type,
          weight_kg: s.weight_kg,
          reps: s.reps,
          is_completed: s.is_completed,
          completed_at: s.completed_at,
          notes: s.notes,
        }));
        const { error: sErr } = await supabase.from('workout_sets').upsert(setsPayload);
        if (sErr) throw sErr;
      }
      break;
    }

    case 'DELETE_WORKOUT': {
      const { error } = await supabase
        .from('workouts')
        .delete()
        .eq('id', mutation.payload.id)
        .eq('user_id', userId);
      if (error) throw error;
      break;
    }

    case 'UPSERT_BODY_WEIGHT': {
      const bw = mutation.payload;
      const { error } = await supabase.from('body_weights').upsert(
        {
          id: bw.id,
          user_id: userId,
          weight_kg: bw.weight_kg,
          logged_at: bw.logged_at,
          notes: bw.notes,
        },
        { onConflict: 'user_id,logged_at' },
      );
      if (error) throw error;
      break;
    }

    case 'SAVE_ROUTINE': {
      const r = mutation.payload;
      const { error: rErr } = await supabase.from('routines').upsert({
        id: r.id,
        user_id: userId,
        name: r.name,
        description: r.description,
        sort_order: r.sort_order,
      });
      if (rErr) throw rErr;

      const { error: delErr } = await supabase
        .from('routine_exercises')
        .delete()
        .eq('routine_id', r.id)
        .eq('user_id', userId);
      if (delErr) throw delErr;

      if (r.exercises.length > 0) {
        const { error: insErr } = await supabase.from('routine_exercises').insert(
          r.exercises.map((re, idx) => ({
            id: re.id,
            user_id: userId,
            routine_id: r.id,
            exercise_id: re.exercise_id,
            sort_order: idx,
            target_sets: re.target_sets,
            target_rep_min: re.target_rep_min,
            target_rep_max: re.target_rep_max,
            rest_seconds: re.rest_seconds,
            notes: re.notes,
          })),
        );
        if (insErr) throw insErr;
      }
      break;
    }

    case 'DELETE_ROUTINE': {
      const { error } = await supabase
        .from('routines')
        .delete()
        .eq('id', mutation.payload.id)
        .eq('user_id', userId);
      if (error) throw error;
      break;
    }

    case 'UPSERT_EXERCISE': {
      const ex = mutation.payload;
      const { error } = await supabase.from('exercises').upsert({
        id: ex.id,
        user_id: userId,
        name: ex.name,
        muscle_group: ex.muscle_group,
        primary_muscles: ex.primary_muscles,
        secondary_muscles: ex.secondary_muscles,
        equipment: ex.equipment,
        instructions: ex.instructions,
        default_rest_seconds: ex.default_rest_seconds,
        is_custom: ex.is_custom,
      });
      if (error) throw error;
      break;
    }

    case 'DELETE_EXERCISE': {
      const { error } = await supabase
        .from('exercises')
        .delete()
        .eq('id', mutation.payload.id)
        .eq('user_id', userId);
      if (error) throw error;
      break;
    }

    case 'UPSERT_NUTRITION_TARGET': {
      const t = mutation.payload;
      const legacyPayload = {
        user_id: userId,
        calories: t.calories,
        protein_g: t.protein_g,
        carbs_g: t.carbs_g,
        fat_g: t.fat_g,
        updated_at: t.updated_at,
      };
      const extendedPayload = {
        ...legacyPayload,
        ...(t.tdee_calories !== undefined ? { tdee_calories: t.tdee_calories } : {}),
        ...(t.goal_type !== undefined ? { goal_type: t.goal_type } : {}),
      };
      const { error } = await supabase
        .from('nutrition_targets')
        .upsert(extendedPayload, { onConflict: 'user_id' });
      if (error) {
        const msg = `${error.code ?? ''} ${error.message ?? ''}`;
        const isMissingTdeeCol =
          (error.code === 'PGRST204' || /column|schema cache/i.test(msg)) &&
          /tdee_calories|goal_type/i.test(msg);
        if (isMissingTdeeCol) {
          const { error: legacyErr } = await supabase
            .from('nutrition_targets')
            .upsert(legacyPayload, { onConflict: 'user_id' });
          if (legacyErr) throw legacyErr;
        } else {
          throw error;
        }
      }
      break;
    }

    case 'UPSERT_NUTRITION_LOG': {
      const l = mutation.payload;
      const { error } = await supabase.from('nutrition_logs').upsert({
        id: l.id,
        user_id: userId,
        logged_at: l.logged_at,
        meal_type: l.meal_type,
        food_name: l.food_name,
        grams: l.grams,
        calories: l.calories,
        protein_g: l.protein_g,
        carbs_g: l.carbs_g,
        fat_g: l.fat_g,
      });
      if (error) throw error;
      break;
    }

    case 'DELETE_NUTRITION_LOG': {
      const { error } = await supabase
        .from('nutrition_logs')
        .delete()
        .eq('id', mutation.payload.id)
        .eq('user_id', userId);
      if (error) throw error;
      break;
    }
  }
}

export async function flushPendingMutations(userId: string | null): Promise<number> {
  if (!userId || !isSupabaseConfigured || !navigator.onLine) {
    const pending = await getPendingMutations();
    return pending.length;
  }

  const pending = await getPendingMutations();
  let remaining = pending.length;

  for (const m of pending) {
    try {
      await executeMutationOnSupabase(m, userId);
      await removePendingMutation(m.id);
      remaining--;
    } catch (err) {
      console.warn('Sync mutation failed, will retry later:', m.type, err);
      break;
    }
  }
  return remaining;
}

export async function queueAndSyncMutation(
  mutation: PendingMutation,
  userId: string | null,
): Promise<number> {
  await enqueueMutation(mutation);
  return flushPendingMutations(userId);
}

export async function loadHydratedData(userId: string | null): Promise<HydratedData> {
  // 1. Load cached data first
  const cachedProfile = await getLocalCache<Profile>(CACHE_KEYS.PROFILE);
  const cachedExercises = (await getLocalCache<Exercise[]>(CACHE_KEYS.EXERCISES)) ?? SEED_EXERCISES;
  const cachedRoutines = (await getLocalCache<Routine[]>(CACHE_KEYS.ROUTINES)) ?? [];
  const cachedWorkouts = (await getLocalCache<WorkoutRecord[]>(CACHE_KEYS.WORKOUTS)) ?? [];
  const cachedBodyWeights = (await getLocalCache<BodyWeightRecord[]>(CACHE_KEYS.BODY_WEIGHTS)) ?? [];
  const cachedNutritionTarget = mergeTdeeMetaFromStorage(
    await getLocalCache<NutritionTarget>(CACHE_KEYS.NUTRITION_TARGET),
  );
  const cachedNutritionLogs = (await getLocalCache<NutritionLog[]>(CACHE_KEYS.NUTRITION_LOGS)) ?? [];

  if (!userId || !isSupabaseConfigured || !navigator.onLine) {
    return {
      profile: cachedProfile,
      exercises: cachedExercises,
      routines: cachedRoutines,
      workouts: cachedWorkouts,
      bodyWeights: cachedBodyWeights,
      nutritionTarget: cachedNutritionTarget,
      nutritionLogs: cachedNutritionLogs,
    };
  }

  try {
    await flushPendingMutations(userId);

    const [
      profileRes,
      exercisesRes,
      routinesRes,
      routineExRes,
      workoutsRes,
      setsRes,
      bwRes,
      nutTargetRes,
      nutLogsRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('exercises').select('*').eq('user_id', userId),
      supabase.from('routines').select('*').eq('user_id', userId).order('sort_order'),
      supabase.from('routine_exercises').select('*').eq('user_id', userId).order('sort_order'),
      supabase.from('workouts').select('*').eq('user_id', userId).order('started_at', { ascending: false }).limit(200),
      supabase.from('workout_sets').select('*').eq('user_id', userId).order('set_order'),
      supabase.from('body_weights').select('*').eq('user_id', userId).order('logged_at', { ascending: true }),
      supabase.from('nutrition_targets').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('nutrition_logs').select('*').eq('user_id', userId).order('logged_at', { ascending: false }),
    ]);

    const profile = (profileRes.data as Profile | null) ?? cachedProfile;

    // Merge seed exercises with user custom/edited exercises
    const customMap = new Map<string, Exercise>();
    for (const ex of SEED_EXERCISES) customMap.set(ex.id, ex);
    if (exercisesRes.data) {
      for (const ex of exercisesRes.data as Exercise[]) {
        customMap.set(ex.id, ex);
      }
    }
    const exercises = Array.from(customMap.values());

    const routineExList = (routineExRes.data ?? []) as Routine['exercises'];
    const routines: Routine[] = ((routinesRes.data ?? []) as Omit<Routine, 'exercises'>[]).map(
      (r) => ({
        ...r,
        exercises: routineExList.filter((re) => re.routine_id === r.id),
      }),
    );

    const allSets = (setsRes.data ?? []) as WorkoutRecord['sets'];
    const workouts: WorkoutRecord[] = ((workoutsRes.data ?? []) as Omit<WorkoutRecord, 'sets'>[]).map(
      (w) => ({
        ...w,
        sets: allSets.filter((s) => s.workout_id === w.id),
      }),
    );

    const bodyWeights = (bwRes.data ?? []) as BodyWeightRecord[];
    const nutritionTarget = mergeTdeeMetaFromStorage(
      (nutTargetRes.data as NutritionTarget | null) ?? cachedNutritionTarget,
    );
    const nutritionLogs = (nutLogsRes.data ?? []) as NutritionLog[];

    await Promise.all([
      setLocalCache(CACHE_KEYS.PROFILE, profile),
      setLocalCache(CACHE_KEYS.EXERCISES, exercises),
      setLocalCache(CACHE_KEYS.ROUTINES, routines),
      setLocalCache(CACHE_KEYS.WORKOUTS, workouts),
      setLocalCache(CACHE_KEYS.BODY_WEIGHTS, bodyWeights),
      setLocalCache(CACHE_KEYS.NUTRITION_TARGET, nutritionTarget),
      setLocalCache(CACHE_KEYS.NUTRITION_LOGS, nutritionLogs),
    ]);

    return {
      profile,
      exercises,
      routines,
      workouts,
      bodyWeights,
      nutritionTarget,
      nutritionLogs,
    };
  } catch (err) {
    console.warn('Failed to fetch from Supabase, falling back to local cache:', err);
    return {
      profile: cachedProfile,
      exercises: cachedExercises,
      routines: cachedRoutines,
      workouts: cachedWorkouts,
      bodyWeights: cachedBodyWeights,
      nutritionTarget: cachedNutritionTarget,
      nutritionLogs: cachedNutritionLogs,
    };
  }
}

export async function persistLocalCaches(data: Partial<HydratedData>): Promise<void> {
  const tasks: Promise<void>[] = [];
  if (data.profile !== undefined) tasks.push(setLocalCache(CACHE_KEYS.PROFILE, data.profile));
  if (data.exercises !== undefined) tasks.push(setLocalCache(CACHE_KEYS.EXERCISES, data.exercises));
  if (data.routines !== undefined) tasks.push(setLocalCache(CACHE_KEYS.ROUTINES, data.routines));
  if (data.workouts !== undefined) tasks.push(setLocalCache(CACHE_KEYS.WORKOUTS, data.workouts));
  if (data.bodyWeights !== undefined) tasks.push(setLocalCache(CACHE_KEYS.BODY_WEIGHTS, data.bodyWeights));
  if (data.nutritionTarget !== undefined) tasks.push(setLocalCache(CACHE_KEYS.NUTRITION_TARGET, data.nutritionTarget));
  if (data.nutritionLogs !== undefined) tasks.push(setLocalCache(CACHE_KEYS.NUTRITION_LOGS, data.nutritionLogs));
  await Promise.all(tasks);
}
