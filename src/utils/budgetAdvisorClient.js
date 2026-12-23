/**
 * Frontend mirror of the LifeAdmin Smart Assistant engine.
 * Guarantees interactive chat responses for everything even if the backend isn't running.
 */

const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€' };

function fmt(amount, currency = 'INR') {
  const num = Math.round(Number(amount) || 0);
  const symbol = CURRENCY_SYMBOLS[currency] || '₹';
  const locale = currency === 'USD' ? 'en-US' : currency === 'EUR' ? 'de-DE' : 'en-IN';
  return `${symbol}${num.toLocaleString(locale)}`;
}

function extractAmount(text) {
  const lower = String(text || '').toLowerCase().replace(/,/g, '');
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs)\b/);
  if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000);
  const kMatch = lower.match(/(?:₹|\$|€|rs\.?\s*|inr\s*)?(\d+(?:\.\d+)?)\s*k\b/);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);
  const numMatch = lower.match(/(\d{3,8})(?:\.\d+)?/);
  return numMatch ? Math.round(parseFloat(numMatch[1])) : null;
}

function tryCalculate(text, currency = 'INR') {
  const lower = String(text || '').toLowerCase().replace(/,/g, '').trim();
  const pctMatch = lower.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(?:₹|\$|€)?\s*(\d+(?:\.\d+)?)/);
  if (pctMatch) {
    const pct = parseFloat(pctMatch[1]);
    const base = parseFloat(pctMatch[2]);
    const val = (pct / 100) * base;
    return {
      reply: `**${pct}%** of **${fmt(base, currency)}** is **${fmt(val, currency)}**.\n\nRemaining after setting it aside: **${fmt(base - val, currency)}**.`,
      actions: [{ label: 'Divide a salary', prompt: `Divide ${Math.round(base)} salary` }],
      followUps: ['How to save more money?', 'Review my spending', 'Emergency fund plan'],
    };
  }
  const calcMatch = lower.match(/(?:what is|calculate|calc|=)?\s*(?:₹|\$|€)?\s*(\d+(?:\.\d+)?)\s*([+\-*/x×])\s*(?:₹|\$|€)?\s*(\d+(?:\.\d+)?)\s*\??$/);
  if (calcMatch) {
    const a = parseFloat(calcMatch[1]);
    const op = calcMatch[2];
    const b = parseFloat(calcMatch[3]);
    let res = 0;
    let label = op;
    if (op === '+') res = a + b;
    else if (op === '-') res = a - b;
    else if (op === '*' || op === 'x' || op === '×') { res = a * b; label = '×'; }
    else if (op === '/') {
      if (b === 0) return { reply: 'Cannot divide by zero — try another number!', followUps: ['Today overview'] };
      res = a / b;
      label = '÷';
    }
    return {
      reply: `**${a.toLocaleString('en-IN')} ${label} ${b.toLocaleString('en-IN')} = ${Number(res.toFixed(2)).toLocaleString('en-IN')}**`,
      followUps: ['Divide 50000 salary', 'Review my spending', 'How to save more money?'],
    };
  }
  return null;
}

