import { useId, useState } from 'react';

function validateForm(name, url) {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return 'Website name is required.';
  }
  if (trimmedName.length > 60) {
    return 'Website name must be 60 characters or fewer.';
  }

  const trimmedUrl = url.trim();
  if (!trimmedUrl) {
    return 'URL is required.';
  }
  try {
    const parsed = new URL(trimmedUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'URL must start with http:// or https://.';
    }
  } catch {
    return 'Please enter a valid URL (e.g., https://example.com).';
  }

  return null;
}

export default function WebsiteForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitting = false,
}) {
  const [name, setName] = useState(initialData?.name || '');
  const [url, setUrl] = useState(initialData?.url || '');
  const [error, setError] = useState(null);

  const nameId = useId();
  const urlId = useId();
  const urlHintId = useId();
  const errorId = useId();

  const isEditing = Boolean(initialData);

  async function handleSubmit(e) {
    e.preventDefault();
    const validationError = validateForm(name, url);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    try {
      await onSubmit({ name: name.trim(), url: url.trim() });
      if (!isEditing) {
        setName('');
        setUrl('');
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      <div className="form-card__header">
        <h2>{isEditing ? `Edit ${initialData.name}` : 'Add a website'}</h2>
        {isEditing && (
          <p className="hint">Changing the URL clears old check history and resets status to Pending.</p>
        )}
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor={nameId}>Name</label>
          <input
            id={nameId}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Portfolio"
            maxLength={60}
            required
            disabled={submitting}
          />
        </div>

        <div className="field">
          <label htmlFor={urlId}>URL</label>
          <span id={urlHintId} className="hint">
            Must start with http:// or https://
          </span>
          <input
            id={urlId}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            aria-describedby={urlHintId}
            required
            disabled={submitting}
          />
        </div>
      </div>

      {error && (
        <p id={errorId} className="error-msg" role="alert">
          <span role="img" aria-label="Error">
            !
          </span>{' '}
          {error}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Add website'}
        </button>
        {isEditing && (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
