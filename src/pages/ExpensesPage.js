import React, { useMemo, useState } from 'react';
import { FiCalendar, FiEdit2, FiEye, FiPaperclip, FiPieChart, FiPlus, FiTrash2, FiTrendingUp } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import {
  formatCurrency,
  formatDate,
  formatMonthLabel,
  getLastNMonthKeys,
  getMonthKey,
  getTodayISO,
} from '../utils/dateUtils';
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
import { CategoryBreakdownChart, MonthlyBarChart } from '../components/ExpenseCharts';

const CATEGORIES = ['Food', 'Shopping', 'Electricity', 'Transport', 'Medical', 'Education', 'Other'];
const EMPTY_EXPENSE = {
  title: '',
  category: 'Food',
  amount: '',
  date: getTodayISO(),
  notes: '',
  receipt: null,
};

function ExpensesPage() {
  const { expenses, prefs, addExpense, updateExpense, deleteExpense } = useApp();
  const currency = prefs.currency;
  const currentMonthKey = getMonthKey(getTodayISO());

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EXPENSE);
  const [error, setError] = useState('');
  const [viewExpense, setViewExpense] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const monthOptions = useMemo(() => {
    const set = new Set([currentMonthKey]);
    expenses.forEach((e) => {
      const k = getMonthKey(e.date);
      if (k) set.add(k);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses, currentMonthKey]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses
      .filter((e) => (categoryFilter === 'All' ? true : e.category === categoryFilter))
      .filter((e) => (monthFilter === 'All' ? true : getMonthKey(e.date) === monthFilter))
      .filter((e) =>
        !q
          ? true
          : e.title.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q) ||
            (e.notes || '').toLowerCase().includes(q)
      )
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [expenses, search, categoryFilter, monthFilter]);

  const totalAll = useMemo(
    () => expenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenses]
  );

  const totalThisMonth = useMemo(
    () =>
      expenses
        .filter((e) => getMonthKey(e.date) === currentMonthKey)
        .reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenses, currentMonthKey]
  );

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [filteredExpenses]
  );

  const categoryBreakdown = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);
  }, [filteredExpenses]);

  const monthlyData = useMemo(() => {
    const keys = getLastNMonthKeys(6);
    const map = {};
    expenses.forEach((e) => {
      const k = getMonthKey(e.date);
      if (k) map[k] = (map[k] || 0) + Number(e.amount || 0);
    });
    return keys.map((key) => ({
      key,
      label: formatMonthLabel(key).split(' ')[0],
      fullLabel: formatMonthLabel(key),
      total: map[key] || 0,
    }));
  }, [expenses]);

  const topCategory = categoryBreakdown[0];

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_EXPENSE);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (exp) => {
    setEditingId(exp.id);
    setForm({
      title: exp.title,
      category: exp.category,
      amount: exp.amount,
      date: exp.date,
      notes: exp.notes || '',
      receipt: exp.receipt || null,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.amount || Number(form.amount) <= 0 || !form.date) {
      setError('Please enter title, valid amount, and date.');
      return;
    }
    if (editingId) {
      updateExpense(editingId, { ...form, title: form.title.trim() });
    } else {
      addExpense({ ...form, title: form.title.trim() });
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Expense Management"
        subtitle="Track personal and family spending with clear monthly summaries."
        action={
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <FiPlus size={16} /> Add Expense
          </button>
        }
      />

      {/* Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-4">
          <SummaryCard
            icon={FiCalendar}
            label="This Month"
            value={formatCurrency(totalThisMonth, currency)}
            subtext={formatMonthLabel(currentMonthKey)}
            variant="primary"
          />
        </div>
        <div className="col-6 col-lg-4">
          <SummaryCard
            icon={FiPieChart}
            label="Total Recorded"
            value={formatCurrency(totalAll, currency)}
            subtext={`${expenses.length} entries`}
            variant="secondary"
          />
        </div>
        <div className="col-12 col-lg-4">
          <SummaryCard
            icon={FiTrendingUp}
            label="Top Category"
            value={topCategory ? topCategory.category : '—'}
            subtext={topCategory ? formatCurrency(topCategory.total, currency) : 'No expenses'}
            variant="success"
          />
        </div>
      </div>

      {/* Charts */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-6">
          <MonthlyBarChart data={monthlyData} currency={currency} />
        </div>
        <div className="col-12 col-lg-6">
          <CategoryBreakdownChart
            items={categoryBreakdown}
            total={filteredTotal}
            currency={currency}
          />
        </div>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search expenses by title or note..."
      >
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 145 }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 145 }}
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          aria-label="Filter by month"
        >
          <option value="All">All Months</option>
          {monthOptions.map((m) => (
            <option key={m} value={m}>{formatMonthLabel(m)}</option>
          ))}
        </select>
      </SearchFilterBar>

      {filteredExpenses.length === 0 ? (
        <EmptyState
          icon={FiPieChart}
          title="No expenses match"
          message="Try adjusting your filters or record a new expense."
          actionLabel="Add Expense"
          onAction={openAdd}
        />
      ) : (
        <>
          <div className="small la-text-muted mb-2 px-1">
            Showing {filteredExpenses.length} expense{filteredExpenses.length === 1 ? '' : 's'} totaling{' '}
            <strong style={{ color: 'var(--la-text)' }}>{formatCurrency(filteredTotal, currency)}</strong>
          </div>

          {/* Desktop Table */}
          <div className="la-card d-none d-md-block overflow-hidden">
            <div className="table-responsive">
              <table className="table la-table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Expense</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th className="text-end">Amount</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id}>
                      <td>
                        <div className="fw-semibold d-flex align-items-center gap-2">
                          <span>{exp.title}</span>
                          {exp.receipt && (exp.receipt.data || exp.receipt.url) && (
                            <button
                              type="button"
                              className={`la-badge border-0 ${isPdfFile(exp.receipt) ? 'la-badge-danger' : 'la-badge-info'}`}
                              onClick={() => setViewExpense(exp)}
                              title="View uploaded receipt"
                            >
                              <FiPaperclip size={11} /> Receipt
                            </button>
                          )}
                        </div>
                        {exp.notes && <div className="small la-text-muted">{exp.notes}</div>}
                      </td>
                      <td>
                        <StatusBadge variant="neutral">{exp.category}</StatusBadge>
                      </td>
                      <td>{formatDate(exp.date, prefs.dateFormat)}</td>
                      <td className="text-end fw-bold">{formatCurrency(exp.amount, currency)}</td>
                      <td>
                        <div className="d-flex justify-content-end gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary-soft"
                            onClick={() => setViewExpense(exp)}
                            aria-label={`View ${exp.title}`}
                          >
                            <FiEye size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-light-surface"
                            onClick={() => openEdit(exp)}
                            aria-label={`Edit ${exp.title}`}
                          >
                            <FiEdit2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-light-surface text-danger"
                            onClick={() => setDeleteTarget(exp)}
                            aria-label={`Delete ${exp.title}`}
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

          {/* Mobile Cards */}
          <div className="d-md-none d-flex flex-column gap-2">
            {filteredExpenses.map((exp) => (
              <div className="la-card p-3" key={exp.id}>
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="fw-bold text-truncate">{exp.title}</div>
                    <div className="small la-text-muted">
                      {exp.category} • {formatDate(exp.date, prefs.dateFormat)}
                    </div>
                  </div>
                  <div className="fw-bold fs-6 flex-shrink-0">
                    {formatCurrency(exp.amount, currency)}
                  </div>
                </div>
                <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                  <div className="d-flex align-items-center gap-2 min-w-0 me-2">
                    {exp.receipt && (exp.receipt.data || exp.receipt.url) && (
                      <span className={`la-badge flex-shrink-0 ${isPdfFile(exp.receipt) ? 'la-badge-danger' : 'la-badge-info'}`}>
                        <FiPaperclip size={11} /> {isPdfFile(exp.receipt) ? 'PDF' : 'Receipt'}
                      </span>
                    )}
                    <span className="small la-text-muted text-truncate">
                      {exp.notes || 'No notes'}
                    </span>
                  </div>
                  <div className="d-flex gap-2 flex-shrink-0">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary-soft"
                      onClick={() => setViewExpense(exp)}
                      aria-label={`View ${exp.title}`}
                    >
                      <FiEye size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-surface"
                      onClick={() => openEdit(exp)}
                      aria-label={`Edit ${exp.title}`}
                    >
                      <FiEdit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-surface text-danger"
                      onClick={() => setDeleteTarget(exp)}
                      aria-label={`Delete ${exp.title}`}
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Expense' : 'Add Expense'}
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="expense-form" className="btn btn-primary">
              {editingId ? 'Save Changes' : 'Add Expense'}
            </button>
          </>
        }
      >
        <form id="expense-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Expense Title *</label>
              <input
                type="text"
                className="form-control"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Weekly Groceries"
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
            <div className="col-12">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="form-control"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              />
            </div>
            <div className="col-12">
              <FileUploadControl
                module="expenses"
                allowPdf
                label="Upload Payment Receipt / Bill (JPG, PNG, or PDF)"
                placeholderText="Attach a receipt photo or PDF"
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
                placeholder="Optional details"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Expense Details & Receipt Preview Modal */}
      <Modal
        isOpen={Boolean(viewExpense)}
        onClose={() => setViewExpense(null)}
        title={viewExpense?.title || 'Expense Details'}
        size="lg"
        footer={
          <button type="button" className="btn btn-light-surface" onClick={() => setViewExpense(null)}>
            Close
          </button>
        }
      >
        {viewExpense && (
          <div>
            <div className="row g-3 mb-3 small">
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Category</div>
                <div className="fw-semibold">{viewExpense.category}</div>
              </div>
              <div className="col-6 col-sm-4">
                <div className="la-text-muted">Date</div>
                <div className="fw-semibold">{formatDate(viewExpense.date, prefs.dateFormat)}</div>
              </div>
              <div className="col-12 col-sm-4">
                <div className="la-text-muted">Amount</div>
                <div className="fw-bold fs-6">{formatCurrency(viewExpense.amount, currency)}</div>
              </div>
            </div>

            {viewExpense.notes && (
              <div className="p-3 rounded-3 mb-3 small" style={{ backgroundColor: 'var(--la-surface-muted)' }}>
                <div className="fw-semibold mb-1">Notes</div>
                <div className="la-text-muted">{viewExpense.notes}</div>
              </div>
            )}

            <div className="small fw-semibold mb-2">Uploaded Receipt / Bill</div>
            <FilePreview
              file={viewExpense.receipt}
              title={viewExpense.title}
              emptyText="No receipt uploaded yet. Click Edit to attach a payment receipt or bill photo."
              dateFormat={prefs.dateFormat}
            />
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Expense"
        message={`Delete "${deleteTarget?.title || ''}" (${formatCurrency(deleteTarget?.amount || 0, currency)})?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteExpense(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default ExpensesPage;
