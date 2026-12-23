import React from 'react';
import Modal from './Modal';

function ConfirmModal({
  isOpen,
  title = 'Please Confirm',
  message = 'Are you sure you want to continue?',
  confirmText = 'Delete',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-light-surface" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn btn-${confirmVariant}`}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </>
      }
    >
      <p className="mb-0 la-text-muted">{message}</p>
    </Modal>
  );
}

export default ConfirmModal;
