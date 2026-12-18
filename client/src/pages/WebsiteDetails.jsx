import { useEffect, useId, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  checkWebsite,
  getWebsite,
  getWebsiteChecks,
} from '../api/websites.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ResponseTimeChart from '../components/ResponseTimeChart.jsx';

export default function WebsiteDetails() {
  const { id } = useParams();
  const [website, setWebsite] = useState(null);
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);
  const tableCaptionId = useId();

  useEffect(() => {
    let active = true;
    Promise.all([getWebsite(id), getWebsiteChecks(id)])
      .then(([siteData, checksData]) => {
        if (active) {
          setWebsite(siteData);
          setChecks(checksData);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleCheckNow() {
    setChecking(true);
    setError(null);
    try {
      await checkWebsite(id);
      const [siteData, checksData] = await Promise.all([
        getWebsite(id),
        getWebsiteChecks(id),
      ]);
      setWebsite(siteData);
      setChecks(checksData);
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  if (loading) {
    return (
      <main className="container">
        <p className="state-msg">Loading website details...</p>
      </main>
    );
  }

  if (error && !website) {
    return (
      <main className="container">
        <div className="banner banner--error" role="alert">
          <span>{error}</span>
          <Link to="/dashboard" className="btn btn--secondary">
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const uptimeText =
    website.uptimePercentage == null ? 'No data' : `${website.uptimePercentage}%`;

  return (
    <main className="container">
      <div className="details-nav">
        <Link to="/dashboard" className="btn btn--secondary">
          &larr; Back to Dashboard
        </Link>
        <button
          type="button"
          className="btn btn--primary"
          onClick={handleCheckNow}
          disabled={checking}
        >
          {checking ? 'Checking...' : 'Check now'}
        </button>
      </div>

      {error && (
        <div className="banner banner--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <section className="card details-header">
        <div className="details-header__top">
          <div>
            <h1>{website.name}</h1>
            <a
              href={website.url}
              target="_blank"
              rel="noreferrer"
              className="website-card__url"
            >
              {website.url}
            </a>
          </div>
          <StatusBadge status={website.lastStatus} />
        </div>

        <dl className="details-stats">
          <div>
            <dt>Uptime</dt>
            <dd>{uptimeText}</dd>
          </div>
          <div>
            <dt>Total checks</dt>
            <dd>{website.totalChecks ?? checks.length}</dd>
          </div>
          <div>
            <dt>Last response time</dt>
            <dd>
              {website.lastResponseTime != null
                ? `${website.lastResponseTime} ms`
                : '—'}
            </dd>
          </div>
          <div>
            <dt>Check schedule</dt>
            <dd>
              Every {website.checkIntervalMinutes || 5}m ({website.timeoutSeconds || 10}s timeout)
            </dd>
          </div>
          <div>
            <dt>SSL certificate</dt>
            <dd>
              {website.sslDaysRemaining != null
                ? `${website.sslDaysRemaining} days left`
                : '—'}
            </dd>
          </div>
        </dl>

        {website.sslWarning && (
          <p className="website-card__warning">
            <strong>SSL warning:</strong> {website.sslWarning}
          </p>
        )}

        {website.lastReason && (
          <p className="website-card__reason">
            <strong>Latest reason:</strong> {website.lastReason}
          </p>
        )}
      </section>

      <ResponseTimeChart checks={checks} />

      <section className="card">
        <h2>Check history (latest 50)</h2>
        {checks.length === 0 ? (
          <p className="state-msg">No checks recorded yet. Click "Check now" to run the first check.</p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={tableCaptionId}
            className="table-wrapper"
          >
            <table className="history-table">
              <caption id={tableCaptionId} className="visually-hidden">
                Latest 50 uptime checks for {website.name}
              </caption>
              <thead>
                <tr>
                  <th>Checked at</th>
                  <th>Status</th>
                  <th>HTTP code</th>
                  <th>Response time</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {checks.map((check) => (
                  <tr key={check._id}>
                    <th>{new Date(check.checkedAt).toLocaleString()}</th>
                    <td>
                      <StatusBadge status={check.status} />
                    </td>
                    <td>{check.statusCode ?? '—'}</td>
                    <td>{check.responseTime} ms</td>
                    <td>{check.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
