import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/useAuth.js';
import Logo from './components/Logo.jsx';
import Landing from './pages/Landing.jsx';
import SignIn from './pages/SignIn.jsx';
import Dashboard from './pages/Dashboard.jsx';
import WebsiteDetails from './pages/WebsiteDetails.jsx';

const THEME_KEY = 'pingboard_theme';

function getInitialTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <main className="container">
        <p className="state-msg">Checking session...</p>
      </main>
    );
  }
  if (!user) {
    return <Navigate to="/signin" replace />;
  }
  return children;
}

function NotFound() {
  const { user } = useAuth();
  return (
    <main className="container">
      <div className="card state-msg">
        <h1>Page not found</h1>
        <p>The page you requested does not exist.</p>
        <Link to={user ? '/dashboard' : '/'} className="btn btn--primary">
          {user ? 'Back to Dashboard' : 'Back to Home'}
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  const { user, signOut } = useAuth();
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="container app-header__inner">
          <Link to="/" className="brand">
            <Logo size={28} />
            <span>PingBoard</span>
          </Link>

          <nav className="app-nav" aria-label="Main navigation">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>

            {user ? (
              <>
                <Link to="/dashboard" className="app-nav__link">
                  Dashboard
                </Link>
                <span className="app-nav__user">{user.name}</span>
                <button type="button" className="btn btn--secondary" onClick={signOut}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/signin" className="btn btn--secondary">
                  Sign in
                </Link>
                <Link to="/signin?mode=register" className="btn btn--primary">
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/signin" element={<SignIn />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/websites/:id"
          element={
            <ProtectedRoute>
              <WebsiteDetails />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}
