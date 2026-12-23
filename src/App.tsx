import { useEffect, useState } from 'react';
import {
  ChevronUp,
  Dumbbell,
  History,
  LineChart,
  BookOpen,
  Utensils,
  Settings,
  WifiOff,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { useAppStore } from './stores/useAppStore';
import { AuthPage } from './pages/AuthPage';
import { WorkoutPage } from './pages/WorkoutPage';
import { HistoryPage } from './pages/HistoryPage';
import { ProgressPage } from './pages/ProgressPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { NutritionPage } from './pages/NutritionPage';
import { SettingsModal } from './pages/SettingsPage';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';

type TabId = 'workout' | 'history' | 'progress' | 'exercises' | 'nutrition';

export function App() {
  const {
    user,
    isGuestMode,
    isAuthReady,
    isOnline,
    pendingSyncCount,
    activeWorkout,
    setUser,
    setOnline,
    hydrate,
  } = useAppStore();

  const [tab, setTab] = useState<TabId>('workout');
  const [progressSubTab, setProgressSubTab] = useState<'exercise' | 'weight' | 'deficit'>('exercise');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isWorkoutMinimized, setIsWorkoutMinimized] = useState(false);

  useEffect(() => {
    if (!activeWorkout) {
      setIsWorkoutMinimized(false);
    }
  }, [activeWorkout]);

  // Auth listener
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setUser(null);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [setUser]);

  // Online/Offline listener
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setOnline]);

  // Hydrate data when authenticated or guest mode
  useEffect(() => {
    if (user) {
      void hydrate(user.id);
    } else if (isGuestMode) {
      void hydrate(null);
    }
  }, [user, isGuestMode, hydrate]);

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-500 text-sm">
        Đang khởi động IronLog...
      </div>
    );
  }

  if (!user && !isGuestMode) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col max-w-xl mx-auto">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-900 safe-top">
        <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Dumbbell className="w-5 h-5 text-blue-500" />
          <span className="font-extrabold text-base tracking-tight text-white">IronLog</span>
          {(!isOnline || pendingSyncCount > 0) && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-semibold">
              <WifiOff className="w-3 h-3" />
              {!isOnline ? 'Offline' : `${pendingSyncCount} chờ sync`}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 transition"
          title="Cài đặt"
        >
          <Settings className="w-5 h-5" />
        </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-4 pb-20">
        {tab === 'workout' && <WorkoutPage />}
        {tab === 'history' && <HistoryPage />}
        {tab === 'progress' && (
          <ProgressPage subTab={progressSubTab} onSubTabChange={setProgressSubTab} />
        )}
        {tab === 'exercises' && <ExercisesPage />}
        {tab === 'nutrition' && (
          <NutritionPage
            onOpenDeficitChart={() => {
              setProgressSubTab('deficit');
              setTab('progress');
            }}
          />
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-900 safe-bottom">
        <div className="max-w-xl mx-auto grid grid-cols-5">
          {[
            { id: 'workout', label: 'Tập luyện', icon: Dumbbell },
            { id: 'history', label: 'Lịch sử', icon: History },
            { id: 'progress', label: 'Thống kê', icon: LineChart },
            { id: 'exercises', label: 'Bài tập', icon: BookOpen },
            { id: 'nutrition', label: 'Dinh dưỡng', icon: Utensils },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as TabId)}
                className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  active ? 'text-blue-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Minimized Active Workout Floating Mini-Bar */}
      {activeWorkout && isWorkoutMinimized && (
        <div className="fixed bottom-16 left-0 right-0 z-30 px-3 pb-1 pointer-events-none">
          <button
            type="button"
            onClick={() => setIsWorkoutMinimized(false)}
            className="pointer-events-auto max-w-xl mx-auto w-full bg-zinc-900/95 backdrop-blur-md border border-blue-500/40 shadow-lg shadow-black/50 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <div className="min-w-0 text-left">
                <div className="text-xs font-bold text-white truncate">
                  {activeWorkout.name}
                </div>
                <div className="text-[11px] text-zinc-400">Đang tập · Bấm để tiếp tục</div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-600 text-xs font-bold text-white shrink-0">
              Mở lại
              <ChevronUp className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      )}

      {/* Active Workout Overlay */}
      {activeWorkout && !isWorkoutMinimized && (
        <ActiveWorkoutView onMinimize={() => setIsWorkoutMinimized(true)} />
      )}

      {/* Settings Modal */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

export default App;
