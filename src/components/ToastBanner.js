import React from 'react';
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';
import { useApp } from '../context/AppContext';

function ToastBanner() {
  const { toast, hideToast } = useApp();
  if (!toast) return null;

  const iconMap = {
    success: <FiCheckCircle size={19} style={{ color: 'var(--la-success)' }} />,
    danger: <FiAlertCircle size={19} style={{ color: 'var(--la-danger)' }} />,
    info: <FiInfo size={19} style={{ color: 'var(--la-primary)' }} />,
  };

  return (
    <div className="la-toast-container" role="status" aria-live="polite">
      <div className={`la-toast la-toast-${toast.variant || 'success'}`}>
        <span className="flex-shrink-0">{iconMap[toast.variant] || iconMap.success}</span>
        <span className="flex-grow-1">{toast.message}</span>
        <button
          type="button"
          className="border-0 bg-transparent p-1 la-text-muted"
          onClick={hideToast}
          aria-label="Dismiss notification"
        >
          <FiX size={16} />
        </button>
      </div>
    </div>
  );
}

export default ToastBanner;
