import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { loadFromStorage, removeFromStorage, saveToStorage } from '../utils/storage';
import Logo from '../components/Logo';
import Modal from '../components/Modal';

const REMEMBER_KEY = 'lifeadmin_remember_email';

function LoginPage() {
  const { login, resetPassword } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    const savedEmail = loadFromStorage(REMEMBER_KEY, '');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const result = await login({ email, password });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (rememberMe) {
      saveToStorage(REMEMBER_KEY, email.trim());
    } else {
      removeFromStorage(REMEMBER_KEY);
    }
    navigate(from, { replace: true });
  };

  const handleDemoFill = () => {
    setEmail('ananya.sharma@example.com');
    setPassword('password123');
    setError('');
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    if (!resetEmail.trim()) {
      setResetError('Please enter your registered email address.');
      return;
    }
    if (resetNewPass.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }
    const res = await resetPassword(resetEmail, resetNewPass);
    if (!res.ok) {
      setResetError(res.error);
      return;
    }
    setEmail(resetEmail.trim());
    setPassword('');
    setForgotOpen(false);
    setResetEmail('');
    setResetNewPass('');
  };

  return (
    <div className="la-auth-page">
      <div className="la-auth-card">
        <div className="text-center mb-4">
          <Link to="/" className="text-decoration-none d-inline-block mb-3">
            <Logo size={38} />
          </Link>
          <h3 className="fw-bold mb-1">Welcome Back</h3>
          <p className="la-text-muted small mb-0">
            Login to manage your bills, tasks, and family reminders.
          </p>
        </div>

        <div
          className="p-3 rounded-3 mb-3 small d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2"
          style={{ backgroundColor: 'var(--la-primary-soft)' }}
        >
          <div>
            <div className="fw-semibold" style={{ color: 'var(--la-primary)' }}>
              Try Demo Account
            </div>
            <div className="la-text-muted" style={{ fontSize: '0.78rem' }}>
              ananya.sharma@example.com / password123
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-primary flex-shrink-0" onClick={handleDemoFill}>
            Fill Demo
          </button>
        </div>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              className="form-control"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="login-pass">Password</label>
            <div className="la-password-wrap">
              <input
                id="login-pass"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="la-password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
          </div>

          <div className="d-flex align-items-center justify-content-between mb-4">
            <div className="form-check">
              <input
                id="remember-me"
                type="checkbox"
                className="form-check-input"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <label className="form-check-label small" htmlFor="remember-me">
                Remember Me
              </label>
            </div>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
              onClick={() => {
                setResetEmail(email);
                setResetError('');
                setForgotOpen(true);
              }}
            >
              Forgot Password?
            </button>
          </div>

          <button type="submit" className="btn btn-primary btn-lg w-100 mb-3" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <div className="text-center small la-text-muted">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="fw-semibold">
            Register now
          </Link>
        </div>
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-light-surface" onClick={() => setForgotOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="forgot-form" className="btn btn-primary">
              Update Password
            </button>
          </>
        }
      >
        <form id="forgot-form" onSubmit={handleResetPassword}>
          <p className="small la-text-muted">
            Demo mode: Enter your registered email to set a new password saved locally.
          </p>
          {resetError && <div className="alert alert-danger py-2 small">{resetError}</div>}
          <div className="mb-3">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>
          <div className="mb-0">
            <label className="form-label">New Password</label>
            <input
              type="password"
              className="form-control"
              value={resetNewPass}
              onChange={(e) => setResetNewPass(e.target.value)}
              placeholder="At least 6 characters"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default LoginPage;
