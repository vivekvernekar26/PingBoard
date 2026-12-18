const STATUS_COLOR = {
  Up: 'var(--up-fg)',
  Slow: 'var(--slow-fg)',
  Down: 'var(--down-fg)',
};

export default function ResponseTimeChart({ checks }) {
  if (!checks || checks.length === 0) {
    return null;
  }

  const ordered = [...checks].reverse();
  const times = ordered.map((c) => c.responseTime || 0);
  const maxTime = Math.max(...times, 100);
  const minTime = Math.min(...times);
  const avgTime = Math.round(times.reduce((sum, t) => sum + t, 0) / times.length);

  const width = 640;
  const height = 140;
  const padY = 12;
  const usableHeight = height - padY * 2;
  const gap = 3;
  const barWidth = Math.max(4, (width - gap * (ordered.length - 1)) / ordered.length);

  return (
    <section className="card">
      <div className="chart-header">
        <h2>Response time trend</h2>
        <div className="chart-stats">
          <span>Min: <strong>{minTime} ms</strong></span>
          <span>Avg: <strong>{avgTime} ms</strong></span>
          <span>Max: <strong>{maxTime} ms</strong></span>
        </div>
      </div>

      <div className="chart-container">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="response-chart"
          role="img"
          aria-label={`Response time chart across last ${ordered.length} checks`}
        >
          {ordered.map((check, idx) => {
            const val = check.responseTime || 0;
            const barHeight = Math.max(4, (val / maxTime) * usableHeight);
            const x = idx * (barWidth + gap);
            const y = height - padY - barHeight;
            const fill = STATUS_COLOR[check.status] || 'var(--pending-fg)';
            return (
              <rect
                key={check._id || idx}
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={2}
                fill={fill}
              >
                <title>
                  {`${new Date(check.checkedAt).toLocaleString()} — ${check.status} (${val} ms)`}
                </title>
              </rect>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
