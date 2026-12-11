import { useState } from 'react';
import { Play, Plus, Trash2, Edit3, X, Dumbbell } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import type { Exercise, Routine, RoutineExercise } from '../types/database';

export function WorkoutPage() {
  const {
    routines,
    exercises,
    startEmptyWorkout,
    startRoutineWorkout,
    saveRoutine,
    deleteRoutine,
  } = useAppStore();

  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [routineName, setRoutineName] = useState('');
  const [routineDesc, setRoutineDesc] = useState('');
  const [routineExercises, setRoutineExercises] = useState<RoutineExercise[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

  const openNewRoutine = () => {
    setEditingId(undefined);
    setRoutineName('');
    setRoutineDesc('');
    setRoutineExercises([]);
    setBuilderOpen(true);
  };

  const openEditRoutine = (r: Routine) => {
    setEditingId(r.id);
    setRoutineName(r.name);
    setRoutineDesc(r.description);
    setRoutineExercises(r.exercises);
    setBuilderOpen(true);
  };

  const handleAddExerciseToRoutine = (ex: Exercise) => {
    setRoutineExercises((prev) => [
      ...prev,
      {
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${prev.length}`,
        routine_id: editingId ?? '',
        exercise_id: ex.id,
        sort_order: prev.length,
        target_sets: 3,
        target_rep_min: 8,
        target_rep_max: 12,
        rest_seconds: ex.default_rest_seconds,
        notes: '',
      },
    ]);
  };

  const handleSaveRoutine = async () => {
    if (!routineName.trim()) return;
    await saveRoutine({
      id: editingId,
      name: routineName.trim(),
      description: routineDesc.trim(),
      sort_order: routines.length,
      exercises: routineExercises,
    });
    setBuilderOpen(false);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Quick Start Card */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Bắt đầu nhanh
        </h2>
        <button
          type="button"
          onClick={() => startEmptyWorkout('Buổi tập tự do')}
          className="w-full py-4 px-5 rounded-2xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-blue-600/20 transition"
        >
          <Play className="w-5 h-5 fill-current" />
          Bắt đầu buổi tập trống
        </button>
      </section>

      {/* Routines Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Lịch tập cá nhân ({routines.length})
          </h2>
          <button
            type="button"
            onClick={openNewRoutine}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-blue-400 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Tạo Routine
          </button>
        </div>

        {routines.length === 0 ? (
          <div className="bg-zinc-900/60 border border-dashed border-zinc-800 rounded-2xl p-6 text-center space-y-2">
            <Dumbbell className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm text-zinc-400">
              Chưa có Routine nào. Tạo sẵn các buổi như <b>Push</b>, <b>Pull</b>, <b>Legs</b> để vào gym bấm tập ngay!
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {routines.map((r) => (
              <div
                key={r.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-white">{r.name}</h3>
                    {r.description && (
                      <p className="text-xs text-zinc-400 mt-0.5">{r.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditRoutine(r)}
                      className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteRoutine(r.id)}
                      className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-zinc-400 space-y-1">
                  {r.exercises.slice(0, 4).map((re) => (
                    <div key={re.id} className="truncate">
                      • {re.target_sets} × {exerciseMap.get(re.exercise_id)?.name ?? re.exercise_id} (
                      {re.target_rep_min}–{re.target_rep_max} reps)
                    </div>
                  ))}
                  {r.exercises.length > 4 && (
                    <div className="text-zinc-500">+{r.exercises.length - 4} bài nữa</div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => startRoutineWorkout(r)}
                  className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-blue-600 text-sm font-bold text-white flex items-center justify-center gap-2 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Bắt đầu Routine này
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Routine Builder Modal */}
      {builderOpen && (
        <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col">
          <header className="bg-zinc-900 border-b border-zinc-800 safe-top">
            <div className="px-4 py-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setBuilderOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="font-bold text-base text-white">
                {editingId ? 'Chỉnh sửa Routine' : 'Tạo Routine mới'}
              </h2>
              <button
                type="button"
                onClick={() => void handleSaveRoutine()}
                disabled={!routineName.trim()}
                className="px-3.5 py-1.5 rounded-xl bg-blue-600 disabled:opacity-40 text-sm font-bold text-white"
              >
                Lưu
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="space-y-2">
              <input
                type="text"
                value={routineName}
                onChange={(e) => setRoutineName(e.target.value)}
                placeholder="Tên Routine (VD: Push Day, Upper A...)"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-3 text-sm font-semibold text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={routineDesc}
                onChange={(e) => setRoutineDesc(e.target.value)}
                placeholder="Mô tả ngắn (tùy chọn)"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-2.5">
              {routineExercises.map((re, idx) => {
                const ex = exerciseMap.get(re.exercise_id);
                return (
                  <div
                    key={re.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-blue-400">
                        {idx + 1}. {ex?.name ?? re.exercise_id}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setRoutineExercises((prev) => prev.filter((item) => item.id !== re.id))
                        }
                        className="text-zinc-500 hover:text-red-400 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <label className="text-zinc-500 block mb-1">Số Set</label>
                        <input
                          type="number"
                          min={1}
                          value={re.target_sets}
                          onChange={(e) => {
                            const val = Math.max(1, parseInt(e.target.value || '1', 10));
                            setRoutineExercises((prev) =>
                              prev.map((item) =>
                                item.id === re.id ? { ...item, target_sets: val } : item,
                              ),
                            );
                          }}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-center text-white"
                        />
                      </div>
                      <div>
                        <label className="text-zinc-500 block mb-1">Rep Min–Max</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            value={re.target_rep_min}
                            onChange={(e) => {
                              const val = Math.max(1, parseInt(e.target.value || '1', 10));
                              setRoutineExercises((prev) =>
                                prev.map((item) =>
                                  item.id === re.id ? { ...item, target_rep_min: val } : item,
                                ),
                              );
                            }}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-1 py-1.5 text-center text-white"
                          />
                          <span className="text-zinc-500">-</span>
                          <input
                            type="number"
                            min={1}
                            value={re.target_rep_max}
                            onChange={(e) => {
                              const val = Math.max(1, parseInt(e.target.value || '1', 10));
                              setRoutineExercises((prev) =>
                                prev.map((item) =>
                                  item.id === re.id ? { ...item, target_rep_max: val } : item,
                                ),
                              );
                            }}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-1 py-1.5 text-center text-white"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-zinc-500 block mb-1">Nghỉ (giây)</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={5}
                          value={re.rest_seconds === 0 ? '' : re.rest_seconds}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const val = raw === '' ? 0 : Math.max(0, parseInt(raw, 10) || 0);
                            setRoutineExercises((prev) =>
                              prev.map((item) =>
                                item.id === re.id ? { ...item, rest_seconds: val } : item,
                              ),
                            );
                          }}
                          onBlur={() => {
                            if (re.rest_seconds < 5) {
                              setRoutineExercises((prev) =>
                                prev.map((item) =>
                                  item.id === re.id ? { ...item, rest_seconds: 60 } : item,
                                ),
                              );
                            }
                          }}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-center text-white"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="w-full py-3 rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400 font-bold text-sm flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Thêm bài tập
              </button>
            </div>
          </div>

          <ExercisePickerModal
            isOpen={pickerOpen}
            onClose={() => setPickerOpen(false)}
            onSelect={handleAddExerciseToRoutine}
          />
        </div>
      )}
    </div>
  );
}
