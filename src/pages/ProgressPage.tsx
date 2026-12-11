import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame, Scale, TrendingUp, Trophy } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import {
  calculateEstimated1RM,
  displayWeight,
  parseInputToKg,
} from '../utils/progression';

export function ProgressPage() {
  const { workouts, exercises, bodyWeights, nutritionLogs, nutritionTarget, unit, logBodyWeight } =
    useAppStore();
  const [subTab, setSubTab] = useState<'exercise' | 'weight' | 'deficit'>('exercise');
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

  const tdeeMeta = useMemo(() => {
    try {
      const raw = localStorage.getItem('ironlog_tdee_meta');
      if (raw) {
        const parsed = JSON.parse(raw) as { tdee?: number; goal?: 'cut' | 'maintain' | 'bulk' };
        if (parsed.tdee && parsed.tdee > 0) {
          return {
            tdee: parsed.tdee,
            goal: parsed.goal ?? 'maintain',
          };
        }
      }
    } catch {
      // Ignore
    }
    return {
      tdee: nutritionTarget.calories,
      goal: 'maintain' as const,
    };
  }, [nutritionTarget.calories]);

  const deficitChartData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const log of nutritionLogs) {
      byDate.set(log.logged_at, (byDate.get(log.logged_at) ?? 0) + Number(log.calories || 0));
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([dateStr, intake]) => {
        const roundedIntake = Math.round(intake);
        const deficit = tdeeMeta.tdee - roundedIntake; // >0 = deficit (thâm hụt), <0 = surplus (dư)
        return {
          date: dateStr.slice(5).split('-').reverse().join('/'),
          intake: roundedIntake,
          tdee: tdeeMeta.tdee,
          deficit,
        };
      });
  }, [nutritionLogs, tdeeMeta.tdee]);

  const deficitSummary = useMemo(() => {
    if (deficitChartData.length === 0) return null;
    const totalDeficit = deficitChartData.reduce((acc, d) => acc + d.deficit, 0);
    const avgIntake = Math.round(
      deficitChartData.reduce((acc, d) => acc + d.intake, 0) / deficitChartData.length,
    );
    const estWeightChangeKg = Math.round((-totalDeficit / 7700) * 100) / 100;
    return { totalDeficit, avgIntake, estWeightChangeKg };
  }, [deficitChartData]);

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
      <div className="grid grid-cols-3 gap-1.5 bg-zinc-900 p-1 rounded-2xl border border-zinc-800">
        <button
          type="button"
          onClick={() => setSubTab('exercise')}
          className={`py-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition ${
            subTab === 'exercise' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          Bài tập
        </button>
        <button
          type="button"
          onClick={() => setSubTab('weight')}
          className={`py-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition ${
            subTab === 'weight' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          Cân nặng
        </button>
        <button
          type="button"
          onClick={() => setSubTab('deficit')}
          className={`py-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition ${
            subTab === 'deficit' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          Deficit TDEE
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
      ) : subTab === 'weight' ? (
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
      ) : (
        <div className="space-y-4">
          {/* TDEE & Goal Banner */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                TDEE ước tính ·{' '}
                <span className="text-blue-400 font-semibold">
                  {tdeeMeta.goal === 'cut'
                    ? 'Cutting'
                    : tdeeMeta.goal === 'bulk'
                      ? 'Bulking'
                      : 'Maintain'}
                </span>
              </div>
              <div className="text-lg font-extrabold text-white tabular-nums mt-0.5">
                {tdeeMeta.tdee} kcal/ngày
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-zinc-500">Mục tiêu</div>
              <div className="text-sm font-bold text-emerald-400 tabular-nums">
                {nutritionTarget.calories} kcal
              </div>
            </div>
          </div>

          {/* Summary Cards */}
          {deficitSummary && (
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase">TB Nạp/ngày</div>
                <div className="text-sm font-bold text-white mt-0.5 tabular-nums">
                  {deficitSummary.avgIntake}
                </div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase">
                  {deficitSummary.totalDeficit >= 0 ? 'Tổng Deficit' : 'Tổng Surplus'}
                </div>
                <div
                  className={`text-sm font-bold mt-0.5 tabular-nums ${
                    deficitSummary.totalDeficit >= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {deficitSummary.totalDeficit >= 0 ? '-' : '+'}
                  {Math.abs(deficitSummary.totalDeficit)}
                </div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-zinc-500 uppercase">Ước tính cân</div>
                <div
                  className={`text-sm font-bold mt-0.5 tabular-nums ${
                    deficitSummary.estWeightChangeKg <= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {deficitSummary.estWeightChangeKg > 0 ? '+' : ''}
                  {deficitSummary.estWeightChangeKg} kg
                </div>
              </div>
            </div>
          )}

          {/* Deficit BarChart */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Deficit / Surplus theo ngày (kcal)</h3>
              <span className="text-[11px] text-zinc-500">14 ngày gần nhất</span>
            </div>

            {deficitChartData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-sm text-zinc-500 text-center px-4">
                Chưa có dữ liệu ăn uống. Hãy log món ăn ở tab Dinh dưỡng để xem biểu đồ Deficit từ TDEE!
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deficitChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                    <YAxis stroke="#71717a" fontSize={11} width={45} />
                    <ReferenceLine y={0} stroke="#52525b" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        borderColor: '#3f3f46',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(value: number) => [
                        value >= 0 ? `Thâm hụt ${value} kcal` : `Dư ${Math.abs(value)} kcal`,
                        'So với TDEE',
                      ]}
                    />
                    <Bar dataKey="deficit" radius={[6, 6, 0, 0]}>
                      {deficitChartData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.deficit >= 0 ? '#10b981' : '#f59e0b'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
