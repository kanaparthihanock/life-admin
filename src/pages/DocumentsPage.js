import React, { useMemo, useState } from 'react';
import {
  FiAlertTriangle,
  FiEdit2,
  FiEye,
  FiFile,
  FiFileText,
  FiPlus,
  FiTrash2,
} from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { daysUntil, formatDate, formatRelativeDays } from '../utils/dateUtils';
import { isPdfFile, normalizeAttachment } from '../utils/fileUtils';
import PageHeader from '../components/PageHeader';
import SearchFilterBar from '../components/SearchFilterBar';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import FileUploadControl from '../components/FileUploadControl';
import FilePreview from '../components/FilePreview';

const CATEGORIES = ['Aadhaar Card', 'PAN Card', 'Driving Licence', 'Passport', 'Insurance', 'Other'];
const EMPTY_DOC = {
  title: '',
  category: 'Aadhaar Card',
  owner: '',
  docNumber: '',
  issueDate: '',
  expiryDate: '',
  notes: '',
  file: null,
};

function getExpiryStatus(expiryDate) {
  if (!expiryDate) return { label: 'No Expiry', variant: 'neutral', diff: null };
  const diff = daysUntil(expiryDate);
  if (diff < 0) return { label: 'Expired', variant: 'danger', diff };
  if (diff <= 30) return { label: 'Expiring Soon', variant: 'warning', diff };
  return { label: 'Valid', variant: 'success', diff };
}