export function localBudgetReply(message, ctx = {}) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const currency = ctx.currency || 'INR';

  const monthSpend = Number(ctx.monthlySpend) || 0;
  const pendingBillsTotal = Number(ctx.pendingBillsTotal) || 0;
  const pendingBillsCount = Number(ctx.pendingBillsCount) || 0;
  const pendingBills = Array.isArray(ctx.pendingBills) ? ctx.pendingBills : [];
  const topCategory = ctx.topCategory || '';
  const topCategoryAmount = Number(ctx.topCategoryAmount) || 0;
  const categories = Array.isArray(ctx.categories) ? ctx.categories : [];
  const pendingTasks = Array.isArray(ctx.pendingTasks) ? ctx.pendingTasks : [];
  const completedTasksCount = Number(ctx.completedTasksCount) || 0;
  const expiringDocs = Array.isArray(ctx.expiringDocs) ? ctx.expiringDocs : [];
  const vehicleAlerts = Array.isArray(ctx.vehicleAlerts) ? ctx.vehicleAlerts : [];
  const pendingMeds = Array.isArray(ctx.pendingMeds) ? ctx.pendingMeds : [];
  const upcomingAppts = Array.isArray(ctx.upcomingAppts) ? ctx.upcomingAppts : [];
  const familyMembers = Array.isArray(ctx.familyMembers) ? ctx.familyMembers : [];
  const amount = extractAmount(text);

  const mathRes = tryCalculate(text, currency);
  if (mathRes) return mathRes;

  if (/(today|overview|my day|everything|all status|what.*due|what.*pending|dashboard|check my life|check all)/.test(lower)) {
    const lines = ['Here is your live **LifeAdmin Overview**:', ''];
    lines.push(`- **Bills:** ${pendingBillsCount > 0 ? `${pendingBillsCount} pending (${fmt(pendingBillsTotal, currency)})` : 'All paid / none added'}`);
    lines.push(`- **Tasks:** ${pendingTasks.length} pending, ${completedTasksCount} completed`);
    lines.push(`- **Expenses (this month):** ${fmt(monthSpend, currency)}`);
    lines.push(`- **Documents expiring soon:** ${expiringDocs.length}`);
    lines.push(`- **Vehicle reminders:** ${vehicleAlerts.length}`);
    lines.push(`- **Health today:** ${pendingMeds.length} medicine${pendingMeds.length === 1 ? '' : 's'} pending, ${upcomingAppts.length} upcoming appointment${upcomingAppts.length === 1 ? '' : 's'}`);
    lines.push(`- **Family members:** ${familyMembers.length}`);
    return {
      reply: lines.join('\n'),
      actions: [
        { label: 'Bills', to: '/bills' },
        { label: 'Tasks', to: '/tasks' },
        { label: 'Expenses', to: '/expenses' },
      ],
      followUps: ['Review my spending', 'Show my pending tasks', 'Divide 50000 salary'],
    };
  }

  const goalMatch = lower.match(/(?:save|goal|buy|target).*?(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lakhs)?.*?(?:in|over|for)\s*(\d+)\s*(month|months|mo|year|years|yr)/);
  if (goalMatch) {
    let target = parseFloat(goalMatch[1].replace(/,/g, ''));
    if (goalMatch[2] === 'k') target *= 1000;
    if (goalMatch[2]?.startsWith('lakh')) target *= 100000;
    let months = parseInt(goalMatch[3], 10);
    if (goalMatch[4]?.startsWith('y')) months *= 12;
    if (months > 0 && target > 0) {
      return {
        reply: [
          `To reach **${fmt(target, currency)}** in **${months} month${months === 1 ? '' : 's'}**:`,
          `- **Save per month:** ${fmt(Math.ceil(target / months), currency)}`,
          `- **Roughly per day:** ${fmt(Math.ceil(target / (months * 30)), currency)}`,
        ].join('\n'),
        actions: [{ label: 'Add Savings Reminder', to: '/tasks' }],
        followUps: ['How to save more money?', 'Divide 50000 salary'],
      };
    }
  }

  if (amount && amount >= 500 && /(salary|income|earn|divide|split|budget|month|plan|spend|save)/.test(lower)) {
    const isFamily = /(family|60\/20\/20|household|wife|husband|kids)/.test(lower);
    const needsPct = isFamily ? 60 : 50;
    const wantsPct = isFamily ? 20 : 30;
    const savePct = 20;
    const needs = Math.round((amount * needsPct) / 100);
    const wants = Math.round((amount * wantsPct) / 100);
    const savings = amount - needs - wants;
    const lines = [
      `Here is a clean **${isFamily ? 'Family-First 60/20/20' : 'Classic 50/30/20'}** plan for **${fmt(amount, currency)}**:`,
      '',
      `- **Needs (${needsPct}%) — ${fmt(needs, currency)}:** Rent, bills, groceries, transport.`,
      `- **Wants (${wantsPct}%) — ${fmt(wants, currency)}:** Dining, shopping, leisure.`,
      `- **Savings (${savePct}%) — ${fmt(savings, currency)}:** Emergency fund & goals.`,
    ];
    if (pendingBillsTotal > 0) {
      lines.push('', `*From your bills:* Set aside **${fmt(pendingBillsTotal, currency)}** inside Needs first.`);
    }
    return {
      reply: lines.join('\n'),
      breakdown: {
        total: amount,
        currency,
        mode: isFamily ? 'family' : 'classic',
        parts: [
          { label: 'Needs', pct: needsPct, amount: needs, color: '#3454D1' },
          { label: 'Wants', pct: wantsPct, amount: wants, color: '#6C63FF' },
          { label: 'Savings', pct: savePct, amount: savings, color: '#28A745' },
        ],
      },
      actions: [
        isFamily
          ? { label: 'Try 50/30/20 Classic', prompt: `Divide ${amount} salary` }
          : { label: 'Try 60/20/20 Family', prompt: `Family split ${amount} salary` },
        { label: 'View Expenses', to: '/expenses' },
      ],
      followUps: ['Emergency fund plan', 'How to save more money?', 'Review my spending'],
    };
  }

  if (/(bill|rent|electricity|water|internet|recharge|overdue|payment)/.test(lower)) {
    if (pendingBills.length === 0) {
      return {
        reply: 'You have **no pending bills** right now. Add bills anytime on the **Bills** page.',
        actions: [{ label: 'Open Bills', to: '/bills' }],
        followUps: ['Today overview', 'Review my spending'],
      };
    }
    const lines = [`You have **${pendingBills.length} pending bill${pendingBills.length === 1 ? '' : 's'}** (${fmt(pendingBillsTotal, currency)}):`, ''];
    pendingBills.slice(0, 5).forEach((b) => lines.push(`- **${b.name}** — ${fmt(b.amount, currency)} (Due: ${b.dueDate || 'not set'})`));
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Pay / Manage Bills', to: '/bills' }],
      followUps: ['Review my spending', 'Show my pending tasks'],
    };
  }

  if (/(task|to do|todo|pending work|deadline|chore)/.test(lower)) {
    if (pendingTasks.length === 0) {
      return {
        reply: `No pending tasks right now (${completedTasksCount} completed).`,
        actions: [{ label: 'Open Tasks', to: '/tasks' }],
        followUps: ['Today overview', 'Show pending bills'],
      };
    }
    const lines = [`You have **${pendingTasks.length} pending task${pendingTasks.length === 1 ? '' : 's'}**:`, ''];
    pendingTasks.slice(0, 5).forEach((t) => lines.push(`- **${t.title}** (${t.priority || 'Medium'})`));
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Manage Tasks', to: '/tasks' }],
      followUps: ['Show pending bills', 'Today overview'],
    };
  }

  if (/(document|aadhaar|aadhar|pan|passport|licence|license|policy|expir)/.test(lower)) {
    return {
      reply: expiringDocs.length === 0
        ? 'No documents are expiring in the next 30 days!'
        : `**${expiringDocs.length} document${expiringDocs.length === 1 ? '' : 's'}** expiring soon:\n\n` + expiringDocs.slice(0, 5).map((d) => `- **${d.title}** (${d.expiryDate})`).join('\n'),
      actions: [{ label: 'Open Documents', to: '/documents' }],
      followUps: ['Vehicle reminders', 'Today overview'],
    };
  }

  if (/(vehicle|car|bike|scooter|puc|service|insurance)/.test(lower)) {
    return {
      reply: vehicleAlerts.length === 0
        ? 'No urgent vehicle reminders right now!'
        : 'Upcoming **vehicle reminders**:\n\n' + vehicleAlerts.slice(0, 5).map((v) => `- **${v.name}** — ${v.label} (${v.date})`).join('\n'),
      actions: [{ label: 'Open Vehicles', to: '/vehicles' }],
      followUps: ['Any expiring documents?', 'Today overview'],
    };
  }

  if (/(health|medicine|tablet|doctor|appointment|clinic|checkup|prescription)/.test(lower)) {
    return {
      reply: [
        '**Health Reminders:**',
        `- Medicines pending today: **${pendingMeds.length}**`,
        `- Upcoming doctor appointments: **${upcomingAppts.length}**`,
        '',
        '*Note: Reminders & scheduling only — not medical advice.*',
      ].join('\n'),
      actions: [{ label: 'Open Health', to: '/health' }],
      followUps: ['Today overview', 'Family summary'],
    };
  }

  if (/(family|member|spouse|wife|husband|partner|kids|share|household)/.test(lower)) {
    if (familyMembers.length > 0 && /(who|list|my family|member|summary)/.test(lower)) {
      return {
        reply: `You have **${familyMembers.length} family members**:\n\n` + familyMembers.slice(0, 6).map((m) => `- **${m.name}** (${m.relation})`).join('\n'),
        actions: [{ label: 'Manage Family', to: '/family' }],
        followUps: ['Split expenses as a family', 'Today overview'],
      };
    }
    return {
      reply: [
        'Simple way to **share money as a family**:',
        '1. Pool fixed bills into one shared bucket.',
        '2. Keep a small personal allowance for each adult.',
        '3. Set one shared savings goal together.',
      ].join('\n'),
      actions: [{ label: 'Family Split 60000', prompt: 'Family split 60000 salary' }, { label: 'Open Family', to: '/family' }],
      followUps: ['Divide 50000 salary', 'Emergency fund plan'],
    };
  }

  if (/(my spend|my expense|summary|analyz|review|where.*money)/.test(lower)) {
    if (monthSpend === 0 && pendingBillsTotal === 0) {
      return {
        reply: 'No expenses or bills recorded this month yet. Add a couple of entries to get instant insights!',
        actions: [{ label: 'Add Expense', to: '/expenses' }, { label: 'Add Bill', to: '/bills' }],
        followUps: ['Divide 50000 salary', 'How to save more money?'],
      };
    }
    const lines = [
      '**This month snapshot:**',
      `- Spending: **${fmt(monthSpend, currency)}**`,
      `- Pending bills: **${pendingBillsCount}** (${fmt(pendingBillsTotal, currency)})`,
    ];
    if (topCategory) lines.push(`- Highest category: **${topCategory}** (${fmt(topCategoryAmount, currency)})`);
    categories.slice(0, 3).forEach((c) => lines.push(`- ${c.category}: ${fmt(c.total, currency)}`));
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Open Expenses', to: '/expenses' }],
      followUps: ['How to save more money?', 'Divide 50000 salary'],
    };
  }

  if (/(emergency|backup|unexpected|rainy)/.test(lower)) {
    const base = monthSpend > 0 ? monthSpend : 25000;
    return {
      reply: [
        '**Emergency fund goals:**',
        `- 1 month starter: **${fmt(base, currency)}**`,
        `- 3 months comfort: **${fmt(base * 3, currency)}**`,
        `- 6 months family safety: **${fmt(base * 6, currency)}**`,
      ].join('\n'),
      actions: [{ label: 'Plan 3-Month Goal', prompt: `Save ${base * 3} in 12 months` }],
      followUps: ['How to save more money?', 'Divide 50000 salary'],
    };
  }

  if (/(save|saving|cut|reduce|tip|debt|loan|emi|food|grocer|invest)/.test(lower)) {
    return {
      reply: [
        '**5 simple money-saving habits:**',
        '1. Save **10%–20%** as soon as income arrives.',
        '2. Wait **24 hours** before non-essential shopping.',
        '3. Separate bill money from daily spending cash.',
        '4. Plan groceries weekly with a list.',
        '5. Clear high-interest debt/credit cards first.',
      ].join('\n'),
      actions: [{ label: 'Divide 50000 Salary', prompt: 'Divide 50000 salary' }],
      followUps: ['Emergency fund plan', 'Review my spending'],
    };
  }

  if (/(how (to|do i)|upload|photo|picture|dark mode|theme|password|settings)/.test(lower)) {
    return {
      reply: [
        '**Quick LifeAdmin Help:**',
        '- **Upload photos/PDFs:** Open Settings, Family, Vehicles, Documents, Bills, Health, or Expenses and tap **Upload Image**.',
        '- **Theme & currency:** Open **Settings**.',
        '- **Private accounts:** Every new email starts completely empty with zero demo data.',
      ].join('\n'),
      actions: [{ label: 'Open Settings', to: '/settings' }],
      followUps: ['Today overview', 'Divide 50000 salary'],
    };
  }

  return {
    reply: [
      'I can help with **everything in LifeAdmin** and everyday money questions! Try:',
      '- *"Today overview"* — Check bills, tasks, docs, vehicles & health',
      '- *"Divide 50000 salary"* — Interactive budget split',
      '- *"Save 100000 in 12 months"* — Savings goal calculator',
      '- *"20% of 40000"* — Instant math',
    ].join('\n'),
    actions: [{ label: 'Today Overview', prompt: 'Today overview' }],
    followUps: ['Divide 50000 salary', 'Show pending bills', 'How to save more money?'],
  };
}

export async function sendMoneyAdvisorMessage({ message, history, financialContext }) {
  try {
    const token = window.localStorage.getItem('lifeadmin_auth_token') || '';
    const apiBase = process.env.REACT_APP_API_URL || '';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 14000);

    const res = await fetch(`${apiBase}/api/chat/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
      body: JSON.stringify({ message, history, financialContext }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.ok && data.reply) {
        return {
          reply: data.reply,
          breakdown: data.breakdown || null,
          actions: Array.isArray(data.actions) ? data.actions : [],
          followUps: Array.isArray(data.followUps) ? data.followUps : [],
          source: data.source || 'builtin',
        };
      }
    }
  } catch (err) {
    // Graceful local fallback
  }

  const local = localBudgetReply(message, financialContext);
  return {
    reply: local.reply,
    breakdown: local.breakdown || null,
    actions: local.actions || [],
    followUps: local.followUps || [],
    source: 'local',
  };
}
