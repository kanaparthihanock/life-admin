import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiArrowRight,
  FiMessageCircle,
  FiPieChart,
  FiRefreshCw,
  FiSend,
  FiShield,
} from 'react-icons/fi';
import { MdReceiptLong } from 'react-icons/md';
import { useApp } from '../context/AppContext';
import { daysUntil, formatCurrency, getMonthKey, getTodayISO } from '../utils/dateUtils';
import { sendMoneyAdvisorMessage } from '../utils/budgetAdvisorClient';
import { apiRequest, getAuthToken } from '../utils/api';
import { loadFromStorage, saveToStorage } from '../utils/storage';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';

const INITIAL_FOLLOW_UPS = [
  'Today overview',
  'Divide 50000 salary',
  'Review my spending',
  'Show pending bills',
  'Save 100000 in 12 months',
  'How to save more money?',
];

function createWelcomeMessage(firstName) {
  return {
    id: 'welcome_bot',
    role: 'assistant',
    text: [
      `Hello${firstName ? `, **${firstName}**` : ''}! 👋 I am your **LifeAdmin Assistant**.`,
      '',
      'Ask me **anything** — dividing your salary, saving money, quick math, checking bills/tasks/documents/vehicles, or how to use the app.',
    ].join('\n'),
    actions: [
      { label: 'Today Overview', prompt: 'Today overview' },
      { label: 'Divide 50,000', prompt: 'Divide 50000 salary' },
    ],
    followUps: INITIAL_FOLLOW_UPS,
    source: 'builtin',
  };
}

function renderInline(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMessage({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="la-chat-formatted">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} style={{ height: 7 }} />;
        if (trimmed.startsWith('- ')) {
          return (
            <div key={i} className="d-flex gap-2 align-items-start mb-1">
              <span style={{ color: 'var(--la-primary)', fontWeight: 700 }}>•</span>
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={i} className="d-flex gap-2 align-items-start mb-1">
              <span className="fw-semibold" style={{ color: 'var(--la-primary)', minWidth: 18 }}>
                {match[1]}
              </span>
              <span>{renderInline(match[2])}</span>
            </div>
          );
        }
        return (
          <div key={i} className="mb-1">
            {renderInline(trimmed)}
          </div>
        );
      })}
    </div>
  );
}

