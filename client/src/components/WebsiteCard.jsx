import { useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';

function formatTime(iso) {
  if (!iso) return 'Never';
  return new Date(iso).toLocaleString();
}

export default function WebsiteCard({
  website,
  onCheck,
  onEdit,
  onDelete,
  busy = false,
}) {
  const dialogRef = useRef(null);
  const dialogTitleId = useId();

  function openConfirm() {
    dialogRef.current?.showModal();
  }

  function closeConfirm() {
    dialogRef.current?.close();
  }

  async function handleConfirmDelete() {
    closeConfirm();
    await onDelete(website._id);
  }

  return (
    <article className="card website-card">
      <div className="website-card__top">
        <div className="website-card__title">
          <h3>
            <Link to={`/websites/${website._id}`}>{website.name}</Link>
          </h3>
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

      <div className="website-card__tags">
        <span className="tag">Every {website.checkIntervalMinutes || 5}m</span>
        {website.sslDaysRemaining != null && (
          <span className={`tag ${website.sslWarning ? 'tag--warn' : ''}`}>
            SSL: {website.sslDaysRemaining}d
          </span>
        )}
        {website.expectedKeyword && <span className="tag">Keyword</span>}
        {website.alertWebhookUrl && <span className="tag">Webhook</span>}
      </div>

      <dl className="website-card__meta">
        <div>
          <dt>Response time</dt>
          <dd>
            {website.lastResponseTime != null
              ? `${website.lastResponseTime} ms`
              : '—'}
          </dd>
        </div>
        <div>
          <dt>Last checked</dt>
          <dd>{formatTime(website.lastCheckedAt)}</dd>
        </div>
      </dl>

      {website.sslWarning && (
        <p className="website-card__warning">{website.sslWarning}</p>
      )}

      {website.lastReason && (
        <p className="website-card__reason">{website.lastReason}</p>
      )}

      <div className="website-card__actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => onCheck(website._id)}
          disabled={busy}
        >
          {busy ? 'Checking...' : 'Check now'}
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => onEdit(website)}
          disabled={busy}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn btn--danger"
          onClick={openConfirm}
          disabled={busy}
        >
          Delete
        </button>
      </div>

      <dialog ref={dialogRef} aria-labelledby={dialogTitleId} className="confirm-dialog">
        <h1 id={dialogTitleId}>Delete {website.name}?</h1>
        <p>This will permanently remove the website and all of its check history.</p>
        <div className="confirm-dialog__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={closeConfirm}
            autoFocus
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={handleConfirmDelete}
          >
            Delete
          </button>
        </div>
      </dialog>
    </article>
  );
}
