import { X, Clock, Dumbbell } from 'lucide-react';
import { MuscleDiagram } from './MuscleDiagram';
import type { Exercise } from '../types/database';

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  onClose: () => void;
}

export function ExerciseDetailModal({ exercise, onClose }: ExerciseDetailModalProps) {
  if (!exercise) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-2xl max-h-[88vh] overflow-y-auto p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white">{exercise.name}</h3>
            <div className="flex items-center gap-3 text-xs text-zinc-400 mt-1">
              <span className="inline-flex items-center gap-1">
                <Dumbbell className="w-3.5 h-3.5 text-blue-400" />
                {exercise.equipment}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                Nghỉ mặc định: {exercise.default_rest_seconds}s
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-4">
          <MuscleDiagram
            primaryMuscles={exercise.primary_muscles}
            secondaryMuscles={exercise.secondary_muscles}
          />
        </div>

        {exercise.instructions && (
          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Hướng dẫn kỹ thuật
            </h4>
            <div className="text-sm text-zinc-200 whitespace-pre-line leading-relaxed bg-zinc-950/50 border border-zinc-800/70 rounded-xl p-3.5">
              {exercise.instructions}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
