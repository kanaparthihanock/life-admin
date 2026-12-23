import React, { useMemo, useState } from 'react';
import { FiAlertTriangle, FiEdit2, FiEye, FiPlus, FiTrash2, FiTruck } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { addDaysISO, daysUntil, formatDate, formatRelativeDays } from '../utils/dateUtils';
import PageHeader from '../components/PageHeader';
import SearchFilterBar from '../components/SearchFilterBar';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import FileUploadControl from '../components/FileUploadControl';
import { getFileSrc } from '../utils/fileUtils';

const TYPES = ['Car', 'Bike', 'Scooter', 'EV', 'Other'];
const EMPTY_VEHICLE = {
  name: '',
  number: '',
  type: 'Car',
  insuranceExpiry: addDaysISO(60),
  pucExpiry: addDaysISO(45),
  lastServiceDate: '',
  nextServiceDate: addDaysISO(90),
  notes: '',
  photo: null,
};

function dateBadge(dateStr) {
  if (!dateStr) return { variant: 'neutral', text: 'Not set' };
  const diff = daysUntil(dateStr);
  if (diff < 0) return { variant: 'danger', text: 'Overdue' };
  if (diff <= 15) return { variant: 'warning', text: formatRelativeDays(dateStr) };
  if (diff <= 30) return { variant: 'info', text: formatRelativeDays(dateStr) };
  return { variant: 'success', text: 'Valid' };
}

