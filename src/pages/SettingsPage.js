import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiBell,
  FiLock,
  FiLogOut,
  FiMoon,
  FiRefreshCw,
  FiSliders,
  FiSun,
  FiUser,
} from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import ConfirmModal from '../components/ConfirmModal';
import FileUploadControl from '../components/FileUploadControl';

function SettingsPage() {
  const {
    currentUser,
    isDemoUser,
    prefs,
    updateProfile,
    changePassword,
    updatePrefs,
    resetDemoData,
    logout,
  } = useApp();
  const navigate = useNavigate();

  // Edit profile form
  const [profileForm, setProfileForm] = useState({
    fullName: currentUser?.fullName || '',
    email: currentUser?.email || '',
    mobile: currentUser?.mobile || '',
    accountType: currentUser?.accountType || 'Individual',
    profilePhoto: currentUser?.profilePhoto || null,
  });
  const [profileError, setProfileError] = useState('');

  const handlePhotoChange = async (photoFile) => {
    setProfileForm((p) => ({ ...p, profilePhoto: photoFile }));
    await updateProfile({ profilePhoto: photoFile });
  };

  // Change password form
  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passError, setPassError] = useState('');

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    if (!profileForm.fullName.trim() || !profileForm.email.trim()) {
      setProfileError('Name and email are required.');
      return;
    }
    const res = await updateProfile(profileForm);
    if (!res.ok) setProfileError(res.error);
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPassError('');
    if (!passForm.currentPassword || !passForm.newPassword) {
      setPassError('Please fill in all password fields.');
      return;
    }
    if (passForm.newPassword.length < 6) {
      setPassError('New password must be at least 6 characters.');
      return;
    }
    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassError('New passwords do not match.');
      return;
    }
    const res = await changePassword(passForm.currentPassword, passForm.newPassword);
    if (!res.ok) {
      setPassError(res.error);
      return;
    }
    setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const toggleNotif = (key) => {
    updatePrefs({
      notifications: {
        ...prefs.notifications,
        [key]: !prefs.notifications[key],
      },
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Manage your profile, password, alerts, theme, and account preferences."
      />

      <div className="row g-3">
        {/* Edit Profile */}
        <div className="col-12 col-lg-7">
          <div className="la-card p-3 p-md-4 mb-3">
            <div className="mb-4">
              <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                <FiUser size={18} /> Edit Profile
              </h5>
              <FileUploadControl
                variant="avatar"
                module="profile"
                allowPdf={false}
                captureMode="user"
                avatarName={profileForm.fullName || currentUser?.fullName}
                avatarColor="var(--la-primary)"
                avatarSize={74}
                label="Profile Picture"
                value={profileForm.profilePhoto}
                onChange={handlePhotoChange}
                maxDimension={400}
                helperText="JPG, JPEG, or PNG. Updates instantly on your dashboard and navigation bar."
              />
            </div>

            {profileError && <div className="alert alert-danger py-2 small">{profileError}</div>}

            <form onSubmit={handleProfileSave}>
              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label">Mobile Number</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={profileForm.mobile}
                    onChange={(e) => setProfileForm((p) => ({ ...p, mobile: e.target.value }))}
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label">Account Type</label>
                  <select
                    className="form-select"
                    value={profileForm.accountType}
                    onChange={(e) => setProfileForm((p) => ({ ...p, accountType: e.target.value }))}
                  >
                    <option value="Individual">Individual</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
              </div>
              <div className="mt-3">
                <button type="submit" className="btn btn-primary">
                  Save Profile
                </button>
              </div>
            </form>
          </div>

          {/* Change Password */}
          <div className="la-card p-3 p-md-4">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <FiLock size={18} /> Change Password
            </h5>
            {passError && <div className="alert alert-danger py-2 small">{passError}</div>}
            <form onSubmit={handlePasswordSave}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Current Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={passForm.currentPassword}
                    onChange={(e) => setPassForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={passForm.newPassword}
                    onChange={(e) => setPassForm((p) => ({ ...p, newPassword: e.target.value }))}
                    placeholder="Min 6 characters"
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={passForm.confirmPassword}
                    onChange={(e) => setPassForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  />
                </div>
              </div>
              <div className="mt-3">
                <button type="submit" className="btn btn-secondary-soft">
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Theme, Notification Preferences, Account Preferences & Logout */}
        <div className="col-12 col-lg-5">
          {/* Theme Selection */}
          <div className="la-card p-3 p-md-4 mb-3">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
              {prefs.theme === 'dark' ? <FiMoon size={18} /> : <FiSun size={18} />} Theme Selection
            </h5>
            <div className="la-account-type-grid mb-3">
              <button
                type="button"
                className={`la-account-type-option ${prefs.theme === 'light' ? 'selected' : ''}`}
                onClick={() => updatePrefs({ theme: 'light' })}
              >
                <FiSun size={18} />
                <span className="fw-semibold small">Light</span>
              </button>
              <button
                type="button"
                className={`la-account-type-option ${prefs.theme === 'dark' ? 'selected' : ''}`}
                onClick={() => updatePrefs({ theme: 'dark' })}
              >
                <FiMoon size={18} />
                <span className="fw-semibold small">Dark</span>
              </button>
            </div>
            <div>
              <label className="form-label">Text Size</label>
              <div className="la-pill-group">
                <button
                  type="button"
                  className={`la-pill-btn ${prefs.fontSize === 'normal' ? 'active' : ''}`}
                  onClick={() => updatePrefs({ fontSize: 'normal' })}
                >
                  Standard
                </button>
                <button
                  type="button"
                  className={`la-pill-btn ${prefs.fontSize === 'large' ? 'active' : ''}`}
                  onClick={() => updatePrefs({ fontSize: 'large' })}
                >
                  Larger &amp; Easier to Read
                </button>
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="la-card p-3 p-md-4 mb-3">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <FiBell size={18} /> Notification Preferences
            </h5>
            <div className="d-flex flex-column gap-3">
              {[
                { key: 'bills', label: 'Bill Due Reminders', desc: 'Upcoming and overdue payments' },
                { key: 'documents', label: 'Document Expiry Alerts', desc: 'Passport, insurance, licences' },
                { key: 'vehicles', label: 'Vehicle Reminders', desc: 'Insurance, PUC, and service' },
                { key: 'health', label: 'Health Reminders', desc: 'Medicine times & appointments' },
                { key: 'tasks', label: 'Task Reminders', desc: 'Pending and due tasks' },
              ].map((item) => (
                <div className="d-flex align-items-center justify-content-between gap-2" key={item.key}>
                  <div>
                    <div className="fw-medium small">{item.label}</div>
                    <div className="la-text-muted" style={{ fontSize: '0.76rem' }}>{item.desc}</div>
                  </div>
                  <div className="form-check form-switch m-0">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      role="switch"
                      style={{ width: 42, height: 22 }}
                      checked={Boolean(prefs.notifications?.[item.key])}
                      onChange={() => toggleNotif(item.key)}
                      aria-label={item.label}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Account Preferences */}
          <div className="la-card p-3 p-md-4">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <FiSliders size={18} /> Account Preferences
            </h5>
            <div className="mb-3">
              <label className="form-label">Currency</label>
              <select
                className="form-select"
                value={prefs.currency}
                onChange={(e) => updatePrefs({ currency: e.target.value })}
              >
                <option value="INR">Indian Rupee (₹ INR)</option>
                <option value="USD">US Dollar ($ USD)</option>
                <option value="EUR">Euro (€ EUR)</option>
              </select>
            </div>
            <div className="mb-4">
              <label className="form-label">Date Format</label>
              <select
                className="form-select"
                value={prefs.dateFormat}
                onChange={(e) => updatePrefs({ dateFormat: e.target.value })}
              >
                <option value="DD MMM YYYY">19 Dec 2026</option>
                <option value="DD/MM/YYYY">19/12/2026</option>
                <option value="MM/DD/YYYY">12/19/2026</option>
              </select>
            </div>

            <div className="d-flex flex-column gap-2">
              <button
                type="button"
                className="btn btn-light-surface w-100"
                onClick={() => setResetConfirmOpen(true)}
              >
                <FiRefreshCw size={15} /> {isDemoUser ? 'Restore Sample Data' : 'Clear All My Data'}
              </button>
              <button
                type="button"
                className="btn btn-outline-danger w-100"
                onClick={handleLogout}
              >
                <FiLogOut size={15} /> Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={resetConfirmOpen}
        title={isDemoUser ? 'Restore Sample Data' : 'Clear All My Data'}
        message={
          isDemoUser
            ? 'This will reset the demo bills, documents, vehicles, health reminders, tasks, family members, and expenses back to the default sample records.'
            : 'This will remove all bills, documents, vehicles, health reminders, tasks, family members, and expenses from your account. Your login stays intact.'
        }
        confirmText={isDemoUser ? 'Restore' : 'Clear Data'}
        confirmVariant={isDemoUser ? 'primary' : 'danger'}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
        }}
      />
    </div>
  );
}

export default SettingsPage;