function DocumentsPage() {
  const { documents, family, prefs, addDocument, updateDocument, deleteDocument } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_DOC);
  const [error, setError] = useState('');
  const [viewDoc, setViewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const expiringSoonCount = useMemo(
    () =>
      documents.filter((d) => {
        const diff = daysUntil(d.expiryDate);
        return diff !== null && diff <= 30;
      }).length,
    [documents]
  );

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents
      .filter((d) => (categoryFilter === 'All' ? true : d.category === categoryFilter))
      .filter((d) =>
        !q
          ? true
          : d.title.toLowerCase().includes(q) ||
            (d.owner || '').toLowerCase().includes(q) ||
            (d.docNumber || '').toLowerCase().includes(q) ||
            d.category.toLowerCase().includes(q)
      );
  }, [documents, search, categoryFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_DOC, owner: family.members[0]?.name || '' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditingId(doc.id);
    setForm({
      title: doc.title,
      category: doc.category,
      owner: doc.owner || '',
      docNumber: doc.docNumber || '',
      issueDate: doc.issueDate || '',
      expiryDate: doc.expiryDate || '',
      notes: doc.notes || '',
      file: normalizeAttachment(doc),
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please enter a document title.');
      return;
    }
    const payload = {
      title: form.title.trim(),
      category: form.category,
      owner: form.owner,
      docNumber: form.docNumber,
      issueDate: form.issueDate,
      expiryDate: form.expiryDate,
      notes: form.notes,
      file: form.file || null,
      fileName: form.file?.name || '',
      fileType: form.file?.type || '',
      fileData: form.file?.storage === 'local' ? form.file?.data || '' : '',
      fileUrl: form.file?.url || '',
      fileSize: form.file?.size || 0,
      fileUploadedAt: form.file?.uploadedAt || '',
    };
    if (editingId) {
      updateDocument(editingId, payload);
    } else {
      addDocument(payload);
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Document Management"
        subtitle="Keep important IDs, policies, and expiry reminders organized locally."
        action={
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <FiPlus size={16} /> Add Document
          </button>
        }
      />

      {expiringSoonCount > 0 && (
        <div
          className="la-card p-3 mb-3 d-flex align-items-center gap-3"
          style={{ borderLeft: '4px solid var(--la-warning)' }}
        >
          <div className="la-icon-badge la-icon-badge-sm la-icon-warning">
            <FiAlertTriangle />
          </div>
          <div className="small">
            <span className="fw-bold">{expiringSoonCount} document{expiringSoonCount > 1 ? 's' : ''}</span>{' '}
            {expiringSoonCount > 1 ? 'are' : 'is'} expiring within 30 days or already expired. Please review renewal dates.
          </div>
        </div>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search by document name, owner, or number..."
      >
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 165 }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by document category"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </SearchFilterBar>

      {filteredDocs.length === 0 ? (
        <EmptyState
          icon={FiFileText}
          title="No documents found"
          message="Add Aadhaar, PAN, passport, driving licence, or insurance details with local preview."
          actionLabel="Add Document"
          onAction={openAdd}
        />
      ) : (
        <div className="row g-3">
          {filteredDocs.map((doc) => {
            const status = getExpiryStatus(doc.expiryDate);
            const attachment = normalizeAttachment(doc);
            const isPdf = isPdfFile(attachment);
            return (
              <div className="col-12 col-md-6 col-xl-4" key={doc.id}>
                <div className="la-card la-card-hover p-3 p-md-4 h-100 d-flex flex-column">
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                    <div className="d-flex align-items-center gap-3 min-w-0">
                      {attachment && !isPdf ? (
                        <img src={attachment.data} alt={doc.title} className="la-attach-thumb" />
                      ) : (
                        <div className={`la-icon-badge ${isPdf ? 'la-icon-danger' : 'la-icon-secondary'}`}>
                          <FiFileText />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h6 className="fw-bold mb-1 text-truncate">{doc.title}</h6>
                        <div className="small la-text-muted">{doc.category}</div>
                      </div>
                    </div>
                  </div>

                  <div className="small mb-3 flex-grow-1 d-flex flex-column gap-1">
                    {doc.owner && (
                      <div className="d-flex justify-content-between">
                        <span className="la-text-muted">Owner</span>
                        <span className="fw-medium">{doc.owner}</span>
                      </div>
                    )}
                    {doc.docNumber && (
                      <div className="d-flex justify-content-between">
                        <span className="la-text-muted">Number</span>
                        <span className="fw-medium">{doc.docNumber}</span>
                      </div>
                    )}
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="la-text-muted">Expiry</span>
                      <span className="fw-medium">
                        {doc.expiryDate ? formatDate(doc.expiryDate, prefs.dateFormat) : 'No expiry'}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center mt-1">
                      <StatusBadge variant={status.variant}>{status.label}</StatusBadge>
                      {attachment && (
                        <span className={`la-badge ${isPdf ? 'la-badge-danger' : 'la-badge-info'}`}>
                          <FiFile size={12} /> {isPdf ? 'PDF' : 'Image'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="d-flex gap-2 pt-2 border-top">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary-soft flex-grow-1"
                      onClick={() => setViewDoc(doc)}
                    >
                      <FiEye size={14} /> View
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-surface"
                      onClick={() => openEdit(doc)}
                      aria-label={`Edit ${doc.title}`}
                    >
                      <FiEdit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-surface text-danger"
                      onClick={() => setDeleteTarget(doc)}
                      aria-label={`Delete ${doc.title}`}
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Document Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Document' : 'Add Document'}
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="doc-form" className="btn btn-primary">
              {editingId ? 'Save Changes' : 'Save Document'}
            </button>
          </>
        }
      >
        <form id="doc-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Document Title *</label>
              <input
                type="text"
                className="form-control"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Passport - Ananya"
              />
            </div>
            <div className="col-6">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Owner Name</label>
              <input
                type="text"
                className="form-control"
                value={form.owner}
                onChange={(e) => setForm((p) => ({ ...p, owner: e.target.value }))}
                placeholder="Family member"
              />
            </div>
            <div className="col-12">
              <label className="form-label">Document Number</label>
              <input
                type="text"
                className="form-control"
                value={form.docNumber}
                onChange={(e) => setForm((p) => ({ ...p, docNumber: e.target.value }))}
                placeholder="Optional (avoid storing full sensitive IDs)"
              />
            </div>
            <div className="col-6">
              <label className="form-label">Issue Date</label>
              <input
                type="date"
                className="form-control"
                value={form.issueDate}
                onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))}
              />
            </div>
            <div className="col-6">
              <label className="form-label">Expiry Date</label>
              <input
                type="date"
                className="form-control"
                value={form.expiryDate}
                onChange={(e) => setForm((p) => ({ ...p, expiryDate: e.target.value }))}
              />
            </div>
            <div className="col-12">
              <FileUploadControl
                module="documents"
                allowPdf
                label="Upload Document (JPG, PNG, or PDF)"
                placeholderText="Upload Aadhaar, PAN, Licence, Passport, or Insurance"
                value={form.file}
                onChange={(file) => setForm((p) => ({ ...p, file }))}
                maxDimension={1000}
              />
            </div>
            <div className="col-12">
              <label className="form-label">Notes</label>
              <textarea
                rows="2"
                className="form-control"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Where is the original copy kept?"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* View Document Details Modal */}
      <Modal
        isOpen={Boolean(viewDoc)}
        onClose={() => setViewDoc(null)}
        title={viewDoc?.title || 'Document Details'}
        size="lg"
        footer={
          <button type="button" className="btn btn-light-surface" onClick={() => setViewDoc(null)}>
            Close
          </button>
        }
      >
        {viewDoc && (
          <div>
            <div className="row g-3 mb-3 small">
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Category</div>
                <div className="fw-semibold">{viewDoc.category}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Owner</div>
                <div className="fw-semibold">{viewDoc.owner || '—'}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Document Number</div>
                <div className="fw-semibold">{viewDoc.docNumber || '—'}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Issue Date</div>
                <div className="fw-semibold">{formatDate(viewDoc.issueDate, prefs.dateFormat)}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Expiry Date</div>
                <div className="fw-semibold">
                  {viewDoc.expiryDate ? (
                    <>
                      {formatDate(viewDoc.expiryDate, prefs.dateFormat)}{' '}
                      <span className="la-text-muted">({formatRelativeDays(viewDoc.expiryDate)})</span>
                    </>
                  ) : (
                    'No Expiry'
                  )}
                </div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted mb-1">Status</div>
                <StatusBadge variant={getExpiryStatus(viewDoc.expiryDate).variant}>
                  {getExpiryStatus(viewDoc.expiryDate).label}
                </StatusBadge>
              </div>
            </div>

            {viewDoc.notes && (
              <div className="p-3 rounded-3 mb-3 small" style={{ backgroundColor: 'var(--la-surface-muted)' }}>
                <div className="fw-semibold mb-1">Notes</div>
                <div className="la-text-muted">{viewDoc.notes}</div>
              </div>
            )}

            <FilePreview
              file={normalizeAttachment(viewDoc)}
              title={viewDoc.title}
              emptyText="No file uploaded yet. Click Edit to attach a JPG, PNG, or PDF for local preview."
              dateFormat={prefs.dateFormat}
            />
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Document"
        message={`Delete "${deleteTarget?.title || ''}"? This cannot be undone.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteDocument(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default DocumentsPage;
