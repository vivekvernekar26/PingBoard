import { useId, useState } from 'react';

function validateForm({ name, url, timeoutSeconds, alertWebhookUrl }) {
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

  const timeoutNum = Number(timeoutSeconds);
  if (!Number.isFinite(timeoutNum) || timeoutNum < 2 || timeoutNum > 30) {
    return 'Timeout must be between 2 and 30 seconds.';
  }

  const trimmedWebhook = alertWebhookUrl.trim();
  if (trimmedWebhook) {
    try {
      const parsedWebhook = new URL(trimmedWebhook);
      if (parsedWebhook.protocol !== 'http:' && parsedWebhook.protocol !== 'https:') {
        return 'Alert webhook must start with http:// or https://.';
      }
    } catch {
      return 'Please enter a valid alert webhook URL.';
    }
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
  const [checkIntervalMinutes, setCheckIntervalMinutes] = useState(
    initialData?.checkIntervalMinutes || 5
  );
  const [timeoutSeconds, setTimeoutSeconds] = useState(initialData?.timeoutSeconds || 10);
  const [expectedKeyword, setExpectedKeyword] = useState(initialData?.expectedKeyword || '');
  const [alertWebhookUrl, setAlertWebhookUrl] = useState(initialData?.alertWebhookUrl || '');
  const [error, setError] = useState(null);
  const [formKey, setFormKey] = useState(0);

  const nameId = useId();
  const urlId = useId();
  const urlHintId = useId();
  const intervalId = useId();
  const timeoutId = useId();
  const keywordId = useId();
  const webhookId = useId();
  const errorId = useId();

  const isEditing = Boolean(initialData);
  const hasAdvancedValues = Boolean(
    initialData &&
      (initialData.checkIntervalMinutes !== 5 ||
        initialData.timeoutSeconds !== 10 ||
        initialData.expectedKeyword ||
        initialData.alertWebhookUrl)
  );

  async function handleSubmit(e) {
    e.preventDefault();
    const validationError = validateForm({ name, url, timeoutSeconds, alertWebhookUrl });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        url: url.trim(),
        checkIntervalMinutes: Number(checkIntervalMinutes),
        timeoutSeconds: Number(timeoutSeconds),
        expectedKeyword: expectedKeyword.trim(),
        alertWebhookUrl: alertWebhookUrl.trim(),
      });
      if (!isEditing) {
        setName('');
        setUrl('');
        setCheckIntervalMinutes(5);
        setTimeoutSeconds(10);
        setExpectedKeyword('');
        setAlertWebhookUrl('');
        setFormKey((k) => k + 1);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form key={formKey} className="card form-card" onSubmit={handleSubmit} noValidate>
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

      <details className="advanced-options" open={hasAdvancedValues}>
        <summary>Monitoring &amp; alert options (interval, timeout, keyword, webhook)</summary>
        <div className="form-grid">
          <div className="field">
            <label htmlFor={intervalId}>Check interval</label>
            <select
              id={intervalId}
              value={checkIntervalMinutes}
              onChange={(e) => setCheckIntervalMinutes(Number(e.target.value))}
              disabled={submitting}
            >
              <option value={1}>Every 1 minute</option>
              <option value={5}>Every 5 minutes</option>
              <option value={15}>Every 15 minutes</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor={timeoutId}>Timeout (seconds)</label>
            <input
              id={timeoutId}
              type="number"
              min={2}
              max={30}
              value={timeoutSeconds}
              onChange={(e) => setTimeoutSeconds(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="field">
            <label htmlFor={keywordId}>Expected keyword (optional)</label>
            <input
              id={keywordId}
              type="text"
              value={expectedKeyword}
              onChange={(e) => setExpectedKeyword(e.target.value)}
              placeholder="e.g. Welcome"
              maxLength={100}
              disabled={submitting}
            />
          </div>

          <div className="field">
            <label htmlFor={webhookId}>Alert webhook URL (optional)</label>
            <input
              id={webhookId}
              type="url"
              value={alertWebhookUrl}
              onChange={(e) => setAlertWebhookUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/..."
              disabled={submitting}
            />
          </div>
        </div>
      </details>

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
