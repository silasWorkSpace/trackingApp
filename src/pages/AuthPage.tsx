import { useState } from 'react';
import { Dumbbell, WifiOff } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAppStore } from '../stores/useAppStore';

export function AuthPage() {
  const setGuestMode = useAppStore((s) => s.setGuestMode);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (isSignUp) {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        setMessage('Đăng ký thành công! Kiểm tra email để xác nhận (nếu bật) hoặc đăng nhập ngay.');
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi xác thực.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center mx-auto">
            <Dumbbell className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">IronLog</h1>
          <p className="text-sm text-zinc-400">
            Theo dõi mức tạ, rest timer & tiến triển cá nhân
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 space-y-3 text-sm text-amber-200">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <WifiOff className="w-4 h-4" />
              Chưa cấu hình Supabase (.env)
            </div>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              Để đồng bộ Cloud giữa điện thoại & máy tính, hãy điền{' '}
              <code className="bg-black/40 px-1 rounded">VITE_SUPABASE_URL</code> và{' '}
              <code className="bg-black/40 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> vào file{' '}
              <code className="bg-black/40 px-1 rounded">.env</code>.
            </p>
            <button
              type="button"
              onClick={() => setGuestMode(true)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 font-bold text-white text-sm transition"
            >
              Dùng chế độ Offline trên máy này
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Mật khẩu</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5">
                {error}
              </div>
            )}
            {message && (
              <div className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 font-bold text-sm text-white transition"
            >
              {loading ? 'Đang xử lý...' : isSignUp ? 'Tạo tài khoản cá nhân' : 'Đăng nhập'}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-zinc-400 hover:text-white"
              >
                {isSignUp ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có? Tạo tài khoản'}
              </button>
              <button
                type="button"
                onClick={() => setGuestMode(true)}
                className="text-blue-400 hover:text-blue-300"
              >
                Dùng Offline
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
