import React, { useMemo, useState } from 'react';
import { FiCheck, FiEdit2, FiPlus, FiTrash2, FiUser } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { formatDate, formatRelativeDays, getTodayISO } from '../utils/dateUtils';
import PageHeader from '../components/PageHeader';
import SearchFilterBar from '../components/SearchFilterBar';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';

const STATUSES = ['Pending', 'In Progress', 'Completed'];
const EMPTY_TASK = {
  title: '',
  description: '',
  assignedTo: '',
  priority: 'Medium',
  dueDate: getTodayISO(),
  status: 'Pending',
};

function TasksPage() {
  const { currentUser, tasks, family, prefs, addTask, updateTask, deleteTask, setTaskStatus } = useApp();
  const defaultAssignee = family.members[0]?.name || currentUser?.fullName || 'Me';

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [assigneeFilter, setAssigneeFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => (priorityFilter === 'All' ? true : t.priority === priorityFilter))
      .filter((t) => (assigneeFilter === 'All' ? true : t.assignedTo === assigneeFilter))
      .filter((t) =>
        !q
          ? true
          : t.title.toLowerCase().includes(q) ||
            (t.description || '').toLowerCase().includes(q) ||
            (t.assignedTo || '').toLowerCase().includes(q)
      );
  }, [tasks, search, priorityFilter, assigneeFilter]);

  const grouped = useMemo(() => {
    const map = { Pending: [], 'In Progress': [], Completed: [] };
    filteredTasks.forEach((t) => {
      const bucket = map[t.status] ? t.status : 'Pending';
      map[bucket].push(t);
    });
    Object.keys(map).forEach((k) => {
      map[k].sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
    });
    return map;
  }, [filteredTasks]);

  const openAdd = (defaultStatus = 'Pending') => {
    setEditingId(null);
    setForm({
      ...EMPTY_TASK,
      assignedTo: defaultAssignee,
      status: defaultStatus,
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (task) => {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description || '',
      assignedTo: task.assignedTo || '',
      priority: task.priority,
      dueDate: task.dueDate,
      status: task.status,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.dueDate) {
      setError('Please enter task title and deadline.');
      return;
    }
    if (editingId) {
      updateTask(editingId, { ...form, title: form.title.trim() });
    } else {
      addTask({ ...form, title: form.title.trim() });
    }
    setModalOpen(false);
  };

  const columnVariant = {
    Pending: 'warning',
    'In Progress': 'primary',
    Completed: 'success',
  };

  return (
    <div>
      <PageHeader
        title="Task Management"
        subtitle="Create, assign, and track everyday tasks across your family."
        action={
          <button type="button" className="btn btn-primary" onClick={() => openAdd('Pending')}>
            <FiPlus size={16} /> Add Task
          </button>
        }
      />

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search tasks by title or assignee..."
      >
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 135 }}
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          aria-label="Filter by priority"
        >
          <option value="All">All Priorities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 150 }}
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          aria-label="Filter by family member"
        >
          <option value="All">All Members</option>
          {family.members.map((m) => (
            <option key={m.id} value={m.name}>{m.name}</option>
          ))}
        </select>
      </SearchFilterBar>

      {/* Three Clear Status Sections */}
      <div className="row g-3">
        {STATUSES.map((status) => (
          <div className="col-12 col-xl-4" key={status}>
            <div className="la-card p-3 h-100">
              <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                <div className="d-flex align-items-center gap-2">
                  <StatusBadge variant={columnVariant[status]}>{status}</StatusBadge>
                  <span className="small fw-semibold la-text-muted">({grouped[status].length})</span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-light-surface py-1 px-2"
                  onClick={() => openAdd(status)}
                  aria-label={`Add ${status} task`}
                >
                  <FiPlus size={14} />
                </button>
              </div>

              {grouped[status].length === 0 ? (
                <div className="text-center py-4 small la-text-muted">
                  No {status.toLowerCase()} tasks.
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {grouped[status].map((task) => {
                    const isDone = task.status === 'Completed';
                    return (
                      <div
                        key={task.id}
                        className="p-3 rounded-3 border"
                        style={{
                          backgroundColor: 'var(--la-surface-muted)',
                          borderColor: 'var(--la-border)',
                        }}
                      >
                        <div className="d-flex align-items-start gap-2 mb-2">
                          <button
                            type="button"
                            className={`la-check-btn mt-1 ${isDone ? 'checked' : ''}`}
                            onClick={() =>
                              setTaskStatus(task.id, isDone ? 'Pending' : 'Completed')
                            }
                            aria-label={isDone ? `Mark ${task.title} pending` : `Complete ${task.title}`}
                          >
                            <FiCheck size={14} />
                          </button>
                          <div className="flex-grow-1 min-w-0">
                            <div
                              className={`fw-semibold ${
                                isDone ? 'text-decoration-line-through la-text-muted' : ''
                              }`}
                            >
                              {task.title}
                            </div>
                            {task.description && (
                              <div className="small la-text-muted mt-1">{task.description}</div>
                            )}
                          </div>
                        </div>

                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 small mb-2">
                          <span className="d-inline-flex align-items-center gap-1 la-text-muted">
                            <FiUser size={13} /> {task.assignedTo}
                          </span>
                          <StatusBadge
                            variant={
                              task.priority === 'High'
                                ? 'danger'
                                : task.priority === 'Medium'
                                ? 'warning'
                                : 'neutral'
                            }
                          >
                            {task.priority}
                          </StatusBadge>
                        </div>

                        <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top">
                          <span className="small la-text-muted">
                            {formatDate(task.dueDate, prefs.dateFormat)}
                            {!isDone && ` • ${formatRelativeDays(task.dueDate)}`}
                          </span>
                          <div className="d-flex align-items-center gap-1">
                            <select
                              className="form-select form-select-sm py-1 px-2"
                              style={{ fontSize: '0.76rem', width: 'auto' }}
                              value={task.status}
                              onChange={(e) => setTaskStatus(task.id, e.target.value)}
                              aria-label={`Change status for ${task.title}`}
                            >
                              {STATUSES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="btn btn-sm btn-light-surface p-1 px-2"
                              onClick={() => openEdit(task)}
                              aria-label={`Edit ${task.title}`}
                            >
                              <FiEdit2 size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-light-surface text-danger p-1 px-2"
                              onClick={() => setDeleteTarget(task)}
                              aria-label={`Delete ${task.title}`}
                            >
                              <FiTrash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Task Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Task' : 'Create New Task'}
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="task-form" className="btn btn-primary">
              {editingId ? 'Save Changes' : 'Create Task'}
            </button>
          </>
        }
      >
        <form id="task-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Task Title *</label>
              <input
                type="text"
                className="form-control"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Pay electricity bill"
              />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea
                rows="2"
                className="form-control"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Optional extra details"
              />
            </div>
            <div className="col-6">
              <label className="form-label">Assign To</label>
              {family.members.length > 0 ? (
                <select
                  className="form-select"
                  value={form.assignedTo}
                  onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))}
                >
                  {family.members.map((m) => (
                    <option key={m.id} value={m.name}>{m.name}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  className="form-control"
                  value={form.assignedTo}
                  onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))}
                  placeholder="Your name"
                />
              )}
            </div>
            <div className="col-6">
              <label className="form-label">Priority</label>
              <select
                className="form-select"
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Deadline *</label>
              <input
                type="date"
                className="form-control"
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>
            <div className="col-6">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteTask(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default TasksPage;
