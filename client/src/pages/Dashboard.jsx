import { useCallback, useEffect, useState } from 'react';
import {
  checkAllWebsites,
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
const STATUS_FILTERS = ['All', 'Up', 'Slow', 'Down', 'Pending'];

export default function Dashboard() {
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkingAll, setCheckingAll] = useState(false);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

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

  async function handleCheckAll() {
    setCheckingAll(true);
    setError(null);
    try {
      const updatedList = await checkAllWebsites();
      setWebsites(updatedList);
    } catch (err) {
      setError(err.message);
    } finally {
      setCheckingAll(false);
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

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredWebsites = websites.filter((site) => {
    const matchesStatus =
      statusFilter === 'All' || (site.lastStatus || 'Pending') === statusFilter;
    const matchesQuery =
      !normalizedQuery ||
      site.name.toLowerCase().includes(normalizedQuery) ||
      site.url.toLowerCase().includes(normalizedQuery);
    return matchesStatus && matchesQuery;
  });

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

      {websites.length > 0 && (
        <section className="card toolbar" aria-label="Filter and bulk actions">
          <div className="toolbar__left">
            <input
              type="search"
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or URL..."
              aria-label="Search websites"
            />
            <div className="filter-pills" role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-pill ${statusFilter === status ? 'filter-pill--active' : ''}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleCheckAll}
            disabled={checkingAll}
          >
            {checkingAll ? 'Checking all...' : 'Check all now'}
          </button>
        </section>
      )}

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
      ) : filteredWebsites.length === 0 ? (
        <div className="card state-msg">
          <p>No websites match your search or status filter.</p>
        </div>
      ) : (
        <section className="website-grid" aria-label="Monitored websites">
          {filteredWebsites.map((site) => (
            <WebsiteCard
              key={site._id}
              website={site}
              onCheck={handleCheck}
              onEdit={setEditing}
              onDelete={handleDelete}
              busy={checkingAll || busyIds.has(site._id)}
            />
          ))}
        </section>
      )}
    </main>
  );
}
