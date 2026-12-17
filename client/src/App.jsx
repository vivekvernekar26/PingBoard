import { Link, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import WebsiteDetails from './pages/WebsiteDetails.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="container app-header__inner">
          <Link to="/" className="brand">
            <span className="brand__mark" aria-hidden="true" />
            <span>PingBoard</span>
          </Link>
          <p className="brand__tagline">Website uptime monitor with plain-language diagnostics</p>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/websites/:id" element={<WebsiteDetails />} />
      </Routes>
    </div>
  );
}
