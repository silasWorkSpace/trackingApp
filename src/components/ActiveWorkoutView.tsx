import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  Info,
  Plus,
  Sparkles,
  Trash2,
  X,
  StickyNote,
} from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import {
  displayWeight,
  formatDuration,
  parseInputToKg,
  suggestProgressiveOverload,
} from '../utils/progression';
import { RestTimerBar } from './RestTimerBar';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import type { Exercise, SetType } from '../types/database';

function getSetBadge(setType: SetType, workingIndex: number) {
  switch (setType) {
    case 'warmup':
      return { label: 'W', cls: 'bg-amber-500/20 text-amber-400 border-amber-500/40' };
    case 'dropset':
      return { label: 'D', cls: 'bg-purple-500/20 text-purple-400 border-purple-500/40' };
    case 'failure':
      return { label: 'F', cls: 'bg-red-500/20 text-red-400 border-red-500/40' };
    default:
      return { label: String(workingIndex), cls: 'bg-zinc-800 text-zinc-200 border-zinc-700' };
  }
}

export function ActiveWorkoutView({ onMinimize }: { onMinimize?: () => void }) {
  const {
    activeWorkout,
    unit,
    exercises,
    addExerciseToWorkout,
    removeExerciseFromWorkout,
    updateExerciseNotes,
    addSet,
    removeSet,
    updateSet,
    cycleSetType,
    toggleSetComplete,
    finishWorkout,
    discardWorkout,
    getLastExerciseSets,
  } = useAppStore();

  const [elapsedSec, setElapsedSec] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [focusedField, setFocusedField] = useState<{
    instanceId: string;
    setId: string;
    field: 'weight' | 'reps';
  } | null>(null);

  useEffect(() => {
    if (!activeWorkout) return;
    const update = () => {
      const diff = Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000);
      setElapsedSec(Math.max(0, diff));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [activeWorkout]);

  if (!activeWorkout) return null;

  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));
  const completedCount = activeWorkout.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.is_completed).length,
    0,
  );

  return (
    <div className="fixed inset-0 z-40 bg-zinc-950 flex flex-col">
      {/* Sticky Top Header */}
      <header className="bg-zinc-900/95 backdrop-blur-md border-b border-zinc-800 safe-top">
        <div className="px-3 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onMinimize && (
            <button
              type="button"
              onClick={onMinimize}
              className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 transition shrink-0"
              title="Thu nhỏ buổi tập"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <div className="font-bold text-base text-white truncate">{activeWorkout.name}</div>
            <div className="text-xs text-zinc-400 tabular-nums">
              {formatDuration(elapsedSec)} · {completedCount} sets đã xong
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setConfirmDiscard(true)}
            className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-red-400 hover:bg-zinc-800/80 transition"
            title="Hủy buổi tập"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => void finishWorkout()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-sm font-bold text-white transition"
          >
            Hoàn thành
          </button>
        </div>
        </div>
      </header>

      {/* Auto Rest Timer Bar */}
      <RestTimerBar />

      {/* Main Scrollable Exercise List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4 pb-24">
        {activeWorkout.exercises.map((entry) => {
          const exMeta = exerciseMap.get(entry.exercise_id);
          const prevSets = getLastExerciseSets(entry.exercise_id);
          const suggestion = suggestProgressiveOverload(
            prevSets,
            entry.equipment,
            entry.target_rep_min,
            entry.target_rep_max,
          );

          let workingCounter = 0;

          return (
            <div
              key={entry.instanceId}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-3"
            >
              {/* Exercise Header */}
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => exMeta && setDetailExercise(exMeta)}
                  className="flex items-center gap-2 text-left group"
                >
                  <span className="font-bold text-base text-blue-400 group-hover:underline">
                    {entry.exercise_name}
                  </span>
                  <Info className="w-4 h-4 text-zinc-500 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => removeExerciseFromWorkout(entry.instanceId)}
                  className="p-1.5 text-zinc-500 hover:text-red-400 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Progressive Overload Suggestion */}
              {suggestion && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-blue-300">
                  <Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">
                      Mục tiêu: {displayWeight(suggestion.suggestedWeightKg, unit)} {unit} ×{' '}
                      {suggestion.suggestedRepsText} reps
                    </span>
                    <div className="text-[11px] text-blue-300/80 mt-0.5">
                      {suggestion.reason}
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Exercise Note */}
              <div className="relative">
                <StickyNote className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={entry.notes}
                  onChange={(e) => updateExerciseNotes(entry.instanceId, e.target.value)}
                  placeholder="Ghi chú nhanh (VD: ghế nấc 3, giữ chậm 2s...)"
                  className="w-full bg-zinc-950/60 border border-zinc-800/80 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
                />
              </div>

              {/* Sets Table */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-[36px_minmax(0,1fr)_64px_54px_40px] gap-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 px-1">
                  <span className="text-center">Set</span>
                  <span>Trước</span>
                  <span className="text-center">{unit}</span>
                  <span className="text-center">Reps</span>
                  <span className="text-center">✓</span>
                </div>

                {entry.sets.map((s) => {
                  if (s.set_type === 'working') workingCounter++;
                  const badge = getSetBadge(s.set_type, workingCounter);
                  const weightDisplay =
                    s.weight_kg === '' ? '' : String(displayWeight(s.weight_kg, unit));

                  return (
                    <div
                      key={s.id}
                      className={`grid grid-cols-[36px_minmax(0,1fr)_64px_54px_40px] gap-1 items-center p-1 rounded-xl transition ${
                        s.is_completed ? 'bg-emerald-500/12' : 'bg-zinc-950/40'
                      }`}
                    >
                      {/* Set Type Badge (tap to cycle W / Working / D / F) */}
                      <button
                        type="button"
                        onClick={() => cycleSetType(entry.instanceId, s.id)}
                        title="Bấm để đổi loại set: Working / Warm-up / Drop-set / Failure"
                        className={`h-10 rounded-lg border text-xs font-bold flex items-center justify-center active:scale-95 transition ${badge.cls}`}
                      >
                        {badge.label}
                      </button>

                      {/* Previous Session Column */}
                      <div className="text-[11px] sm:text-xs text-zinc-500 tabular-nums whitespace-nowrap overflow-hidden text-ellipsis pl-0.5">
                        {s.previous_weight_kg !== undefined && s.previous_reps !== undefined
                          ? `${displayWeight(s.previous_weight_kg, unit)}${unit} × ${s.previous_reps}`
                          : '—'}
                      </div>

                      {/* Weight Input */}
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        value={weightDisplay}
                        onFocus={() =>
                          setFocusedField({ instanceId: entry.instanceId, setId: s.id, field: 'weight' })
                        }
                        onBlur={() => setFocusedField(null)}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') {
                            updateSet(entry.instanceId, s.id, { weight_kg: '' });
                          } else {
                            const num = parseFloat(raw);
                            if (!Number.isNaN(num)) {
                              updateSet(entry.instanceId, s.id, {
                                weight_kg: parseInputToKg(num, unit),
                              });
                            }
                          }
                        }}
                        placeholder={
                          s.previous_weight_kg !== undefined
                            ? String(displayWeight(s.previous_weight_kg, unit))
                            : '0'
                        }
                        className="h-10 w-full bg-zinc-900 border border-zinc-800 rounded-lg text-center text-sm font-bold tabular-nums text-white focus:outline-none focus:border-blue-500"
                      />

                      {/* Reps Input */}
                      <input
                        type="number"
                        inputMode="numeric"
                        value={s.reps === '' ? '' : String(s.reps)}
                        onFocus={() =>
                          setFocusedField({ instanceId: entry.instanceId, setId: s.id, field: 'reps' })
                        }
                        onBlur={() => setFocusedField(null)}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') {
                            updateSet(entry.instanceId, s.id, { reps: '' });
                          } else {
                            const num = parseInt(raw, 10);
                            if (!Number.isNaN(num)) {
                              updateSet(entry.instanceId, s.id, { reps: num });
                            }
                          }
                        }}
                        placeholder={s.previous_reps !== undefined ? String(s.previous_reps) : '0'}
                        className="h-10 w-full bg-zinc-900 border border-zinc-800 rounded-lg text-center text-sm font-bold tabular-nums text-white focus:outline-none focus:border-blue-500"
                      />

                      {/* 1-Tap Complete Checkmark */}
                      <button
                        type="button"
                        onClick={() => toggleSetComplete(entry.instanceId, s.id)}
                        className={`h-10 w-full rounded-lg flex items-center justify-center active:scale-90 transition ${
                          s.is_completed
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                        }`}
                      >
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add / Remove Set Row */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => addSet(entry.instanceId)}
                  className="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:scale-[0.99] text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm Set
                </button>
                {entry.sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      removeSet(entry.instanceId, entry.sets[entry.sets.length - 1].id)
                    }
                    className="px-3 py-2 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 text-xs text-zinc-400"
                  >
                    Xóa set cuối
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Exercise Button */}
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="w-full py-3.5 rounded-2xl bg-blue-600/15 border border-blue-500/30 hover:bg-blue-600/25 text-blue-400 font-bold text-sm flex items-center justify-center gap-2 transition"
        >
          <Plus className="w-5 h-5" />
          Thêm bài tập vào buổi này
        </button>
      </div>

      {/* Quick-Step Bar when weight or reps input is focused */}
      {focusedField && (() => {
        const targetEntry = activeWorkout.exercises.find(
          (e) => e.instanceId === focusedField.instanceId,
        );
        const targetSet = targetEntry?.sets.find((s) => s.id === focusedField.setId);
        if (!targetSet) return null;

        const hasPrev =
          targetSet.previous_weight_kg !== undefined || targetSet.previous_reps !== undefined;

        const adjustWeight = (delta: number) => {
          const current =
            targetSet.weight_kg === ''
              ? targetSet.previous_weight_kg !== undefined
                ? displayWeight(targetSet.previous_weight_kg, unit)
                : 0
              : displayWeight(targetSet.weight_kg, unit);
          const next = Math.max(0, Math.round((current + delta) * 100) / 100);
          updateSet(focusedField.instanceId, focusedField.setId, {
            weight_kg: parseInputToKg(next, unit),
          });
        };

        const adjustReps = (delta: number) => {
          const current =
            targetSet.reps === ''
              ? targetSet.previous_reps ?? 0
              : targetSet.reps;
          const next = Math.max(0, current + delta);
          updateSet(focusedField.instanceId, focusedField.setId, { reps: next });
        };

        const copyPrevious = () => {
          const patch: { weight_kg?: number; reps?: number } = {};
          if (targetSet.previous_weight_kg !== undefined) {
            patch.weight_kg = targetSet.previous_weight_kg;
          }
          if (targetSet.previous_reps !== undefined) {
            patch.reps = targetSet.previous_reps;
          }
          updateSet(focusedField.instanceId, focusedField.setId, patch);
        };

        return (
          <div
            onMouseDown={(e) => e.preventDefault()}
            className="fixed bottom-0 left-0 right-0 z-50 bg-zinc-900/95 backdrop-blur-md border-t border-zinc-800 px-3 py-2 safe-bottom"
          >
            <div className="max-w-xl mx-auto flex items-center justify-between gap-1.5 overflow-x-auto">
              <div className="flex items-center gap-1.5">
                {focusedField.field === 'weight' ? (
                  <>
                    {[-2.5, -1.25, 1.25, 2.5].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => adjustWeight(delta)}
                        className="px-2.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs font-bold text-zinc-100 tabular-nums transition"
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                  </>
                ) : (
                  <>
                    {[-1, 1].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => adjustReps(delta)}
                        className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs font-bold text-zinc-100 tabular-nums transition"
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                  </>
                )}

                {hasPrev && (
                  <button
                    type="button"
                    onClick={copyPrevious}
                    className="px-2.5 py-2 rounded-lg bg-blue-600/20 border border-blue-500/30 hover:bg-blue-600/30 active:scale-95 text-xs font-semibold text-blue-300 whitespace-nowrap transition"
                  >
                    Copy trước
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  (document.activeElement as HTMLElement | null)?.blur();
                  setFocusedField(null);
                }}
                className="px-3 py-2 rounded-lg bg-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white shrink-0"
              >
                Xong
              </button>
            </div>
          </div>
        );
      })()}

      {/* Modals */}
      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={addExerciseToWorkout}
      />

      <ExerciseDetailModal
        exercise={detailExercise}
        onClose={() => setDetailExercise(null)}
      />

      {confirmDiscard && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 max-w-sm w-full space-y-4">
            <h3 className="text-base font-bold text-white">Hủy buổi tập đang chạy?</h3>
            <p className="text-sm text-zinc-400">
              Dữ liệu các set bạn vừa nhập trong buổi này sẽ không được lưu vào lịch sử.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-200"
              >
                Tiếp tục tập
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscard(false);
                  discardWorkout();
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-sm font-semibold text-white"
              >
                Hủy buổi tập
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
