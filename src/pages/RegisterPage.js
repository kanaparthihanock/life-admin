import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff, FiUser, FiUsers } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import Logo from '../components/Logo';

function RegisterPage() {
  const { register } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    accountType: 'Individual',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => ({ ...prev, [k]: '' }));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!/^\d{10}$/.test(form.mobile.replace(/\D/g, ''))) {
      next.mobile = 'Please enter a valid 10-digit mobile number.';
    }
    if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const result = await register({
      fullName: form.fullName,
      email: form.email,
      mobile: form.mobile.replace(/\D/g, ''),
      password: form.password,
      accountType: form.accountType,
    });
    setSubmitting(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="la-auth-page">
      <div className="la-auth-card">
        <div className="text-center mb-4">
          <Link to="/" className="text-decoration-none d-inline-block mb-3">
            <Logo size={38} />
          </Link>
          <h3 className="fw-bold mb-1">Create Your Account</h3>
          <p className="la-text-muted small mb-0">
            Start organizing your personal and family life today.
          </p>
        </div>

        {formError && <div className="alert alert-danger py-2 small">{formError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              className={`form-control ${errors.fullName ? 'is-invalid' : ''}`}
              placeholder="e.g., Priya Verma"
              value={form.fullName}
              onChange={(e) => setField('fullName', e.target.value)}
            />
            {errors.fullName && <div className="invalid-feedback">{errors.fullName}</div>}
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              placeholder="name@example.com"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
            />
            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="reg-mobile">Mobile Number</label>
            <input
              id="reg-mobile"
              type="tel"
              className={`form-control ${errors.mobile ? 'is-invalid' : ''}`}
              placeholder="10-digit mobile number"
              value={form.mobile}
              onChange={(e) => setField('mobile', e.target.value)}
            />
            {errors.mobile && <div className="invalid-feedback">{errors.mobile}</div>}
          </div>

          <div className="mb-3">
            <label className="form-label">Account Type</label>
            <div className="la-account-type-grid">
              <button
                type="button"
                className={`la-account-type-option ${form.accountType === 'Individual' ? 'selected' : ''}`}
                onClick={() => setField('accountType', 'Individual')}
              >
                <FiUser size={20} />
                <div>
                  <div className="fw-semibold small">Individual</div>
                  <div className="la-text-muted" style={{ fontSize: '0.73rem' }}>Just for me</div>
                </div>
              </button>
              <button
                type="button"
                className={`la-account-type-option ${form.accountType === 'Family' ? 'selected' : ''}`}
                onClick={() => setField('accountType', 'Family')}
              >
                <FiUsers size={20} />
                <div>
                  <div className="fw-semibold small">Family</div>
                  <div className="la-text-muted" style={{ fontSize: '0.73rem' }}>Shared home</div>
                </div>
              </button>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="reg-pass">Password</label>
            <div className="la-password-wrap">
              <input
                id="reg-pass"
                type={showPassword ? 'text' : 'password'}
                className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                placeholder="At least 6 characters"
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
              />
              <button
                type="button"
                className="la-password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
              {errors.password && <div className="invalid-feedback">{errors.password}</div>}
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
            <div className="la-password-wrap">
              <input
                id="reg-confirm"
                type={showConfirm ? 'text' : 'password'}
                className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) => setField('confirmPassword', e.target.value)}
              />
              <button
                type="button"
                className="la-password-toggle"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
              {errors.confirmPassword && (
                <div className="invalid-feedback">{errors.confirmPassword}</div>
              )}
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg w-100 mb-3" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div className="text-center small la-text-muted">
          Already have an account?{' '}
          <Link to="/login" className="fw-semibold">
            Login here
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
