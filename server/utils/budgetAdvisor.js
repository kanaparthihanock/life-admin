/**
 * Smart LifeAdmin Assistant & Money Advisor Engine.
 * Handles budgeting, salary splits, savings goals, safe math calculations,
 * live LifeAdmin account summaries (bills, tasks, docs, vehicles, health, family),
 * and app how-to guidance. Works immediately with zero external API keys.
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
  const numMatch = lower.match(/(?:₹|\$|€|rs\.?\s*|inr\s*|earn\s+|salary\s+(?:is\s+)?|income\s+(?:is\s+)?|budget\s+(?:is\s+)?|divide\s+|split\s+|save\s+|goal\s+)?(\d{3,8})(?:\.\d+)?/);
  return numMatch ? Math.round(parseFloat(numMatch[1])) : null;
}

/**
 * Safe arithmetic / percentage calculator (no eval)
 */
function tryCalculate(text, currency = 'INR') {
  const lower = String(text || '').toLowerCase().replace(/,/g, '').trim();

  // Percentage: "20% of 45000"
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

  // Simple two-number math: "12000 + 4500", "50000 - 18000", "2500 * 12", "60000 / 12"
  const calcMatch = lower.match(/(?:what is|calculate|calc|=)?\s*(?:₹|\$|€)?\s*(\d+(?:\.\d+)?)\s*([+\-*/x×])\s*(?:₹|\$|€)?\s*(\d+(?:\.\d+)?)\s*\??$/);
  if (calcMatch) {
    const a = parseFloat(calcMatch[1]);
    const op = calcMatch[2];
    const b = parseFloat(calcMatch[3]);
    let res = 0;
    let label = op;
    if (op === '+') res = a + b;
    else if (op === '-') res = a - b;
    else if (op === '*' || op === 'x' || op === '×') {
      res = a * b;
      label = '×';
    } else if (op === '/') {
      if (b === 0) {
        return { reply: 'I cannot divide by zero — try another number!', followUps: ['Today overview', 'Divide 50000 salary'] };
      }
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

function generateBudgetReply(message, ctx = {}) {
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

  // 1. Safe calculator & percentage queries
  const mathRes = tryCalculate(text, currency);
  if (mathRes) return mathRes;

  // 2. Full Daily Overview ("what should I do today", "overview", "status", "summary")
  if (/(today|overview|my day|everything|all status|what.*due|what.*pending|dashboard|check my life|check all)/.test(lower)) {
    const lines = ['Here is your live **LifeAdmin Overview**:', ''];
    lines.push(`- **Bills:** ${pendingBillsCount > 0 ? `${pendingBillsCount} pending (${fmt(pendingBillsTotal, currency)})` : 'All paid / none added'}`);
    lines.push(`- **Tasks:** ${pendingTasks.length} pending, ${completedTasksCount} completed`);
    lines.push(`- **Expenses (this month):** ${fmt(monthSpend, currency)}`);
    lines.push(`- **Documents expiring soon:** ${expiringDocs.length}`);
    lines.push(`- **Vehicle reminders:** ${vehicleAlerts.length}`);
    lines.push(`- **Health today:** ${pendingMeds.length} medicine${pendingMeds.length === 1 ? '' : 's'} pending, ${upcomingAppts.length} upcoming appointment${upcomingAppts.length === 1 ? '' : 's'}`);
    lines.push(`- **Family members:** ${familyMembers.length}`);

    if (pendingBills.length === 0 && pendingTasks.length === 0 && monthSpend === 0) {
      lines.push('', 'Your account looks fresh! Tap one of the buttons below to add your first bill, task, or expense.');
    } else if (pendingBills.length > 0) {
      lines.push('', `**Top priority:** Clear **${pendingBills[0].name}** (${fmt(pendingBills[0].amount, currency)}) first.`);
    }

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

  // 3. Specific Savings Goal ("save 100000 in 12 months")
  const goalMatch = lower.match(/(?:save|goal|buy|target).*?(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lakhs)?.*?(?:in|over|for)\s*(\d+)\s*(month|months|mo|year|years|yr)/);
  if (goalMatch) {
    let target = parseFloat(goalMatch[1].replace(/,/g, ''));
    if (goalMatch[2] === 'k') target *= 1000;
    if (goalMatch[2]?.startsWith('lakh')) target *= 100000;
    let months = parseInt(goalMatch[3], 10);
    if (goalMatch[4]?.startsWith('y')) months *= 12;
    if (months > 0 && target > 0) {
      const perMonth = Math.ceil(target / months);
      const perDay = Math.ceil(target / (months * 30));
      return {
        reply: [
          `To reach **${fmt(target, currency)}** in **${months} month${months === 1 ? '' : 's'}**:`,
          '',
          `- **Save per month:** ${fmt(perMonth, currency)}`,
          `- **That's roughly per day:** ${fmt(perDay, currency)}`,
          '',
          'Tip: Set an automatic reminder on salary day inside **Tasks** so you stay consistent every month.',
        ].join('\n'),
        actions: [{ label: 'Add Savings Reminder', to: '/tasks' }],
        followUps: ['How to save more money?', 'Divide 50000 salary', 'Emergency fund plan'],
      };
    }
  }

  // 4. Income / Salary / Budget Division (returns visual breakdown bars!)
  if (
    amount &&
    amount >= 500 &&
    /(salary|income|earn|divide|split|budget|month|plan|spend|save|per month|take home|rupees|dollars)/.test(lower)
  ) {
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
      `- **Needs (${needsPct}%) — ${fmt(needs, currency)}:** Rent, electricity, groceries, transport, school & insurance.`,
      `- **Wants (${wantsPct}%) — ${fmt(wants, currency)}:** Dining, shopping, entertainment, weekend outings.`,
      `- **Savings (${savePct}%) — ${fmt(savings, currency)}:** Emergency fund, FD/SIP, future goals.`,
    ];

    if (pendingBillsTotal > 0) {
      const leftForOtherNeeds = Math.max(needs - pendingBillsTotal, 0);
      lines.push(
        '',
        `*From your LifeAdmin bills:* Set aside **${fmt(pendingBillsTotal, currency)}** for pending bills first — leaving **${fmt(leftForOtherNeeds, currency)}** for groceries & daily essentials.`
      );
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

  // 5. Bills query
  if (/(bill|rent|electricity|water|internet|recharge|overdue|payment)/.test(lower)) {
    if (pendingBills.length === 0) {
      return {
        reply: 'You currently have **no pending bills** in LifeAdmin! 🎉\n\nWhenever you want to track electricity, rent, internet, or water due dates, add them on the **Bills** page.',
        actions: [{ label: 'Open Bills', to: '/bills' }],
        followUps: ['Today overview', 'Review my spending', 'Divide 50000 salary'],
      };
    }
    const lines = [
      `You have **${pendingBills.length} pending bill${pendingBills.length === 1 ? '' : 's'}** totaling **${fmt(pendingBillsTotal, currency)}**:`,
      '',
    ];
    pendingBills.slice(0, 5).forEach((b) => {
      lines.push(`- **${b.name}** — ${fmt(b.amount, currency)} (Due: ${b.dueDate || 'not set'})`);
    });
    lines.push('', 'Tip: Pay bills due within 3 days first to avoid late fees.');
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Pay / Manage Bills', to: '/bills' }],
      followUps: ['Review my spending', 'Show my pending tasks', 'How to save more money?'],
    };
  }

  // 6. Tasks query
  if (/(task|to do|todo|pending work|deadline|chore)/.test(lower)) {
    if (pendingTasks.length === 0) {
      return {
        reply: `You have **no pending tasks** right now (${completedTasksCount} completed). Enjoy your free time or plan your next priority in **Tasks**!`,
        actions: [{ label: 'Open Tasks', to: '/tasks' }],
        followUps: ['Today overview', 'Show pending bills', 'Review my spending'],
      };
    }
    const lines = [`You have **${pendingTasks.length} pending task${pendingTasks.length === 1 ? '' : 's'}**:`, ''];
    pendingTasks.slice(0, 5).forEach((t) => {
      lines.push(`- **${t.title}** (${t.priority || 'Medium'} priority${t.dueDate ? ` • Due ${t.dueDate}` : ''})`);
    });
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Manage Tasks', to: '/tasks' }],
      followUps: ['Show pending bills', 'Any expiring documents?', 'Today overview'],
    };
  }

  // 7. Documents query
  if (/(document|aadhaar|aadhar|pan|passport|licence|license|policy|expir)/.test(lower)) {
    if (expiringDocs.length === 0) {
      return {
        reply: 'Good news — no documents are expiring in the next 30 days! Keep copies of Aadhaar, PAN, Passport, Licence, and Insurance safely inside **Documents**.',
        actions: [{ label: 'Open Documents', to: '/documents' }],
        followUps: ['Vehicle reminders', 'Today overview', 'Health reminders'],
      };
    }
    const lines = [`**${expiringDocs.length} document${expiringDocs.length === 1 ? '' : 's'}** need attention soon:`, ''];
    expiringDocs.slice(0, 5).forEach((d) => {
      lines.push(`- **${d.title}** (${d.category}) — Expiry: ${d.expiryDate}`);
    });
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'View Documents', to: '/documents' }],
      followUps: ['Vehicle reminders', 'Show pending bills', 'Today overview'],
    };
  }

  // 8. Vehicles query
  if (/(vehicle|car|bike|scooter|puc|service|insurance)/.test(lower)) {
    if (vehicleAlerts.length === 0) {
      return {
        reply: 'No urgent vehicle reminders right now! You can track insurance, PUC, last service, and next service dates inside **Vehicles**.',
        actions: [{ label: 'Open Vehicles', to: '/vehicles' }],
        followUps: ['Any expiring documents?', 'Health reminders', 'Today overview'],
      };
    }
    const lines = ['Upcoming **vehicle reminders**:', ''];
    vehicleAlerts.slice(0, 6).forEach((v) => {
      lines.push(`- **${v.name}** — ${v.label} (${v.date})`);
    });
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Manage Vehicles', to: '/vehicles' }],
      followUps: ['Any expiring documents?', 'Show pending bills', 'Today overview'],
    };
  }

  // 9. Health query
  if (/(health|medicine|tablet|doctor|appointment|clinic|checkup|prescription)/.test(lower)) {
    const lines = ['Here is your **Health Reminders** snapshot:', ''];
    if (pendingMeds.length > 0) {
      lines.push('**Medicines pending today:**');
      pendingMeds.slice(0, 4).forEach((m) => lines.push(`- ${m.name} (${m.person} • ${m.timeLabel || m.timing})`));
    } else {
      lines.push('- No medicines pending today.');
    }
    if (upcomingAppts.length > 0) {
      lines.push('', '**Upcoming doctor appointments:**');
      upcomingAppts.slice(0, 3).forEach((a) => lines.push(`- ${a.doctorName} for ${a.person} (${a.date} at ${a.time})`));
    }
    lines.push('', '*Reminder: LifeAdmin organizes schedules only and does not provide medical advice.*');
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Open Health', to: '/health' }],
      followUps: ['Today overview', 'Show my pending tasks', 'Family summary'],
    };
  }

  // 10. Family query
  if (/(family|member|spouse|wife|husband|partner|kids|children|share|household)/.test(lower)) {
    if (familyMembers.length > 0 && /(who|list|my family|member|summary)/.test(lower)) {
      const lines = [`You have **${familyMembers.length} family member${familyMembers.length === 1 ? '' : 's'}** in LifeAdmin:`, ''];
      familyMembers.slice(0, 6).forEach((m) => {
        lines.push(`- **${m.name}** (${m.relation})${m.responsibilities?.length ? ` — ${m.responsibilities.join(', ')}` : ''}`);
      });
      return {
        reply: lines.join('\n'),
        actions: [{ label: 'Manage Family', to: '/family' }],
        followUps: ['Split expenses as a family', 'Show my pending tasks', 'Today overview'],
      };
    }
    return {
      reply: [
        'A calm, fair way to **manage money as a family**:',
        '',
        '1. **Shared Bills Bucket:** Pool rent, utilities, school fees, and groceries proportionally by income.',
        '2. **Personal Allowance:** Give each adult a small fixed guilt-free amount.',
        '3. **One Shared Goal:** Emergency fund, vacation, education, or home upgrades.',
        '4. **Monthly 15-min Check-in:** Review **Bills** & **Expenses** together once a month.',
      ].join('\n'),
      actions: [
        { label: 'Family Page', to: '/family' },
        { label: 'Family Split 60000', prompt: 'Family split 60000 salary' },
      ],
      followUps: ['Divide 50000 salary', 'Emergency fund plan', 'How to save more money?'],
    };
  }

  // 11. Analyze Spending / Expenses
  if (/(my spend|my expense|summary|analyz|review|how am i doing|where.*money|track|report)/.test(lower)) {
    if (monthSpend === 0 && pendingBillsTotal === 0) {
      return {
        reply: [
          "You haven't added any expenses or pending bills for this month yet.",
          '',
          'Once you record even 2–3 entries, I can break down your top categories and show exact saving opportunities!',
        ].join('\n'),
        actions: [
          { label: 'Add Expense', to: '/expenses' },
          { label: 'Add Bill', to: '/bills' },
        ],
        followUps: ['Divide 50000 salary', 'How to save more money?', 'Emergency fund plan'],
      };
    }
    const lines = [
      'Here is your **monthly spending review**:',
      '',
      `- **Recorded spending:** ${fmt(monthSpend, currency)}`,
      `- **Pending bills:** ${pendingBillsCount} (${fmt(pendingBillsTotal, currency)})`,
    ];
    if (topCategory) {
      const pct = monthSpend > 0 ? Math.round((topCategoryAmount / monthSpend) * 100) : 0;
      lines.push(`- **Top category:** ${topCategory} — ${fmt(topCategoryAmount, currency)} (${pct}%)`);
    }
    if (categories.length > 1) {
      lines.push('', '**Breakdown:**');
      categories.slice(0, 4).forEach((c) => lines.push(`- ${c.category}: ${fmt(c.total, currency)}`));
    }
    if (topCategory && topCategoryAmount > 0) {
      lines.push('', `*Easy win:* Trimming **10%** on **${topCategory}** saves **${fmt(topCategoryAmount * 0.1, currency)}** this month.`);
    }
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Open Expenses', to: '/expenses' }, { label: 'Open Bills', to: '/bills' }],
      followUps: ['How to save more money?', 'Divide 50000 salary', 'Emergency fund plan'],
    };
  }

  // 12. Emergency fund
  if (/(emergency|rainy day|unexpected|backup fund|safety net)/.test(lower)) {
    const base = monthSpend > 0 ? monthSpend : 25000;
    return {
      reply: [
        'An **emergency fund** protects your family against surprise medical bills, repairs, or job gaps:',
        '',
        `- **Starter (1 month):** ${fmt(base, currency)}`,
        `- **Comfort (3 months):** ${fmt(base * 3, currency)}`,
        `- **Full Family Safety (6 months):** ${fmt(base * 6, currency)}`,
        '',
        'Keep it in a **separate savings account** so you never mix it with daily spending.',
      ].join('\n'),
      actions: [{ label: 'Plan a Savings Goal', prompt: `Save ${base * 3} in 12 months` }],
      followUps: ['Divide 50000 salary', 'How to save more money?', 'Investment basics'],
    };
  }

  // 13. Saving tips
  if (/(save|saving|cut|reduce|less|stop spending|tips|hack|idea)/.test(lower)) {
    const saveWin = topCategoryAmount > 0 ? Math.round(topCategoryAmount * 0.15) : 0;
    const lines = [
      '**5 simple habits** that help save money every month:',
      '',
      '1. **Pay yourself first:** Move 10%–20% into savings on payday.',
      '2. **24-hour rule:** Wait a day before non-essential shopping.',
      '3. **Separate bills money:** Keep rent & utilities away from spending cash.',
      '4. **Weekly grocery list:** Prevents impulse food buying.',
      '5. **Cancel unused plans:** Check OTT, apps, and gym memberships quarterly.',
    ];
    if (topCategory && saveWin > 0) {
      lines.push('', `*Your quick win:* Saving **15%** on **${topCategory}** keeps **${fmt(saveWin, currency)}** in your pocket.`);
    }
    return {
      reply: lines.join('\n'),
      actions: [{ label: 'Review My Spending', prompt: 'Review my spending' }],
      followUps: ['Divide 50000 salary', 'Save 50000 in 10 months', 'Emergency fund plan'],
    };
  }

  // 14. Debt / Loan / EMI
  if (/(debt|loan|emi|credit card|interest|repay)/.test(lower)) {
    return {
      reply: [
        'Simple ways to clear loans and EMIs calmly:',
        '',
        '- **Always pay minimums on time** to avoid penalties.',
        '- **Avalanche method:** Pay extra toward the highest-interest debt first (saves the most money).',
        '- **Snowball method:** Clear the smallest balance first for quick motivation.',
        '- Keep total EMIs under **30%–35%** of monthly take-home pay.',
      ].join('\n'),
      actions: [{ label: 'Open Bills', to: '/bills' }],
      followUps: ['Divide 50000 salary', 'How to save more money?', 'Emergency fund plan'],
    };
  }

  // 15. Food / grocery / utility savings
  if (/(food|grocer|dining|restaurant|swiggy|zomato|kitchen|cook)/.test(lower)) {
    return {
      reply: [
        'Easy ways to lower **food & grocery** spending:',
        '',
        '- Plan 5–6 simple home meals before shopping.',
        '- Buy grains, oil & pulses monthly, fresh veggies weekly.',
        '- Set one fixed weekly cap for takeout/dining out.',
        '- Track food entries under **Food** in **Expenses** to spot patterns.',
      ].join('\n'),
      actions: [{ label: 'Open Expenses', to: '/expenses' }],
      followUps: ['Review my spending', 'How to save more money?', 'Divide 50000 salary'],
    };
  }

  // 16. Investment basics (educational only)
  if (/(invest|sip|mutual fund|fd|fixed deposit|rd|ppf|gold|stock)/.test(lower)) {
    return {
      reply: [
        'A safe, beginner-friendly order before investing:',
        '',
        '1. Build a **3–6 month emergency fund** first.',
        '2. Clear high-interest credit card dues.',
        '3. Match time horizon: **FD/RD/Savings** for short goals (<2 yrs); diversified long-term options (**SIP/Index**) for 5+ yr goals.',
        '4. Start small and stay consistent.',
        '',
        '*Educational guidance only — consult a certified financial advisor for personal investment decisions.*',
      ].join('\n'),
      followUps: ['Emergency fund plan', 'Divide 50000 salary', 'Save 100000 in 12 months'],
    };
  }

  // 17. App How-To Questions
  if (/(how (to|do i)|upload|photo|picture|dark mode|theme|password|logout|settings|new account)/.test(lower)) {
    return {
      reply: [
        'Quick **LifeAdmin Guide**:',
        '',
        '- **Upload photos/PDFs:** Open any module (Settings, Family, Vehicles, Documents, Bills, Health, Expenses) and tap **Upload Image** or **Take Photo**.',
        '- **Dark mode & text size:** Go to **Settings → Theme Selection**.',
        '- **Change currency (₹ / $ / €):** Go to **Settings → Account Preferences**.',
        '- **Separate accounts:** Every new email gets a completely fresh, private workspace with zero sample data.',
      ].join('\n'),
      actions: [{ label: 'Open Settings', to: '/settings' }],
      followUps: ['Today overview', 'Divide 50000 salary', 'Review my spending'],
    };
  }

  // 18. Greetings / Thanks
  if (/^(thanks|thank you|thx|awesome|great|nice|cool|ok|okay)/.test(lower)) {
    return {
      reply: 'You are welcome! 😊 Let me know anytime you want to check your bills, plan a budget, calculate a split, or organize your day.',
      followUps: ['Today overview', 'Divide 50000 salary', 'How to save more money?'],
    };
  }

  if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|help|start)/.test(lower)) {
    return {
      reply: [
        'Hello! 👋 I am your **LifeAdmin Assistant**.',
        '',
        'Ask me **anything** — I can help with:',
        '- **Your live data:** Bills due, pending tasks, expiring documents, vehicle alerts & health reminders.',
        '- **Money & Budget:** Divide your salary (50/30/20 or family split), saving goals, and expense reviews.',
        '- **Quick math:** e.g., *"20% of 45000"* or *"12000 + 3500"*.',
        '- **App help:** Uploading photos, changing themes, or organizing family duties.',
      ].join('\n'),
      actions: [
        { label: 'Check My Overview', prompt: 'Today overview' },
        { label: 'Divide 50000', prompt: 'Divide 50000 salary' },
      ],
      followUps: ['Review my spending', 'Show pending bills', 'How to save more money?'],
    };
  }

  // 19. Helpful fallback
  return {
    reply: [
      'I can help with both **your LifeAdmin account** and **everyday money questions**! Try asking me:',
      '',
      '- *"Today overview"* — Check all bills, tasks, docs, vehicles & health',
      '- *"Divide 45000 salary"* — Visual 50/30/20 or family budget breakdown',
      '- *"Save 100000 in 12 months"* — Exact monthly & daily target',
      '- *"20% of 40000"* or *"15000 - 4200"* — Instant calculation',
      '- *"How to upload a photo?"* — Quick app guide',
    ].join('\n'),
    actions: [
      { label: 'Today Overview', prompt: 'Today overview' },
      { label: 'Review Spending', prompt: 'Review my spending' },
    ],
    followUps: ['Divide 50000 salary', 'Show pending bills', 'How to save more money?'],
  };
}

module.exports = {
  generateBudgetReply,
};
