import React from 'react';

function EmptyState({ icon: Icon, title, message, actionLabel, onAction }) {
  return (
    <div className="la-card p-4 p-md-5 text-center">
      {Icon && (
        <div className="la-icon-badge la-icon-primary mx-auto mb-3" style={{ width: 54, height: 54 }}>
          <Icon size={24} />
        </div>
      )}
      <h5 className="fw-bold mb-1">{title}</h5>
      {message && (
        <p className="la-text-muted mb-3 mx-auto" style={{ maxWidth: 400 }}>
          {message}
        </p>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
