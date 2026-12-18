import { useId, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

export default function SignIn() {
  const { user, loading, signIn, register, signInDemo } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'signin';

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (isRegister && !name.trim()) {
      setError('Name is required.');
      return;
    }
    if (!email.trim()) {
      setError('Email is required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await signIn({ email: email.trim(), password });
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoSignIn() {
    setError(null);
    setSubmitting(true);
    try {
      await signInDemo();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container auth-container">
      <section className="card auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? 'auth-tab--active' : ''}`}
            onClick={() => switchMode('signin')}
            disabled={submitting}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? 'auth-tab--active' : ''}`}
            onClick={() => switchMode('register')}
            disabled={submitting}
          >
            Create account
          </button>
        </div>

        <h1>{isRegister ? 'Create your PingBoard account' : 'Sign in to PingBoard'}</h1>
        <p className="hint">
          {isRegister
            ? 'Start monitoring your websites in under a minute.'
            : 'Access your monitored websites and uptime history.'}
        </p>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          {isRegister && (
            <div className="field">
              <label htmlFor={nameId}>Name</label>
              <input
                id={nameId}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                autoComplete="name"
                maxLength={60}
                required
                disabled={submitting}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor={emailId}>Email</label>
            <input
              id={emailId}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              disabled={submitting}
            />
          </div>

          <div className="field">
            <label htmlFor={passwordId}>Password</label>
            <span className="hint">At least 6 characters</span>
            <input
              id={passwordId}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength={6}
              required
              disabled={submitting}
            />
          </div>

          {error && (
            <p className="error-msg" role="alert">
              <span role="img" aria-label="Error">
                !
              </span>{' '}
              {error}
            </p>
          )}

          <button type="submit" className="btn btn--primary auth-submit" disabled={submitting}>
            {submitting
              ? isRegister
                ? 'Creating account...'
                : 'Signing in...'
              : isRegister
                ? 'Create account'
                : 'Sign in'}
          </button>
        </form>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <div className="demo-box">
          <button
            type="button"
            className="btn btn--secondary auth-submit"
            onClick={handleDemoSignIn}
            disabled={submitting}
          >
            Continue with Demo Account
          </button>
          <p className="hint demo-box__creds">
            Demo credentials: <code>demo@pingboard.app</code> / <code>demo1234</code>
          </p>
        </div>
      </section>
    </main>
  );
}
