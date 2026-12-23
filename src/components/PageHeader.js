import React from 'react';

function PageHeader({ title, subtitle, action }) {
  return (
    <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 gap-sm-3 mb-4">
      <div>
        <h2 className="fw-bold mb-1" style={{ fontSize: '1.55rem', letterSpacing: '-0.02em' }}>
          {title}
        </h2>
        {subtitle && <p className="mb-0 la-text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

export default PageHeader;
