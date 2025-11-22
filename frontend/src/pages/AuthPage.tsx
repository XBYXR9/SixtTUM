import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { login, signup, user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [navigate, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'signup') {
        if (!email || !password || !confirm) {
          setError('Please fill in all fields.');
          setLoading(false);
          return;
        }
        if (password !== confirm) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
        await signup(email, password);
      } else {
        if (!email || !password) {
          setError('Please fill in all fields.');
          setLoading(false);
          return;
        }
        await login(email, password);
      }

      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <div className="w-full max-w-md bg-zinc-900/80 rounded-xl p-6 shadow-lg border border-zinc-700">
        <h1 className="text-2xl font-semibold mb-4 text-center text-orange-400">SIXT SmartGuard</h1>
        <p className="text-sm text-center mb-6 text-zinc-300">
          {mode === 'signup'
            ? 'Create an account to start planning your trip.'
            : 'Log in to continue to your trip recommendations.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email</label>
            <input
              type="email"
              className="w-full rounded-md px-3 py-2 bg-zinc-800 border border-zinc-700 text-sm outline-none focus:ring-2 focus:ring-orange-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              type="password"
              className="w-full rounded-md px-3 py-2 bg-zinc-800 border border-zinc-700 text-sm outline-none focus:ring-2 focus:ring-orange-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-sm mb-1">Confirm password</label>
              <input
                type="password"
                className="w-full rounded-md px-3 py-2 bg-zinc-800 border border-zinc-700 text-sm outline-none focus:ring-2 focus:ring-orange-500"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-red-400 bg-red-950/40 border border-red-800 rounded-md px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-sm font-medium py-2 rounded-md transition-colors"
          >
            {loading ? (mode === 'signup' ? 'Creating account...' : 'Logging in...') : mode === 'signup' ? 'Create account' : 'Log in'}
          </button>
        </form>

        <div className="mt-4 text-center text-sm text-zinc-400">
          {mode === 'signup' ? (
            <>
              Already have an account?{' '}
              <button type="button" onClick={() => setMode('login')} className="text-orange-400 hover:underline">
                Log in
              </button>
            </>
          ) : (
            <>
              Don&apos;t have an account?{' '}
              <button type="button" onClick={() => setMode('signup')} className="text-orange-400 hover:underline">
                Create one
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