function BudgetSplitCard({ breakdown }) {
  if (!breakdown || !Array.isArray(breakdown.parts)) return null;
  return (
    <div className="la-split-card mt-3">
      <div className="d-flex justify-content-between align-items-center small fw-semibold mb-2">
        <span>{breakdown.mode === 'family' ? 'Family Split (60/20/20)' : 'Budget Split (50/30/20)'}</span>
        <span>{formatCurrency(breakdown.total, breakdown.currency)}</span>
      </div>
      <div className="la-split-bar mb-2">
        {breakdown.parts.map((p) => (
          <div
            key={p.label}
            style={{ width: `${p.pct}%`, backgroundColor: p.color }}
            title={`${p.label}: ${p.pct}%`}
          />
        ))}
      </div>
      <div className="row g-2">
        {breakdown.parts.map((p) => (
          <div className="col-4" key={p.label}>
            <div className="la-split-item">
              <div className="d-flex align-items-center gap-1 small la-text-muted">
                <span className="la-split-dot" style={{ backgroundColor: p.color }} />
                <span>{p.label}</span>
              </div>
              <div className="fw-bold small">{formatCurrency(p.amount, breakdown.currency)}</div>
              <div className="la-text-muted" style={{ fontSize: '0.7rem' }}>{p.pct}%</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MoneyAdvisorPage() {
  const {
    currentUser,
    expenses,
    bills,
    tasks,
    documents,
    vehicles,
    medicines,
    appointments,
    family,
    prefs,
  } = useApp();
  const navigate = useNavigate();

  const currency = prefs.currency;
  const firstName = currentUser?.fullName?.split(' ')[0] || '';
  const chatStorageKey = `lifeadmin_chat_${currentUser?.id || 'guest'}`;

  const [messages, setMessages] = useState(() =>
    loadFromStorage(chatStorageKey, [createWelcomeMessage(firstName)])
  );
  const [input, setInput] = useState('');
  const [salaryInput, setSalaryInput] = useState('');
  const [sending, setSending] = useState(false);
  const [aiMode, setAiMode] = useState('builtin');
  const endRef = useRef(null);

  // Switch chat history cleanly when switching accounts (loads from Django DB if signed in)
  useEffect(() => {
    const localMsgs = loadFromStorage(chatStorageKey, [createWelcomeMessage(firstName)]);
    setMessages(localMsgs);

    if (getAuthToken()) {
      apiRequest('/api/chat/history/').then((res) => {
        if (res.ok && Array.isArray(res.data?.messages) && res.data.messages.length > 0) {
          setMessages([createWelcomeMessage(firstName), ...res.data.messages]);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatStorageKey]);

  useEffect(() => {
    saveToStorage(chatStorageKey, messages.slice(-40));
  }, [chatStorageKey, messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    apiRequest('/api/health/').then((res) => {
      if (res.ok && res.data?.aiMode) setAiMode(res.data.aiMode);
    });
  }, []);

  // Build rich live context from EVERY LifeAdmin module
  const financialContext = useMemo(() => {
    const today = getTodayISO();
    const monthKey = getMonthKey(today);
    const monthExpenses = expenses.filter((e) => getMonthKey(e.date) === monthKey);
    const monthlySpend = monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);

    const catMap = {};
    monthExpenses.forEach((e) => {
      catMap[e.category] = (catMap[e.category] || 0) + Number(e.amount || 0);
    });
    const categories = Object.entries(catMap)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);

    const pendingBills = bills
      .filter((b) => b.status === 'Pending')
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
    const pendingBillsTotal = pendingBills.reduce((s, b) => s + Number(b.amount || 0), 0);

    const pendingTasks = tasks.filter((t) => t.status !== 'Completed');
    const completedTasksCount = tasks.length - pendingTasks.length;

    const expiringDocs = documents.filter((d) => {
      const diff = daysUntil(d.expiryDate);
      return diff !== null && diff <= 30;
    });

    const vehicleAlerts = [];
    vehicles.forEach((v) => {
      [
        { label: 'Insurance expiry', date: v.insuranceExpiry },
        { label: 'PUC expiry', date: v.pucExpiry },
        { label: 'Service due', date: v.nextServiceDate },
      ].forEach((item) => {
        const diff = daysUntil(item.date);
        if (diff !== null && diff <= 30) {
          vehicleAlerts.push({ name: v.name, label: item.label, date: item.date });
        }
      });
    });

    const pendingMeds = medicines.filter((m) => m.takenDate !== today);
    const upcomingAppts = appointments.filter((a) => a.status !== 'Completed');

    return {
      currency,
      monthlySpend,
      pendingBillsCount: pendingBills.length,
      pendingBillsTotal,
      pendingBills: pendingBills.map((b) => ({ name: b.name, amount: b.amount, dueDate: b.dueDate })),
      topCategory: categories[0]?.category || '',
      topCategoryAmount: categories[0]?.total || 0,
      categories,
      pendingTasks: pendingTasks.map((t) => ({ title: t.title, priority: t.priority, dueDate: t.dueDate })),
      completedTasksCount,
      expiringDocs: expiringDocs.map((d) => ({ title: d.title, category: d.category, expiryDate: d.expiryDate })),
      vehicleAlerts,
      pendingMeds: pendingMeds.map((m) => ({ name: m.name, person: m.person, timing: m.timing, timeLabel: m.timeLabel })),
      upcomingAppts: upcomingAppts.map((a) => ({ doctorName: a.doctorName, person: a.person, date: a.date, time: a.time })),
      familyMembers: (family.members || []).map((m) => ({ name: m.name, relation: m.relation, responsibilities: m.responsibilities })),
    };
  }, [expenses, bills, tasks, documents, vehicles, medicines, appointments, family.members, currency]);

  const activeFollowUps = useMemo(() => {
    const lastBot = [...messages].reverse().find((m) => m.role === 'assistant' && m.followUps?.length);
    return lastBot ? lastBot.followUps : INITIAL_FOLLOW_UPS;
  }, [messages]);

  const handleSend = async (customText) => {
    const text = (customText !== undefined ? customText : input).trim();
    if (!text || sending) return;

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    const result = await sendMoneyAdvisorMessage({
      message: text,
      history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
      financialContext,
    });

    if (result.source === 'gemini') setAiMode('gemini');

    setMessages((prev) => [
      ...prev,
      {
        id: `b_${Date.now()}`,
        role: 'assistant',
        text: result.reply,
        breakdown: result.breakdown || null,
        actions: result.actions || [],
        followUps: result.followUps?.length ? result.followUps : INITIAL_FOLLOW_UPS,
        source: result.source,
      },
    ]);
    setSending(false);
  };

  const handleSalarySplit = (e) => {
    e.preventDefault();
    const cleaned = Number(String(salaryInput).replace(/[^\d.]/g, ''));
    if (!cleaned || cleaned < 100) return;
    setSalaryInput('');
    handleSend(`Divide ${Math.round(cleaned)} salary`);
  };

  const handleResetChat = async () => {
    setMessages([createWelcomeMessage(firstName)]);
    if (getAuthToken()) {
      await apiRequest('/api/chat/history/', { method: 'DELETE' });
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Assistant & Money Advisor"
        subtitle="Ask anything about your bills, tasks, documents, spending, or budget splits."
        action={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <StatusBadge variant={aiMode === 'gemini' ? 'success' : 'primary'}>
              {aiMode === 'gemini' ? 'Live Gemini AI' : 'Smart Assistant'}
            </StatusBadge>
            <button
              type="button"
              className="btn btn-sm btn-light-surface"
              onClick={handleResetChat}
            >
              <FiRefreshCw size={14} /> New Chat
            </button>
          </div>
        }
      />

      {/* Quick Snapshot + Instant Salary Splitter */}
      <div className="row g-2 g-md-3 mb-3">
        <div className="col-6 col-lg-4">
          <div className="la-card p-3 h-100 d-flex align-items-center gap-2 gap-md-3">
            <div className="la-icon-badge la-icon-badge-sm la-icon-primary">
              <FiPieChart />
            </div>
            <div className="min-w-0">
              <div className="la-text-muted text-truncate" style={{ fontSize: '0.75rem' }}>Spent This Month</div>
              <div className="fw-bold text-truncate">
                {formatCurrency(financialContext.monthlySpend, currency)}
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-4">
          <div className="la-card p-3 h-100 d-flex align-items-center gap-2 gap-md-3">
            <div className="la-icon-badge la-icon-badge-sm la-icon-warning">
              <MdReceiptLong />
            </div>
            <div className="min-w-0">
              <div className="la-text-muted text-truncate" style={{ fontSize: '0.75rem' }}>Pending Bills</div>
              <div className="fw-bold text-truncate">
                {formatCurrency(financialContext.pendingBillsTotal, currency)}
              </div>
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-4">
          <form onSubmit={handleSalarySplit} className="la-card p-2 px-3 h-100 d-flex align-items-center gap-2">
            <input
              type="number"
              min="100"
              className="form-control form-control-sm"
              placeholder="Enter monthly salary to split..."
              value={salaryInput}
              onChange={(e) => setSalaryInput(e.target.value)}
              aria-label="Monthly salary for instant split"
            />
            <button type="submit" className="btn btn-sm btn-primary flex-shrink-0">
              Split
            </button>
          </form>
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="la-card la-chat-shell">
        <div className="la-chat-messages">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`la-chat-row ${msg.role === 'user' ? 'la-chat-row-user' : 'la-chat-row-bot'}`}
            >
              {msg.role === 'assistant' && (
                <div className="la-chat-avatar" aria-hidden="true">
                  <FiMessageCircle size={17} />
                </div>
              )}
              <div
                className={`la-chat-bubble ${
                  msg.role === 'user' ? 'la-chat-bubble-user' : 'la-chat-bubble-bot'
                }`}
              >
                {msg.role === 'user' ? (
                  <div>{msg.text}</div>
                ) : (
                  <>
                    <FormattedMessage text={msg.text} />
                    {msg.breakdown && <BudgetSplitCard breakdown={msg.breakdown} />}
                    {Array.isArray(msg.actions) && msg.actions.length > 0 && (
                      <div className="d-flex flex-wrap gap-2 mt-3">
                        {msg.actions.map((act) => (
                          <button
                            key={act.label}
                            type="button"
                            className="btn btn-sm btn-secondary-soft py-1 px-3"
                            style={{ fontSize: '0.78rem' }}
                            disabled={sending}
                            onClick={() => {
                              if (act.to) navigate(act.to);
                              else if (act.prompt) handleSend(act.prompt);
                            }}
                          >
                            <span>{act.label}</span>
                            {act.to && <FiArrowRight size={13} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="la-chat-row la-chat-row-bot">
              <div className="la-chat-avatar">
                <FiMessageCircle size={17} />
              </div>
              <div className="la-chat-bubble la-chat-bubble-bot la-text-muted small">
                Thinking...
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Dynamic Contextual Follow-Up Chips */}
        <div className="la-chat-suggestions">
          {activeFollowUps.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="la-pill-btn py-1 px-3"
              style={{ fontSize: '0.78rem' }}
              disabled={sending}
              onClick={() => handleSend(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          className="la-chat-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            className="form-control"
            placeholder="Ask anything: bills, tasks, salary split, math, savings..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            aria-label="Ask LifeAdmin Assistant"
          />
          <button
            type="submit"
            className="btn btn-primary px-3 flex-shrink-0"
            disabled={sending || !input.trim()}
            aria-label="Send message"
          >
            <FiSend size={16} />
            <span className="d-none d-sm-inline">Send</span>
          </button>
        </form>
      </div>

      <div className="d-flex align-items-center gap-2 small la-text-muted mt-2 px-1">
        <FiShield size={14} className="flex-shrink-0" />
        <span>
          Educational budgeting &amp; organization assistant — not certified financial or medical advice.
        </span>
      </div>
    </div>
  );
}

export default MoneyAdvisorPage;
