import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, type ApiError } from '../api';
import { validateLogin, type LoginErrors } from '../validation';
import AuthLayout from '../components/AuthLayout';

type LocationState = { notice?: string } | null;

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const notice = (location.state as LocationState)?.notice;

  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);

  // Already logged in (for example with "Remember me")? Go straight to the home feed.
  useEffect(() => {
    let active = true;
    api
      .me()
      .then(() => active && navigate('/home', { replace: true }))
      .catch(() => active && setChecking(false));
    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    if (!checking) usernameRef.current?.focus();
  }, [checking]);

  // Move focus to the error box when it appears, so screen readers read it and keyboard users see it.
  useEffect(() => {
    if (formError) formErrorRef.current?.focus();
  }, [formError]);

  function focusFirstError(errors: LoginErrors) {
    if (errors.username) usernameRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    const errors = validateLogin(username, password);
    setFieldErrors(errors);
    if (errors.username || errors.password) {
      focusFirstError(errors);
      return;
    }

    setSubmitting(true);
    try {
      await api.login(username.trim(), password, rememberMe);
      navigate('/home', { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.errors) {
        setFieldErrors(apiErr.errors);
        focusFirstError(apiErr.errors);
      } else {
        setFormError(apiErr.message);
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <main className="page">
        <p className="loading" role="status">Loading…</p>
      </main>
    );
  }

  return (
    <AuthLayout>
        <h1>Welcome back</h1>
        <p className="subtitle">Log in with your username and password.</p>

        {notice && !formError && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}

        {formError && (
          <div className="form-error" role="alert" tabIndex={-1} ref={formErrorRef}>
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              type="text"
              ref={usernameRef}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              autoCapitalize="none"
              spellCheck={false}
              // Longer than the 30-character rule on purpose: extra characters get a clear
              // format message instead of being cut off silently, and spaces around are allowed.
              maxLength={60}
              aria-invalid={fieldErrors.username ? true : undefined}
              aria-describedby={fieldErrors.username ? 'username-error' : undefined}
            />
            {fieldErrors.username && (
              <p id="username-error" className="field-error">
                {fieldErrors.username}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                ref={passwordRef}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={fieldErrors.password ? 'password-error' : undefined}
              />
              <button
                type="button"
                className="toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
                aria-controls="password"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="password-error" className="field-error">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="row-between">
            <label className="checkbox">
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Remember me
            </label>
            <Link to="/forgot-password">Forgot password?</Link>
          </div>

          <button type="submit" className="primary" disabled={submitting} aria-disabled={submitting}>
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>
    </AuthLayout>
  );
}