function VehiclesPage() {
  const { vehicles, prefs, addVehicle, updateVehicle, deleteVehicle } = useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_VEHICLE);
  const [error, setError] = useState('');
  const [viewVehicle, setViewVehicle] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const upcomingAlerts = useMemo(() => {
    const alerts = [];
    vehicles.forEach((v) => {
      [
        { label: 'Insurance', date: v.insuranceExpiry },
        { label: 'PUC', date: v.pucExpiry },
        { label: 'Next Service', date: v.nextServiceDate },
      ].forEach(({ label, date }) => {
        const diff = daysUntil(date);
        if (diff !== null && diff <= 30) {
          alerts.push({ id: `${v.id}_${label}`, vehicle: v.name, label, date, diff });
        }
      });
    });
    return alerts.sort((a, b) => a.diff - b.diff);
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles
      .filter((v) => (typeFilter === 'All' ? true : v.type === typeFilter))
      .filter((v) =>
        !q
          ? true
          : v.name.toLowerCase().includes(q) || v.number.toLowerCase().includes(q)
      );
  }, [vehicles, search, typeFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_VEHICLE);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditingId(v.id);
    setForm({
      name: v.name,
      number: v.number,
      type: v.type,
      insuranceExpiry: v.insuranceExpiry || '',
      pucExpiry: v.pucExpiry || '',
      lastServiceDate: v.lastServiceDate || '',
      nextServiceDate: v.nextServiceDate || '',
      notes: v.notes || '',
      photo: v.photo || null,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.number.trim()) {
      setError('Please enter vehicle name and registration number.');
      return;
    }
    const payload = { ...form, name: form.name.trim(), number: form.number.trim().toUpperCase() };
    if (editingId) {
      updateVehicle(editingId, payload);
    } else {
      addVehicle(payload);
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Vehicle Management"
        subtitle="Track insurance, PUC certificates, and service schedules for your vehicles."
        action={
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <FiPlus size={16} /> Add Vehicle
          </button>
        }
      />

      {upcomingAlerts.length > 0 && (
        <div className="la-card p-3 mb-3" style={{ borderLeft: '4px solid var(--la-warning)' }}>
          <div className="d-flex align-items-center gap-2 fw-bold small mb-2">
            <FiAlertTriangle style={{ color: 'var(--la-warning-text)' }} />
            <span>Upcoming Vehicle Reminders</span>
          </div>
          <div className="d-flex flex-wrap gap-2">
            {upcomingAlerts.map((a) => (
              <StatusBadge key={a.id} variant={a.diff < 0 ? 'danger' : 'warning'}>
                {a.vehicle} • {a.label} ({formatRelativeDays(a.date)})
              </StatusBadge>
            ))}
          </div>
        </div>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search by vehicle name or number..."
      >
        <div className="la-pill-group">
          {['All', ...TYPES].map((t) => (
            <button
              key={t}
              type="button"
              className={`la-pill-btn ${typeFilter === t ? 'active' : ''}`}
              onClick={() => setTypeFilter(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </SearchFilterBar>

      {filteredVehicles.length === 0 ? (
        <EmptyState
          icon={FiTruck}
          title="No vehicles added"
          message="Add your car, bike, or scooter to stay ahead of insurance, PUC, and service renewals."
          actionLabel="Add Vehicle"
          onAction={openAdd}
        />
      ) : (
        <div className="row g-3">
          {filteredVehicles.map((v) => {
            const ins = dateBadge(v.insuranceExpiry);
            const puc = dateBadge(v.pucExpiry);
            const srv = dateBadge(v.nextServiceDate);
            return (
              <div className="col-12 col-lg-6" key={v.id}>
                <div className="la-card la-card-hover p-3 p-md-4 h-100 d-flex flex-column">
                  <div className="la-vehicle-cover">
                    {getFileSrc(v.photo) ? (
                      <img src={getFileSrc(v.photo)} alt={v.name} />
                    ) : (
                      <div className="text-center la-text-muted">
                        <FiTruck size={34} className="mb-1 opacity-50" />
                        <div style={{ fontSize: '0.76rem' }}>No vehicle photo</div>
                      </div>
                    )}
                  </div>

                  <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                    <div className="d-flex align-items-center gap-3 min-w-0">
                      <div className="la-icon-badge la-icon-info" style={{ width: 48, height: 48 }}>
                        <FiTruck size={22} />
                      </div>
                      <div className="min-w-0">
                        <h5 className="fw-bold mb-1 text-truncate">{v.name}</h5>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="small fw-semibold la-text-muted">{v.number}</span>
                          <StatusBadge variant="neutral">{v.type}</StatusBadge>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="row g-2 mb-3 small flex-grow-1">
                    <div className="col-6">
                      <div className="p-2 rounded-3 h-100" style={{ backgroundColor: 'var(--la-surface-muted)' }}>
                        <div className="la-text-muted mb-1">Insurance Expiry</div>
                        <div className="fw-semibold mb-1">{formatDate(v.insuranceExpiry, prefs.dateFormat)}</div>
                        <StatusBadge variant={ins.variant}>{ins.text}</StatusBadge>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="p-2 rounded-3 h-100" style={{ backgroundColor: 'var(--la-surface-muted)' }}>
                        <div className="la-text-muted mb-1">PUC Expiry</div>
                        <div className="fw-semibold mb-1">{formatDate(v.pucExpiry, prefs.dateFormat)}</div>
                        <StatusBadge variant={puc.variant}>{puc.text}</StatusBadge>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="p-2 rounded-3 h-100" style={{ backgroundColor: 'var(--la-surface-muted)' }}>
                        <div className="la-text-muted mb-1">Last Service</div>
                        <div className="fw-semibold">{formatDate(v.lastServiceDate, prefs.dateFormat)}</div>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="p-2 rounded-3 h-100" style={{ backgroundColor: 'var(--la-surface-muted)' }}>
                        <div className="la-text-muted mb-1">Next Service</div>
                        <div className="fw-semibold mb-1">{formatDate(v.nextServiceDate, prefs.dateFormat)}</div>
                        <StatusBadge variant={srv.variant}>{srv.text}</StatusBadge>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex gap-2 pt-2 border-top">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary-soft flex-grow-1"
                      onClick={() => setViewVehicle(v)}
                    >
                      <FiEye size={14} /> View Details
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-surface"
                      onClick={() => openEdit(v)}
                      aria-label={`Edit ${v.name}`}
                    >
                      <FiEdit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-surface text-danger"
                      onClick={() => setDeleteTarget(v)}
                      aria-label={`Delete ${v.name}`}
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Vehicle' : 'Add Vehicle'}
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="vehicle-form" className="btn btn-primary">
              {editingId ? 'Save Changes' : 'Add Vehicle'}
            </button>
          </>
        }
      >
        <form id="vehicle-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <label className="form-label">Vehicle Name *</label>
              <input
                type="text"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Honda City VX"
              />
            </div>
            <div className="col-12 col-sm-6">
              <label className="form-label">Vehicle Number *</label>
              <input
                type="text"
                className="form-control"
                value={form.number}
                onChange={(e) => setForm((p) => ({ ...p, number: e.target.value }))}
                placeholder="KA-05-MN-4821"
              />
            </div>
            <div className="col-12">
              <label className="form-label">Vehicle Type</label>
              <select
                className="form-select"
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Insurance Expiry Date</label>
              <input
                type="date"
                className="form-control"
                value={form.insuranceExpiry}
                onChange={(e) => setForm((p) => ({ ...p, insuranceExpiry: e.target.value }))}
              />
            </div>
            <div className="col-6">
              <label className="form-label">PUC Expiry Date</label>
              <input
                type="date"
                className="form-control"
                value={form.pucExpiry}
                onChange={(e) => setForm((p) => ({ ...p, pucExpiry: e.target.value }))}
              />
            </div>
            <div className="col-6">
              <label className="form-label">Last Service Date</label>
              <input
                type="date"
                className="form-control"
                value={form.lastServiceDate}
                onChange={(e) => setForm((p) => ({ ...p, lastServiceDate: e.target.value }))}
              />
            </div>
            <div className="col-6">
              <label className="form-label">Next Service Date</label>
              <input
                type="date"
                className="form-control"
                value={form.nextServiceDate}
                onChange={(e) => setForm((p) => ({ ...p, nextServiceDate: e.target.value }))}
              />
            </div>
            <div className="col-12">
              <FileUploadControl
                module="vehicles"
                allowPdf={false}
                placeholderIcon={FiTruck}
                label="Vehicle Photo"
                placeholderText="Add a photo of your vehicle"
                value={form.photo}
                onChange={(photo) => setForm((p) => ({ ...p, photo }))}
                maxDimension={900}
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
                placeholder="Service center or policy details"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={Boolean(viewVehicle)}
        onClose={() => setViewVehicle(null)}
        title={viewVehicle?.name || 'Vehicle Details'}
        footer={
          <button type="button" className="btn btn-light-surface" onClick={() => setViewVehicle(null)}>
            Close
          </button>
        }
      >
        {viewVehicle && (
          <div className="small">
            <div className="la-vehicle-cover la-vehicle-cover-lg">
              {getFileSrc(viewVehicle.photo) ? (
                <img src={getFileSrc(viewVehicle.photo)} alt={viewVehicle.name} />
              ) : (
                <div className="text-center la-text-muted">
                  <FiTruck size={42} className="mb-1 opacity-50" />
                  <div className="small">No photo uploaded</div>
                </div>
              )}
            </div>
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="la-icon-badge la-icon-info" style={{ width: 52, height: 52 }}>
                <FiTruck size={24} />
              </div>
              <div>
                <h5 className="fw-bold mb-1">{viewVehicle.name}</h5>
                <div className="d-flex gap-2 align-items-center">
                  <span className="fw-semibold">{viewVehicle.number}</span>
                  <StatusBadge variant="neutral">{viewVehicle.type}</StatusBadge>
                </div>
              </div>
            </div>
            <div className="row g-3 mb-3">
              <div className="col-6">
                <div className="la-text-muted">Insurance Expiry</div>
                <div className="fw-semibold">{formatDate(viewVehicle.insuranceExpiry, prefs.dateFormat)}</div>
                <div className="la-text-muted">{formatRelativeDays(viewVehicle.insuranceExpiry)}</div>
              </div>
              <div className="col-6">
                <div className="la-text-muted">PUC Expiry</div>
                <div className="fw-semibold">{formatDate(viewVehicle.pucExpiry, prefs.dateFormat)}</div>
                <div className="la-text-muted">{formatRelativeDays(viewVehicle.pucExpiry)}</div>
              </div>
              <div className="col-6">
                <div className="la-text-muted">Last Service</div>
                <div className="fw-semibold">{formatDate(viewVehicle.lastServiceDate, prefs.dateFormat)}</div>
              </div>
              <div className="col-6">
                <div className="la-text-muted">Next Service</div>
                <div className="fw-semibold">{formatDate(viewVehicle.nextServiceDate, prefs.dateFormat)}</div>
                <div className="la-text-muted">{formatRelativeDays(viewVehicle.nextServiceDate)}</div>
              </div>
            </div>
            {viewVehicle.notes && (
              <div className="p-3 rounded-3" style={{ backgroundColor: 'var(--la-surface-muted)' }}>
                <div className="fw-semibold mb-1">Notes</div>
                <div className="la-text-muted">{viewVehicle.notes}</div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Vehicle"
        message={`Remove "${deleteTarget?.name || ''}" (${deleteTarget?.number || ''})?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteVehicle(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default VehiclesPage;
