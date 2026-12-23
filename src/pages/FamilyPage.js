import React, { useState } from 'react';
import {
  FiActivity,
  FiEdit2,
  FiMail,
  FiPhone,
  FiPlus,
  FiTrash2,
  FiUserPlus,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/dateUtils';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import Avatar from '../components/Avatar';
import FileUploadControl from '../components/FileUploadControl';
import { getFileSrc } from '../utils/fileUtils';

const EMPTY_MEMBER = { name: '', relation: 'Spouse', age: '', phone: '', email: '', responsibilitiesText: '', photo: null };

function FamilyPage() {
  const {
    family,
    prefs,
    saveFamilyInfo,
    addFamilyMember,
    updateFamilyMember,
    deleteFamilyMember,
    assignResponsibility,
    removeResponsibility,
  } = useApp();

  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [familyForm, setFamilyForm] = useState({ name: '', description: '' });

  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [memberForm, setMemberForm] = useState(EMPTY_MEMBER);
  const [memberError, setMemberError] = useState('');

  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [newResp, setNewResp] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const selectedMember = family.members.find((m) => m.id === selectedMemberId) || null;

  const openFamilyModal = () => {
    setFamilyForm({ name: family.name || '', description: family.description || '' });
    setFamilyModalOpen(true);
  };

  const handleSaveFamily = (e) => {
    e.preventDefault();
    if (!familyForm.name.trim()) return;
    saveFamilyInfo(familyForm);
    setFamilyModalOpen(false);
  };

  const openAddMember = () => {
    setEditingMemberId(null);
    setMemberForm(EMPTY_MEMBER);
    setMemberError('');
    setMemberModalOpen(true);
  };

  const openEditMember = (member) => {
    setEditingMemberId(member.id);
    setMemberForm({
      name: member.name,
      relation: member.relation,
      age: member.age || '',
      phone: member.phone || '',
      email: member.email || '',
      responsibilitiesText: (member.responsibilities || []).join(', '),
      photo: member.photo || null,
    });
    setMemberError('');
    setMemberModalOpen(true);
  };

  const handleSaveMember = (e) => {
    e.preventDefault();
    if (!memberForm.name.trim() || !memberForm.relation.trim()) {
      setMemberError('Please enter member name and relation.');
      return;
    }
    const responsibilities = memberForm.responsibilitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingMemberId) {
      updateFamilyMember(editingMemberId, {
        name: memberForm.name.trim(),
        relation: memberForm.relation.trim(),
        age: memberForm.age ? Number(memberForm.age) : '',
        phone: memberForm.phone.trim(),
        email: memberForm.email.trim(),
        responsibilities,
        photo: memberForm.photo || null,
      });
    } else {
      addFamilyMember({
        ...memberForm,
        responsibilities,
      });
    }
    setMemberModalOpen(false);
  };

  const handleAddResponsibility = (e) => {
    e.preventDefault();
    if (!newResp.trim() || !selectedMember) return;
    assignResponsibility(selectedMember.id, newResp);
    setNewResp('');
  };

  return (
    <div>
      <PageHeader
        title="Family Management"
        subtitle="Manage your household, members, and shared responsibilities."
        action={
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-light-surface" onClick={openFamilyModal}>
              <FiEdit2 size={15} /> {family.name ? 'Edit Family' : 'Create Family'}
            </button>
            <button type="button" className="btn btn-primary" onClick={openAddMember}>
              <FiUserPlus size={16} /> Add Member
            </button>
          </div>
        }
      />

      {/* Family Info Banner */}
      <div className="la-card p-3 p-md-4 mb-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="la-icon-badge la-icon-primary" style={{ width: 52, height: 52 }}>
              <FiUsers size={24} />
            </div>
            <div>
              <h4 className="fw-bold mb-1">{family.name || 'My Family'}</h4>
              <p className="la-text-muted small mb-0">
                {family.description || 'Create your family profile to organize shared duties.'}
              </p>
            </div>
          </div>
          <div className="d-flex gap-2 flex-shrink-0">
            <StatusBadge variant="primary">{family.members.length} Members</StatusBadge>
            <StatusBadge variant="success">{family.activities.length} Recent Updates</StatusBadge>
          </div>
        </div>
      </div>

      <div className="row g-3">
        {/* Family Members Grid */}
        <div className="col-12 col-lg-8">
          <h6 className="fw-bold mb-3">Family Members</h6>
          {family.members.length === 0 ? (
            <EmptyState
              icon={FiUsers}
              title="No family members yet"
              message="Add family members to assign tasks and track shared responsibilities."
              actionLabel="Add First Member"
              onAction={openAddMember}
            />
          ) : (
            <div className="row g-3">
              {family.members.map((member) => (
                <div className="col-12 col-md-6" key={member.id}>
                  <div className="la-card la-card-hover p-3 p-md-4 h-100 d-flex flex-column">
                    <div className="d-flex align-items-start gap-3 mb-3">
                      <Avatar
                        name={member.name}
                        src={getFileSrc(member.photo)}
                        size={48}
                        color={member.avatarColor || 'var(--la-primary)'}
                      />
                      <div className="flex-grow-1 min-w-0">
                        <h6 className="fw-bold mb-1 text-truncate">{member.name}</h6>
                        <div className="d-flex flex-wrap gap-1 align-items-center">
                          <StatusBadge variant="secondary">{member.relation}</StatusBadge>
                          {member.age && (
                            <span className="small la-text-muted">{member.age} yrs</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mb-3 flex-grow-1">
                      <div className="small fw-semibold la-text-muted mb-2">Responsibilities</div>
                      {(member.responsibilities || []).length === 0 ? (
                        <div className="small la-text-muted">None assigned yet</div>
                      ) : (
                        <div className="d-flex flex-wrap gap-1">
                          {member.responsibilities.slice(0, 3).map((resp, idx) => (
                            <span key={`${member.id}_${idx}`} className="la-badge la-badge-neutral">
                              {resp}
                            </span>
                          ))}
                          {member.responsibilities.length > 3 && (
                            <span className="la-badge la-badge-primary">
                              +{member.responsibilities.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="d-flex align-items-center gap-2 pt-2 border-top">
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary-soft flex-grow-1"
                        onClick={() => setSelectedMemberId(member.id)}
                      >
                        View &amp; Assign
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-light-surface"
                        onClick={() => openEditMember(member)}
                        aria-label={`Edit ${member.name}`}
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-light-surface text-danger"
                        onClick={() => setDeleteTarget(member)}
                        aria-label={`Remove ${member.name}`}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Shared Activities */}
        <div className="col-12 col-lg-4">
          <h6 className="fw-bold mb-3">Shared Family Activity</h6>
          <div className="la-card p-3 p-md-4">
            {family.activities.length === 0 ? (
              <div className="text-center py-4 small la-text-muted">No recent activities.</div>
            ) : (
              <div>
                {family.activities.slice(0, 8).map((act) => (
                  <div className="la-item-row align-items-start" key={act.id}>
                    <div className="la-icon-badge la-icon-badge-sm la-icon-info mt-1">
                      <FiActivity size={15} />
                    </div>
                    <div className="min-w-0">
                      <div className="small">
                        <span className="fw-semibold">{act.member}</span>{' '}
                        <span className="la-text-muted">{act.action}</span>
                      </div>
                      <div className="la-text-muted" style={{ fontSize: '0.75rem' }}>
                        {formatDate(act.date, prefs.dateFormat)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create / Edit Family Modal */}
      <Modal
        isOpen={familyModalOpen}
        onClose={() => setFamilyModalOpen(false)}
        title={family.name ? 'Edit Family Details' : 'Create a Family'}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setFamilyModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="family-info-form" className="btn btn-primary">
              Save
            </button>
          </>
        }
      >
        <form id="family-info-form" onSubmit={handleSaveFamily}>
          <div className="mb-3">
            <label className="form-label">Family Name *</label>
            <input
              type="text"
              className="form-control"
              value={familyForm.name}
              onChange={(e) => setFamilyForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g., Sharma Family"
              required
            />
          </div>
          <div className="mb-0">
            <label className="form-label">Description</label>
            <textarea
              rows="3"
              className="form-control"
              value={familyForm.description}
              onChange={(e) => setFamilyForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Short note about your household"
            />
          </div>
        </form>
      </Modal>

      {/* Add / Edit Member Modal */}
      <Modal
        isOpen={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title={editingMemberId ? 'Edit Family Member' : 'Add Family Member'}
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setMemberModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="member-form" className="btn btn-primary">
              {editingMemberId ? 'Update Member' : 'Add Member'}
            </button>
          </>
        }
      >
        <form id="member-form" onSubmit={handleSaveMember}>
          {memberError && <div className="alert alert-danger py-2 small">{memberError}</div>}
          <div className="row g-3">
            <div className="col-12">
              <FileUploadControl
                variant="avatar"
                module="family"
                allowPdf={false}
                captureMode="user"
                avatarName={memberForm.name || 'Member'}
                avatarColor="var(--la-secondary)"
                avatarSize={66}
                label="Member Photo"
                value={memberForm.photo}
                onChange={(photo) => setMemberForm((p) => ({ ...p, photo }))}
                maxDimension={400}
              />
            </div>
            <div className="col-12 col-sm-7">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-control"
                value={memberForm.name}
                onChange={(e) => setMemberForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Priya Sharma"
              />
            </div>
            <div className="col-12 col-sm-5">
              <label className="form-label">Relation *</label>
              <select
                className="form-select"
                value={memberForm.relation}
                onChange={(e) => setMemberForm((p) => ({ ...p, relation: e.target.value }))}
              >
                {['Self', 'Spouse', 'Father', 'Mother', 'Son', 'Daughter', 'Brother', 'Sister', 'Grandparent', 'Other'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-sm-4">
              <label className="form-label">Age</label>
              <input
                type="number"
                min="0"
                max="120"
                className="form-control"
                value={memberForm.age}
                onChange={(e) => setMemberForm((p) => ({ ...p, age: e.target.value }))}
                placeholder="Optional"
              />
            </div>
            <div className="col-6 col-sm-8">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                value={memberForm.phone}
                onChange={(e) => setMemberForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Optional"
              />
            </div>
            <div className="col-12">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-control"
                value={memberForm.email}
                onChange={(e) => setMemberForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="Optional"
              />
            </div>
            <div className="col-12">
              <label className="form-label">Responsibilities (comma separated)</label>
              <input
                type="text"
                className="form-control"
                value={memberForm.responsibilitiesText}
                onChange={(e) =>
                  setMemberForm((p) => ({ ...p, responsibilitiesText: e.target.value }))
                }
                placeholder="e.g., Monthly bills, Grocery shopping"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Member Details & Assign Responsibility Modal */}
      <Modal
        isOpen={Boolean(selectedMember)}
        onClose={() => {
          setSelectedMemberId(null);
          setNewResp('');
        }}
        title="Member Details"
        footer={
          <button
            type="button"
            className="btn btn-light-surface"
            onClick={() => setSelectedMemberId(null)}
          >
            Close
          </button>
        }
      >
        {selectedMember && (
          <div>
            <div className="d-flex align-items-center gap-3 mb-4">
              <Avatar
                name={selectedMember.name}
                src={getFileSrc(selectedMember.photo)}
                size={62}
                color={selectedMember.avatarColor || 'var(--la-primary)'}
              />
              <div>
                <h5 className="fw-bold mb-1">{selectedMember.name}</h5>
                <div className="d-flex align-items-center gap-2">
                  <StatusBadge variant="secondary">{selectedMember.relation}</StatusBadge>
                  {selectedMember.age && (
                    <span className="small la-text-muted">{selectedMember.age} years old</span>
                  )}
                </div>
              </div>
            </div>

            <div className="d-flex flex-column gap-2 mb-4 small">
              {selectedMember.phone && (
                <div className="d-flex align-items-center gap-2 la-text-muted">
                  <FiPhone /> <span>{selectedMember.phone}</span>
                </div>
              )}
              {selectedMember.email && (
                <div className="d-flex align-items-center gap-2 la-text-muted">
                  <FiMail /> <span>{selectedMember.email}</span>
                </div>
              )}
            </div>

            <div className="mb-3">
              <div className="fw-semibold small mb-2">Assigned Responsibilities</div>
              {(selectedMember.responsibilities || []).length === 0 ? (
                <div className="small la-text-muted mb-2">No responsibilities assigned yet.</div>
              ) : (
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {selectedMember.responsibilities.map((resp, idx) => (
                    <span
                      key={`${selectedMember.id}_d_${idx}`}
                      className="la-badge la-badge-primary py-2 px-3"
                    >
                      {resp}
                      <button
                        type="button"
                        className="border-0 bg-transparent p-0 ms-1"
                        style={{ color: 'inherit', lineHeight: 1 }}
                        onClick={() => removeResponsibility(selectedMember.id, idx)}
                        aria-label={`Remove ${resp}`}
                      >
                        <FiX size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddResponsibility} className="d-flex gap-2">
                <input
                  type="text"
                  className="form-control"
                  value={newResp}
                  onChange={(e) => setNewResp(e.target.value)}
                  placeholder="Assign new responsibility..."
                />
                <button type="submit" className="btn btn-primary flex-shrink-0">
                  <FiPlus size={16} /> Assign
                </button>
              </form>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Remove Family Member"
        message={`Remove ${deleteTarget?.name || ''} from your family list?`}
        confirmText="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteFamilyMember(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default FamilyPage;
