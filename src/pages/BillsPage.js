import React, { useMemo, useState } from 'react';
import {
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiEye,
  FiPaperclip,
  FiPlus,
  FiTrash2,
} from 'react-icons/fi';
import { MdReceiptLong } from 'react-icons/md';
import { useApp } from '../context/AppContext';
import { addDaysISO, daysUntil, formatCurrency, formatDate, formatRelativeDays } from '../utils/dateUtils';
import { isPdfFile } from '../utils/fileUtils';
import PageHeader from '../components/PageHeader';
import SearchFilterBar from '../components/SearchFilterBar';
import SummaryCard from '../components/SummaryCard';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import FileUploadControl from '../components/FileUploadControl';
import FilePreview from '../components/FilePreview';

const CATEGORIES = ['Electricity', 'Water', 'Internet', 'House Rent', 'Mobile', 'Other'];
const EMPTY_BILL = {
  name: '',
  category: 'Electricity',
  provider: '',
  amount: '',
  dueDate: addDaysISO(5),
  status: 'Pending',
  notes: '',
  receipt: null,
};

function BillsPage() {
  const { bills, prefs, addBill, updateBill, deleteBill, toggleBillStatus } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_BILL);
  const [error, setError] = useState('');
  const [viewBill, setViewBill] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const currency = prefs.currency;

  const totals = useMemo(() => {
    const pending = bills.filter((b) => b.status === 'Pending');
    const paid = bills.filter((b) => b.status === 'Paid');
    return {
      totalAmount: bills.reduce((s, b) => s + Number(b.amount || 0), 0),
      pendingAmount: pending.reduce((s, b) => s + Number(b.amount || 0), 0),
      paidAmount: paid.reduce((s, b) => s + Number(b.amount || 0), 0),
      pendingCount: pending.length,
      paidCount: paid.length,
    };
  }, [bills]);

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills
      .filter((b) => (statusFilter === 'All' ? true : b.status === statusFilter))
      .filter((b) => (categoryFilter === 'All' ? true : b.category === categoryFilter))
      .filter((b) =>
        !q
          ? true
          : b.name.toLowerCase().includes(q) ||
            (b.provider || '').toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'Pending' ? -1 : 1;
        return (a.dueDate || '').localeCompare(b.dueDate || '');
      });
  }, [bills, search, statusFilter, categoryFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_BILL);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (bill) => {
    setEditingId(bill.id);
    setForm({
      name: bill.name,
      category: bill.category,
      provider: bill.provider || '',
      amount: bill.amount,
      dueDate: bill.dueDate,
      status: bill.status,
      notes: bill.notes || '',
      receipt: bill.receipt || null,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.amount || Number(form.amount) <= 0 || !form.dueDate) {
      setError('Please enter bill name, valid amount, and due date.');
      return;
    }
    if (editingId) {
      updateBill(editingId, { ...form, name: form.name.trim() });
    } else {
      addBill({ ...form, name: form.name.trim() });
    }
    setModalOpen(false);
  };

  const renderDueBadge = (bill) => {
    if (bill.status === 'Paid') return <StatusBadge variant="success">Paid</StatusBadge>;
    const diff = daysUntil(bill.dueDate);
    if (diff !== null && diff < 0) return <StatusBadge variant="danger">Overdue</StatusBadge>;
    if (diff !== null && diff <= 3) return <StatusBadge variant="warning">Due Soon</StatusBadge>;
    return <StatusBadge variant="primary">Pending</StatusBadge>;
  };

  return (
    <div>
      <PageHeader
        title="Bill Management"
        subtitle="Track monthly household bills, due dates, and payment status."
        action={
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <FiPlus size={16} /> Add Bill
          </button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-4">
          <SummaryCard
            icon={MdReceiptLong}
            label="Total Bills"
            value={formatCurrency(totals.totalAmount, currency)}
            subtext={`${bills.length} bills tracked`}
            variant="primary"
          />
        </div>
        <div className="col-6 col-sm-4">
          <SummaryCard
            icon={FiClock}
            label="Pending"
            value={formatCurrency(totals.pendingAmount, currency)}
            subtext={`${totals.pendingCount} unpaid`}
            variant="warning"
          />
        </div>
        <div className="col-6 col-sm-4">
          <SummaryCard
            icon={FiCheckCircle}
            label="Paid"
            value={formatCurrency(totals.paidAmount, currency)}
            subtext={`${totals.paidCount} paid`}
            variant="success"
          />
        </div>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search bills by name or provider..."
      >
        <div className="la-pill-group">
          {['All', 'Pending', 'Paid'].map((st) => (
            <button
              key={st}
              type="button"
              className={`la-pill-btn ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 145 }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by bill category"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </SearchFilterBar>

      {filteredBills.length === 0 ? (
        <EmptyState
          icon={MdReceiptLong}
          title="No matching bills"
          message="Try changing your filters or add a new household bill."
          actionLabel="Add Bill"
          onAction={openAdd}
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="la-card d-none d-md-block overflow-hidden">
            <div className="table-responsive">
              <table className="table la-table mb-0 table-hover">
                <thead>
                  <tr>
                    <th>Bill Name</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBills.map((bill) => (
                    <tr key={bill.id}>
                      <td>
                        <div className="fw-semibold d-flex align-items-center gap-2">
                          <span>{bill.name}</span>
                          {bill.receipt && (bill.receipt.data || bill.receipt.url) && (
                            <button
                              type="button"
                              className={`la-badge border-0 ${isPdfFile(bill.receipt) ? 'la-badge-danger' : 'la-badge-info'}`}
                              onClick={() => setViewBill(bill)}
                              title="View uploaded receipt"
                            >
                              <FiPaperclip size={11} /> Receipt
                            </button>
                          )}
                        </div>
                        {bill.provider && (
                          <div className="small la-text-muted">{bill.provider}</div>
                        )}
                      </td>
                      <td>
                        <StatusBadge variant="neutral">{bill.category}</StatusBadge>
                      </td>
                      <td className="fw-bold">{formatCurrency(bill.amount, currency)}</td>
                      <td>
                        <div>{formatDate(bill.dueDate, prefs.dateFormat)}</div>
                        {bill.status === 'Pending' && (
                          <div className="small la-text-muted">{formatRelativeDays(bill.dueDate)}</div>
                        )}
                      </td>
                      <td>{renderDueBadge(bill)}</td>
                      <td>
                        <div className="d-flex justify-content-end gap-2">
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              bill.status === 'Paid' ? 'btn-light-surface' : 'btn-success'
                            }`}
                            onClick={() => toggleBillStatus(bill.id)}
                          >
                            <FiCheckCircle size={14} />
                            <span>{bill.status === 'Paid' ? 'Mark Pending' : 'Mark Paid'}</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary-soft"
                            onClick={() => setViewBill(bill)}
                            aria-label={`View ${bill.name}`}
                          >
                            <FiEye size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-light-surface"
                            onClick={() => openEdit(bill)}
                            aria-label={`Edit ${bill.name}`}
                          >
                            <FiEdit2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-light-surface text-danger"
                            onClick={() => setDeleteTarget(bill)}
                            aria-label={`Delete ${bill.name}`}
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="d-md-none d-flex flex-column gap-3">
            {filteredBills.map((bill) => (
              <div className="la-card p-3" key={bill.id}>
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="fw-bold text-truncate">{bill.name}</div>
                    <div className="small la-text-muted">
                      {bill.category}
                      {bill.provider ? ` • ${bill.provider}` : ''}
                    </div>
                  </div>
                  {renderDueBadge(bill)}
                </div>

                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <div className="fs-5 fw-bold">{formatCurrency(bill.amount, currency)}</div>
                    {bill.receipt && (bill.receipt.data || bill.receipt.url) && (
                      <span className={`la-badge ${isPdfFile(bill.receipt) ? 'la-badge-danger' : 'la-badge-info'}`}>
                        <FiPaperclip size={11} /> {isPdfFile(bill.receipt) ? 'PDF' : 'Photo'}
                      </span>
                    )}
                  </div>
                  <div className="text-end small">
                    <div>{formatDate(bill.dueDate, prefs.dateFormat)}</div>
                    {bill.status === 'Pending' && (
                      <div className="la-text-muted">{formatRelativeDays(bill.dueDate)}</div>
                    )}
                  </div>
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className={`btn btn-sm flex-grow-1 ${
                      bill.status === 'Paid' ? 'btn-light-surface' : 'btn-success'
                    }`}
                    onClick={() => toggleBillStatus(bill.id)}
                  >
                    <FiCheckCircle size={14} />
                    {bill.status === 'Paid' ? 'Mark Pending' : 'Mark as Paid'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary-soft"
                    onClick={() => setViewBill(bill)}
                    aria-label={`View ${bill.name}`}
                  >
                    <FiEye size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-light-surface"
                    onClick={() => openEdit(bill)}
                    aria-label={`Edit ${bill.name}`}
                  >
                    <FiEdit2 size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-light-surface text-danger"
                    onClick={() => setDeleteTarget(bill)}
                    aria-label={`Delete ${bill.name}`}
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Bill' : 'Add New Bill'}
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="bill-form" className="btn btn-primary">
              {editingId ? 'Save Changes' : 'Add Bill'}
            </button>
          </>
        }
      >
        <form id="bill-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Bill Name *</label>
              <input
                type="text"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Electricity Bill"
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
              <label className="form-label">Amount *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                className="form-control"
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                placeholder="0"
              />
            </div>
            <div className="col-12 col-sm-6">
              <label className="form-label">Provider / Landlord</label>
              <input
                type="text"
                className="form-control"
                value={form.provider}
                onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))}
                placeholder="Optional"
              />
            </div>
            <div className="col-6 col-sm-3">
              <label className="form-label">Due Date *</label>
              <input
                type="date"
                className="form-control"
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>
            <div className="col-6 col-sm-3">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div className="col-12">
              <FileUploadControl
                module="bills"
                allowPdf
                label="Upload Bill / Receipt (JPG, PNG, or PDF)"
                placeholderText="Attach a photo of your bill or payment receipt"
                value={form.receipt}
                onChange={(receipt) => setForm((p) => ({ ...p, receipt }))}
                compact
              />
            </div>
            <div className="col-12">
              <label className="form-label">Notes</label>
              <textarea
                rows="2"
                className="form-control"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Optional reminder note"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Bill Details & Receipt Preview Modal */}
      <Modal
        isOpen={Boolean(viewBill)}
        onClose={() => setViewBill(null)}
        title={viewBill?.name || 'Bill Details'}
        size="lg"
        footer={
          <button type="button" className="btn btn-light-surface" onClick={() => setViewBill(null)}>
            Close
          </button>
        }
      >
        {viewBill && (
          <div>
            <div className="row g-3 mb-3 small">
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Category</div>
                <div className="fw-semibold">{viewBill.category}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Provider</div>
                <div className="fw-semibold">{viewBill.provider || '—'}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Amount</div>
                <div className="fw-bold fs-6">{formatCurrency(viewBill.amount, currency)}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Due Date</div>
                <div className="fw-semibold">{formatDate(viewBill.dueDate, prefs.dateFormat)}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted mb-1">Status</div>
                {renderDueBadge(viewBill)}
              </div>
              {viewBill.paidDate && (
                <div className="col-6 col-sm-4">
                  <div className="la-text-muted">Paid Date</div>
                  <div className="fw-semibold">{formatDate(viewBill.paidDate, prefs.dateFormat)}</div>
                </div>
              )}
            </div>

            {viewBill.notes && (
              <div className="p-3 rounded-3 mb-3 small" style={{ backgroundColor: 'var(--la-surface-muted)' }}>
                <div className="fw-semibold mb-1">Notes</div>
                <div className="la-text-muted">{viewBill.notes}</div>
              </div>
            )}

            <div className="small fw-semibold mb-2">Uploaded Bill / Receipt</div>
            <FilePreview
              file={viewBill.receipt}
              title={viewBill.name}
              emptyText="No bill photo or PDF receipt uploaded yet. Click Edit to attach one."
              dateFormat={prefs.dateFormat}
            />
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Bill"
        message={`Are you sure you want to delete "${deleteTarget?.name || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteBill(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default BillsPage;
