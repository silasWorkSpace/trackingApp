import { useMemo, useState } from 'react';
import { Search, X, Plus } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import type { Exercise, MuscleGroup } from '../types/database';

interface ExercisePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
}

const MUSCLE_GROUPS: Array<'All' | MuscleGroup> = [
  'All',
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Core',
];

const MUSCLE_VI: Record<string, string> = {
  All: 'Tất cả',
  Chest: 'Ngực',
  Back: 'Lưng',
  Legs: 'Chân',
  Shoulders: 'Vai',
  Biceps: 'Tay trước',
  Triceps: 'Tay sau',
  Core: 'Bụng',
  'Full Body': 'Toàn thân',
};

export function ExercisePickerModal({
  isOpen,
  onClose,
  onSelect,
}: ExercisePickerModalProps) {
  const exercises = useAppStore((s) => s.exercises);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'All' | MuscleGroup>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (group !== 'All' && ex.muscle_group !== group) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.equipment.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [exercises, query, group]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col">
      <div className="bg-zinc-950 border-b border-zinc-800 safe-top">
        <div className="px-4 py-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Chọn bài tập</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="p-3 space-y-2.5 bg-zinc-950 border-b border-zinc-900">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bài tập (VD: Bench Press, Squat...)"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
            autoFocus
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {MUSCLE_GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                group === g
                  ? 'bg-blue-600 text-white'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              {MUSCLE_VI[g] ?? g}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-zinc-900 px-2">
        {filtered.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => {
              onSelect(ex);
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-3 text-left hover:bg-zinc-900/70 rounded-xl transition"
          >
            <div>
              <div className="font-semibold text-sm text-zinc-100">{ex.name}</div>
              <div className="text-xs text-zinc-500 mt-0.5">
                {MUSCLE_VI[ex.muscle_group] ?? ex.muscle_group} · {ex.equipment}
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
          </button>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-sm text-zinc-500">
            Không tìm thấy bài tập nào phù hợp.
          </div>
        )}
      </div>
    </div>
  );
}
