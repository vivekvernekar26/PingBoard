const STATUS_CLASS = {
  Up: 'badge--up',
  Slow: 'badge--slow',
  Down: 'badge--down',
  Pending: 'badge--pending',
};

export default function StatusBadge({ status = 'Pending' }) {
  const modifier = STATUS_CLASS[status] || STATUS_CLASS.Pending;
  return (
    <span className={`badge ${modifier}`}>
      <span className="badge__dot" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
