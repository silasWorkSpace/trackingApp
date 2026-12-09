import { useEffect, useRef, useState } from 'react';
import { Timer, X } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import { formatDuration } from '../utils/progression';
import { calculateRemainingSeconds, notifyRestComplete } from '../utils/timer';

export function RestTimerBar() {
  const { restTimer, adjustRestTimer, skipRestTimer } = useAppStore();
  const [remaining, setRemaining] = useState(0);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!restTimer.endTimeMs) {
      setRemaining(0);
      completedRef.current = false;
      return;
    }

    completedRef.current = false;
    const tick = () => {
      const rem = calculateRemainingSeconds(restTimer.endTimeMs);
      setRemaining(rem);
      if (rem <= 0 && !completedRef.current) {
        completedRef.current = true;
        notifyRestComplete();
        skipRestTimer();
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [restTimer.endTimeMs, skipRestTimer]);

  if (!restTimer.endTimeMs || remaining <= 0) {
    return null;
  }

  const progress = Math.min(
    100,
    Math.max(0, (remaining / Math.max(1, restTimer.totalSeconds)) * 100),
  );

  return (
    <div className="bg-zinc-900 border-b border-blue-500/40 px-4 py-2.5 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
            <Timer className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-lg font-bold tabular-nums text-white leading-none">
              {formatDuration(remaining)}
            </div>
            {restTimer.exerciseName && (
              <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                Nghỉ giữa hiệp · {restTimer.exerciseName}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => adjustRestTimer(-15)}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs font-semibold text-zinc-200 transition"
          >
            -15s
          </button>
          <button
            type="button"
            onClick={() => adjustRestTimer(15)}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs font-semibold text-zinc-200 transition"
          >
            +15s
          </button>
          <button
            type="button"
            onClick={skipRestTimer}
            className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 active:scale-95 text-xs font-semibold text-white flex items-center gap-1 transition"
          >
            <X className="w-3.5 h-3.5" />
            Bỏ qua
          </button>
        </div>
      </div>

      <div className="mt-2 h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 transition-all duration-200"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
