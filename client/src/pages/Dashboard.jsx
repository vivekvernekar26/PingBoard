import { useCallback, useEffect, useState } from 'react';
import {
  checkWebsite,
  createWebsite,
  deleteWebsite,
  getWebsites,
  updateWebsite,
} from '../api/websites.js';
import SummaryBar from '../components/SummaryBar.jsx';
import WebsiteForm from '../components/WebsiteForm.jsx';
import WebsiteCard from '../components/WebsiteCard.jsx';

const POLL_INTERVAL_MS = 30_000;

export default function Dashboard() {
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyIds, setBusyIds] = useState(() => new Set());

  const loadWebsites = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const data = await getWebsites();
      setWebsites(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    getWebsites()
      .then((data) => {
        if (active) {
          setWebsites(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const timer = setInterval(() => {
      loadWebsites({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [loadWebsites]);

  function setBusy(id, isBusy) {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (isBusy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleFormSubmit(payload) {
    setSubmitting(true);
    try {
      if (editing) {
        const updated = await updateWebsite(editing._id, payload);
        setWebsites((prev) =>
          prev.map((site) => (site._id === updated._id ? updated : site))
        );
        setEditing(null);
      } else {
        const created = await createWebsite(payload);
        setWebsites((prev) => [created, ...prev]);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheck(id) {
    setBusy(id, true);
    setError(null);
    try {
      const updated = await checkWebsite(id);
      setWebsites((prev) =>
        prev.map((site) => (site._id === updated._id ? updated : site))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(id, false);
    }
  }

  async function handleDelete(id) {
    setBusy(id, true);
    setError(null);
    try {
      await deleteWebsite(id);
      setWebsites((prev) => prev.filter((site) => site._id !== id));
      if (editing?._id === id) {
        setEditing(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(id, false);
    }
  }

  return (
    <main className="container">
      <SummaryBar websites={websites} />

      <WebsiteForm
        key={editing?._id || 'new'}
        initialData={editing}
        onSubmit={handleFormSubmit}
        onCancel={() => setEditing(null)}
        submitting={submitting}
      />

      {error && (
        <div className="banner banner--error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => loadWebsites()}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <p className="state-msg">Loading websites...</p>
      ) : websites.length === 0 ? (
        <div className="card state-msg">
          <p>No websites monitored yet. Add one above to get started.</p>
        </div>
      ) : (
        <section className="website-grid" aria-label="Monitored websites">
          {websites.map((site) => (
            <WebsiteCard
              key={site._id}
              website={site}
              onCheck={handleCheck}
              onEdit={setEditing}
              onDelete={handleDelete}
              busy={busyIds.has(site._id)}
            />
          ))}
        </section>
      )}
    </main>
  );
}
