import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiArrowRight,
  FiBell,
  FiCheck,
  FiCheckSquare,
  FiClock,
  FiFileText,
  FiHeart,
  FiPieChart,
  FiPlus,
  FiTruck,
} from 'react-icons/fi';
import { MdReceiptLong } from 'react-icons/md';
import { useApp } from '../context/AppContext';
import {
  daysUntil,
  formatCurrency,
  formatDate,
  formatRelativeDays,
  getMonthKey,
  getTodayISO,
} from '../utils/dateUtils';
import Avatar from '../components/Avatar';
import SummaryCard from '../components/SummaryCard';
import { getFileSrc } from '../utils/fileUtils';
import StatusBadge from '../components/StatusBadge';
import QuickAddModal from '../components/QuickAddModal';

function DashboardPage() {
  const {
    currentUser,
    bills,
    documents,
    vehicles,
    appointments,
    tasks,
    expenses,
    customReminders,
    prefs,
    setTaskStatus,
  } = useApp();
  const navigate = useNavigate();
  const [quickAddType, setQuickAddType] = useState(null);

  const firstName = currentUser?.fullName?.split(' ')[0] || 'Friend';
  const currency = prefs.currency;

  const pendingBills = bills.filter((b) => b.status === 'Pending');
  const pendingBillsTotal = pendingBills.reduce((sum, b) => sum + Number(b.amount || 0), 0);
  const totalBillsAmount = bills.reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const pendingTasks = tasks.filter((t) => t.status !== 'Completed');
  const completedTasks = tasks.filter((t) => t.status === 'Completed');

  const currentMonthKey = getMonthKey(getTodayISO());
  const thisMonthSpend = expenses
    .filter((e) => getMonthKey(e.date) === currentMonthKey)
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  // Build focused Upcoming Reminders list
  const upcomingReminders = useMemo(() => {
    const list = [];

    bills
      .filter((b) => b.status === 'Pending')
      .forEach((b) => {
        const diff = daysUntil(b.dueDate);
        if (diff !== null && diff <= 30) {
          list.push({
            id: `b_${b.id}`,
            title: `${b.name} due`,
            subtitle: `${formatCurrency(b.amount, currency)} • ${formatDate(b.dueDate, prefs.dateFormat)}`,
            date: b.dueDate,
            days: diff,
            icon: MdReceiptLong,
            variant: diff <= 2 ? 'danger' : 'warning',
            link: '/bills',
          });
        }
      });

    vehicles.forEach((v) => {
      const insDiff = daysUntil(v.insuranceExpiry);
      if (insDiff !== null && insDiff <= 45) {
        list.push({
          id: `vi_${v.id}`,
          title: `${v.name} insurance expiry`,
          subtitle: `${v.number} • ${formatDate(v.insuranceExpiry, prefs.dateFormat)}`,
          date: v.insuranceExpiry,
          days: insDiff,
          icon: FiTruck,
          variant: insDiff <= 14 ? 'warning' : 'info',
          link: '/vehicles',
        });
      }
      const pucDiff = daysUntil(v.pucExpiry);
      if (pucDiff !== null && pucDiff <= 20) {
        list.push({
          id: `vp_${v.id}`,
          title: `${v.name} PUC expiry`,
          subtitle: `${v.number} • ${formatDate(v.pucExpiry, prefs.dateFormat)}`,
          date: v.pucExpiry,
          days: pucDiff,
          icon: FiTruck,
          variant: 'warning',
          link: '/vehicles',
        });
      }
    });

    appointments
      .filter((a) => a.status !== 'Completed')
      .forEach((a) => {
        const diff = daysUntil(a.date);
        if (diff !== null && diff >= 0 && diff <= 30) {
          list.push({
            id: `a_${a.id}`,
            title: `Doctor appointment: ${a.doctorName}`,
            subtitle: `${a.person} • ${a.time} • ${formatDate(a.date, prefs.dateFormat)}`,
            date: a.date,
            days: diff,
            icon: FiHeart,
            variant: 'secondary',
            link: '/health',
          });
        }
      });

    documents.forEach((d) => {
      if (!d.expiryDate) return;
      const diff = daysUntil(d.expiryDate);
      if (diff !== null && diff <= 45) {
        list.push({
          id: `d_${d.id}`,
          title: `${d.title} expiry`,
          subtitle: `${d.category} • ${formatDate(d.expiryDate, prefs.dateFormat)}`,
          date: d.expiryDate,
          days: diff,
          icon: FiFileText,
          variant: diff <= 15 ? 'danger' : 'primary',
          link: '/documents',
        });
      }
    });

    customReminders.forEach((r) => {
      const diff = daysUntil(r.date);
      if (diff !== null && diff <= 30) {
        list.push({
          id: `r_${r.id}`,
          title: r.title,
          subtitle: `${r.category} • ${formatDate(r.date, prefs.dateFormat)}`,
          date: r.date,
          days: diff,
          icon: FiBell,
          variant: 'primary',
          link: '/notifications',
        });
      }
    });

    return list.sort((a, b) => a.days - b.days);
  }, [bills, vehicles, appointments, documents, customReminders, currency, prefs.dateFormat]);

  const quickActions = [
    { key: 'bill', label: 'Add Bill', icon: MdReceiptLong, variant: 'primary' },
    { key: 'document', label: 'Add Document', icon: FiFileText, variant: 'secondary' },
    { key: 'vehicle', label: 'Add Vehicle', icon: FiTruck, variant: 'info' },
    { key: 'reminder', label: 'Add Reminder', icon: FiBell, variant: 'warning' },
    { key: 'task', label: 'Add Task', icon: FiCheckSquare, variant: 'success' },
    { key: 'expense', label: 'Add Expense', icon: FiPieChart, variant: 'danger' },
  ];

  // Prioritize today's / soonest pending tasks + completed tasks for clear visibility
  const todayTasks = useMemo(() => {
    const sortedPending = [...pendingTasks].sort((a, b) =>
      (a.dueDate || '9999').localeCompare(b.dueDate || '9999')
    );
    return {
      pending: sortedPending.slice(0, 4),
      completed: completedTasks.slice(0, 3),
    };
  }, [pendingTasks, completedTasks]);

  return (
    <div>
      {/* Welcome Greeting Banner */}
      <div className="la-welcome-hero d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div className="d-flex align-items-center gap-3 min-w-0">
          <Link to="/settings" title="Change profile photo" className="text-decoration-none flex-shrink-0">
            <div style={{ border: '2px solid rgba(255,255,255,0.6)', borderRadius: '50%' }}>
              <Avatar
                name={currentUser?.fullName}
                src={getFileSrc(currentUser?.profilePhoto)}
                size={54}
                color="rgba(255,255,255,0.22)"
              />
            </div>
          </Link>
          <div className="min-w-0">
            <h2 className="fw-bold mb-1 text-white" style={{ fontSize: '1.55rem', letterSpacing: '-0.02em' }}>
              Hello, {firstName}!
            </h2>
            <p className="mb-0" style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.94rem' }}>
              Here&apos;s what needs your attention today.
            </p>
          </div>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
          <Link to="/expenses" className="la-hero-pill text-decoration-none">
            <FiPieChart size={14} />
            <span>This month: {formatCurrency(thisMonthSpend, currency)}</span>
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <SummaryCard
            icon={MdReceiptLong}
            label="Total Bills"
            value={bills.length}
            subtext={formatCurrency(totalBillsAmount, currency)}
            variant="primary"
            onClick={() => navigate('/bills')}
          />
        </div>
        <div className="col-6 col-xl-3">
          <SummaryCard
            icon={FiClock}
            label="Pending Payments"
            value={pendingBills.length}
            subtext={formatCurrency(pendingBillsTotal, currency)}
            variant="warning"
            onClick={() => navigate('/bills')}
          />
        </div>
        <div className="col-6 col-xl-3">
          <SummaryCard
            icon={FiBell}
            label="Upcoming Reminders"
            value={upcomingReminders.length}
            subtext="Bills, docs & health"
            variant="secondary"
            onClick={() => navigate('/notifications')}
          />
        </div>
        <div className="col-6 col-xl-3">
          <SummaryCard
            icon={FiCheckSquare}
            label="Pending Tasks"
            value={pendingTasks.length}
            subtext={`${completedTasks.length} completed`}
            variant="success"
            onClick={() => navigate('/tasks')}
          />
        </div>
      </div>

      {/* Quick Actions */}
      <section className="mb-4">
        <div className="d-flex align-items-center justify-content-between mb-2">
          <h6 className="fw-bold mb-0">Quick Actions</h6>
        </div>
        <div className="la-quick-actions">
          {quickActions.map(({ key, label, icon: Icon, variant }) => (
            <button
              key={key}
              type="button"
              className="la-quick-action-btn"
              onClick={() => setQuickAddType(key)}
            >
              <div className={`la-icon-badge la-icon-badge-sm la-icon-${variant}`}>
                <Icon />
              </div>
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Main Content Grid: Upcoming Reminders & Today's Tasks */}
      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="la-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div>
                <h5 className="fw-bold mb-0">Upcoming Reminders</h5>
                <div className="small la-text-muted">Bills, vehicle renewals, health & documents</div>
              </div>
              <Link to="/notifications" className="btn btn-sm btn-secondary-soft">
                View All <FiArrowRight size={14} />
              </Link>
            </div>

            {upcomingReminders.length === 0 ? (
              <div className="text-center py-4 la-text-muted">
                All caught up! No urgent reminders right now.
              </div>
            ) : (
              <div>
                {upcomingReminders.slice(0, 6).map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      to={item.link}
                      className="la-item-row text-decoration-none"
                      style={{ color: 'var(--la-text)' }}
                    >
                      <div className={`la-icon-badge la-icon-badge-sm la-icon-${item.variant}`}>
                        <Icon />
                      </div>
                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-semibold text-truncate">{item.title}</div>
                        <div className="small la-text-muted text-truncate">{item.subtitle}</div>
                      </div>
                      <StatusBadge variant={item.days < 0 ? 'danger' : item.days <= 3 ? 'warning' : 'neutral'}>
                        {formatRelativeDays(item.date)}
                      </StatusBadge>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="la-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div>
                <h5 className="fw-bold mb-0">Today&apos;s Tasks</h5>
                <div className="small la-text-muted">Tap the circle to mark done</div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setQuickAddType('task')}
              >
                <FiPlus size={15} /> Add
              </button>
            </div>

            {todayTasks.pending.length === 0 && todayTasks.completed.length === 0 ? (
              <div className="text-center py-4 la-text-muted">No tasks yet. Add your first task!</div>
            ) : (
              <>
                <div className="small fw-semibold la-text-muted mb-2">
                  Pending ({pendingTasks.length})
                </div>
                {todayTasks.pending.length === 0 ? (
                  <div className="small la-text-muted mb-3">All tasks are completed!</div>
                ) : (
                  <div className="mb-3">
                    {todayTasks.pending.map((task) => (
                      <div className="la-item-row" key={task.id}>
                        <button
                          type="button"
                          className="la-check-btn"
                          onClick={() => setTaskStatus(task.id, 'Completed')}
                          aria-label={`Mark ${task.title} as completed`}
                        >
                          <FiCheck size={14} />
                        </button>
                        <div className="flex-grow-1 min-w-0">
                          <div className="fw-medium text-truncate">{task.title}</div>
                          <div className="small la-text-muted">
                            {task.assignedTo} • {formatRelativeDays(task.dueDate)}
                          </div>
                        </div>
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
                    ))}
                  </div>
                )}

                {todayTasks.completed.length > 0 && (
                  <>
                    <div className="small fw-semibold la-text-muted mb-2">
                      Completed ({completedTasks.length})
                    </div>
                    <div>
                      {todayTasks.completed.map((task) => (
                        <div className="la-item-row" key={task.id}>
                          <button
                            type="button"
                            className="la-check-btn checked"
                            onClick={() => setTaskStatus(task.id, 'Pending')}
                            aria-label={`Reopen ${task.title}`}
                          >
                            <FiCheck size={14} />
                          </button>
                          <div className="flex-grow-1 min-w-0">
                            <div className="text-decoration-line-through la-text-muted text-truncate">
                              {task.title}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <div className="pt-3 border-top mt-2 text-center">
                  <Link to="/tasks" className="small fw-semibold text-decoration-none">
                    Manage all tasks <FiArrowRight size={13} />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <QuickAddModal type={quickAddType} onClose={() => setQuickAddType(null)} />
    </div>
  );
}

export default DashboardPage;
