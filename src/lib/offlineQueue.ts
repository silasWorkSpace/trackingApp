import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  ActiveWorkout,
  BodyWeightRecord,
  Exercise,
  NutritionLog,
  NutritionTarget,
  Routine,
  WorkoutRecord,
} from '../types/database';

export type PendingMutation =
  | { id: string; type: 'FINISH_WORKOUT'; payload: WorkoutRecord; createdAt: number }
  | { id: string; type: 'DELETE_WORKOUT'; payload: { id: string }; createdAt: number }
  | { id: string; type: 'UPSERT_BODY_WEIGHT'; payload: BodyWeightRecord; createdAt: number }
  | { id: string; type: 'SAVE_ROUTINE'; payload: Routine; createdAt: number }
  | { id: string; type: 'DELETE_ROUTINE'; payload: { id: string }; createdAt: number }
  | { id: string; type: 'UPSERT_EXERCISE'; payload: Exercise; createdAt: number }
  | { id: string; type: 'DELETE_EXERCISE'; payload: { id: string }; createdAt: number }
  | { id: string; type: 'UPSERT_NUTRITION_TARGET'; payload: NutritionTarget; createdAt: number }
  | { id: string; type: 'UPSERT_NUTRITION_LOG'; payload: NutritionLog; createdAt: number }
  | { id: string; type: 'DELETE_NUTRITION_LOG'; payload: { id: string }; createdAt: number };

interface IronLogDB extends DBSchema {
  active_workout: {
    key: string;
    value: ActiveWorkout;
  };
  pending_mutations: {
    key: string;
    value: PendingMutation;
    indexes: { 'by-created': number };
  };
  local_cache: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'ironlog-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<IronLogDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<IronLogDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('active_workout')) {
          db.createObjectStore('active_workout');
        }
        if (!db.objectStoreNames.contains('pending_mutations')) {
          const store = db.createObjectStore('pending_mutations', { keyPath: 'id' });
          store.createIndex('by-created', 'createdAt');
        }
        if (!db.objectStoreNames.contains('local_cache')) {
          db.createObjectStore('local_cache');
        }
      },
    });
  }
  return dbPromise;
}

export async function saveActiveWorkoutLocal(workout: ActiveWorkout | null): Promise<void> {
  const db = await getDB();
  if (!workout) {
    await db.delete('active_workout', 'current');
  } else {
    await db.put('active_workout', workout, 'current');
  }
}

export async function loadActiveWorkoutLocal(): Promise<ActiveWorkout | null> {
  const db = await getDB();
  return (await db.get('active_workout', 'current')) ?? null;
}

export async function enqueueMutation(mutation: PendingMutation): Promise<void> {
  const db = await getDB();
  await db.put('pending_mutations', mutation);
}

export async function getPendingMutations(): Promise<PendingMutation[]> {
  const db = await getDB();
  return db.getAllFromIndex('pending_mutations', 'by-created');
}

export async function removePendingMutation(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('pending_mutations', id);
}

export async function setLocalCache<T>(key: string, value: T): Promise<void> {
  const db = await getDB();
  await db.put('local_cache', value, key);
}

export async function getLocalCache<T>(key: string): Promise<T | null> {
  const db = await getDB();
  const res = await db.get('local_cache', key);
  return (res as T | undefined) ?? null;
}
