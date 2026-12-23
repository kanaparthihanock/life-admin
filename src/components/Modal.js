import React, { useEffect } from 'react';
import { FiX } from 'react-icons/fi';

function Modal({ isOpen, onClose, title, children, footer, size = '' }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClass = size === 'lg' ? 'la-modal-lg' : size === 'sm' ? 'la-modal-sm' : '';

  return (
    <div
      className="la-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`la-modal-dialog ${sizeClass}`}>
        <div className="la-modal-header">
          <h5 className="la-modal-title">{title}</h5>
          <button
            type="button"
            className="la-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FiX size={18} />
          </button>
        </div>
        <div className="la-modal-body">{children}</div>
        {footer && <div className="la-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export default Modal;
