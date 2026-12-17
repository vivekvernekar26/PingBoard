export default function SummaryBar({ websites }) {
  const counts = websites.reduce(
    (acc, site) => {
      const status = site.lastStatus || 'Pending';
      acc.total += 1;
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    },
    { total: 0, Up: 0, Slow: 0, Down: 0, Pending: 0 }
  );

  return (
    <section className="summary-bar" aria-label="Status summary">
      <div className="summary-item">
        <span className="summary-item__label">Total</span>
        <strong className="summary-item__value">{counts.total}</strong>
      </div>
      <div className="summary-item summary-item--up">
        <span className="summary-item__label">Up</span>
        <strong className="summary-item__value">{counts.Up}</strong>
      </div>
      <div className="summary-item summary-item--slow">
        <span className="summary-item__label">Slow</span>
        <strong className="summary-item__value">{counts.Slow}</strong>
      </div>
      <div className="summary-item summary-item--down">
        <span className="summary-item__label">Down</span>
        <strong className="summary-item__value">{counts.Down}</strong>
      </div>
      <div className="summary-item summary-item--pending">
        <span className="summary-item__label">Pending</span>
        <strong className="summary-item__value">{counts.Pending}</strong>
      </div>
    </section>
  );
}
