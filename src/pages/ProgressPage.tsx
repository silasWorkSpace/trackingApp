import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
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
  buildDeficitSeries,
  getGoalLabel,
  toLocalDateStr,
  type DeficitSeriesDay,
} from '../utils/nutrition';
import {
  calculateEstimated1RM,
  displayWeight,
  parseInputToKg,
} from '../utils/progression';

type ProgressSubTab = 'exercise' | 'weight' | 'deficit';

interface ProgressPageProps {
  subTab?: ProgressSubTab;
  onSubTabChange?: (tab: ProgressSubTab) => void;
}

const STATUS_COLOR_MAP: Record<DeficitSeriesDay['status'], string> = {
  on_track: '#10b981',
  slight: '#f59e0b',
  off_track: '#ef4444',
  missing: '#3f3f46',
};

function DeficitTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: DeficitSeriesDay }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs shadow-xl space-y-1">
      <div className="flex items-center justify-between gap-3 font-bold text-white">
        <span>{d.label}</span>
        {d.isToday && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-semibold">
            Hôm nay
          </span>
        )}
      </div>
      {d.intake === null || d.balance === null ? (
        <div className="text-zinc-500">Chưa có dữ liệu</div>
      ) : (
        <>
          <div className="flex justify-between gap-4 text-zinc-300">
            <span>Đã ăn</span>
            <span className="font-semibold tabular-nums text-white">{d.intake} kcal</span>
          </div>
          <div className="flex justify-between gap-4 text-zinc-400">
            <span>TDEE</span>
            <span className="tabular-nums">{Math.round(d.tdee)} kcal</span>
          </div>
          <div className="flex justify-between gap-4 text-zinc-400">
            <span>Mục tiêu</span>
            <span className="tabular-nums">{Math.round(d.targetCalories)} kcal</span>
          </div>
          <div className="flex justify-between gap-4 text-zinc-300 border-t border-zinc-800 pt-1">
            <span>Chênh lệch</span>
            <span
              className={`font-bold tabular-nums ${
                d.balance <= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {d.balance > 0 ? '+' : ''}
              {d.balance} kcal
            </span>
          </div>
          <div className="text-[11px] font-semibold" style={{ color: STATUS_COLOR_MAP[d.status] }}>
            {d.statusLabel}
          </div>
        </>
      )}
    </div>
  );
}

export function ProgressPage({ subTab: controlledSubTab, onSubTabChange }: ProgressPageProps = {}) {
  const { workouts, exercises, bodyWeights, nutritionLogs, nutritionTarget, unit, logBodyWeight } =
    useAppStore();
  const [internalSubTab, setInternalSubTab] = useState<ProgressSubTab>('exercise');
  const subTab = controlledSubTab ?? internalSubTab;
  const setSubTab = (tab: ProgressSubTab) => {
    setInternalSubTab(tab);
    onSubTabChange?.(tab);
  };
  const [selectedExId, setSelectedExId] = useState<string>(
    exercises[0]?.id ?? 'barbell-bench-press',
  );
  const [metric, setMetric] = useState<'maxWeight' | 'e1rm' | 'volume'>('maxWeight');
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const [includeToday, setIncludeToday] = useState(false);
  const [deficitChartMode, setDeficitChartMode] = useState<'balance' | 'intake'>('balance');

  // Body weight form state
  const todayStr = toLocalDateStr(new Date());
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
    const goal = nutritionTarget.goal_type ?? 'maintain';
    const tdee = nutritionTarget.tdee_calories ?? nutritionTarget.calories;
    return {
      tdee: Math.round(tdee),
      goal,
      targetCalories: Math.round(nutritionTarget.calories),
    };
  }, [nutritionTarget]);

  const deficitSeries = useMemo(() => {
    return buildDeficitSeries({
      logs: nutritionLogs,
      target: nutritionTarget,
      bodyWeights,
      rangeDays,
      includeToday,
      todayStr,
    });
  }, [nutritionLogs, nutritionTarget, bodyWeights, rangeDays, includeToday, todayStr]);

  const targetOffset = tdeeMeta.targetCalories - tdeeMeta.tdee;
  const displayDaysReversed = useMemo(() => [...deficitSeries.days].reverse(), [deficitSeries.days]);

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
          {/* Range filter + Include Today toggle */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
              {([7, 14, 30] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRangeDays(r)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    rangeDays === r
                      ? 'bg-blue-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {r} ngày
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeToday}
                onChange={(e) => setIncludeToday(e.target.checked)}
                className="accent-blue-500 rounded"
              />
              Tính cả hôm nay
            </label>
          </div>

          {/* TDEE & Goal Banner */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                TDEE ước tính ·{' '}
                <span className="text-blue-400 font-semibold">
                  {getGoalLabel(tdeeMeta.goal)}
                </span>
              </div>
              <div className="text-lg font-extrabold text-white tabular-nums mt-0.5">
                {tdeeMeta.tdee} kcal/ngày
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-zinc-500">Mục tiêu</div>
              <div className="text-sm font-bold text-emerald-400 tabular-nums">
                {tdeeMeta.targetCalories} kcal
              </div>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
              <div className="text-[10px] text-zinc-500 uppercase">TB Nạp/ngày</div>
              <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                {deficitSeries.summary.avgIntake !== null
                  ? `${deficitSeries.summary.avgIntake} kcal`
                  : '—'}
              </div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
              <div className="text-[10px] text-zinc-500 uppercase">
                {deficitSeries.summary.totalBalance <= 0 ? 'Tổng Deficit' : 'Tổng Surplus'}
              </div>
              <div
                className={`text-base font-bold mt-0.5 tabular-nums ${
                  deficitSeries.summary.totalBalance <= 0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {deficitSeries.summary.loggedDays > 0
                  ? `${deficitSeries.summary.totalBalance > 0 ? '+' : ''}${deficitSeries.summary.totalBalance} kcal`
                  : '—'}
              </div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
              <div className="text-[10px] text-zinc-500 uppercase">Đạt mục tiêu</div>
              <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                {deficitSeries.summary.onTrackDays}/{deficitSeries.summary.loggedDays} ngày
              </div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
              <div className="text-[10px] text-zinc-500 uppercase">Ước tính từ kcal</div>
              <div
                className={`text-sm font-bold mt-0.5 tabular-nums ${
                  deficitSeries.summary.estWeightChangeKg <= 0
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {deficitSeries.summary.loggedDays > 0
                  ? `${deficitSeries.summary.estWeightChangeKg > 0 ? '+' : ''}${deficitSeries.summary.estWeightChangeKg} kg`
                  : '—'}
              </div>
              {deficitSeries.summary.actualWeightChangeKg !== null && (
                <div className="text-[10px] text-zinc-400 mt-0.5 tabular-nums">
                  Cân thực tế:{' '}
                  <span className="font-semibold text-zinc-200">
                    {deficitSeries.summary.actualWeightChangeKg > 0 ? '+' : ''}
                    {deficitSeries.summary.actualWeightChangeKg} kg
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Chart Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setDeficitChartMode('balance')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    deficitChartMode === 'balance'
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Chênh lệch TDEE
                </button>
                <button
                  type="button"
                  onClick={() => setDeficitChartMode('intake')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    deficitChartMode === 'intake'
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Nạp vs TDEE
                </button>
              </div>
              <span className="text-[11px] text-zinc-500">{rangeDays} ngày</span>
            </div>

            {deficitSeries.summary.loggedDays === 0 && !deficitSeries.days.some((d) => d.intake !== null) ? (
              <div className="h-52 flex items-center justify-center text-sm text-zinc-500 text-center px-4">
                Chưa có dữ liệu ăn uống trong {rangeDays} ngày qua. Hãy log món ăn ở tab Dinh dưỡng để xem biểu đồ Deficit từ TDEE!
              </div>
            ) : deficitChartMode === 'balance' ? (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deficitSeries.days}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="label" stroke="#71717a" fontSize={10} />
                    <YAxis stroke="#71717a" fontSize={10} width={45} />
                    <ReferenceLine y={0} stroke="#71717a" />
                    <ReferenceLine
                      y={targetOffset}
                      stroke="#38bdf8"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <Tooltip content={<DeficitTooltip />} />
                    <Bar dataKey="balance" radius={[4, 4, 0, 0]}>
                      {deficitSeries.days.map((entry, idx) => (
                        <Cell key={idx} fill={STATUS_COLOR_MAP[entry.status]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={deficitSeries.days}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="label" stroke="#71717a" fontSize={10} />
                    <YAxis stroke="#71717a" fontSize={10} width={45} />
                    <ReferenceLine
                      y={tdeeMeta.tdee}
                      stroke="#f59e0b"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <ReferenceLine
                      y={tdeeMeta.targetCalories}
                      stroke="#38bdf8"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <Tooltip content={<DeficitTooltip />} />
                    <Bar dataKey="intake" radius={[4, 4, 0, 0]}>
                      {deficitSeries.days.map((entry, idx) => (
                        <Cell key={idx} fill={STATUS_COLOR_MAP[entry.status]} />
                      ))}
                    </Bar>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Compact Daily List */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-800 text-xs font-bold text-zinc-300">
              Chi tiết theo ngày
            </div>
            <div className="divide-y divide-zinc-800/70 max-h-72 overflow-y-auto">
              {displayDaysReversed.map((d) => (
                <div
                  key={d.date}
                  className={`px-4 py-2.5 flex items-center justify-between text-xs ${
                    d.intake === null ? 'text-zinc-500' : 'text-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: STATUS_COLOR_MAP[d.status] }}
                    />
                    <span className="font-semibold tabular-nums">{d.label}</span>
                    {d.isToday && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-semibold">
                        Hôm nay
                      </span>
                    )}
                  </div>
                  {d.intake === null || d.balance === null ? (
                    <span className="text-zinc-500">—</span>
                  ) : (
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="text-zinc-400">{d.intake} kcal</span>
                      <span
                        className={`font-bold w-20 text-right ${
                          d.balance <= 0 ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {d.balance > 0 ? '+' : ''}
                        {d.balance}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
