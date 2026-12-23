import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AVATAR_COLORS,
  DEFAULT_PREFS,
  createSeedAppointments,
  createSeedBills,
  createSeedCustomReminders,
  createSeedDocuments,
  createSeedExpenses,
  createSeedFamily,
  createSeedMedicines,
  createSeedTasks,
  createSeedUsers,
  createSeedVehicles,
} from '../data/seedData';
import { apiRequest, clearAuthToken, getAuthToken, setAuthToken } from '../utils/api';
import { getTodayISO } from '../utils/dateUtils';
import { buildNotifications } from '../utils/notifications';
import { createId, loadFromStorage, saveToStorage } from '../utils/storage';

const DEMO_USER_ID = 'user_demo';

const STORAGE_KEYS = {
  users: 'lifeadmin_users',
  session: 'lifeadmin_session',
  prefs: 'lifeadmin_prefs',
};

function getWorkspaceKey(userId) {
  return `lifeadmin_workspace_${userId}`;
}

function createEmptyWorkspace() {
  return {
    family: { name: '', description: '', members: [], activities: [] },
    bills: [],
    documents: [],
    vehicles: [],
    medicines: [],
    appointments: [],
    tasks: [],
    expenses: [],
    customReminders: [],
    readNotifIds: [],
    dismissedNotifIds: [],
  };
}

function createDemoWorkspace(ownerName = 'Ananya Sharma') {
  return {
    family: createSeedFamily(ownerName),
    bills: createSeedBills(),
    documents: createSeedDocuments(),
    vehicles: createSeedVehicles(),
    medicines: createSeedMedicines(),
    appointments: createSeedAppointments(),
    tasks: createSeedTasks(),
    expenses: createSeedExpenses(),
    customReminders: createSeedCustomReminders(),
    readNotifIds: [],
    dismissedNotifIds: [],
  };
}

function normalizeWorkspace(raw) {
  const empty = createEmptyWorkspace();
  if (!raw || typeof raw !== 'object') return empty;
  return {
    family: raw.family && typeof raw.family === 'object' ? {
      name: raw.family.name || '',
      description: raw.family.description || '',
      members: Array.isArray(raw.family.members) ? raw.family.members : [],
      activities: Array.isArray(raw.family.activities) ? raw.family.activities : [],
    } : empty.family,
    bills: Array.isArray(raw.bills) ? raw.bills : [],
    documents: Array.isArray(raw.documents) ? raw.documents : [],
    vehicles: Array.isArray(raw.vehicles) ? raw.vehicles : [],
    medicines: Array.isArray(raw.medicines) ? raw.medicines : [],
    appointments: Array.isArray(raw.appointments) ? raw.appointments : [],
    tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
    expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
    customReminders: Array.isArray(raw.customReminders) ? raw.customReminders : [],
    readNotifIds: Array.isArray(raw.readNotifIds) ? raw.readNotifIds : [],
    dismissedNotifIds: Array.isArray(raw.dismissedNotifIds) ? raw.dismissedNotifIds : [],
  };
}

function normalizePrefs(saved) {
  if (!saved || typeof saved !== 'object') return DEFAULT_PREFS;
  return {
    ...DEFAULT_PREFS,
    ...saved,
    notifications: {
      ...DEFAULT_PREFS.notifications,
      ...(saved.notifications || {}),
    },
  };
}

