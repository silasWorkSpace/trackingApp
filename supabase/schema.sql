-- IronLog Personal Gym Tracker - Supabase Schema
-- Run this in your Supabase SQL Editor

create extension if not exists "uuid-ossp";

-- 1. Profiles (user preferences)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  unit_preference text not null default 'kg' check (unit_preference in ('kg', 'lbs')),
  default_rest_seconds integer not null default 90 check (default_rest_seconds >= 15 and default_rest_seconds <= 600),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Exercises (custom user exercises; default seeded exercises also work client-side or synced)
create table if not exists public.exercises (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  muscle_group text not null,
  primary_muscles text[] not null default '{}',
  secondary_muscles text[] not null default '{}',
  equipment text not null,
  instructions text not null default '',
  default_rest_seconds integer not null default 90,
  is_custom boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.exercises enable row level security;

create policy "Users can manage own exercises"
  on public.exercises for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. Routines
create table if not exists public.routines (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.routines enable row level security;

create policy "Users can manage own routines"
  on public.routines for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Routine Exercises
create table if not exists public.routine_exercises (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_id uuid not null references public.routines(id) on delete cascade,
  exercise_id text not null,
  sort_order integer not null default 0,
  target_sets integer not null default 3,
  target_rep_min integer not null default 8,
  target_rep_max integer not null default 12,
  rest_seconds integer not null default 90,
  notes text not null default ''
);

alter table public.routine_exercises enable row level security;

create policy "Users can manage own routine exercises"
  on public.routine_exercises for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. Workouts
create table if not exists public.workouts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_id uuid references public.routines(id) on delete set null,
  name text not null,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  notes text not null default '',
  total_volume_kg numeric(10, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists workouts_user_started_idx on public.workouts (user_id, started_at desc);

alter table public.workouts enable row level security;

create policy "Users can manage own workouts"
  on public.workouts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6. Workout Sets
create table if not exists public.workout_sets (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id uuid not null references public.workouts(id) on delete cascade,
  exercise_id text not null,
  exercise_name text not null,
  exercise_order integer not null default 0,
  set_order integer not null default 0,
  set_type text not null default 'working' check (set_type in ('warmup', 'working', 'dropset', 'failure')),
  weight_kg numeric(8, 2) not null default 0,
  reps integer not null default 0,
  is_completed boolean not null default true,
  completed_at timestamptz,
  notes text not null default ''
);

create index if not exists workout_sets_user_exercise_idx on public.workout_sets (user_id, exercise_id, completed_at desc);

alter table public.workout_sets enable row level security;

create policy "Users can manage own workout sets"
  on public.workout_sets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. Body Weights
create table if not exists public.body_weights (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weight_kg numeric(6, 2) not null,
  logged_at date not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, logged_at)
);

create index if not exists body_weights_user_date_idx on public.body_weights (user_id, logged_at desc);

alter table public.body_weights enable row level security;

create policy "Users can manage own body weights"
  on public.body_weights for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 8. Nutrition Targets
create table if not exists public.nutrition_targets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  calories numeric(7, 1) not null default 2000,
  protein_g numeric(6, 1) not null default 150,
  carbs_g numeric(6, 1) not null default 200,
  fat_g numeric(6, 1) not null default 65,
  tdee_calories numeric(7, 1),
  goal_type text check (goal_type in ('cut', 'maintain', 'bulk')),
  updated_at timestamptz not null default now()
);

alter table public.nutrition_targets add column if not exists tdee_calories numeric(7, 1);
alter table public.nutrition_targets add column if not exists goal_type text check (goal_type in ('cut', 'maintain', 'bulk'));

alter table public.nutrition_targets enable row level security;

create policy "Users can manage own nutrition targets"
  on public.nutrition_targets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 9. Nutrition Logs
create table if not exists public.nutrition_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_at date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  food_name text not null,
  grams numeric(8, 2) not null default 100,
  calories numeric(8, 2) not null default 0,
  protein_g numeric(7, 2) not null default 0,
  carbs_g numeric(7, 2) not null default 0,
  fat_g numeric(7, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists nutrition_logs_user_date_idx on public.nutrition_logs (user_id, logged_at desc);

alter table public.nutrition_logs enable row level security;

create policy "Users can manage own nutrition logs"
  on public.nutrition_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Grant permissions to authenticated users
grant usage on schema public to authenticated;
grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;
