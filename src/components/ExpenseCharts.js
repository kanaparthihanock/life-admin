import React from 'react';
import { formatCurrency } from '../utils/dateUtils';

const CATEGORY_COLORS = {
  Food: '#3454D1',
  Shopping: '#6C63FF',
  Electricity: '#FFC107',
  Transport: '#17A2B8',
  Medical: '#DC3545',
  Education: '#28A745',
  Other: '#6C757D',
};

export function MonthlyBarChart({ data = [], currency = 'INR' }) {
  const maxVal = Math.max(...data.map((d) => d.total), 1);

  return (
    <div className="la-card p-3 p-md-4 h-100">
      <div className="d-flex align-items-center justify-content-between mb-2">
        <div>
          <h6 className="fw-bold mb-0">Monthly Spending</h6>
          <div className="small la-text-muted">Last 6 months overview</div>
        </div>
      </div>

      <div className="la-chart-bar-wrap">
        {data.map((item) => {
          const pct = Math.max((item.total / maxVal) * 100, item.total > 0 ? 6 : 2);
          return (
            <div className="la-chart-col" key={item.key} title={`${item.fullLabel}: ${formatCurrency(item.total, currency)}`}>
              <span className="la-chart-val">
                {item.total >= 1000 ? `${(item.total / 1000).toFixed(1)}k` : item.total}
              </span>
              <div
                className="la-chart-bar"
                style={{
                  height: `${pct * 0.72}%`,
                  opacity: item.total > 0 ? 1 : 0.2,
                }}
              />
              <span className="la-chart-label">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryBreakdownChart({ items = [], total = 0, currency = 'INR' }) {
  const safeTotal = total > 0 ? total : 1;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="la-card p-3 p-md-4 h-100">
      <div className="mb-3">
        <h6 className="fw-bold mb-0">Spending by Category</h6>
        <div className="small la-text-muted">Filtered period breakdown</div>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-4 la-text-muted small">No expenses to display.</div>
      ) : (
        <div className="d-flex flex-column flex-sm-row align-items-center gap-4">
          <div className="position-relative flex-shrink-0" style={{ width: 146, height: 146 }}>
            <svg viewBox="0 0 146 146" width="146" height="146" aria-label="Category expense donut chart">
              <circle
                cx="73"
                cy="73"
                r={radius}
                fill="none"
                stroke="var(--la-surface-muted)"
                strokeWidth="18"
              />
              {items.map((item) => {
                const fraction = item.total / safeTotal;
                const strokeLen = fraction * circumference;
                const offset = -cumulative * circumference;
                cumulative += fraction;
                return (
                  <circle
                    key={item.category}
                    cx="73"
                    cy="73"
                    r={radius}
                    fill="none"
                    stroke={CATEGORY_COLORS[item.category] || '#6C757D'}
                    strokeWidth="18"
                    strokeDasharray={`${strokeLen} ${circumference}`}
                    strokeDashoffset={offset}
                    transform="rotate(-90 73 73)"
                  />
                );
              })}
            </svg>
            <div
              className="position-absolute top-50 start-50 translate-middle text-center"
              style={{ width: 92 }}
            >
              <div className="la-text-muted" style={{ fontSize: '0.68rem' }}>Total</div>
              <div className="fw-bold text-truncate" style={{ fontSize: '0.86rem' }}>
                {formatCurrency(total, currency)}
              </div>
            </div>
          </div>

          <div className="flex-grow-1 w-100">
            <div className="d-flex flex-column gap-2">
              {items.map((item) => {
                const pct = Math.round((item.total / safeTotal) * 100);
                return (
                  <div key={item.category}>
                    <div className="d-flex justify-content-between align-items-center small mb-1">
                      <span className="d-flex align-items-center gap-2 fw-medium">
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            backgroundColor: CATEGORY_COLORS[item.category] || '#6C757D',
                            display: 'inline-block',
                          }}
                        />
                        {item.category}
                      </span>
                      <span className="fw-semibold">
                        {formatCurrency(item.total, currency)}{' '}
                        <span className="la-text-muted fw-normal">({pct}%)</span>
                      </span>
                    </div>
                    <div className="progress" style={{ height: 6, backgroundColor: 'var(--la-surface-muted)' }}>
                      <div
                        className="progress-bar"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: CATEGORY_COLORS[item.category] || '#6C757D',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { CATEGORY_COLORS };
