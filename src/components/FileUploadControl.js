import React, { useRef, useState } from 'react';
import { FiCamera, FiCheckCircle, FiFileText, FiImage, FiRefreshCw, FiTrash2, FiUpload } from 'react-icons/fi';
import {
  DEFAULT_MAX_IMAGE_MB,
  DEFAULT_MAX_PDF_MB,
  deleteServerUpload,
  formatFileSize,
  getFileSrc,
  isImageFile,
  isPdfFile,
  processUploadFile,
} from '../utils/fileUtils';
import Avatar from './Avatar';

/**
 * Reusable, ultra-reliable mobile-friendly image/file upload control.
 * Uses explicit button clicks -> input.click() (more reliable than hidden label htmlFor in React 19).
 * Uploads to the Express backend when available and falls back to local FileReader automatically.
 */
function FileUploadControl({
  value = null,
  onChange,
  variant = 'card',
  module = 'general',
  allowPdf = true,
  accept,
  label = 'Upload File',
  placeholderText = '',
  placeholderIcon: PlaceholderIcon,
  avatarName = '',
  avatarColor = 'var(--la-primary)',
  avatarSize = 72,
  captureMode = 'environment',
  maxDimension = 900,
  maxImageMB = DEFAULT_MAX_IMAGE_MB,
  maxPdfMB = DEFAULT_MAX_PDF_MB,
  compact = false,
  helperText,
}) {
  const fileRef = useRef(null);
  const cameraRef = useRef(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const computedAccept =
    accept ||
    (allowPdf
      ? 'image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf'
      : 'image/jpeg,image/png,.jpg,.jpeg,.png');

  const triggerFilePicker = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (loading) return;
    setError('');
    setSuccessMsg('');
    if (fileRef.current) {
      fileRef.current.value = '';
      fileRef.current.click();
    }
  };

  const triggerCameraPicker = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (loading) return;
    setError('');
    setSuccessMsg('');
    if (cameraRef.current) {
      cameraRef.current.value = '';
      cameraRef.current.click();
    }
  };

  const handleFileObject = async (file) => {
    if (!file) return;
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const result = await processUploadFile(file, {
        allowPdf,
        maxImageMB,
        maxPdfMB,
        maxDimension,
        module,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      // Clean up old server file if replacing
      if (value?.storage === 'server' && value?.id) {
        deleteServerUpload(value);
      }

      onChange(result.file);
      setSuccessMsg(
        result.file.storage === 'server'
          ? 'Uploaded to server successfully.'
          : 'Image ready (saved locally).'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    await handleFileObject(file);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) await handleFileObject(file);
  };

  const handleRemove = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (value?.storage === 'server' && value?.id) {
      deleteServerUpload(value);
    }
    setError('');
    setSuccessMsg('');
    onChange(null);
  };

  const defaultHelper = allowPdf
    ? `JPG, PNG, or PDF (up to ${maxImageMB} MB). Tap to choose or drag & drop.`
    : `JPG, JPEG, or PNG (up to ${maxImageMB} MB). Tap to choose or drag & drop.`;

  const previewSrc = getFileSrc(value);
  const hasFile = Boolean(value && previewSrc);
  const isImg = hasFile && isImageFile(value);
  const isPdf = hasFile && isPdfFile(value);

  const hiddenInputs = (
    <>
      <input
        ref={fileRef}
        type="file"
        accept={computedAccept}
        className="la-visually-hidden-input"
        tabIndex={-1}
        onChange={handleSelect}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/jpeg,image/png"
        capture={captureMode}
        className="la-visually-hidden-input"
        tabIndex={-1}
        onChange={handleSelect}
      />
    </>
  );

  if (variant === 'avatar') {
    return (
      <div
        className={`la-upload-avatar-box ${dragActive ? 'la-upload-drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
      >
        <div className="d-flex flex-column flex-sm-row align-items-center gap-3">
          <div className="position-relative flex-shrink-0">
            <Avatar
              name={avatarName}
              src={previewSrc}
              size={avatarSize}
              color={avatarColor}
            />
            <button
              type="button"
              className="la-avatar-cam-badge"
              onClick={triggerFilePicker}
              disabled={loading}
              title={hasFile ? 'Change photo' : 'Upload photo'}
              aria-label={hasFile ? 'Change photo' : 'Upload photo'}
            >
              <FiCamera size={14} />
            </button>
          </div>

          <div className="flex-grow-1 text-center text-sm-start">
            <div className="fw-semibold small mb-1">{label}</div>
            {value?.name && (
              <div className="la-text-muted mb-2 text-truncate mx-auto mx-sm-0" style={{ fontSize: '0.76rem', maxWidth: 260 }}>
                {value.name}
                {value.size ? ` (${formatFileSize(value.size)})` : ''}
              </div>
            )}
            <div className="d-flex flex-wrap justify-content-center justify-content-sm-start gap-2">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={triggerFilePicker}
                disabled={loading}
              >
                {hasFile ? <FiRefreshCw size={14} /> : <FiUpload size={14} />}
                <span>{loading ? 'Uploading...' : hasFile ? 'Change Photo' : 'Upload Image'}</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-light-surface d-sm-none"
                onClick={triggerCameraPicker}
                disabled={loading}
              >
                <FiCamera size={14} />
                <span>Camera</span>
              </button>
              {hasFile && (
                <button
                  type="button"
                  className="btn btn-sm btn-light-surface text-danger"
                  onClick={handleRemove}
                  disabled={loading}
                >
                  <FiTrash2 size={14} />
                  <span>Remove</span>
                </button>
              )}
            </div>
            <div className="la-text-muted mt-2" style={{ fontSize: '0.73rem' }}>
              {helperText || defaultHelper}
            </div>
          </div>
        </div>

        {hiddenInputs}

        {successMsg && (
          <div className="text-success small mt-2 d-flex align-items-center gap-1">
            <FiCheckCircle size={14} />
            <span>{successMsg}</span>
          </div>
        )}
        {error && <div className="text-danger small mt-2">{error}</div>}
      </div>
    );
  }

  // Card / Dropzone variant
  const FallbackIcon = PlaceholderIcon || (allowPdf ? FiFileText : FiImage);

  return (
    <div>
      {label && <label className="form-label d-block">{label}</label>}

      <div
        className={`la-upload-zone ${compact ? 'p-2' : 'p-3'} ${dragActive ? 'la-upload-drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
      >
        {hasFile ? (
          <div className="d-flex flex-column align-items-center gap-2">
            {isImg ? (
              <div className="la-upload-img-wrap">
                <img
                  src={previewSrc}
                  alt={value.name || 'Preview'}
                  className="la-upload-preview-img"
                />
              </div>
            ) : isPdf ? (
              <div className="la-upload-pdf-chip w-100">
                <div className="la-icon-badge la-icon-danger flex-shrink-0">
                  <FiFileText />
                </div>
                <div className="text-start min-w-0 flex-grow-1">
                  <div className="fw-semibold small text-truncate">{value.name || 'Document.pdf'}</div>
                  <div className="la-text-muted" style={{ fontSize: '0.75rem' }}>
                    PDF Document{value.size ? ` • ${formatFileSize(value.size)}` : ''}
                  </div>
                </div>
              </div>
            ) : (
              <div className="small fw-semibold">{value.name}</div>
            )}

            {isImg && (
              <div className="la-text-muted small text-truncate w-100 text-center">
                {value.name}
                {value.size ? ` • ${formatFileSize(value.size)}` : ''}
              </div>
            )}

            <div className="d-flex flex-wrap justify-content-center gap-2 mt-1">
              <button
                type="button"
                className="btn btn-sm btn-secondary-soft"
                onClick={triggerFilePicker}
                disabled={loading}
              >
                <FiRefreshCw size={14} />
                <span>{loading ? 'Uploading...' : 'Replace'}</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-light-surface"
                onClick={triggerCameraPicker}
                disabled={loading}
              >
                <FiCamera size={14} />
                <span>Camera</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-light-surface text-danger"
                onClick={handleRemove}
                disabled={loading}
              >
                <FiTrash2 size={14} />
                <span>Remove</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-1">
            <div
              className="la-icon-badge la-icon-primary mx-auto mb-2"
              style={{ width: compact ? 40 : 48, height: compact ? 40 : 48 }}
            >
              <FallbackIcon size={compact ? 18 : 22} />
            </div>
            <div className="small fw-semibold mb-1">
              {placeholderText || (allowPdf ? 'No file uploaded yet' : 'No image uploaded yet')}
            </div>
            <div className="la-text-muted mb-3" style={{ fontSize: '0.74rem' }}>
              {helperText || defaultHelper}
            </div>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={triggerFilePicker}
                disabled={loading}
              >
                <FiUpload size={14} />
                <span>{loading ? 'Uploading...' : allowPdf ? 'Upload File' : 'Upload Image'}</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-light-surface"
                onClick={triggerCameraPicker}
                disabled={loading}
              >
                <FiCamera size={14} />
                <span>Take Photo</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {hiddenInputs}

      {successMsg && (
        <div className="text-success small mt-2 d-flex align-items-center gap-1">
          <FiCheckCircle size={14} />
          <span>{successMsg}</span>
        </div>
      )}
      {error && <div className="text-danger small mt-2">{error}</div>}
    </div>
  );
}

export default FileUploadControl;
