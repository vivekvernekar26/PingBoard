import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import StatusBadge from '../components/StatusBadge.jsx';

const DIAGNOSTIC_EXAMPLES = [
  {
    signal: 'HTTP 200 (<= 2000 ms)',
    status: 'Up',
    explanation: 'Site is reachable, fast, and serving expected content.',
  },
  {
    signal: 'HTTP 200 (> 2000 ms)',
    status: 'Slow',
    explanation: 'Site responded, but latency exceeded the 2-second threshold.',
  },
  {
    signal: 'HTTP 404 / 500',
    status: 'Down',
    explanation: 'Page not found or server error — tells you what to check next.',
  },
  {
    signal: 'ENOTFOUND / ECONNREFUSED',
    status: 'Down',
    explanation: 'DNS lookup failed or server port is closed, explained in plain English.',
  },
  {
    signal: 'Missing keyword',
    status: 'Down',
    explanation: 'Catches "200 OK" maintenance or error pages when expected text is missing.',
  },
  {
    signal: 'SSL expires <= 14 days',
    status: 'Slow',
    explanation: 'Surfaces an amber SSL expiry countdown before certificates break HTTPS.',
  },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <main className="container landing">
      <section className="hero card">
        <div className="hero__content">
          <p className="hero__eyebrow">MERN Website Uptime Monitor</p>
          <h1>Know when your site goes down — and why.</h1>
          <p className="hero__subtitle">
            PingBoard monitors your websites every 1, 5, or 15 minutes, tracks response times and
            SSL certificates, and translates HTTP and network failures into clear next steps.
          </p>
          <div className="hero__actions">
            {user ? (
              <Link to="/dashboard" className="btn btn--primary">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/signin?mode=register" className="btn btn--primary">
                  Get started free
                </Link>
                <Link to="/signin" className="btn btn--secondary">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="hero__preview" aria-label="Sample status cards">
          <div className="preview-row">
            <div>
              <strong>Marketing Site</strong>
              <span className="preview-row__url">https://example.com</span>
            </div>
            <div className="preview-row__right">
              <span className="preview-row__ms">142 ms</span>
              <StatusBadge status="Up" />
            </div>
          </div>

          <div className="preview-row">
            <div>
              <strong>Checkout API</strong>
              <span className="preview-row__url">https://api.example.com</span>
            </div>
            <div className="preview-row__right">
              <span className="preview-row__ms">2410 ms</span>
              <StatusBadge status="Slow" />
            </div>
          </div>

          <div className="preview-row preview-row--down">
            <div className="preview-row__top">
              <div>
                <strong>Staging App</strong>
                <span className="preview-row__url">https://staging.example.com</span>
              </div>
              <StatusBadge status="Down" />
            </div>
            <p className="website-card__reason">
              Connection refused. Check that the server is running.
            </p>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="how-it-works-heading">
        <div className="section-heading">
          <h2 id="how-it-works-heading">How PingBoard works</h2>
          <p>From adding a URL to diagnosing downtime in three steps.</p>
        </div>
        <div className="steps-grid">
          <article className="card step-card">
            <span className="step-num">1</span>
            <h3>Add your website</h3>
            <p>
              Enter a name, URL, check interval (1, 5, or 15 min), optional keyword, and webhook
              URL.
            </p>
          </article>
          <article className="card step-card">
            <span className="step-num">2</span>
            <h3>Automatic &amp; instant checks</h3>
            <p>
              The background scheduler and the <strong>Check now</strong> button share one checker
              service with SSRF protection.
            </p>
          </article>
          <article className="card step-card">
            <span className="step-num">3</span>
            <h3>Diagnose &amp; alert</h3>
            <p>
              View response time trends, uptime %, SSL expiry warnings, plain-language reasons, and
              webhook alerts.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="features-heading">
        <div className="section-heading">
          <h2 id="features-heading">Everything included</h2>
          <p>Built for clarity when something breaks.</p>
        </div>
        <div className="features-grid">
          <article className="card feature-card">
            <h3>Custom intervals &amp; timeouts</h3>
            <p>
              Monitor critical endpoints every 1 minute or standard pages every 5 or 15 minutes
              with configurable 2–30s timeouts.
            </p>
          </article>
          <article className="card feature-card">
            <h3>Plain-language diagnostics</h3>
            <p>
              Translates 401, 403, 404, 5xx, DNS failures, connection refused, and timeouts into
              actionable guidance.
            </p>
          </article>
          <article className="card feature-card">
            <h3>Keyword content verification</h3>
            <p>
              Verify that expected text actually appears on the page so silent error pages never
              pass as Up.
            </p>
          </article>
          <article className="card feature-card">
            <h3>SSL certificate countdown</h3>
            <p>
              Inspects HTTPS certificates on every check and warns when expiry is within 14 days.
            </p>
          </article>
          <article className="card feature-card">
            <h3>Response time chart &amp; history</h3>
            <p>
              Inspect uptime percentage, min/avg/max latency, and the latest 50 check records per
              website.
            </p>
          </article>
          <article className="card feature-card">
            <h3>Webhook alerts &amp; dark mode</h3>
            <p>
              Send Slack, Discord, or custom webhook notifications on Down/Recovery events and
              switch themes anytime.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="diagnostics-heading">
        <div className="section-heading">
          <h2 id="diagnostics-heading">What PingBoard tells you</h2>
          <p>Every failed or slow check comes with a clear reason instead of guesswork.</p>
        </div>
        <div className="card">
          <div className="diagnostics-list">
            {DIAGNOSTIC_EXAMPLES.map((item) => (
              <div key={item.signal} className="diagnostic-row">
                <code className="diagnostic-signal">{item.signal}</code>
                <StatusBadge status={item.status} />
                <span className="diagnostic-text">{item.explanation}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="card cta-banner">
        <div>
          <h2>Ready to monitor your websites?</h2>
          <p>Create a free account and run your first uptime check in seconds.</p>
        </div>
        <Link to={user ? '/dashboard' : '/signin?mode=register'} className="btn btn--primary">
          {user ? 'Go to Dashboard' : 'Start monitoring'}
        </Link>
      </section>
    </main>
  );
}
