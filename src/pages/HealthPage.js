import React, { useState } from 'react';
import {
  FiCalendar,
  FiCheck,
  FiClock,
  FiEdit2,
  FiFileText,
  FiHeart,
  FiInfo,
  FiPlus,
  FiTrash2,
} from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { addDaysISO, formatDate, formatRelativeDays, getTodayISO } from '../utils/dateUtils';
import { getFileSrc, isPdfFile } from '../utils/fileUtils';
import PageHeader from '../components/PageHeader';
import SummaryCard from '../components/SummaryCard';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import FileUploadControl from '../components/FileUploadControl';
import FilePreview from '../components/FilePreview';

const EMPTY_MED = {
  name: '',
  person: '',
  dosage: '1 tablet',
  timing: 'Morning',
  timeLabel: '08:00 AM',
  frequency: 'After breakfast',
  attachment: null,
};

const EMPTY_APPT = {
  doctorName: '',
  specialty: '',
  hospital: '',
  person: '',
  date: addDaysISO(3),
  time: '10:30 AM',
  purpose: '',
  status: 'Upcoming',
  attachment: null,
};

function HealthPage() {
  const {
    currentUser,
    medicines,
    appointments,
    family,
    prefs,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    toggleMedicineTaken,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    toggleAppointmentStatus,
  } = useApp();

  const [tab, setTab] = useState('medicines');
  const today = getTodayISO();

  // Medicine modal
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [editingMedId, setEditingMedId] = useState(null);
  const [medForm, setMedForm] = useState(EMPTY_MED);
  const [medError, setMedError] = useState('');

  // Appointment modal
  const [apptModalOpen, setApptModalOpen] = useState(false);
  const [editingApptId, setEditingApptId] = useState(null);
  const [apptForm, setApptForm] = useState(EMPTY_APPT);
  const [apptError, setApptError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'med'|'appt', item }
  const [previewItem, setPreviewItem] = useState(null); // { title, file }

  const takenCount = medicines.filter((m) => m.takenDate === today).length;
  const upcomingAppts = appointments.filter((a) => a.status !== 'Completed');

  const openAddMed = () => {
    setEditingMedId(null);
    setMedForm({ ...EMPTY_MED, person: family.members[0]?.name || currentUser?.fullName || 'Me' });
    setMedError('');
    setMedModalOpen(true);
  };

  const openEditMed = (med) => {
    setEditingMedId(med.id);
    setMedForm({
      name: med.name,
      person: med.person,
      dosage: med.dosage,
      timing: med.timing,
      timeLabel: med.timeLabel,
      frequency: med.frequency || '',
      attachment: med.attachment || null,
    });
    setMedError('');
    setMedModalOpen(true);
  };

  const handleSaveMed = (e) => {
    e.preventDefault();
    if (!medForm.name.trim() || !medForm.person.trim()) {
      setMedError('Please enter medicine name and family member.');
      return;
    }
    if (editingMedId) {
      updateMedicine(editingMedId, { ...medForm, name: medForm.name.trim() });
    } else {
      addMedicine({ ...medForm, name: medForm.name.trim() });
    }
    setMedModalOpen(false);
  };

  const openAddAppt = () => {
    setEditingApptId(null);
    setApptForm({ ...EMPTY_APPT, person: family.members[0]?.name || currentUser?.fullName || 'Me' });
    setApptError('');
    setApptModalOpen(true);
  };

  const openEditAppt = (appt) => {
    setEditingApptId(appt.id);
    setApptForm({
      doctorName: appt.doctorName,
      specialty: appt.specialty || '',
      hospital: appt.hospital || '',
      person: appt.person,
      date: appt.date,
      time: appt.time,
      purpose: appt.purpose || '',
      status: appt.status,
      attachment: appt.attachment || null,
    });
    setApptError('');
    setApptModalOpen(true);
  };

  const handleSaveAppt = (e) => {
    e.preventDefault();
    if (!apptForm.doctorName.trim() || !apptForm.date) {
      setApptError('Please enter doctor name and appointment date.');
      return;
    }
    if (editingApptId) {
      updateAppointment(editingApptId, { ...apptForm, doctorName: apptForm.doctorName.trim() });
    } else {
      addAppointment({ ...apptForm, doctorName: apptForm.doctorName.trim() });
    }
    setApptModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Health Reminders"
        subtitle="Keep track of medicine schedules and upcoming doctor appointments."
        action={
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-light-surface" onClick={openAddAppt}>
              <FiCalendar size={15} /> Add Appointment
            </button>
            <button type="button" className="btn btn-primary" onClick={openAddMed}>
              <FiPlus size={16} /> Add Medicine
            </button>
          </div>
        }
      />

      <div
        className="la-card p-3 mb-4 d-flex align-items-center gap-2 small la-text-muted"
        style={{ backgroundColor: 'var(--la-surface-muted)' }}
      >
        <FiInfo size={16} className="flex-shrink-0" style={{ color: 'var(--la-primary)' }} />
        <span>
          This module is only for personal reminders and organization. It does not provide medical advice or diagnosis.
        </span>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4">
          <SummaryCard
            icon={FiHeart}
            label="Medicine Reminders"
            value={medicines.length}
            subtext={`${takenCount} taken today`}
            variant="danger"
          />
        </div>
        <div className="col-6 col-md-4">
          <SummaryCard
            icon={FiCheck}
            label="Remaining Today"
            value={Math.max(medicines.length - takenCount, 0)}
            subtext="Medicines left"
            variant="warning"
          />
        </div>
        <div className="col-12 col-md-4">
          <SummaryCard
            icon={FiCalendar}
            label="Upcoming Appointments"
            value={upcomingAppts.length}
            subtext={`${appointments.length - upcomingAppts.length} completed`}
            variant="secondary"
          />
        </div>
      </div>

      <div className="la-pill-group mb-3">
        <button
          type="button"
          className={`la-pill-btn ${tab === 'medicines' ? 'active' : ''}`}
          onClick={() => setTab('medicines')}
        >
          Medicine Reminders ({medicines.length})
        </button>
        <button
          type="button"
          className={`la-pill-btn ${tab === 'appointments' ? 'active' : ''}`}
          onClick={() => setTab('appointments')}
        >
          Doctor Appointments ({appointments.length})
        </button>
      </div>

      {tab === 'medicines' &&
        (medicines.length === 0 ? (
          <EmptyState
            icon={FiHeart}
            title="No medicine reminders yet"
            message="Add daily medicine timings for yourself or family members."
            actionLabel="Add Medicine Reminder"
            onAction={openAddMed}
          />
        ) : (
          <div className="row g-3">
            {medicines.map((med) => {
              const isTaken = med.takenDate === today;
              return (
                <div className="col-12 col-md-6 col-xl-4" key={med.id}>
                  <div className="la-card p-3 p-md-4 h-100 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div>
                        <h6 className="fw-bold mb-1">{med.name}</h6>
                        <div className="small la-text-muted">{med.person}</div>
                      </div>
                      <StatusBadge variant={isTaken ? 'success' : 'warning'}>
                        {isTaken ? 'Taken' : 'Pending'}
                      </StatusBadge>
                    </div>

                    <div className="small mb-3 flex-grow-1 d-flex flex-column gap-1">
                      <div className="d-flex align-items-center gap-2 la-text-muted">
                        <FiClock size={14} />
                        <span>
                          {med.timing} • {med.timeLabel}
                        </span>
                      </div>
                      <div className="la-text-muted">
                        Dosage: <strong style={{ color: 'var(--la-text)' }}>{med.dosage}</strong>
                        {med.frequency ? ` • ${med.frequency}` : ''}
                      </div>
                      {med.attachment && getFileSrc(med.attachment) && (
                        <button
                          type="button"
                          className="la-attach-chip mt-2"
                          onClick={() => setPreviewItem({ title: `${med.name} — Prescription`, file: med.attachment })}
                        >
                          {isPdfFile(med.attachment) ? (
                            <div className="la-icon-badge la-icon-badge-sm la-icon-danger">
                              <FiFileText size={15} />
                            </div>
                          ) : (
                            <img src={getFileSrc(med.attachment)} alt={med.attachment.name} className="la-attach-thumb" />
                          )}
                          <div className="min-w-0 flex-grow-1">
                            <div className="fw-semibold small text-truncate">{med.attachment.name}</div>
                            <div className="la-text-muted" style={{ fontSize: '0.73rem' }}>
                              Tap to preview prescription
                            </div>
                          </div>
                        </button>
                      )}
                    </div>

                    <div className="d-flex gap-2 pt-2 border-top">
                      <button
                        type="button"
                        className={`btn btn-sm flex-grow-1 ${isTaken ? 'btn-light-surface' : 'btn-success'}`}
                        onClick={() => toggleMedicineTaken(med.id)}
                      >
                        <FiCheck size={14} /> {isTaken ? 'Undo Taken' : 'Mark Taken'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-light-surface"
                        onClick={() => openEditMed(med)}
                        aria-label={`Edit ${med.name}`}
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-light-surface text-danger"
                        onClick={() => setDeleteTarget({ kind: 'med', item: med })}
                        aria-label={`Delete ${med.name}`}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {tab === 'appointments' &&
        (appointments.length === 0 ? (
          <EmptyState
            icon={FiCalendar}
            title="No doctor appointments"
            message="Save upcoming checkups and clinic visits so nobody forgets."
            actionLabel="Add Appointment"
            onAction={openAddAppt}
          />
        ) : (
          <div className="row g-3">
            {[...appointments]
              .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
              .map((appt) => {
                const isDone = appt.status === 'Completed';
                return (
                  <div className="col-12 col-md-6" key={appt.id}>
                    <div className="la-card p-3 p-md-4 h-100 d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div>
                          <h6 className="fw-bold mb-1">{appt.doctorName}</h6>
                          <div className="small la-text-muted">
                            {appt.specialty || 'Appointment'}
                            {appt.hospital ? ` • ${appt.hospital}` : ''}
                          </div>
                        </div>
                        <StatusBadge variant={isDone ? 'success' : 'primary'}>
                          {appt.status}
                        </StatusBadge>
                      </div>

                      <div className="small mb-3 flex-grow-1 d-flex flex-column gap-1">
                        <div>
                          <span className="la-text-muted">For: </span>
                          <strong>{appt.person}</strong>
                        </div>
                        <div>
                          <span className="la-text-muted">Date &amp; Time: </span>
                          <strong>
                            {formatDate(appt.date, prefs.dateFormat)} at {appt.time}
                          </strong>
                          {!isDone && (
                            <span className="la-text-muted"> ({formatRelativeDays(appt.date)})</span>
                          )}
                        </div>
                        {appt.purpose && (
                          <div className="la-text-muted">Purpose: {appt.purpose}</div>
                        )}
                        {appt.attachment && getFileSrc(appt.attachment) && (
                          <button
                            type="button"
                            className="la-attach-chip mt-2"
                            onClick={() => setPreviewItem({ title: `${appt.doctorName} — Report / Prescription`, file: appt.attachment })}
                          >
                            {isPdfFile(appt.attachment) ? (
                              <div className="la-icon-badge la-icon-badge-sm la-icon-danger">
                                <FiFileText size={15} />
                              </div>
                            ) : (
                              <img src={getFileSrc(appt.attachment)} alt={appt.attachment.name} className="la-attach-thumb" />
                            )}
                            <div className="min-w-0 flex-grow-1">
                              <div className="fw-semibold small text-truncate">{appt.attachment.name}</div>
                              <div className="la-text-muted" style={{ fontSize: '0.73rem' }}>
                                Tap to preview document
                              </div>
                            </div>
                          </button>
                        )}
                      </div>

                      <div className="d-flex gap-2 pt-2 border-top">
                        <button
                          type="button"
                          className={`btn btn-sm flex-grow-1 ${isDone ? 'btn-light-surface' : 'btn-secondary-soft'}`}
                          onClick={() => toggleAppointmentStatus(appt.id)}
                        >
                          <FiCheck size={14} /> {isDone ? 'Mark Upcoming' : 'Mark Completed'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-light-surface"
                          onClick={() => openEditAppt(appt)}
                          aria-label={`Edit ${appt.doctorName}`}
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-light-surface text-danger"
                          onClick={() => setDeleteTarget({ kind: 'appt', item: appt })}
                          aria-label={`Delete ${appt.doctorName}`}
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        ))}

      {/* Medicine Modal */}
      <Modal
        isOpen={medModalOpen}
        onClose={() => setMedModalOpen(false)}
        title={editingMedId ? 'Edit Medicine Reminder' : 'Add Medicine Reminder'}
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setMedModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="med-form" className="btn btn-primary">
              Save
            </button>
          </>
        }
      >
        <form id="med-form" onSubmit={handleSaveMed}>
          {medError && <div className="alert alert-danger py-2 small">{medError}</div>}
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Medicine Name *</label>
              <input
                type="text"
                className="form-control"
                value={medForm.name}
                onChange={(e) => setMedForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Vitamin D3"
              />
            </div>
            <div className="col-6">
              <label className="form-label">For Family Member *</label>
              {family.members.length > 0 ? (
                <select
                  className="form-select"
                  value={medForm.person}
                  onChange={(e) => setMedForm((p) => ({ ...p, person: e.target.value }))}
                >
                  {family.members.map((m) => (
                    <option key={m.id} value={m.name}>{m.name}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  className="form-control"
                  value={medForm.person}
                  onChange={(e) => setMedForm((p) => ({ ...p, person: e.target.value }))}
                  placeholder="Your name"
                />
              )}
            </div>
            <div className="col-6">
              <label className="form-label">Dosage Note</label>
              <input
                type="text"
                className="form-control"
                value={medForm.dosage}
                onChange={(e) => setMedForm((p) => ({ ...p, dosage: e.target.value }))}
                placeholder="e.g., 1 tablet"
              />
            </div>
            <div className="col-6">
              <label className="form-label">Timing</label>
              <select
                className="form-select"
                value={medForm.timing}
                onChange={(e) => setMedForm((p) => ({ ...p, timing: e.target.value }))}
              >
                {['Morning', 'Afternoon', 'Evening', 'Night'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Reminder Time</label>
              <input
                type="text"
                className="form-control"
                value={medForm.timeLabel}
                onChange={(e) => setMedForm((p) => ({ ...p, timeLabel: e.target.value }))}
                placeholder="e.g., 08:30 AM"
              />
            </div>
            <div className="col-12">
              <label className="form-label">Schedule Note</label>
              <input
                type="text"
                className="form-control"
                value={medForm.frequency}
                onChange={(e) => setMedForm((p) => ({ ...p, frequency: e.target.value }))}
                placeholder="e.g., After breakfast"
              />
            </div>
            <div className="col-12">
              <FileUploadControl
                module="health"
                allowPdf
                label="Prescription / Related Document (JPG, PNG, or PDF)"
                placeholderText="Upload prescription photo or PDF"
                value={medForm.attachment}
                onChange={(attachment) => setMedForm((p) => ({ ...p, attachment }))}
                compact
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Appointment Modal */}
      <Modal
        isOpen={apptModalOpen}
        onClose={() => setApptModalOpen(false)}
        title={editingApptId ? 'Edit Doctor Appointment' : 'Add Doctor Appointment'}
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setApptModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="appt-form" className="btn btn-primary">
              Save
            </button>
          </>
        }
      >
        <form id="appt-form" onSubmit={handleSaveAppt}>
          {apptError && <div className="alert alert-danger py-2 small">{apptError}</div>}
          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <label className="form-label">Doctor Name *</label>
              <input
                type="text"
                className="form-control"
                value={apptForm.doctorName}
                onChange={(e) => setApptForm((p) => ({ ...p, doctorName: e.target.value }))}
                placeholder="e.g., Dr. Kavita Rao"
              />
            </div>
            <div className="col-12 col-sm-6">
              <label className="form-label">Specialty</label>
              <input
                type="text"
                className="form-control"
                value={apptForm.specialty}
                onChange={(e) => setApptForm((p) => ({ ...p, specialty: e.target.value }))}
                placeholder="e.g., General Physician"
              />
            </div>
            <div className="col-12 col-sm-6">
              <label className="form-label">Clinic / Hospital</label>
              <input
                type="text"
                className="form-control"
                value={apptForm.hospital}
                onChange={(e) => setApptForm((p) => ({ ...p, hospital: e.target.value }))}
                placeholder="Optional"
              />
            </div>
            <div className="col-12 col-sm-6">
              <label className="form-label">Family Member</label>
              {family.members.length > 0 ? (
                <select
                  className="form-select"
                  value={apptForm.person}
                  onChange={(e) => setApptForm((p) => ({ ...p, person: e.target.value }))}
                >
                  {family.members.map((m) => (
                    <option key={m.id} value={m.name}>{m.name}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  className="form-control"
                  value={apptForm.person}
                  onChange={(e) => setApptForm((p) => ({ ...p, person: e.target.value }))}
                  placeholder="Your name"
                />
              )}
            </div>
            <div className="col-6">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="form-control"
                value={apptForm.date}
                onChange={(e) => setApptForm((p) => ({ ...p, date: e.target.value }))}
              />
            </div>
            <div className="col-6">
              <label className="form-label">Time</label>
              <input
                type="text"
                className="form-control"
                value={apptForm.time}
                onChange={(e) => setApptForm((p) => ({ ...p, time: e.target.value }))}
                placeholder="e.g., 10:30 AM"
              />
            </div>
            <div className="col-12">
              <label className="form-label">Purpose / Note</label>
              <input
                type="text"
                className="form-control"
                value={apptForm.purpose}
                onChange={(e) => setApptForm((p) => ({ ...p, purpose: e.target.value }))}
                placeholder="e.g., Routine checkup"
              />
            </div>
            <div className="col-12">
              <FileUploadControl
                module="health"
                allowPdf
                label="Prescription / Report (JPG, PNG, or PDF)"
                placeholderText="Upload appointment slip, report, or prescription"
                value={apptForm.attachment}
                onChange={(attachment) => setApptForm((p) => ({ ...p, attachment }))}
                compact
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || 'Attachment Preview'}
        size="lg"
        footer={
          <button type="button" className="btn btn-light-surface" onClick={() => setPreviewItem(null)}>
            Close
          </button>
        }
      >
        <FilePreview
          file={previewItem?.file}
          title={previewItem?.title}
          dateFormat={prefs.dateFormat}
        />
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Reminder"
        message={
          deleteTarget?.kind === 'med'
            ? `Remove medicine reminder "${deleteTarget.item.name}"?`
            : `Delete appointment with "${deleteTarget?.item?.doctorName || ''}"?`
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget.kind === 'med') deleteMedicine(deleteTarget.item.id);
          else deleteAppointment(deleteTarget.item.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default HealthPage;
