import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiBell,
  FiCheck,
  FiCheckCircle,
  FiCheckSquare,
  FiFileText,
  FiHeart,
  FiRefreshCw,
  FiTrash2,
  FiTruck,
} from 'react-icons/fi';
import { MdReceiptLong } from 'react-icons/md';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/dateUtils';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const TYPE_ICONS = {
  Bill: MdReceiptLong,
  Document: FiFileText,
  Vehicle: FiTruck,
  Health: FiHeart,
  Task: FiCheckSquare,
  Reminder: FiBell,
};

function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    prefs,
    markNotificationRead,
    toggleNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    restoreDismissedNotifications,
  } = useApp();

  const [readFilter, setReadFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const filtered = useMemo(() => {
    return notifications
      .filter((n) => {
        if (readFilter === 'Unread') return !n.read;
        if (readFilter === 'Read') return n.read;
        return true;
      })
      .filter((n) => (typeFilter === 'All' ? true : n.type === typeFilter));
  }, [notifications, readFilter, typeFilter]);

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={`You have ${unreadCount} unread reminder${unreadCount === 1 ? '' : 's'}.`}
        action={
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-light-surface"
              onClick={restoreDismissedNotifications}
            >
              <FiRefreshCw size={15} /> Restore Alerts
            </button>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={markAllNotificationsRead}
              >
                <FiCheckCircle size={15} /> Mark All Read
              </button>
            )}
          </div>
        }
      />

      <div className="la-card p-3 mb-3">
        <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2">
          <div className="la-pill-group">
            {['All', 'Unread', 'Read'].map((opt) => (
              <button
                key={opt}
                type="button"
                className={`la-pill-btn ${readFilter === opt ? 'active' : ''}`}
                onClick={() => setReadFilter(opt)}
              >
                {opt}
                {opt === 'Unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
              </button>
            ))}
          </div>

          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 155 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter notifications by type"
          >
            {['All', 'Bill', 'Document', 'Vehicle', 'Health', 'Task', 'Reminder'].map((t) => (
              <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FiBell}
          title="No notifications here"
          message="You're all caught up! Alerts for bills, documents, vehicles, health, and tasks appear automatically."
        />
      ) : (
        <div className="d-flex flex-column gap-2">
          {filtered.map((n) => {
            const Icon = TYPE_ICONS[n.type] || FiBell;
            return (
              <div
                key={n.id}
                className="la-card p-3"
                style={{
                  borderLeft: n.read ? undefined : '4px solid var(--la-primary)',
                  opacity: n.read ? 0.85 : 1,
                }}
              >
                <div className="d-flex align-items-start gap-3">
                  <div className={`la-icon-badge la-icon-${n.severity || 'primary'}`}>
                    <Icon />
                  </div>
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                      {!n.read && <span className="la-unread-indicator" />}
                      <span className="fw-bold">{n.title}</span>
                      <StatusBadge variant={n.severity || 'neutral'}>{n.type}</StatusBadge>
                    </div>
                    <div className="small la-text-muted mb-1">{n.message}</div>
                    <div className="la-text-muted" style={{ fontSize: '0.76rem' }}>
                      {formatDate(n.date, prefs.dateFormat)}
                    </div>
                  </div>
                  <div className="d-flex flex-column flex-sm-row align-items-end align-items-sm-center gap-1 flex-shrink-0">
                    <Link
                      to={n.link}
                      className="btn btn-sm btn-secondary-soft"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-surface"
                      onClick={() => toggleNotificationRead(n.id)}
                      title={n.read ? 'Mark as unread' : 'Mark as read'}
                      aria-label={n.read ? 'Mark as unread' : 'Mark as read'}
                    >
                      <FiCheck size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-surface text-danger"
                      onClick={() => dismissNotification(n.id)}
                      title="Dismiss"
                      aria-label="Dismiss notification"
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
    </div>
  );
}

export default NotificationsPage;
