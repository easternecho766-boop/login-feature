import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type ApiError, type User } from '../api';
import { Logo } from '../components/AuthLayout';

// Placeholder home feed. The real feed is out of scope for the login feature.
export default function HomePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const checkSession = useCallback(() => {
    api
      .me()
      .then((data) => setUser(data.user))
      .catch((err: ApiError) => {
        const notice = err.code === 'session_expired' ? err.message : undefined;
        navigate('/login', { replace: true, state: notice ? { notice } : null });
      });
  }, [navigate]);

  useEffect(() => {
    checkSession();
    // Re-check when the user comes back to the tab, so an expired session is noticed.
    const onVisible = () => document.visibilityState === 'visible' && checkSession();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [checkSession]);

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError('');
    try {
      await api.logout();
      navigate('/login', { replace: true, state: { notice: 'You have been logged out.' } });
    } catch (err) {
      // Stay on the page: the session may still be active, so don't say "logged out".
      const apiErr = err as ApiError;
      setLogoutError(
        apiErr.status === 0 ? apiErr.message : 'Couldn’t log you out. Please try again.',
      );
      setLoggingOut(false);
    }
  }

  if (!user) {
    return (
      <main className="page">
        <p className="loading" role="status">Loading…</p>
      </main>
    );
  }

  const initials = user.displayName
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-brand">
          <Logo />
          <span className="brand-name">Social</span>
        </div>
        <div className="topbar-user">
          <span className="avatar small" aria-hidden="true">
            {initials}
          </span>
          <span className="topbar-name">@{user.username}</span>
          <button type="button" className="secondary" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </header>
      <main className="feed">
        {logoutError && (
          <div className="form-error" role="alert">
            {logoutError}
          </div>
        )}
        <div className="card">
          <h1>Home feed</h1>
          <p>
            You are logged in as <strong>{user.displayName}</strong> (@{user.username}).
          </p>
          <p className="muted">This is a placeholder page. The real feed is not part of the login feature.</p>
        </div>
      </main>
    </div>
  );
}
