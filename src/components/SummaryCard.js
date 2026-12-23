import React from 'react';

function SummaryCard({ icon: Icon, label, value, subtext, variant = 'primary', onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`la-card p-3 p-md-4 w-100 text-start border ${onClick ? 'la-card-hover' : ''}`}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        borderColor: 'var(--la-border)',
      }}
    >
      <div className="d-flex align-items-start justify-content-between gap-2">
        <div className="min-w-0">
          <div className="small fw-medium la-text-muted mb-1">{label}</div>
          <div className="fs-4 fw-bold mb-0" style={{ color: 'var(--la-text)' }}>
            {value}
          </div>
          {subtext && <div className="small la-text-muted mt-1">{subtext}</div>}
        </div>
        {Icon && (
          <div className={`la-icon-badge la-icon-${variant}`}>
            <Icon />
          </div>
        )}
      </div>
    </Tag>
  );
}

export default SummaryCard;
