import React from 'react';

function StatusBadge({ variant = 'neutral', children, icon: Icon }) {
  return (
    <span className={`la-badge la-badge-${variant}`}>
      {Icon && <Icon size={13} />}
      {children}
    </span>
  );
}

export default StatusBadge;
