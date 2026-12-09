import { Calendar, Clock, Dumbbell, Trash2 } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import { displayWeight, formatDuration } from '../utils/progression';

export function HistoryPage() {
  const { workouts, unit, deleteWorkout } = useAppStore();

  if (workouts.length === 0) {
    return (
      <div className="py-16 text-center space-y-2">
        <Calendar className="w-10 h-10 text-zinc-700 mx-auto" />
        <p className="text-sm text-zinc-400">Chưa có buổi tập nào được lưu.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-8">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
        Lịch sử tập luyện ({workouts.length} buổi)
      </h2>

      {workouts.map((w) => {
        const durationSec = Math.max(
          0,
          Math.floor(
            (new Date(w.ended_at).getTime() - new Date(w.started_at).getTime()) / 1000,
          ),
        );
        const dateLabel = new Date(w.started_at).toLocaleDateString('vi-VN', {
          weekday: 'short',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });

        // Group sets by exercise_order + exercise_name
        const grouped = new Map<string, typeof w.sets>();
        for (const s of w.sets) {
          const key = `${s.exercise_order}:${s.exercise_name}`;
          const arr = grouped.get(key) ?? [];
          arr.push(s);
          grouped.set(key, arr);
        }

        return (
          <div
            key={w.id}
            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-base text-white">{w.name}</h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 mt-1">
                  <span>{dateLabel}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDuration(durationSec)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <Dumbbell className="w-3.5 h-3.5" />
                    {Math.round(displayWeight(w.total_volume_kg, unit))} {unit} vol
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void deleteWorkout(w.id)}
                className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800"
                title="Xóa buổi tập"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 border-t border-zinc-800/80 pt-2.5 text-xs">
              {Array.from(grouped.entries()).map(([key, sets]) => {
                const name = key.split(':').slice(1).join(':');
                const bestSet = sets.reduce((best, cur) =>
                  cur.weight_kg > best.weight_kg ? cur : best,
                );
                return (
                  <div key={key} className="flex items-center justify-between text-zinc-300">
                    <span className="truncate pr-2">
                      <span className="text-zinc-500 mr-1.5">{sets.length}×</span>
                      {name}
                    </span>
                    <span className="text-zinc-400 tabular-nums shrink-0">
                      Top: {displayWeight(bestSet.weight_kg, unit)}
                      {unit} × {bestSet.reps}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
