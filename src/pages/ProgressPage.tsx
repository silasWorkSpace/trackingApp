import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Scale, TrendingUp, Trophy } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import {
  calculateEstimated1RM,
  displayWeight,
  parseInputToKg,
} from '../utils/progression';

export function ProgressPage() {
  const { workouts, exercises, bodyWeights, unit, logBodyWeight } = useAppStore();
  const [subTab, setSubTab] = useState<'exercise' | 'weight'>('exercise');
  const [selectedExId, setSelectedExId] = useState<string>(
    exercises[0]?.id ?? 'barbell-bench-press',
  );
  const [metric, setMetric] = useState<'maxWeight' | 'e1rm' | 'volume'>('maxWeight');

  // Body weight form state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [bwDate, setBwDate] = useState(todayStr);
  const [bwInput, setBwInput] = useState('');
  const [bwSavedMsg, setBwSavedMsg] = useState(false);

  const exerciseChartData = useMemo(() => {
    const sortedWorkouts = [...workouts].sort((a, b) =>
      a.started_at.localeCompare(b.started_at),
    );
    const points: Array<{
      date: string;
      maxWeight: number;
      e1rm: number;
      volume: number;
    }> = [];

    for (const w of sortedWorkouts) {
      const matchingSets = w.sets.filter(
        (s) => s.exercise_id === selectedExId && s.is_completed && s.set_type !== 'warmup',
      );
      if (matchingSets.length === 0) continue;

      const maxW = Math.max(...matchingSets.map((s) => s.weight_kg));
      const maxE1rm = Math.max(
        ...matchingSets.map((s) => calculateEstimated1RM(s.weight_kg, s.reps)),
      );
      const vol = matchingSets.reduce((acc, s) => acc + s.weight_kg * s.reps, 0);

      points.push({
        date: new Date(w.started_at).toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
        }),
        maxWeight: displayWeight(maxW, unit),
        e1rm: displayWeight(maxE1rm, unit),
        volume: Math.round(displayWeight(vol, unit)),
      });
    }
    return points;
  }, [workouts, selectedExId, unit]);

  const prs = useMemo(() => {
    if (exerciseChartData.length === 0) return null;
    return {
      maxWeight: Math.max(...exerciseChartData.map((d) => d.maxWeight)),
      e1rm: Math.max(...exerciseChartData.map((d) => d.e1rm)),
      volume: Math.max(...exerciseChartData.map((d) => d.volume)),
    };
  }, [exerciseChartData]);

  const bodyWeightChartData = useMemo(() => {
    return bodyWeights.map((b) => ({
      date: b.logged_at.slice(5).split('-').reverse().join('/'),
      fullDate: b.logged_at,
      weight: displayWeight(b.weight_kg, unit),
    }));
  }, [bodyWeights, unit]);

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(bwInput);
    if (Number.isNaN(num) || num <= 0) return;
    await logBodyWeight(parseInputToKg(num, unit), bwDate);
    setBwInput('');
    setBwSavedMsg(true);
    setTimeout(() => setBwSavedMsg(false), 2000);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Sub-tab Switcher */}
      <div className="grid grid-cols-2 gap-2 bg-zinc-900 p-1 rounded-2xl border border-zinc-800">
        <button
          type="button"
          onClick={() => setSubTab('exercise')}
          className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'exercise' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Tăng tiến Bài tập
        </button>
        <button
          type="button"
          onClick={() => setSubTab('weight')}
          className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'weight' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Scale className="w-4 h-4" />
          Cân nặng cơ thể
        </button>
      </div>

      {subTab === 'exercise' ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Chọn bài tập
            </label>
            <select
              value={selectedExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-3 text-sm font-semibold text-white focus:outline-none focus:border-blue-500"
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.equipment})
                </option>
              ))}
            </select>
          </div>

          {/* Metric Selector */}
          <div className="flex gap-1.5">
            {[
              { id: 'maxWeight', label: `Max (${unit})` },
              { id: 'e1rm', label: `Est. 1RM (${unit})` },
              { id: 'volume', label: `Volume (${unit})` },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id as typeof metric)}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition ${
                  metric === m.id
                    ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* PR Badges */}
          {prs && (
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase flex items-center justify-center gap-1">
                  <Trophy className="w-3 h-3 text-amber-400" />
                  Max Tạ
                </div>
                <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                  {prs.maxWeight} {unit}
                </div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase">Est. 1RM</div>
                <div className="text-base font-bold text-blue-400 mt-0.5 tabular-nums">
                  {prs.e1rm} {unit}
                </div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase">Max Vol</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5 tabular-nums">
                  {prs.volume} {unit}
                </div>
              </div>
            </div>
          )}

          {/* Chart */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            {exerciseChartData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-sm text-zinc-500 text-center px-4">
                Chưa có dữ liệu tập cho bài này. Hãy log ít nhất 1 buổi để xem biểu đồ tăng tiến!
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={exerciseChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                    <YAxis stroke="#71717a" fontSize={11} width={40} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        borderColor: '#3f3f46',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey={metric}
                      stroke="#3b82f6"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#3b82f6' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Quick Body Weight Logger */}
          <form
            onSubmit={(e) => void handleLogWeight(e)}
            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">Ghi nhận cân nặng</h3>
            <div className="grid grid-cols-[1fr_110px_auto] gap-2">
              <input
                type="date"
                value={bwDate}
                onChange={(e) => setBwDate(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
              />
              <input
                type="number"
                step="0.1"
                required
                value={bwInput}
                onChange={(e) => setBwInput(e.target.value)}
                placeholder={`Số ${unit}`}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm font-bold text-white text-center focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white"
              >
                Lưu
              </button>
            </div>
            {bwSavedMsg && (
              <div className="text-xs text-emerald-400">Đã lưu cân nặng thành công!</div>
            )}
          </form>

          {/* Body Weight Chart */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Biểu đồ cân nặng ({unit})</h3>
              {bodyWeightChartData.length > 0 && (
                <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                  Mới nhất: {bodyWeightChartData[bodyWeightChartData.length - 1].weight} {unit}
                </span>
              )}
            </div>

            {bodyWeightChartData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-sm text-zinc-500 text-center">
                Chưa có dữ liệu cân nặng. Nhập cân nặng hôm nay ở trên nhé!
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={bodyWeightChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                    <YAxis
                      domain={['dataMin - 2', 'dataMax + 2']}
                      stroke="#71717a"
                      fontSize={11}
                      width={40}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        borderColor: '#3f3f46',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#10b981' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
