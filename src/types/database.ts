export type WeightUnit = 'kg' | 'lbs';

export type SetType = 'warmup' | 'working' | 'dropset' | 'failure';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Legs'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Core'
  | 'Full Body';

export type MuscleId =
  | 'chest'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'lats'
  | 'upper_back'
  | 'lower_back';

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Machine'
  | 'Cable'
  | 'Bodyweight'
  | 'Kettlebell';

export interface Profile {
  id: string;
  unit_preference: WeightUnit;
  default_rest_seconds: number;
  updated_at: string;
}

export interface Exercise {
  id: string;
  user_id?: string | null;
  name: string;
  muscle_group: MuscleGroup;
  primary_muscles: MuscleId[];
  secondary_muscles: MuscleId[];
  equipment: EquipmentType;
  instructions: string;
  default_rest_seconds: number;
  is_custom: boolean;
  created_at?: string;
}

export interface RoutineExercise {
  id: string;
  routine_id: string;
  exercise_id: string;
  sort_order: number;
  target_sets: number;
  target_rep_min: number;
  target_rep_max: number;
  rest_seconds: number;
  notes: string;
}

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  description: string;
  sort_order: number;
  created_at: string;
  exercises: RoutineExercise[];
}

export interface WorkoutSetRecord {
  id: string;
  workout_id: string;
  exercise_id: string;
  exercise_name: string;
  exercise_order: number;
  set_order: number;
  set_type: SetType;
  weight_kg: number;
  reps: number;
  is_completed: boolean;
  completed_at: string | null;
  notes: string;
}

export interface WorkoutRecord {
  id: string;
  user_id: string;
  routine_id: string | null;
  name: string;
  started_at: string;
  ended_at: string;
  notes: string;
  total_volume_kg: number;
  sets: WorkoutSetRecord[];
}

export interface BodyWeightRecord {
  id: string;
  user_id: string;
  weight_kg: number;
  logged_at: string; // YYYY-MM-DD
  notes: string;
  created_at?: string;
}

export interface ActiveSet {
  id: string;
  set_type: SetType;
  weight_kg: number | '';
  reps: number | '';
  is_completed: boolean;
  completed_at: string | null;
  previous_weight_kg?: number;
  previous_reps?: number;
}

export interface ActiveExerciseEntry {
  instanceId: string;
  exercise_id: string;
  exercise_name: string;
  equipment: EquipmentType;
  rest_seconds: number;
  target_rep_min: number;
  target_rep_max: number;
  notes: string;
  sets: ActiveSet[];
}

export interface ActiveWorkout {
  id: string;
  routine_id: string | null;
  name: string;
  started_at: string;
  notes: string;
  exercises: ActiveExerciseEntry[];
}

export interface OverloadSuggestion {
  type: 'increase_weight' | 'increase_reps' | 'maintain';
  suggestedWeightKg: number;
  suggestedRepsText: string;
  reason: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type NutritionGoalType = 'cut' | 'maintain' | 'bulk';

export interface NutritionTarget {
  user_id: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  tdee_calories?: number;
  goal_type?: NutritionGoalType;
  updated_at?: string;
}

export interface NutritionLog {
  id: string;
  user_id: string;
  logged_at: string; // YYYY-MM-DD
  meal_type: MealType;
  food_name: string;
  grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  created_at?: string;
}

export interface FoodItem {
  id: string;
  name: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
}
