import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  FiBell,
  FiCheckSquare,
  FiFileText,
  FiGrid,
  FiHeart,
  FiHome,
  FiLogOut,
  FiMessageCircle,
  FiPieChart,
  FiSettings,
  FiTruck,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { MdReceiptLong } from 'react-icons/md';
import { useApp } from '../context/AppContext';
import { getFileSrc } from '../utils/fileUtils';
import Avatar from './Avatar';
import Logo from './Logo';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: FiHome },
  { to: '/family', label: 'Family', icon: FiUsers },
  { to: '/bills', label: 'Bills', icon: MdReceiptLong },
  { to: '/documents', label: 'Documents', icon: FiFileText },
  { to: '/vehicles', label: 'Vehicles', icon: FiTruck },
  { to: '/health', label: 'Health', icon: FiHeart },
  { to: '/tasks', label: 'Tasks', icon: FiCheckSquare },
  { to: '/expenses', label: 'Expenses', icon: FiPieChart },
  { to: '/notifications', label: 'Notifications', icon: FiBell, showBadge: true },
  { to: '/settings', label: 'Settings', icon: FiSettings },
  { to: '/advisor', label: 'Money Advisor', icon: FiMessageCircle },
];

const MORE_ITEMS = NAV_ITEMS.filter((item) =>
  ['/family', '/documents', '/vehicles', '/health', '/expenses', '/settings', '/advisor'].includes(item.to)
);

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/family': 'Family',
  '/bills': 'Bills',
  '/documents': 'Documents',
  '/vehicles': 'Vehicles',
  '/health': 'Health',
  '/tasks': 'Tasks',
  '/expenses': 'Expenses',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
  '/advisor': 'Money Advisor',
};

function AppLayout({ children }) {
  const { currentUser, unreadCount, logout } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentTitle = PAGE_TITLES[location.pathname] || 'LifeAdmin';
  const isMoreRoute = MORE_ITEMS.some((item) => item.to === location.pathname);

  const handleLogout = () => {
    setMoreOpen(false);
    logout();
    navigate('/');
  };

  return (
    <div className="la-app-shell">
      {/* Desktop Sidebar */}
      <aside className="la-sidebar" aria-label="Main navigation">
        <div className="la-sidebar-brand">
          <NavLink to="/dashboard" className="text-decoration-none">
            <Logo size={34} />
          </NavLink>
        </div>

        <nav className="la-sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `la-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon />
              <span>{label}</span>
              {showBadge && unreadCount > 0 && (
                <span className="la-nav-count">{unreadCount > 99 ? '99+' : unreadCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="la-sidebar-footer">
          <div className="d-flex align-items-center gap-2 px-2 py-2 mb-2">
            <Avatar
              name={currentUser?.fullName}
              src={getFileSrc(currentUser?.profilePhoto)}
              size={38}
              color="var(--la-primary)"
            />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate small">{currentUser?.fullName}</div>
              <div className="la-text-muted text-truncate" style={{ fontSize: '0.76rem' }}>
                {currentUser?.accountType} Account
              </div>
            </div>
          </div>
          <button
            type="button"
            className="la-nav-link text-danger"
            onClick={handleLogout}
          >
            <FiLogOut />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="la-main">
        <header className="la-topbar">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <div className="d-lg-none">
              <Logo size={30} showText={false} />
            </div>
            <div className="min-w-0">
              <div className="fw-bold text-truncate" style={{ fontSize: '1.08rem' }}>
                {currentTitle}
              </div>
              <div className="d-lg-none la-text-muted" style={{ fontSize: '0.74rem' }}>
                LifeAdmin
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <NavLink
              to="/notifications"
              className="la-notif-btn"
              aria-label="Open notifications"
            >
              <FiBell />
              {unreadCount > 0 && (
                <span className="la-notif-dot">{unreadCount > 99 ? '99+' : unreadCount}</span>
              )}
            </NavLink>
            <NavLink
              to="/settings"
              className="d-flex align-items-center gap-2 text-decoration-none"
              style={{ color: 'var(--la-text)' }}
              aria-label="Open settings"
            >
              <Avatar
                name={currentUser?.fullName}
                src={getFileSrc(currentUser?.profilePhoto)}
                size={38}
                color="var(--la-primary)"
              />
              <span className="d-none d-md-inline fw-semibold small">
                {currentUser?.fullName?.split(' ')[0]}
              </span>
            </NavLink>
          </div>
        </header>

        <main className="la-content">{children}</main>
      </div>

      {/* Floating Money Advisor Shortcut (hidden when already on /advisor) */}
      {location.pathname !== '/advisor' && (
        <NavLink
          to="/advisor"
          className="la-fab-advisor"
          title="Ask Money Advisor"
          aria-label="Open Money Advisor AI Chat"
        >
          <FiMessageCircle size={22} />
          <span className="d-none d-md-inline">Money Advisor</span>
        </NavLink>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="la-bottom-nav" aria-label="Mobile navigation">
        <div className="la-bottom-nav-inner">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `la-bottom-item ${isActive ? 'active' : ''}`}
          >
            <FiHome />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/tasks"
            className={({ isActive }) => `la-bottom-item ${isActive ? 'active' : ''}`}
          >
            <FiCheckSquare />
            <span>Tasks</span>
          </NavLink>
          <NavLink
            to="/bills"
            className={({ isActive }) => `la-bottom-item ${isActive ? 'active' : ''}`}
          >
            <MdReceiptLong />
            <span>Bills</span>
          </NavLink>
          <NavLink
            to="/notifications"
            className={({ isActive }) => `la-bottom-item ${isActive ? 'active' : ''}`}
          >
            <FiBell />
            {unreadCount > 0 && (
              <span className="la-bottom-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
            <span>Alerts</span>
          </NavLink>
          <button
            type="button"
            className={`la-bottom-item ${moreOpen || isMoreRoute ? 'active' : ''}`}
            onClick={() => setMoreOpen(true)}
            aria-label="More menu"
          >
            <FiGrid />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Menu Sheet */}
      {moreOpen && (
        <div
          className="la-sheet-backdrop d-lg-none"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="la-sheet-panel">
            <div className="la-sheet-handle" />
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="fw-bold fs-6">More Modules</div>
              <button
                type="button"
                className="la-modal-close"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="la-more-grid mb-3">
              {MORE_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) => `la-more-tile ${isActive ? 'active' : ''}`}
                >
                  <Icon />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-outline-danger w-100 tap-target"
              onClick={handleLogout}
            >
              <FiLogOut />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AppLayout;
