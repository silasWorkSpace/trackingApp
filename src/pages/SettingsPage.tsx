import { Download, LogOut, RefreshCw, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAppStore } from '../stores/useAppStore';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const {
    user,
    isGuestMode,
    unit,
    defaultRestSeconds,
    pendingSyncCount,
    isOnline,
    workouts,
    routines,
    bodyWeights,
    exercises,
    updatePreferences,
    syncNow,
    setUser,
    setGuestMode,
  } = useAppStore();

  if (!isOpen) return null;

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      workouts,
      routines,
      bodyWeights,
      customExercises: exercises.filter((e) => e.is_custom),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ironlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSignOut = async () => {
    if (user) {
      await supabase.auth.signOut();
      setUser(null);
    }
    setGuestMode(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-2xl p-5 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Cài đặt cá nhân</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unit preference */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-400">Đơn vị trọng lượng</label>
          <div className="grid grid-cols-2 gap-2">
            {(['kg', 'lbs'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => void updatePreferences(u, defaultRestSeconds)}
                className={`py-2.5 rounded-xl font-bold text-sm border transition ${
                  unit === u
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                {u.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Default rest timer */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-400">
            Thời gian nghỉ mặc định
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[60, 90, 120, 150].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => void updatePreferences(unit, sec)}
                className={`py-2 rounded-xl font-semibold text-xs border transition ${
                  defaultRestSeconds === sec
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Sync & Backup */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Trạng thái mạng / đồng bộ</span>
            <span className={isOnline ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
              {isOnline ? 'Online' : 'Offline'} · {pendingSyncCount} chờ đồng bộ
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void syncNow()}
              className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Đồng bộ ngay
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="w-full py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 font-bold text-xs flex items-center justify-center gap-1.5"
        >
          <LogOut className="w-4 h-4" />
          {isGuestMode ? 'Thoát chế độ Offline' : 'Đăng xuất'}
        </button>
      </div>
    </div>
  );
}