function loadLocalWorkspace(userId, ownerName) {
  if (!userId) return createEmptyWorkspace();
  const saved = loadFromStorage(getWorkspaceKey(userId), null);
  if (saved && typeof saved === 'object') return normalizeWorkspace(saved);
  if (userId === DEMO_USER_ID) return createDemoWorkspace(ownerName || 'Ananya Sharma');
  return createEmptyWorkspace();
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [authReady, setAuthReady] = useState(false);
  const [backendConnected, setBackendConnected] = useState(false);

  const [users, setUsers] = useState(() => loadFromStorage(STORAGE_KEYS.users, createSeedUsers()));
  const [currentUser, setCurrentUser] = useState(null);
  const [loadedUserId, setLoadedUserId] = useState(null);

  const [family, setFamily] = useState(() => createEmptyWorkspace().family);
  const [bills, setBills] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [customReminders, setCustomReminders] = useState([]);
  const [readNotifIds, setReadNotifIds] = useState([]);
  const [dismissedNotifIds, setDismissedNotifIds] = useState([]);
  const [prefs, setPrefs] = useState(() => normalizePrefs(loadFromStorage(STORAGE_KEYS.prefs, null)));

  const [toast, setToast] = useState(null);
  const syncTimerRef = useRef(null);
  const skipNextSyncRef = useRef(false);

  const showToast = useCallback((message, variant = 'success') => {
    setToast({ id: Date.now(), message, variant });
  }, []);

  const hideToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Apply theme and font size on root element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme || 'light');
    document.documentElement.setAttribute('data-font-size', prefs.fontSize || 'normal');
  }, [prefs.theme, prefs.fontSize]);

  const applyWorkspace = useCallback((rawWs, nextUserId, skipSync = false) => {
    const ws = normalizeWorkspace(rawWs);
    if (skipSync) skipNextSyncRef.current = true;
    setFamily(ws.family);
    setBills(ws.bills);
    setDocuments(ws.documents);
    setVehicles(ws.vehicles);
    setMedicines(ws.medicines);
    setAppointments(ws.appointments);
    setTasks(ws.tasks);
    setExpenses(ws.expenses);
    setCustomReminders(ws.customReminders);
    setReadNotifIds(ws.readNotifIds);
    setDismissedNotifIds(ws.dismissedNotifIds);
    setLoadedUserId(nextUserId);
  }, []);

  // Bootstrap session on app start (Django token first, fallback to localStorage if offline)
  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const token = getAuthToken();
      if (token) {
        const res = await apiRequest('/api/auth/me/');
        if (!active) return;
        if (res.ok && res.data?.user) {
          setBackendConnected(true);
          setCurrentUser(res.data.user);
          if (res.data.preferences) setPrefs(normalizePrefs(res.data.preferences));
          applyWorkspace(res.data.workspace, res.data.user.id, true);
          saveToStorage(STORAGE_KEYS.session, res.data.user.id);
          setAuthReady(true);
          return;
        }
        if (!res.networkError && res.status === 401) {
          clearAuthToken();
          setBackendConnected(true);
          setAuthReady(true);
          return;
        }
      } else {
        const health = await apiRequest('/api/health/');
        if (!active) return;
        if (health.ok) {
          setBackendConnected(true);
          setAuthReady(true);
          return;
        }
      }

      // Offline fallback (only if Django backend is not running)
      const savedId = loadFromStorage(STORAGE_KEYS.session, null);
      const localUsers = loadFromStorage(STORAGE_KEYS.users, createSeedUsers());
      const matched = localUsers.find((u) => u.id === savedId) || null;
      if (matched) {
        setCurrentUser(matched);
        applyWorkspace(loadLocalWorkspace(matched.id, matched.fullName), matched.id, true);
      }
      setBackendConnected(false);
      setAuthReady(true);
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [applyWorkspace]);

  const warnQuota = useCallback(() => {
    showToast('Browser storage is full. Please remove large files or use a smaller photo.', 'danger');
  }, [showToast]);

  useEffect(() => {
    if (!saveToStorage(STORAGE_KEYS.users, users)) warnQuota();
  }, [users, warnQuota]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.prefs, prefs);
  }, [prefs]);

  const currentUserId = currentUser?.id || null;
  const isDemoUser = Boolean(
    currentUser?.isDemo || currentUserId === DEMO_USER_ID || currentUser?.email === 'ananya.sharma@example.com'
  );

  // Sync active user's isolated workspace to Django DB (and local cache)
  useEffect(() => {
    if (!currentUserId || loadedUserId !== currentUserId) return;

    const ws = {
      family,
      bills,
      documents,
      vehicles,
      medicines,
      appointments,
      tasks,
      expenses,
      customReminders,
      readNotifIds,
      dismissedNotifIds,
    };

    saveToStorage(getWorkspaceKey(currentUserId), ws);

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    if (!getAuthToken()) return;

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      apiRequest('/api/workspace/sync/', { method: 'PUT', body: ws }).then((res) => {
        if (res.ok) setBackendConnected(true);
      });
    }, 350);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [
    currentUserId,
    loadedUserId,
    family,
    bills,
    documents,
    vehicles,
    medicines,
    appointments,
    tasks,
    expenses,
    customReminders,
    readNotifIds,
    dismissedNotifIds,
  ]);

  const logActivity = useCallback(
    (action, memberName) => {
      const actor = memberName || currentUser?.fullName || 'You';
      setFamily((prev) => ({
        ...prev,
        activities: [
          { id: createId('act'), member: actor, action, date: getTodayISO() },
          ...(prev.activities || []).slice(0, 14),
        ],
      }));
    },
    [currentUser]
  );

  // ===== Auth Actions (Django Token Auth with Offline Fallback) =====
  const register = async ({ fullName, email, mobile, password, accountType }) => {
    const cleanEmail = email.trim().toLowerCase();
    const res = await apiRequest('/api/auth/register/', {
      method: 'POST',
      body: { fullName: fullName.trim(), email: cleanEmail, mobile: mobile.trim(), password, accountType },
    });

    if (!res.networkError) {
      setBackendConnected(true);
      if (!res.ok) {
        return { ok: false, error: res.data?.error || 'Registration failed.' };
      }
      setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      if (res.data.preferences) setPrefs(normalizePrefs(res.data.preferences));
      applyWorkspace(res.data.workspace || createEmptyWorkspace(), res.data.user.id, true);
      saveToStorage(STORAGE_KEYS.session, res.data.user.id);
      showToast(`Welcome to LifeAdmin, ${res.data.user.fullName.split(' ')[0]}! Your fresh account is ready.`);
      return { ok: true, user: res.data.user };
    }

    // Offline fallback
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser = {
      id: createId('user'),
      fullName: fullName.trim(),
      email: cleanEmail,
      mobile: mobile.trim(),
      password,
      accountType: accountType || 'Individual',
      isDemo: false,
      createdAt: getTodayISO(),
    };
    const emptyWs = createEmptyWorkspace();
    saveToStorage(getWorkspaceKey(newUser.id), emptyWs);
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    saveToStorage(STORAGE_KEYS.session, newUser.id);
    applyWorkspace(emptyWs, newUser.id, true);
    showToast(`Welcome, ${newUser.fullName.split(' ')[0]}! (Offline mode — start Django to sync.)`);
    return { ok: true, user: newUser };
  };

  const login = async ({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const res = await apiRequest('/api/auth/login/', {
      method: 'POST',
      body: { email: cleanEmail, password },
    });

    if (!res.networkError) {
      setBackendConnected(true);
      if (!res.ok) {
        return { ok: false, error: res.data?.error || 'Invalid email address or password.' };
      }
      setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      if (res.data.preferences) setPrefs(normalizePrefs(res.data.preferences));
      applyWorkspace(res.data.workspace || createEmptyWorkspace(), res.data.user.id, true);
      saveToStorage(STORAGE_KEYS.session, res.data.user.id);
      showToast(`Welcome back, ${res.data.user.fullName.split(' ')[0]}!`);
      return { ok: true, user: res.data.user };
    }

    // Offline fallback
    const matched = users.find((u) => u.email.toLowerCase() === cleanEmail && u.password === password);
    if (!matched) {
      return { ok: false, error: 'Invalid email address or password.' };
    }
    setCurrentUser(matched);
    saveToStorage(STORAGE_KEYS.session, matched.id);
    applyWorkspace(loadLocalWorkspace(matched.id, matched.fullName), matched.id, true);
    showToast(`Welcome back, ${matched.fullName.split(' ')[0]}! (Offline mode)`);
    return { ok: true, user: matched };
  };

  const logout = async () => {
    if (getAuthToken()) {
      await apiRequest('/api/auth/logout/', { method: 'POST' });
    }
    clearAuthToken();
    saveToStorage(STORAGE_KEYS.session, null);
    setCurrentUser(null);
    applyWorkspace(createEmptyWorkspace(), null, true);
    showToast('You have been logged out.', 'info');
  };

  const resetPassword = async (email, newPassword) => {
    const cleanEmail = email.trim().toLowerCase();
    const res = await apiRequest('/api/auth/reset-password/', {
      method: 'POST',
      body: { email: cleanEmail, newPassword },
    });

    if (!res.networkError) {
      setBackendConnected(true);
      if (!res.ok) return { ok: false, error: res.data?.error || 'Could not reset password.' };
      showToast('Password updated! You can now log in.');
      return { ok: true };
    }

    const idx = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
    if (idx === -1) return { ok: false, error: 'No account found with this email address.' };
    setUsers((prev) => prev.map((u, i) => (i === idx ? { ...u, password: newPassword } : u)));
    showToast('Password updated! You can now log in.');
    return { ok: true };
  };

  const updateProfile = async (updates) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' };

    if (getAuthToken()) {
      const res = await apiRequest('/api/auth/profile/', { method: 'PATCH', body: updates });
      if (!res.networkError) {
        if (!res.ok) return { ok: false, error: res.data?.error || 'Failed to update profile.' };
        setCurrentUser(res.data.user);
        showToast('Profile updated successfully.');
        return { ok: true };
      }
    }

    const nextEmail = (updates.email || currentUser.email).trim().toLowerCase();
    const updatedUser = {
      ...currentUser,
      fullName: (updates.fullName ?? currentUser.fullName).trim(),
      email: nextEmail,
      mobile: (updates.mobile ?? currentUser.mobile).trim(),
      accountType: updates.accountType ?? currentUser.accountType,
      profilePhoto: updates.profilePhoto !== undefined ? updates.profilePhoto : currentUser.profilePhoto || null,
    };
    setCurrentUser(updatedUser);
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, ...updatedUser } : u)));
    showToast('Profile updated successfully.');
    return { ok: true };
  };

  const changePassword = async (currentPassword, newPassword) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' };

    if (getAuthToken()) {
      const res = await apiRequest('/api/auth/change-password/', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      if (!res.networkError) {
        if (!res.ok) return { ok: false, error: res.data?.error || 'Could not change password.' };
        if (res.data?.token) setAuthToken(res.data.token);
        showToast('Password changed successfully.');
        return { ok: true };
      }
    }

    if (currentUser.password !== currentPassword) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, password: newPassword } : u))
    );
    showToast('Password changed successfully.');
    return { ok: true };
  };

  // ===== Preferences =====
  const updatePrefs = (partial) => {
    setPrefs((prev) => {
      const next = {
        ...prev,
        ...partial,
        notifications: partial.notifications
          ? { ...prev.notifications, ...partial.notifications }
          : prev.notifications,
      };
      if (getAuthToken()) {
        apiRequest('/api/preferences/', { method: 'PATCH', body: next });
      }
      return next;
    });
  };

  // ===== Family CRUD =====
  const saveFamilyInfo = ({ name, description }) => {
    setFamily((prev) => ({ ...prev, name: name.trim(), description: description.trim() }));
    logActivity(`Updated family profile "${name.trim()}"`);
    showToast('Family details saved.');
  };

  const addFamilyMember = (member) => {
    const color = AVATAR_COLORS[family.members.length % AVATAR_COLORS.length];
    const newMember = {
      id: createId('fam'),
      name: member.name.trim(),
      relation: member.relation.trim(),
      age: member.age ? Number(member.age) : '',
      phone: member.phone?.trim() || '',
      email: member.email?.trim() || '',
      responsibilities: Array.isArray(member.responsibilities) ? member.responsibilities : [],
      avatarColor: member.avatarColor || color,
      photo: member.photo || null,
    };
    setFamily((prev) => ({ ...prev, members: [...prev.members, newMember] }));
    logActivity(`Added ${newMember.name} (${newMember.relation}) to the family`);
    showToast(`${newMember.name} added to family.`);
  };

  const updateFamilyMember = (id, updates) => {
    setFamily((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
    showToast('Family member updated.');
  };

  const deleteFamilyMember = (id) => {
    const member = family.members.find((m) => m.id === id);
    setFamily((prev) => ({ ...prev, members: prev.members.filter((m) => m.id !== id) }));
    if (member) logActivity(`Removed ${member.name} from family members`);
    showToast('Family member removed.', 'info');
  };

  const assignResponsibility = (memberId, text) => {
    const clean = text.trim();
    if (!clean) return;
    const member = family.members.find((m) => m.id === memberId);
    setFamily((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, responsibilities: [...(m.responsibilities || []), clean] } : m
      ),
    }));
    if (member) logActivity(`Assigned "${clean}" to ${member.name}`);
    showToast('Responsibility assigned.');
  };

  const removeResponsibility = (memberId, index) => {
    setFamily((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId
          ? { ...m, responsibilities: (m.responsibilities || []).filter((_, i) => i !== index) }
          : m
      ),
    }));
  };

  // ===== Bills CRUD =====
  const addBill = (bill) => {
    const newBill = { ...bill, id: createId('bill'), amount: Number(bill.amount) || 0 };
    setBills((prev) => [newBill, ...prev]);
    logActivity(`Added bill: ${newBill.name}`);
    showToast('Bill added.');
  };

  const updateBill = (id, updates) => {
    setBills((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, ...updates, amount: Number(updates.amount ?? b.amount) || 0 } : b
      )
    );
    showToast('Bill updated.');
  };

  const deleteBill = (id) => {
    setBills((prev) => prev.filter((b) => b.id !== id));
    showToast('Bill deleted.', 'info');
  };

  const toggleBillStatus = (id) => {
    const target = bills.find((b) => b.id === id);
    if (!target) return;
    const nextStatus = target.status === 'Paid' ? 'Pending' : 'Paid';
    setBills((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, status: nextStatus, paidDate: nextStatus === 'Paid' ? getTodayISO() : '' } : b
      )
    );
    if (nextStatus === 'Paid') {
      logActivity(`Marked "${target.name}" as paid`);
      showToast(`${target.name} marked as Paid!`);
    } else {
      showToast(`${target.name} moved to Pending.`, 'info');
    }
  };

  // ===== Documents CRUD =====
  const addDocument = (doc) => {
    const newDoc = { ...doc, id: createId('doc') };
    setDocuments((prev) => [newDoc, ...prev]);
    logActivity(`Saved document: ${newDoc.title}`);
    showToast('Document saved.');
  };

  const updateDocument = (id, updates) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates } : d)));
    showToast('Document updated.');
  };

  const deleteDocument = (id) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    showToast('Document deleted.', 'info');
  };

  // ===== Vehicles CRUD =====
  const addVehicle = (vehicle) => {
    const newVehicle = { ...vehicle, id: createId('veh') };
    setVehicles((prev) => [newVehicle, ...prev]);
    logActivity(`Added vehicle: ${newVehicle.name}`);
    showToast('Vehicle added.');
  };

  const updateVehicle = (id, updates) => {
    setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, ...updates } : v)));
    showToast('Vehicle updated.');
  };

  const deleteVehicle = (id) => {
    setVehicles((prev) => prev.filter((v) => v.id !== id));
    showToast('Vehicle deleted.', 'info');
  };

  // ===== Health CRUD =====
  const addMedicine = (med) => {
    setMedicines((prev) => [{ ...med, id: createId('med'), takenDate: '' }, ...prev]);
    showToast('Medicine reminder added.');
  };

  const updateMedicine = (id, updates) => {
    setMedicines((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
    showToast('Medicine reminder updated.');
  };

  const deleteMedicine = (id) => {
    setMedicines((prev) => prev.filter((m) => m.id !== id));
    showToast('Medicine reminder removed.', 'info');
  };

  const toggleMedicineTaken = (id) => {
    const today = getTodayISO();
    const target = medicines.find((m) => m.id === id);
    if (!target) return;
    const isTaken = target.takenDate === today;
    setMedicines((prev) => prev.map((m) => (m.id === id ? { ...m, takenDate: isTaken ? '' : today } : m)));
    showToast(
      isTaken ? `Marked ${target.name} as pending.` : `Great! Marked ${target.name} as taken.`,
      isTaken ? 'info' : 'success'
    );
  };

  const addAppointment = (appt) => {
    setAppointments((prev) => [{ ...appt, id: createId('appt') }, ...prev]);
    logActivity(`Added doctor appointment with ${appt.doctorName}`);
    showToast('Doctor appointment added.');
  };

  const updateAppointment = (id, updates) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)));
    showToast('Appointment updated.');
  };

  const deleteAppointment = (id) => {
    setAppointments((prev) => prev.filter((a) => a.id !== id));
    showToast('Appointment deleted.', 'info');
  };

  const toggleAppointmentStatus = (id) => {
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: a.status === 'Completed' ? 'Upcoming' : 'Completed' } : a
      )
    );
    showToast('Appointment status updated.');
  };

  // ===== Tasks CRUD =====
  const addTask = (task) => {
    const newTask = { ...task, id: createId('task'), status: task.status || 'Pending' };
    setTasks((prev) => [newTask, ...prev]);
    logActivity(`Created task: ${newTask.title}`);
    showToast('Task created.');
  };

  const updateTask = (id, updates) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    showToast('Task updated.');
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast('Task deleted.', 'info');
  };

  const setTaskStatus = (id, status) => {
    const target = tasks.find((t) => t.id === id);
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    if (target && status === 'Completed') {
      logActivity(`Completed task: ${target.title}`);
      showToast('Task marked as Completed!');
    }
  };

  // ===== Expenses CRUD =====
  const addExpense = (expense) => {
    const newExp = { ...expense, id: createId('exp'), amount: Number(expense.amount) || 0 };
    setExpenses((prev) => [newExp, ...prev]);
    showToast('Expense added.');
  };

  const updateExpense = (id, updates) => {
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, ...updates, amount: Number(updates.amount ?? e.amount) || 0 } : e
      )
    );
    showToast('Expense updated.');
  };

  const deleteExpense = (id) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast('Expense deleted.', 'info');
  };

  // ===== Custom Reminders CRUD =====
  const addCustomReminder = (rem) => {
    setCustomReminders((prev) => [{ ...rem, id: createId('rem') }, ...prev]);
    showToast('Reminder added.');
  };

  const deleteCustomReminder = (id) => {
    setCustomReminders((prev) => prev.filter((r) => r.id !== id));
    showToast('Reminder removed.', 'info');
  };

  // ===== Notifications =====
  const notifications = useMemo(
    () =>
      buildNotifications({
        bills,
        documents,
        vehicles,
        medicines,
        appointments,
        tasks,
        customReminders,
        readIds: readNotifIds,
        dismissedIds: dismissedNotifIds,
        prefs,
        currency: prefs.currency,
      }),
    [bills, documents, vehicles, medicines, appointments, tasks, customReminders, readNotifIds, dismissedNotifIds, prefs]
  );

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const markNotificationRead = (id) => {
    setReadNotifIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const toggleNotificationRead = (id) => {
    setReadNotifIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const markAllNotificationsRead = () => {
    setReadNotifIds((prev) => {
      const next = new Set(prev);
      notifications.forEach((n) => next.add(n.id));
      return Array.from(next);
    });
    showToast('All notifications marked as read.', 'info');
  };

  const dismissNotification = (id) => {
    setDismissedNotifIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const restoreDismissedNotifications = () => {
    setDismissedNotifIds([]);
    showToast('Dismissed reminders restored.', 'info');
  };

  // ===== Reset Demo Data / Clear User Data =====
  const resetDemoData = async () => {
    if (!currentUserId) return;
    if (getAuthToken()) {
      const res = await apiRequest('/api/workspace/reset/', { method: 'POST' });
      if (!res.networkError && res.ok) {
        applyWorkspace(res.data.workspace, currentUserId, true);
        showToast(isDemoUser ? 'Demo sample data restored.' : 'All your records have been cleared.', isDemoUser ? 'success' : 'info');
        return;
      }
    }
    if (isDemoUser) {
      applyWorkspace(createDemoWorkspace(currentUser?.fullName || 'Ananya Sharma'), currentUserId);
      showToast('Demo sample data restored.');
    } else {
      applyWorkspace(createEmptyWorkspace(), currentUserId);
      showToast('All your records have been cleared.', 'info');
    }
  };

  const value = {
    authReady,
    backendConnected,
    users,
    currentUser,
    isDemoUser,
    register,
    login,
    logout,
    resetPassword,
    updateProfile,
    changePassword,
    prefs,
    updatePrefs,
    toast,
    showToast,
    hideToast,
    family,
    bills,
    documents,
    vehicles,
    medicines,
    appointments,
    tasks,
    expenses,
    customReminders,
    notifications,
    unreadCount,
    saveFamilyInfo,
    addFamilyMember,
    updateFamilyMember,
    deleteFamilyMember,
    assignResponsibility,
    removeResponsibility,
    addBill,
    updateBill,
    deleteBill,
    toggleBillStatus,
    addDocument,
    updateDocument,
    deleteDocument,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    toggleMedicineTaken,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    toggleAppointmentStatus,
    addTask,
    updateTask,
    deleteTask,
    setTaskStatus,
    addExpense,
    updateExpense,
    deleteExpense,
    addCustomReminder,
    deleteCustomReminder,
    markNotificationRead,
    toggleNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    restoreDismissedNotifications,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
