import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import './AuthPage.css';

export default function AuthPage({ initialMode = 'login' }: { initialMode?: 'login' | 'signup' }) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { login, signup, user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate('/trip-form');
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

      navigate('/trip-form');
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const headerCopy = useMemo(
    () =>
      mode === 'signup'
        ? 'Create an account to start planning your trip.'
        : 'Log in to continue to your trip recommendations.',
    [mode],
  );

  return (
    <div className="auth-page" data-mode={mode}>
      <div className="auth-glow" aria-hidden />
      <div className="auth-grid" aria-hidden />

      <div className="auth-card" role="main">
        <div className="auth-hero">
          <p className="eyebrow">SIXT SmartGuard</p>
          <h1>Seamless booking with a modern edge</h1>
          <p className="muted">
            Effortlessly sign in, pick your perfect ride, and customize protection with a few smooth steps.
            Designed to feel great on desktop and web app experiences alike.
          </p>

          <ul className="pill-list">
            <li>Live trip progress</li>
            <li>Personalized vehicle picks</li>
            <li>Secure cloud profile</li>
          </ul>
        </div>

        <div className="form-shell">
          <div className="mode-toggle" role="tablist" aria-label="Authentication mode">
            {(['login', 'signup'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={mode === tab}
                className={mode === tab ? 'mode-btn active' : 'mode-btn'}
                onClick={() => setMode(tab)}
              >
                {tab === 'login' ? 'Log in' : 'Sign up'}
              </button>
            ))}
            <span className={`mode-indicator ${mode}`} aria-hidden />
          </div>

          <p className="helper">{headerCopy}</p>

          <form onSubmit={handleSubmit} className="auth-form">
            <label className="input-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label className="input-field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
              />
            </label>

            {mode === 'signup' && (
              <label className="input-field">
                <span>Confirm password</span>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </label>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="cta-button">
              <span>{loading ? (mode === 'signup' ? 'Creating account...' : 'Logging in...') : mode === 'signup' ? 'Create account' : 'Log in'}</span>
            </button>
          </form>

          <div className="footnote">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button type="button" onClick={() => setMode('login')} className="linkish">
                  Log in
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <button type="button" onClick={() => setMode('signup')} className="linkish">
                  Create one
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
