import { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Target,
  Calculator,
  Search,
  X,
  Utensils,
  Camera,
  Loader2,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import { SEED_FOODS } from '../data/seedFoods';
import { FoodItem, MealType, NutritionGoalType } from '../types/database';
import { resizeImageToBase64 } from '../utils/imageResize';
import {
  toLocalDateStr,
  shiftDateStr,
  evaluateCalorieDayStatus,
  getGoalLabel,
} from '../utils/nutrition';

const CUSTOM_FOODS_STORAGE_KEY = 'ironlog_custom_foods';

const MEAL_SECTIONS: { type: MealType; label: string }[] = [
  { type: 'breakfast', label: 'Sáng' },
  { type: 'lunch', label: 'Trưa' },
  { type: 'dinner', label: 'Tối' },
  { type: 'snack', label: 'Phụ' },
];

const ACTIVITY_LEVELS = [
  { value: 1.2, label: 'Ít vận động (văn phòng)' },
  { value: 1.375, label: 'Nhẹ (tập 1-3 buổi/tuần)' },
  { value: 1.55, label: 'Vừa (tập 3-5 buổi/tuần)' },
  { value: 1.725, label: 'Năng động (tập 6-7 buổi/tuần)' },
  { value: 1.9, label: 'Rất nặng (VĐV / lao động nặng)' },
];

function formatDisplayDate(dateStr: string, todayStr: string): string {
  if (dateStr === todayStr) return 'Hôm nay';
  if (dateStr === shiftDateStr(todayStr, -1)) return 'Hôm qua';
  if (dateStr === shiftDateStr(todayStr, 1)) return 'Ngày mai';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function getGoalBadgeText(goalType: NutritionGoalType, offset: number): string {
  if (goalType === 'maintain') return 'Maintain';
  const sign = offset > 0 ? '+' : '';
  return `${goalType === 'cut' ? 'Cut' : 'Bulk'} ${sign}${offset}`;
}

interface NutritionPageProps {
  onOpenDeficitChart?: () => void;
}

export function NutritionPage({ onOpenDeficitChart }: NutritionPageProps = {}) {
  const {
    nutritionTarget,
    nutritionLogs,
    saveNutritionTarget,
    addNutritionLog,
    deleteNutritionLog,
  } = useAppStore();

  const todayStr = toLocalDateStr(new Date());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Target & TDEE modal state
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [showTdeeCalc, setShowTdeeCalc] = useState(false);
  const [targetCal, setTargetCal] = useState(String(nutritionTarget.calories));
  const [targetTdee, setTargetTdee] = useState(
    String(nutritionTarget.tdee_calories || nutritionTarget.calories)
  );
  const [targetGoal, setTargetGoal] = useState<NutritionGoalType>(
    nutritionTarget.goal_type || 'maintain'
  );
  const [targetP, setTargetP] = useState(String(nutritionTarget.protein_g));
  const [targetC, setTargetC] = useState(String(nutritionTarget.carbs_g));
  const [targetF, setTargetF] = useState(String(nutritionTarget.fat_g));

  // TDEE calculator fields
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState('25');
  const [heightCm, setHeightCm] = useState('170');
  const [weightKg, setWeightKg] = useState('70');
  const [activity, setActivity] = useState(1.55);
  const [goal, setGoal] = useState<'cut' | 'maintain' | 'bulk'>('maintain');

  // Add food modal state
  const [addMealType, setAddMealType] = useState<MealType | null>(null);
  const [addTab, setAddTab] = useState<'library' | 'quick'>('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [foodGrams, setFoodGrams] = useState('100');

  // Quick add fields
  const [quickName, setQuickName] = useState('');
  const [quickGrams, setQuickGrams] = useState('100');
  const [quickCal, setQuickCal] = useState('');
  const [quickP, setQuickP] = useState('');
  const [quickC, setQuickC] = useState('');
  const [quickF, setQuickF] = useState('');
  const [aiBaseMacros, setAiBaseMacros] = useState<{
    grams: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  } | null>(null);
  const [saveToLibrary, setSaveToLibrary] = useState(false);

  // Custom foods persisted in localStorage
  const [customFoods, setCustomFoods] = useState<FoodItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_FOODS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // AI photo analysis state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const dayLogs = useMemo(
    () => nutritionLogs.filter((l) => l.logged_at === selectedDate),
    [nutritionLogs, selectedDate]
  );

  const totals = useMemo(() => {
    return dayLogs.reduce(
      (acc, l) => ({
        calories: acc.calories + Number(l.calories || 0),
        protein: acc.protein + Number(l.protein_g || 0),
        carbs: acc.carbs + Number(l.carbs_g || 0),
        fat: acc.fat + Number(l.fat_g || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [dayLogs]);

  const customFoodIds = useMemo(
    () => new Set(customFoods.map((f) => f.id)),
    [customFoods]
  );

  const allFoods = useMemo(
    () => [...customFoods, ...SEED_FOODS],
    [customFoods]
  );

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allFoods;
    return allFoods.filter((f) => f.name.toLowerCase().includes(q));
  }, [searchQuery, allFoods]);

  const openTargetModal = () => {
    setTargetCal(String(nutritionTarget.calories));
    setTargetTdee(String(nutritionTarget.tdee_calories || nutritionTarget.calories));
    setTargetGoal(nutritionTarget.goal_type || 'maintain');
    setTargetP(String(nutritionTarget.protein_g));
    setTargetC(String(nutritionTarget.carbs_g));
    setTargetF(String(nutritionTarget.fat_g));
    setShowTdeeCalc(false);
    setTargetModalOpen(true);
  };

  const handleApplyTdee = () => {
    const w = Math.max(30, Number(weightKg) || 70);
    const h = Math.max(100, Number(heightCm) || 170);
    const a = Math.max(12, Number(age) || 25);

    // Mifflin-St Jeor
    const bmr =
      gender === 'male'
        ? 10 * w + 6.25 * h - 5 * a + 5
        : 10 * w + 6.25 * h - 5 * a - 161;

    const tdee = Math.round(bmr * activity);
    const goalOffset = goal === 'cut' ? -500 : goal === 'bulk' ? 300 : 0;
    const calories = Math.max(1200, Math.round(tdee + goalOffset));

    // Macro split: 2g protein/kg, 0.8g fat/kg, rest carbs
    const protein = Math.round(w * 2);
    const fat = Math.round(w * 0.8);
    const remainingCal = Math.max(0, calories - protein * 4 - fat * 9);
    const carbs = Math.round(remainingCal / 4);

    setTargetTdee(String(tdee));
    setTargetGoal(goal);
    setTargetCal(String(calories));
    setTargetP(String(protein));
    setTargetC(String(carbs));
    setTargetF(String(fat));
    setShowTdeeCalc(false);
  };

  const handleSelectGoal = (nextGoal: NutritionGoalType) => {
    setTargetGoal(nextGoal);
    const baseTdee = Math.max(1200, Math.round(Number(targetTdee) || nutritionTarget.calories));
    const offset = nextGoal === 'cut' ? -500 : nextGoal === 'bulk' ? 300 : 0;
    setTargetCal(String(Math.max(1200, baseTdee + offset)));
  };

  const handleApplyQuickOffset = (offset: number) => {
    const baseTdee = Math.max(1200, Math.round(Number(targetTdee) || nutritionTarget.calories));
    setTargetCal(String(Math.max(1200, baseTdee + offset)));
  };

  const handleSaveTarget = async () => {
    const savedCal = Math.max(0, Math.round(Number(targetCal) || 2000));
    const savedTdee = Math.max(0, Math.round(Number(targetTdee) || savedCal));
    await saveNutritionTarget({
      calories: savedCal,
      protein_g: Math.max(0, Math.round(Number(targetP) || 150)),
      carbs_g: Math.max(0, Math.round(Number(targetC) || 200)),
      fat_g: Math.max(0, Math.round(Number(targetF) || 65)),
      tdee_calories: savedTdee,
      goal_type: targetGoal,
    });
    setTargetModalOpen(false);
  };

  const openAddModal = (mealType: MealType) => {
    setAddMealType(mealType);
    setAddTab('library');
    setSearchQuery('');
    setSelectedFood(null);
    setFoodGrams('100');
    setQuickName('');
    setQuickGrams('100');
    setQuickCal('');
    setQuickP('');
    setQuickC('');
    setQuickF('');
    setSaveToLibrary(false);
    setAiLoading(false);
    setAiError(null);
  };

  const handleAddFromLibrary = async () => {
    if (!addMealType || !selectedFood) return;
    const g = Math.max(1, Number(foodGrams) || 100);
    const factor = g / 100;
    await addNutritionLog({
      logged_at: selectedDate,
      meal_type: addMealType,
      food_name: selectedFood.name,
      grams: Math.round(g),
      calories: Math.round(selectedFood.calories_per_100g * factor),
      protein_g: Math.round(selectedFood.protein_per_100g * factor * 10) / 10,
      carbs_g: Math.round(selectedFood.carbs_per_100g * factor * 10) / 10,
      fat_g: Math.round(selectedFood.fat_per_100g * factor * 10) / 10,
    });
    setAddMealType(null);
  };

  const persistCustomFoods = (next: FoodItem[]) => {
    setCustomFoods(next);
    try {
      localStorage.setItem(CUSTOM_FOODS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleDeleteCustomFood = (id: string) => {
    persistCustomFoods(customFoods.filter((f) => f.id !== id));
    if (selectedFood?.id === id) {
      setSelectedFood(null);
    }
  };

  const handleQuickAdd = async () => {
    if (!addMealType || !quickName.trim()) return;
    const grams = Math.max(1, Math.round(Number(quickGrams) || 100));
    const calories = Math.max(0, Math.round(Number(quickCal) || 0));
    const protein = Math.max(0, Math.round((Number(quickP) || 0) * 10) / 10);
    const carbs = Math.max(0, Math.round((Number(quickC) || 0) * 10) / 10);
    const fat = Math.max(0, Math.round((Number(quickF) || 0) * 10) / 10);

    await addNutritionLog({
      logged_at: selectedDate,
      meal_type: addMealType,
      food_name: quickName.trim(),
      grams,
      calories,
      protein_g: protein,
      carbs_g: carbs,
      fat_g: fat,
    });

    if (saveToLibrary && grams > 0) {
      const normalize = (val: number) => Math.round(((val * 100) / grams) * 10) / 10;
      const newFood: FoodItem = {
        id: `custom-${Date.now()}`,
        name: quickName.trim(),
        calories_per_100g: normalize(calories),
        protein_per_100g: normalize(protein),
        carbs_per_100g: normalize(carbs),
        fat_per_100g: normalize(fat),
      };
      persistCustomFoods([newFood, ...customFoods]);
    }

    setAddMealType(null);
  };

  const handleAiTextEstimate = async () => {
    if (!quickName.trim() || aiLoading) return;
    setAiError(null);
    setAiLoading(true);
    try {
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ textQuery: quickName.trim() }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể ước lượng món ăn');
      }

      setQuickName(String(data.food_name ?? quickName.trim()));
      const g = Number(data.grams ?? 100) || 100;
      const cal = Number(data.calories ?? 0);
      const p = Number(data.protein_g ?? 0);
      const c = Number(data.carbs_g ?? 0);
      const f = Number(data.fat_g ?? 0);
      setQuickGrams(String(g));
      setQuickCal(String(cal));
      setQuickP(String(p));
      setQuickC(String(c));
      setQuickF(String(f));
      setAiBaseMacros({ grams: g, calories: cal, protein: p, carbs: c, fat: f });
      setSaveToLibrary(true);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Không thể ước lượng món ăn. Vui lòng thử lại.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAiError(null);
    setAiLoading(true);
    try {
      const { base64, mimeType } = await resizeImageToBase64(file);
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể phân tích ảnh');
      }

      setQuickName(String(data.food_name ?? ''));
      const g = Number(data.grams ?? 100) || 100;
      const cal = Number(data.calories ?? 0);
      const p = Number(data.protein_g ?? 0);
      const c = Number(data.carbs_g ?? 0);
      const f = Number(data.fat_g ?? 0);
      setQuickGrams(String(g));
      setQuickCal(String(cal));
      setQuickP(String(p));
      setQuickC(String(c));
      setQuickF(String(f));
      setAiBaseMacros({ grams: g, calories: cal, protein: p, carbs: c, fat: f });
      setSaveToLibrary(true);
      setAddTab('quick');
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Không thể phân tích ảnh. Vui lòng thử lại.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const remainingCal = Math.round(nutritionTarget.calories - totals.calories);
  const calPct =
    nutritionTarget.calories > 0
      ? Math.min(100, Math.round((totals.calories / nutritionTarget.calories) * 100))
      : 0;

  const activeTdee = Math.round(nutritionTarget.tdee_calories || nutritionTarget.calories);
  const activeGoal: NutritionGoalType = nutritionTarget.goal_type || 'maintain';
  const activeGoalOffset = Math.round(nutritionTarget.calories - activeTdee);
  const dayEvaluation = evaluateCalorieDayStatus(
    totals.calories,
    activeTdee,
    nutritionTarget.calories,
    activeGoal
  );
  const isTodaySelected = selectedDate === todayStr;
  const balanceText =
    dayEvaluation.balance < 0
      ? `${dayEvaluation.balance} kcal Deficit`
      : dayEvaluation.balance > 0
      ? `+${dayEvaluation.balance} kcal Surplus`
      : '0 kcal Maintain';
  const statusPillText = isTodaySelected
    ? 'Đang ghi nhận'
    : dayEvaluation.status === 'on_track'
    ? 'Đạt mục tiêu'
    : `Lệch ${dayEvaluation.deviation > 0 ? '+' : ''}${dayEvaluation.deviation}`;

  return (
    <div className="space-y-4 pb-6">
      {/* Header & Date Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Utensils className="w-5 h-5 text-blue-400" />
          <h1 className="text-lg font-extrabold text-white">Dinh dưỡng</h1>
        </div>
        <button
          type="button"
          onClick={openTargetModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 transition"
        >
          <Target className="w-3.5 h-3.5 text-blue-400" />
          Mục tiêu & TDEE
        </button>
      </div>

      {/* Date Switcher */}
      <div className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => setSelectedDate((d) => shiftDateStr(d, -1))}
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          aria-label="Ngày trước"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setSelectedDate(todayStr)}
          className="px-3 py-1 rounded-xl text-sm font-bold text-white hover:bg-zinc-800 transition"
        >
          {formatDisplayDate(selectedDate, todayStr)}
        </button>
        <button
          type="button"
          onClick={() => setSelectedDate((d) => shiftDateStr(d, 1))}
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          aria-label="Ngày sau"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Daily Summary Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-zinc-950/70 rounded-xl p-2.5">
            <div className="text-[11px] text-zinc-400">Đã ăn</div>
            <div className="text-base font-extrabold text-white">
              {Math.round(totals.calories)}
            </div>
            <div className="text-[10px] text-zinc-500">kcal</div>
          </div>
          <div className="bg-zinc-950/70 rounded-xl p-2.5">
            <div className="text-[11px] text-zinc-400">Mục tiêu</div>
            <div className="text-base font-extrabold text-blue-400">
              {nutritionTarget.calories}
            </div>
            <div className="text-[10px] text-zinc-500">kcal</div>
          </div>
          <div className="bg-zinc-950/70 rounded-xl p-2.5">
            <div className="text-[11px] text-zinc-400">Còn lại</div>
            <div
              className={`text-base font-extrabold ${
                remainingCal < 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {remainingCal}
            </div>
            <div className="text-[10px] text-zinc-500">kcal</div>
          </div>
        </div>

        {/* Calories bar */}
        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${
              remainingCal < 0 ? 'bg-rose-500' : 'bg-blue-500'
            }`}
            style={{ width: `${calPct}%` }}
          />
        </div>

        {/* 3 Macro Progress Bars */}
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              label: 'Protein',
              current: Math.round(totals.protein),
              target: nutritionTarget.protein_g,
              color: 'bg-emerald-500',
              text: 'text-emerald-400',
            },
            {
              label: 'Carbs',
              current: Math.round(totals.carbs),
              target: nutritionTarget.carbs_g,
              color: 'bg-amber-500',
              text: 'text-amber-400',
            },
            {
              label: 'Fat',
              current: Math.round(totals.fat),
              target: nutritionTarget.fat_g,
              color: 'bg-rose-500',
              text: 'text-rose-400',
            },
          ].map((m) => {
            const pct = m.target > 0 ? Math.min(100, Math.round((m.current / m.target) * 100)) : 0;
            return (
              <div key={m.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={`font-semibold ${m.text}`}>{m.label}</span>
                  <span className="text-zinc-300 font-medium">
                    {m.current}/{m.target}g
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div className={`h-full ${m.color} transition-all`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* So với TDEE Strip */}
        <div className="pt-3 border-t border-zinc-800/80 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-semibold text-zinc-400">So với TDEE</span>
              <span className="text-[11px] font-bold text-zinc-200">{activeTdee} kcal</span>
              <span className="px-1.5 py-0.5 rounded-md bg-zinc-800 text-[10px] font-bold text-zinc-300">
                {getGoalBadgeText(activeGoal, activeGoalOffset)}
              </span>
            </div>
            {onOpenDeficitChart && (
              <button
                type="button"
                onClick={onOpenDeficitChart}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition shrink-0"
              >
                <TrendingDown className="w-3.5 h-3.5" />
                Biểu đồ
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs font-extrabold ${
                dayEvaluation.balance < 0
                  ? 'text-emerald-400'
                  : dayEvaluation.balance > 0
                  ? 'text-amber-400'
                  : 'text-zinc-300'
              }`}
              title={getGoalLabel(activeGoal)}
            >
              {balanceText}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isTodaySelected
                  ? 'bg-zinc-800 text-zinc-300'
                  : dayEvaluation.status === 'on_track'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : dayEvaluation.status === 'slight'
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'bg-rose-500/15 text-rose-400'
              }`}
            >
              {statusPillText}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Meal Sections */}
      <div className="space-y-3">
        {MEAL_SECTIONS.map((meal) => {
          const items = dayLogs.filter((l) => l.meal_type === meal.type);
          const mealCal = items.reduce((s, i) => s + Number(i.calories || 0), 0);

          return (
            <div
              key={meal.type}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-white">{meal.label}</h2>
                  <p className="text-[11px] text-zinc-400">{Math.round(mealCal)} kcal</p>
                </div>
                <button
                  type="button"
                  onClick={() => openAddModal(meal.type)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 text-xs font-bold transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm món
                </button>
              </div>

              {items.length > 0 && (
                <div className="divide-y divide-zinc-800/80">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-zinc-100 truncate">
                          {item.food_name}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {item.grams}g · {Math.round(item.calories)} kcal · P:{item.protein_g}g C:
                          {item.carbs_g}g F:{item.fat_g}g
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteNutritionLog(item.id)}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition shrink-0"
                        aria-label="Xóa món"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Mục tiêu & TDEE Modal */}
      {targetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">Mục tiêu & TDEE</h3>
              <button
                type="button"
                onClick={() => setTargetModalOpen(false)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowTdeeCalc((v) => !v)}
              className="w-full py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-blue-400 flex items-center justify-center gap-1.5 transition"
            >
              <Calculator className="w-4 h-4" />
              {showTdeeCalc ? 'Ẩn công cụ tính TDEE' : 'Tính gợi ý TDEE (Mifflin-St Jeor)'}
            </button>

            {showTdeeCalc && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGender('male')}
                    className={`py-1.5 rounded-lg text-xs font-bold border ${
                      gender === 'male'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Nam
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('female')}
                    className={`py-1.5 rounded-lg text-xs font-bold border ${
                      gender === 'female'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Nữ
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Tuổi</label>
                    <input
                      type="number"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Cao (cm)</label>
                    <input
                      type="number"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Nặng (kg)</label>
                    <input
                      type="number"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 block mb-1">Mức độ vận động</label>
                  <select
                    value={activity}
                    onChange={(e) => setActivity(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white"
                  >
                    {ACTIVITY_LEVELS.map((lvl) => (
                      <option key={lvl.value} value={lvl.value}>
                        {lvl.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'cut', label: 'Cut (-500)' },
                    { id: 'maintain', label: 'Maintain' },
                    { id: 'bulk', label: 'Bulk (+300)' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGoal(g.id as 'cut' | 'maintain' | 'bulk')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                        goal === g.id
                          ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleApplyTdee}
                  className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition"
                >
                  Áp dụng gợi ý
                </button>
              </div>
            )}

            {/* Manual Inputs */}
            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">TDEE (kcal)</label>
                <input
                  type="number"
                  value={targetTdee}
                  onChange={(e) => setTargetTdee(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Mục tiêu cân nặng</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'cut', label: 'Cut' },
                      { id: 'maintain', label: 'Maintain' },
                      { id: 'bulk', label: 'Bulk' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleSelectGoal(g.id)}
                      className={`py-1.5 rounded-xl text-xs font-bold border transition ${
                        targetGoal === g.id
                          ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {(targetGoal === 'cut' || targetGoal === 'bulk') && (
                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">
                    {targetGoal === 'cut' ? 'Tốc độ giảm (so với TDEE)' : 'Tốc độ tăng (so với TDEE)'}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(targetGoal === 'cut' ? [-250, -500, -750] : [200, 300, 500]).map((offset) => {
                      const baseTdee = Math.max(
                        1200,
                        Math.round(Number(targetTdee) || nutritionTarget.calories)
                      );
                      const isActive = Math.round(Number(targetCal) || 0) === Math.max(1200, baseTdee + offset);
                      return (
                        <button
                          key={offset}
                          type="button"
                          onClick={() => handleApplyQuickOffset(offset)}
                          className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                            isActive
                              ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                          }`}
                        >
                          {offset > 0 ? `+${offset}` : offset} kcal
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    value={targetCal}
                    onChange={(e) => setTargetCal(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Protein (g)</label>
                  <input
                    type="number"
                    value={targetP}
                    onChange={(e) => setTargetP(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    value={targetC}
                    onChange={(e) => setTargetC(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Fat (g)</label>
                  <input
                    type="number"
                    value={targetF}
                    onChange={(e) => setTargetF(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleSaveTarget()}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white transition"
            >
              Lưu mục tiêu
            </button>
          </div>
        </div>
      )}

      {/* + Thêm món Modal */}
      {addMealType && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md max-h-[90vh] flex flex-col p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">
                Thêm món · {MEAL_SECTIONS.find((m) => m.type === addMealType)?.label}
              </h3>
              <button
                type="button"
                onClick={() => setAddMealType(null)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* AI Photo Analysis */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleAiPhotoSelect(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={aiLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition disabled:opacity-60"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI đang phân tích ảnh...</span>
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  <span>Chụp / Chọn ảnh AI</span>
                </>
              )}
            </button>
            {aiError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-300">
                {aiError}
              </div>
            )}

            {/* Tabs */}
            <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setAddTab('library')}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  addTab === 'library' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
                }`}
              >
                Thư viện món
              </button>
              <button
                type="button"
                onClick={() => setAddTab('quick')}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  addTab === 'quick' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
                }`}
              >
                Nhập nhanh
              </button>
            </div>

            {addTab === 'library' ? (
              <div className="flex-1 overflow-y-auto space-y-3 min-h-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm món (ức gà, cơm, phở...)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500"
                  />
                </div>

                {selectedFood ? (
                  <div className="bg-zinc-950 border border-blue-500/40 rounded-xl p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{selectedFood.name}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedFood(null)}
                        className="text-xs text-blue-400 hover:underline"
                      >
                        Đổi món
                      </button>
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Khối lượng (gram)</label>
                      <input
                        type="number"
                        value={foodGrams}
                        onChange={(e) => setFoodGrams(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div className="text-xs text-zinc-300">
                      Ước tính:{' '}
                      <span className="font-bold text-white">
                        {Math.round(
                          (selectedFood.calories_per_100g * (Number(foodGrams) || 0)) / 100
                        )}{' '}
                        kcal
                      </span>{' '}
                      · P:{' '}
                      {Math.round(
                        ((selectedFood.protein_per_100g * (Number(foodGrams) || 0)) / 100) * 10
                      ) / 10}
                      g · C:{' '}
                      {Math.round(
                        ((selectedFood.carbs_per_100g * (Number(foodGrams) || 0)) / 100) * 10
                      ) / 10}
                      g · F:{' '}
                      {Math.round(
                        ((selectedFood.fat_per_100g * (Number(foodGrams) || 0)) / 100) * 10
                      ) / 10}
                      g
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleAddFromLibrary()}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white transition"
                    >
                      Thêm vào bữa
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {filteredFoods.map((food) => {
                      const isCustom = customFoodIds.has(food.id);
                      return (
                        <div
                          key={food.id}
                          className="flex items-center gap-2 bg-zinc-950 hover:bg-zinc-800/80 border border-zinc-800/80 rounded-xl p-2.5 transition"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedFood(food)}
                            className="flex-1 text-left min-w-0"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate">
                                {food.name}
                              </span>
                              {isCustom && (
                                <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-medium">
                                  Tự tạo
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              100g: {food.calories_per_100g} kcal · P:{food.protein_per_100g}g C:
                              {food.carbs_per_100g}g F:{food.fat_per_100g}g
                            </div>
                          </button>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomFood(food.id)}
                              title="Xóa món tự tạo"
                              className="shrink-0 p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Tên món</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={quickName}
                      onChange={(e) => setQuickName(e.target.value)}
                      placeholder="VD: Cơm tấm sườn"
                      className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAiTextEstimate()}
                      disabled={!quickName.trim() || aiLoading}
                      className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-semibold disabled:opacity-50 transition"
                    >
                      {aiLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      AI Ước lượng
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">
                      Khối lượng (g){' '}
                      {aiBaseMacros && (
                        <span className="text-[10px] text-blue-400">(tự quy đổi macro)</span>
                      )}
                    </label>
                    <input
                      type="number"
                      value={quickGrams}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQuickGrams(val);
                        const num = parseFloat(val);
                        if (aiBaseMacros && aiBaseMacros.grams > 0 && !Number.isNaN(num) && num >= 0) {
                          const ratio = num / aiBaseMacros.grams;
                          setQuickCal(String(Math.round(aiBaseMacros.calories * ratio)));
                          setQuickP(String(Math.round(aiBaseMacros.protein * ratio * 10) / 10));
                          setQuickC(String(Math.round(aiBaseMacros.carbs * ratio * 10) / 10));
                          setQuickF(String(Math.round(aiBaseMacros.fat * ratio * 10) / 10));
                        }
                      }}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Calories (kcal)</label>
                    <input
                      type="number"
                      value={quickCal}
                      onChange={(e) => setQuickCal(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Protein (g)</label>
                    <input
                      type="number"
                      value={quickP}
                      onChange={(e) => setQuickP(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Carbs (g)</label>
                    <input
                      type="number"
                      value={quickC}
                      onChange={(e) => setQuickC(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Fat (g)</label>
                    <input
                      type="number"
                      value={quickF}
                      onChange={(e) => setQuickF(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveToLibrary}
                    onChange={(e) => setSaveToLibrary(e.target.checked)}
                    className="rounded border-zinc-700 bg-zinc-950 text-blue-600 focus:ring-blue-500"
                  />
                  Lưu vào thư viện (quy đổi 100g)
                </label>
                <button
                  type="button"
                  onClick={() => void handleQuickAdd()}
                  disabled={!quickName.trim()}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-bold text-white transition"
                >
                  Thêm vào bữa
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
