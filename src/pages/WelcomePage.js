import React from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiCheckSquare,
  FiFileText,
  FiHeart,
  FiPieChart,
  FiTruck,
  FiUsers,
} from 'react-icons/fi';
import { MdReceiptLong } from 'react-icons/md';
import { useApp } from '../context/AppContext';
import Logo from '../components/Logo';
import WelcomeIllustration from '../components/WelcomeIllustration';

const HIGHLIGHTS = [
  { icon: MdReceiptLong, title: 'Bills & Due Dates', desc: 'Track rent, electricity, water, and internet bills.', variant: 'primary' },
  { icon: FiFileText, title: 'Important Documents', desc: 'Keep Aadhaar, PAN, passport, and expiry dates handy.', variant: 'secondary' },
  { icon: FiTruck, title: 'Vehicles & Service', desc: 'Never miss insurance, PUC, or servicing dates.', variant: 'info' },
  { icon: FiHeart, title: 'Health Reminders', desc: 'Simple medicine times and doctor appointments.', variant: 'danger' },
  { icon: FiCheckSquare, title: 'Daily Tasks & Family', desc: 'Share responsibilities and check off tasks together.', variant: 'success' },
  { icon: FiPieChart, title: 'Expense Tracking', desc: 'See clearly where your money goes every month.', variant: 'warning' },
];

function WelcomePage() {
  const { currentUser } = useApp();

  return (
    <div className="la-welcome-page">
      <header className="la-welcome-header">
        <div className="container d-flex align-items-center justify-content-between">
          <Link to="/" className="text-decoration-none">
            <Logo size={38} />
          </Link>
          <div className="d-flex align-items-center gap-2">
            {currentUser ? (
              <Link to="/dashboard" className="btn btn-primary">
                Go to Dashboard <FiArrowRight />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-light-surface">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary d-none d-sm-inline-flex">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-grow-1 d-flex align-items-center py-4 py-lg-5">
        <div className="container">
          <div className="row align-items-center g-4 g-lg-5 mb-5">
            <div className="col-lg-6 text-center text-lg-start">
              <div className="d-inline-flex align-items-center gap-2 la-badge la-badge-primary mb-3 px-3 py-2">
                <FiUsers size={15} />
                <span>Personal & Family Management</span>
              </div>
              <h1 className="la-hero-title mb-3">
                Manage Your Life,{' '}
                <span className="la-hero-accent">All in One Place.</span>
              </h1>
              <p className="la-text-muted fs-5 mb-4 mx-auto mx-lg-0" style={{ maxWidth: 520, lineHeight: 1.6 }}>
                LifeAdmin helps you and your family stay organized with household bills,
                important documents, vehicle reminders, health schedules, daily tasks, and
                expenses — all in one simple app.
              </p>
              <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center justify-content-lg-start">
                <Link to={currentUser ? '/dashboard' : '/register'} className="btn btn-primary btn-lg">
                  Get Started <FiArrowRight />
                </Link>
                <Link to="/login" className="btn btn-outline-primary btn-lg">
                  Login
                </Link>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="mx-auto" style={{ maxWidth: 520 }}>
                <WelcomeIllustration />
              </div>
            </div>
          </div>

          <div className="row g-3 pt-2">
            {HIGHLIGHTS.map(({ icon: Icon, title, desc, variant }) => (
              <div className="col-12 col-sm-6 col-lg-4" key={title}>
                <div className="la-card p-3 p-md-4 h-100">
                  <div className="d-flex align-items-start gap-3">
                    <div className={`la-icon-badge la-icon-${variant}`}>
                      <Icon />
                    </div>
                    <div>
                      <h6 className="fw-bold mb-1">{title}</h6>
                      <p className="small la-text-muted mb-0">{desc}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="py-4 text-center small la-text-muted border-top mt-4">
        <div className="container">
          © {new Date().getFullYear()} LifeAdmin — Simple everyday organization for you and your family.
        </div>
      </footer>
    </div>
  );
}

export default WelcomePage;
