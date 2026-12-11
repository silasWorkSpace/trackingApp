import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import type { EquipmentType, Exercise, MuscleGroup, MuscleId } from '../types/database';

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

const GROUP_DEFAULT_PRIMARY: Record<MuscleGroup, MuscleId[]> = {
  Chest: ['chest'],
  Back: ['lats', 'upper_back'],
  Legs: ['quads', 'hamstrings'],
  Shoulders: ['front_delts', 'side_delts'],
  Biceps: ['biceps'],
  Triceps: ['triceps'],
  Core: ['abs'],
  'Full Body': ['quads', 'chest', 'lats'],
};

const EQUIPMENTS: EquipmentType[] = [
  'Barbell',
  'Dumbbell',
  'Machine',
  'Cable',
  'Bodyweight',
  'Kettlebell',
];

export function ExercisesPage() {
  const { exercises, upsertExercise, deleteExercise } = useAppStore();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'All' | MuscleGroup>('All');
  const [detailEx, setDetailEx] = useState<Exercise | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState<MuscleGroup>('Chest');
  const [newEquip, setNewEquip] = useState<EquipmentType>('Dumbbell');
  const [newRest, setNewRest] = useState(90);
  const [newInstructions, setNewInstructions] = useState('');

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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const custom: Exercise = {
      id: `custom-${Date.now()}`,
      name: newName.trim(),
      muscle_group: newGroup,
      primary_muscles: GROUP_DEFAULT_PRIMARY[newGroup] ?? ['chest'],
      secondary_muscles: [],
      equipment: newEquip,
      instructions: newInstructions.trim(),
      default_rest_seconds: newRest,
      is_custom: true,
    };
    await upsertExercise(custom);
    setNewName('');
    setNewInstructions('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Thư viện bài tập ({filtered.length})
        </h2>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition"
        >
          <Plus className="w-3.5 h-3.5" />
          Thêm bài tập
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm bài tập..."
          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {MUSCLE_GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroup(g)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
              group === g ? 'bg-blue-600 text-white' : 'bg-zinc-900 text-zinc-400'
            }`}
          >
            {g === 'All' ? 'Tất cả' : g}
          </button>
        ))}
      </div>

      <div className="divide-y divide-zinc-900 bg-zinc-900/50 border border-zinc-800/80 rounded-2xl overflow-hidden">
        {filtered.map((ex) => (
          <div
            key={ex.id}
            className="flex items-center justify-between px-4 py-3 hover:bg-zinc-900 transition"
          >
            <button
              type="button"
              onClick={() => setDetailEx(ex)}
              className="flex-1 text-left"
            >
              <div className="font-semibold text-sm text-zinc-100 flex items-center gap-2">
                {ex.name}
                {ex.is_custom && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400">
                    Tự tạo
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">
                {ex.muscle_group} · {ex.equipment} · Nghỉ {ex.default_rest_seconds}s
              </div>
            </button>

            {ex.is_custom && (
              <button
                type="button"
                onClick={() => void deleteExercise(ex.id)}
                className="p-2 text-zinc-500 hover:text-red-400"
                title="Xóa bài tập"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      <ExerciseDetailModal exercise={detailEx} onClose={() => setDetailEx(null)} />

      {/* Create Custom Exercise Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Thêm bài tập mới</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Tên bài tập</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="VD: Incline Smith Machine Press"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Nhóm cơ chính</label>
                  <select
                    value={newGroup}
                    onChange={(e) => setNewGroup(e.target.value as MuscleGroup)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-white"
                  >
                    {MUSCLE_GROUPS.filter((g) => g !== 'All').map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Dụng cụ</label>
                  <select
                    value={newEquip}
                    onChange={(e) => setNewEquip(e.target.value as EquipmentType)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-white"
                  >
                    {EQUIPMENTS.map((eq) => (
                      <option key={eq} value={eq}>
                        {eq}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">
                  Thời gian nghỉ mặc định (giây)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={5}
                  value={newRest === 0 ? '' : newRest}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setNewRest(raw === '' ? 0 : Math.max(0, parseInt(raw, 10) || 0));
                  }}
                  onBlur={() => {
                    if (newRest < 5) setNewRest(90);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Ghi chú kỹ thuật (tùy chọn)</label>
                <textarea
                  rows={3}
                  value={newInstructions}
                  onChange={(e) => setNewInstructions(e.target.value)}
                  placeholder="Lưu ý form tập..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 font-bold text-sm text-white"
            >
              Lưu bài tập
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
