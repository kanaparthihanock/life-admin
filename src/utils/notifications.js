import { daysUntil, formatCurrency, formatRelativeDays, getTodayISO } from './dateUtils';

/**
 * Generates live actionable notifications from app records.
 */
export function buildNotifications({
  bills = [],
  documents = [],
  vehicles = [],
  medicines = [],
  appointments = [],
  tasks = [],
  customReminders = [],
  readIds = [],
  dismissedIds = [],
  prefs = {},
  currency = 'INR',
}) {
  const notifPrefs = prefs.notifications || {
    bills: true,
    documents: true,
    vehicles: true,
    health: true,
    tasks: true,
  };
  const items = [];
  const today = getTodayISO();

  // 1. Bills (pending due within 10 days or overdue)
  if (notifPrefs.bills) {
    bills.forEach((bill) => {
      if (bill.status !== 'Pending') return;
      const diff = daysUntil(bill.dueDate);
      if (diff !== null && diff <= 10) {
        items.push({
          id: `bill_${bill.id}`,
          type: 'Bill',
          severity: diff < 0 ? 'danger' : diff <= 3 ? 'warning' : 'primary',
          title: diff < 0 ? `${bill.name} is overdue` : `${bill.name} due soon`,
          message: `${formatCurrency(bill.amount, currency)} • ${formatRelativeDays(bill.dueDate)}`,
          date: bill.dueDate,
          daysAway: diff,
          link: '/bills',
        });
      }
    });
  }

  // 2. Documents expiring within 30 days or expired
  if (notifPrefs.documents) {
    documents.forEach((doc) => {
      if (!doc.expiryDate) return;
      const diff = daysUntil(doc.expiryDate);
      if (diff !== null && diff <= 30) {
        items.push({
          id: `doc_${doc.id}`,
          type: 'Document',
          severity: diff < 0 ? 'danger' : diff <= 15 ? 'warning' : 'info',
          title: diff < 0 ? `${doc.title} expired` : `${doc.title} expiring soon`,
          message: `${doc.category} • ${formatRelativeDays(doc.expiryDate)}`,
          date: doc.expiryDate,
          daysAway: diff,
          link: '/documents',
        });
      }
    });
  }

  // 3. Vehicles (insurance, PUC, next service within 30 days or overdue)
  if (notifPrefs.vehicles) {
    vehicles.forEach((v) => {
      const checks = [
        { key: 'ins', label: 'insurance', date: v.insuranceExpiry },
        { key: 'puc', label: 'PUC certificate', date: v.pucExpiry },
        { key: 'srv', label: 'service', date: v.nextServiceDate },
      ];
      checks.forEach(({ key, label, date }) => {
        if (!date) return;
        const diff = daysUntil(date);
        if (diff !== null && diff <= 30) {
          items.push({
            id: `veh_${v.id}_${key}`,
            type: 'Vehicle',
            severity: diff < 0 ? 'danger' : diff <= 14 ? 'warning' : 'primary',
            title: `${v.name} ${label} ${diff < 0 ? 'overdue' : 'due soon'}`,
            message: `${v.number} • ${formatRelativeDays(date)}`,
            date,
            daysAway: diff,
            link: '/vehicles',
          });
        }
      });
    });
  }

  // 4. Health: medicines not taken today & upcoming appointments
  if (notifPrefs.health) {
    medicines.forEach((med) => {
      if (med.takenDate === today) return;
      items.push({
        id: `med_${med.id}_${today}`,
        type: 'Health',
        severity: 'secondary',
        title: `Medicine reminder: ${med.name}`,
        message: `${med.person} • ${med.timing} (${med.timeLabel}) • ${med.dosage}`,
        date: today,
        daysAway: 0,
        link: '/health',
      });
    });

    appointments.forEach((appt) => {
      if (appt.status === 'Completed') return;
      const diff = daysUntil(appt.date);
      if (diff !== null && diff >= -1 && diff <= 14) {
        items.push({
          id: `appt_${appt.id}`,
          type: 'Health',
          severity: diff <= 2 ? 'warning' : 'info',
          title: `Doctor appointment: ${appt.doctorName}`,
          message: `${appt.person} • ${formatRelativeDays(appt.date)} at ${appt.time}`,
          date: appt.date,
          daysAway: diff,
          link: '/health',
        });
      }
    });
  }

  // 5. Pending tasks due within 3 days or overdue
  if (notifPrefs.tasks) {
    tasks.forEach((task) => {
      if (task.status === 'Completed') return;
      const diff = daysUntil(task.dueDate);
      if (diff !== null && diff <= 3) {
        items.push({
          id: `task_${task.id}`,
          type: 'Task',
          severity: diff < 0 ? 'danger' : task.priority === 'High' ? 'warning' : 'primary',
          title: `Pending task: ${task.title}`,
          message: `Assigned to ${task.assignedTo} • ${formatRelativeDays(task.dueDate)}`,
          date: task.dueDate,
          daysAway: diff,
          link: '/tasks',
        });
      }
    });
  }

  // 6. Custom reminders
  customReminders.forEach((rem) => {
    const diff = daysUntil(rem.date);
    if (diff !== null && diff <= 14) {
      items.push({
        id: `rem_${rem.id}`,
        type: 'Reminder',
        severity: diff <= 2 ? 'warning' : 'secondary',
        title: rem.title,
        message: `${rem.category || 'Personal'} • ${formatRelativeDays(rem.date)}`,
        date: rem.date,
        daysAway: diff,
        link: '/dashboard',
      });
    }
  });

  const dismissedSet = new Set(dismissedIds);
  const readSet = new Set(readIds);

  return items
    .filter((item) => !dismissedSet.has(item.id))
    .map((item) => ({ ...item, read: readSet.has(item.id) }))
    .sort((a, b) => (a.daysAway ?? 999) - (b.daysAway ?? 999));
}
