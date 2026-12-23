import React from 'react';
import { FiDownload, FiExternalLink, FiFileText, FiImage } from 'react-icons/fi';
import { formatDate } from '../utils/dateUtils';
import { formatFileSize, getFileSrc, isImageFile, isPdfFile } from '../utils/fileUtils';

function FilePreview({
  file,
  title = 'Uploaded File',
  emptyText = 'No file attached yet.',
  dateFormat = 'DD MMM YYYY',
}) {
  const src = getFileSrc(file);
  if (!file || !src) {
    return (
      <div className="la-doc-preview py-4">
        <div className="la-icon-badge la-icon-primary mx-auto mb-2" style={{ width: 46, height: 46 }}>
          <FiImage size={20} />
        </div>
        <div className="small la-text-muted">{emptyText}</div>
      </div>
    );
  }

  const isImg = isImageFile(file);
  const isPdf = isPdfFile(file);

  return (
    <div className="la-doc-preview">
      {isImg && (
        <div className="mb-2">
          <img src={src} alt={file.name || title} />
        </div>
      )}

      {isPdf && (
        <div className="mb-3">
          <div className="la-pdf-frame-wrap d-none d-sm-block mb-2">
            <object
              data={src}
              type="application/pdf"
              width="100%"
              height="340"
              aria-label={file.name || title}
            >
              <div className="py-4 small la-text-muted">
                Inline PDF preview is unavailable on this browser. Use the button below to open or download it.
              </div>
            </object>
          </div>
          <div className="d-sm-none py-3">
            <div className="la-icon-badge la-icon-danger mx-auto mb-2" style={{ width: 52, height: 52 }}>
              <FiFileText size={24} />
            </div>
            <div className="fw-semibold small">{file.name || 'Document.pdf'}</div>
          </div>
        </div>
      )}

      <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 pt-2 border-top small">
        <div className="text-center text-sm-start min-w-0">
          <div className="fw-semibold text-truncate" style={{ maxWidth: 280 }}>
            {file.name || title}
          </div>
          <div className="la-text-muted" style={{ fontSize: '0.75rem' }}>
            {isPdf ? 'PDF' : 'Image'}
            {file.size ? ` • ${formatFileSize(file.size)}` : ''}
            {file.uploadedAt ? ` • Uploaded ${formatDate(file.uploadedAt, dateFormat)}` : ''}
          </div>
        </div>
        <div className="d-flex gap-2 flex-shrink-0">
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-secondary-soft"
          >
            <FiExternalLink size={14} /> Open
          </a>
          <a
            href={src}
            download={file.name || 'lifeadmin-file'}
            className="btn btn-sm btn-primary"
          >
            <FiDownload size={14} /> Download
          </a>
        </div>
      </div>
    </div>
  );
}

export default FilePreview;
