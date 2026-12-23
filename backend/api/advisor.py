"""
Built-in Python Smart Assistant & Money Advisor for LifeAdmin.
Handles live workspace summaries (bills, tasks, documents, vehicles, health, family),
salary splitting (50/30/20 & family 60/20/20), savings goals, safe arithmetic,
and app how-to questions.
"""
import math
import re

CURRENCY_SYMBOLS = {'INR': '₹', 'USD': '$', 'EUR': '€'}


def fmt(amount, currency='INR'):
    num = int(round(float(amount or 0)))
    symbol = CURRENCY_SYMBOLS.get(currency, '₹')
    return f'{symbol}{num:,}'


def extract_amount(text):
    lower = str(text or '').lower().replace(',', '')
    lakh_match = re.search(r'(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs)\b', lower)
    if lakh_match:
        return int(round(float(lakh_match.group(1)) * 100000))
    k_match = re.search(r'(?:₹|\$|€|rs\.?\s*|inr\s*)?(\d+(?:\.\d+)?)\s*k\b', lower)
    if k_match:
        return int(round(float(k_match.group(1)) * 1000))
    num_match = re.search(r'(\d{3,8})(?:\.\d+)?', lower)
    if num_match:
        return int(round(float(num_match.group(1))))
    return None


def try_calculate(text, currency='INR'):
    lower = str(text or '').lower().replace(',', '').strip()

    pct_match = re.search(r'(\d+(?:\.\d+)?)\s*%\s*of\s*(?:₹|\$|€)?\s*(\d+(?:\.\d+)?)', lower)
    if pct_match:
        pct = float(pct_match.group(1))
        base = float(pct_match.group(2))
        val = (pct / 100.0) * base
        return {
            'reply': (
                f'**{pct:g}%** of **{fmt(base, currency)}** is **{fmt(val, currency)}**.\n\n'
                f'Remaining after setting it aside: **{fmt(base - val, currency)}**.'
            ),
            'actions': [{'label': 'Divide a salary', 'prompt': f'Divide {int(round(base))} salary'}],
            'followUps': ['How to save more money?', 'Review my spending', 'Emergency fund plan'],
        }

    calc_match = re.search(
        r'(?:what is|calculate|calc|=)?\s*(?:₹|\$|€)?\s*(\d+(?:\.\d+)?)\s*([+\-*/x×])\s*(?:₹|\$|€)?\s*(\d+(?:\.\d+)?)\s*\??$',
        lower,
    )
    if calc_match:
        a = float(calc_match.group(1))
        op = calc_match.group(2)
        b = float(calc_match.group(3))
        if op == '+':
            res, label = a + b, '+'
        elif op == '-':
            res, label = a - b, '-'
        elif op in ('*', 'x', '×'):
            res, label = a * b, '×'
        else:
            if b == 0:
                return {
                    'reply': 'I cannot divide by zero — try another number!',
                    'followUps': ['Today overview', 'Divide 50000 salary'],
                }
            res, label = a / b, '÷'
        return {
            'reply': f'**{a:,.2f}'.rstrip('0').rstrip('.') + f' {label} ' + f'{b:,.2f}'.rstrip('0').rstrip('.') + f' = {res:,.2f}'.rstrip('0').rstrip('.') + '**',
            'followUps': ['Divide 50000 salary', 'Review my spending', 'How to save more money?'],
        }

    return None


def generate_assistant_reply(message, ctx=None):
    ctx = ctx or {}
    text = str(message or '').strip()
    lower = text.lower()
    currency = ctx.get('currency') or 'INR'

    month_spend = float(ctx.get('monthlySpend') or 0)
    pending_bills = ctx.get('pendingBills') or []
    pending_bills_count = int(ctx.get('pendingBillsCount') or len(pending_bills))
    pending_bills_total = float(ctx.get('pendingBillsTotal') or 0)
    top_category = ctx.get('topCategory') or ''
    top_category_amount = float(ctx.get('topCategoryAmount') or 0)
    categories = ctx.get('categories') or []
    pending_tasks = ctx.get('pendingTasks') or []
    completed_tasks_count = int(ctx.get('completedTasksCount') or 0)
    expiring_docs = ctx.get('expiringDocs') or []
    vehicle_alerts = ctx.get('vehicleAlerts') or []
    pending_meds = ctx.get('pendingMeds') or []
    upcoming_appts = ctx.get('upcomingAppts') or []
    family_members = ctx.get('familyMembers') or []

    amount = extract_amount(text)

    # 1. Safe calculator
    calc = try_calculate(text, currency)
    if calc:
        return calc

    # 2. Full overview
    if re.search(r'(today|overview|my day|everything|all status|what.*due|what.*pending|dashboard|check all)', lower):
        lines = [
            'Here is your live **LifeAdmin Overview** (from Django DB):',
            '',
            f'- **Bills:** {f"{pending_bills_count} pending ({fmt(pending_bills_total, currency)})" if pending_bills_count else "All paid / none added"}',
            f'- **Tasks:** {len(pending_tasks)} pending, {completed_tasks_count} completed',
            f'- **Expenses (this month):** {fmt(month_spend, currency)}',
            f'- **Documents expiring soon:** {len(expiring_docs)}',
            f'- **Vehicle reminders:** {len(vehicle_alerts)}',
            f'- **Health today:** {len(pending_meds)} medicine(s) pending, {len(upcoming_appts)} upcoming appointment(s)',
            f'- **Family members:** {len(family_members)}',
        ]
        if not pending_bills and not pending_tasks and month_spend == 0:
            lines.extend(['', 'Your account is fresh and clean! Add your first bill, task, or expense anytime.'])
        elif pending_bills:
            lines.extend(['', f"**Top priority:** Clear **{pending_bills[0].get('name')}** ({fmt(pending_bills[0].get('amount'), currency)}) first."])
        return {
            'reply': '\n'.join(lines),
            'actions': [
                {'label': 'Bills', 'to': '/bills'},
                {'label': 'Tasks', 'to': '/tasks'},
                {'label': 'Expenses', 'to': '/expenses'},
            ],
            'followUps': ['Review my spending', 'Show my pending tasks', 'Divide 50000 salary'],
        }

    # 3. Savings goal calculator
    goal_match = re.search(
        r'(?:save|goal|buy|target).*?(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lakhs)?.*?(?:in|over|for)\s*(\d+)\s*(month|months|mo|year|years|yr)',
        lower,
    )
    if goal_match:
        target = float(goal_match.group(1).replace(',', ''))
        unit = goal_match.group(2) or ''
        if unit == 'k':
            target *= 1000
        elif unit.startswith('lakh'):
            target *= 100000
        months = int(goal_match.group(3))
        if goal_match.group(4).startswith('y'):
            months *= 12
        if months > 0 and target > 0:
            per_month = math.ceil(target / months)
            per_day = math.ceil(target / (months * 30))
            return {
                'reply': (
                    f'To reach **{fmt(target, currency)}** in **{months} month(s)**:\n\n'
                    f'- **Save per month:** {fmt(per_month, currency)}\n'
                    f'- **Roughly per day:** {fmt(per_day, currency)}\n\n'
                    'Tip: Add a monthly reminder in **Tasks** so you stay consistent.'
                ),
                'actions': [{'label': 'Add Savings Reminder', 'to': '/tasks'}],
                'followUps': ['How to save more money?', 'Divide 50000 salary', 'Emergency fund plan'],
            }

    # 4. Salary / Budget split with visual breakdown
    if amount and amount >= 500 and re.search(
        r'(salary|income|earn|divide|split|budget|month|plan|spend|save|per month|take home)',
        lower,
    ):
        is_family = bool(re.search(r'(family|60/20/20|household|wife|husband|kids)', lower))
        needs_pct = 60 if is_family else 50
        wants_pct = 20 if is_family else 30
        save_pct = 20
        needs = int(round((amount * needs_pct) / 100))
        wants = int(round((amount * wants_pct) / 100))
        savings = amount - needs - wants
        lines = [
            f"Here is a clean **{'Family-First 60/20/20' if is_family else 'Classic 50/30/20'}** plan for **{fmt(amount, currency)}**:",
            '',
            f'- **Needs ({needs_pct}%) — {fmt(needs, currency)}:** Rent, electricity, groceries, transport, school & insurance.',
            f'- **Wants ({wants_pct}%) — {fmt(wants, currency)}:** Dining, shopping, entertainment, weekend outings.',
            f'- **Savings ({save_pct}%) — {fmt(savings, currency)}:** Emergency fund, FD/SIP, future goals.',
        ]
        if pending_bills_total > 0:
            left = max(needs - pending_bills_total, 0)
            lines.extend([
                '',
                f'*From your LifeAdmin bills:* Set aside **{fmt(pending_bills_total, currency)}** for pending bills first — leaving **{fmt(left, currency)}** for other essentials.',
            ])
        return {
            'reply': '\n'.join(lines),
            'breakdown': {
                'total': amount,
                'currency': currency,
                'mode': 'family' if is_family else 'classic',
                'parts': [
                    {'label': 'Needs', 'pct': needs_pct, 'amount': needs, 'color': '#3454D1'},
                    {'label': 'Wants', 'pct': wants_pct, 'amount': wants, 'color': '#6C63FF'},
                    {'label': 'Savings', 'pct': save_pct, 'amount': savings, 'color': '#28A745'},
                ],
            },
            'actions': [
                {'label': 'Try 50/30/20 Classic', 'prompt': f'Divide {amount} salary'}
                if is_family
                else {'label': 'Try 60/20/20 Family', 'prompt': f'Family split {amount} salary'},
                {'label': 'View Expenses', 'to': '/expenses'},
            ],
            'followUps': ['Emergency fund plan', 'How to save more money?', 'Review my spending'],
        }

    # 5. Bills
    if re.search(r'(bill|rent|electricity|water|internet|recharge|overdue|payment)', lower):
        if not pending_bills:
            return {
                'reply': 'You currently have **no pending bills** in LifeAdmin! Add electricity, rent, internet, or water bills anytime on the **Bills** page.',
                'actions': [{'label': 'Open Bills', 'to': '/bills'}],
                'followUps': ['Today overview', 'Review my spending', 'Divide 50000 salary'],
            }
        lines = [f'You have **{len(pending_bills)} pending bill(s)** totaling **{fmt(pending_bills_total, currency)}**:', '']
        for b in pending_bills[:5]:
            lines.append(f"- **{b.get('name')}** — {fmt(b.get('amount'), currency)} (Due: {b.get('dueDate') or 'not set'})")
        return {
            'reply': '\n'.join(lines),
            'actions': [{'label': 'Pay / Manage Bills', 'to': '/bills'}],
            'followUps': ['Review my spending', 'Show my pending tasks', 'How to save more money?'],
        }

    # 6. Tasks
    if re.search(r'(task|to do|todo|pending work|deadline|chore)', lower):
        if not pending_tasks:
            return {
                'reply': f'You have **no pending tasks** right now ({completed_tasks_count} completed).',
                'actions': [{'label': 'Open Tasks', 'to': '/tasks'}],
                'followUps': ['Today overview', 'Show pending bills', 'Review my spending'],
            }
        lines = [f'You have **{len(pending_tasks)} pending task(s)**:', '']
        for t in pending_tasks[:5]:
            lines.append(f"- **{t.get('title')}** ({t.get('priority') or 'Medium'} priority)")
        return {
            'reply': '\n'.join(lines),
            'actions': [{'label': 'Manage Tasks', 'to': '/tasks'}],
            'followUps': ['Show pending bills', 'Any expiring documents?', 'Today overview'],
        }

    # 7. Documents
    if re.search(r'(document|aadhaar|aadhar|pan|passport|licence|license|policy|expir)', lower):
        if not expiring_docs:
            return {
                'reply': 'No documents are expiring in the next 30 days! Keep copies of Aadhaar, PAN, Passport, Licence, and Insurance safely inside **Documents**.',
                'actions': [{'label': 'Open Documents', 'to': '/documents'}],
                'followUps': ['Vehicle reminders', 'Today overview', 'Health reminders'],
            }
        lines = [f'**{len(expiring_docs)} document(s)** need attention soon:', '']
        for d in expiring_docs[:5]:
            lines.append(f"- **{d.get('title')}** ({d.get('category')}) — Expiry: {d.get('expiryDate')}")
        return {
            'reply': '\n'.join(lines),
            'actions': [{'label': 'View Documents', 'to': '/documents'}],
            'followUps': ['Vehicle reminders', 'Show pending bills', 'Today overview'],
        }

    # 8. Vehicles
    if re.search(r'(vehicle|car|bike|scooter|puc|service|insurance)', lower):
        if not vehicle_alerts:
            return {
                'reply': 'No urgent vehicle reminders right now! Track insurance, PUC, and service dates inside **Vehicles**.',
                'actions': [{'label': 'Open Vehicles', 'to': '/vehicles'}],
                'followUps': ['Any expiring documents?', 'Health reminders', 'Today overview'],
            }
        lines = ['Upcoming **vehicle reminders**:', '']
        for v in vehicle_alerts[:6]:
            lines.append(f"- **{v.get('name')}** — {v.get('label')} ({v.get('date')})")
        return {
            'reply': '\n'.join(lines),
            'actions': [{'label': 'Manage Vehicles', 'to': '/vehicles'}],
            'followUps': ['Any expiring documents?', 'Show pending bills', 'Today overview'],
        }

    # 9. Health
    if re.search(r'(health|medicine|tablet|doctor|appointment|clinic|checkup|prescription)', lower):
        lines = ['Here is your **Health Reminders** snapshot:', '']
        if pending_meds:
            lines.append('**Medicines pending today:**')
            for m in pending_meds[:4]:
                lines.append(f"- {m.get('name')} ({m.get('person')} • {m.get('timeLabel') or m.get('timing')})")
        else:
            lines.append('- No medicines pending today.')
        if upcoming_appts:
            lines.extend(['', '**Upcoming doctor appointments:**'])
            for a in upcoming_appts[:3]:
                lines.append(f"- {a.get('doctorName')} for {a.get('person')} ({a.get('date')} at {a.get('time')})")
        lines.extend(['', '*Reminder: LifeAdmin organizes schedules only and does not provide medical advice.*'])
        return {
            'reply': '\n'.join(lines),
            'actions': [{'label': 'Open Health', 'to': '/health'}],
            'followUps': ['Today overview', 'Show my pending tasks', 'Family summary'],
        }

    # 10. Family
    if re.search(r'(family|member|spouse|wife|husband|partner|kids|children|share|household)', lower):
        if family_members and re.search(r'(who|list|my family|member|summary)', lower):
            lines = [f'You have **{len(family_members)} family member(s)** in LifeAdmin:', '']
            for m in family_members[:6]:
                resp = ', '.join(m.get('responsibilities') or [])
                lines.append(f"- **{m.get('name')}** ({m.get('relation')}){f' — {resp}' if resp else ''}")
            return {
                'reply': '\n'.join(lines),
                'actions': [{'label': 'Manage Family', 'to': '/family'}],
                'followUps': ['Split expenses as a family', 'Show my pending tasks', 'Today overview'],
            }
        return {
            'reply': (
                'A calm, fair way to **manage money as a family**:\n\n'
                '1. **Shared Bills Bucket:** Pool rent, utilities, school fees, and groceries proportionally.\n'
                '2. **Personal Allowance:** Give each adult a small fixed guilt-free amount.\n'
                '3. **One Shared Goal:** Emergency fund, vacation, education, or home upgrades.\n'
                '4. **Monthly 15-min Check-in:** Review **Bills** & **Expenses** together once a month.'
            ),
            'actions': [
                {'label': 'Family Page', 'to': '/family'},
                {'label': 'Family Split 60000', 'prompt': 'Family split 60000 salary'},
            ],
            'followUps': ['Divide 50000 salary', 'Emergency fund plan', 'How to save more money?'],
        }

    # 11. Spending review
    if re.search(r'(my spend|my expense|summary|analyz|review|how am i doing|where.*money|track|report)', lower):
        if month_spend == 0 and pending_bills_total == 0:
            return {
                'reply': "You haven't added any expenses or pending bills for this month yet.\n\nAdd 2–3 entries to unlock instant category insights!",
                'actions': [
                    {'label': 'Add Expense', 'to': '/expenses'},
                    {'label': 'Add Bill', 'to': '/bills'},
                ],
                'followUps': ['Divide 50000 salary', 'How to save more money?', 'Emergency fund plan'],
            }
        lines = [
            'Here is your **monthly spending review**:',
            '',
            f'- **Recorded spending:** {fmt(month_spend, currency)}',
            f'- **Pending bills:** {pending_bills_count} ({fmt(pending_bills_total, currency)})',
        ]
        if top_category:
            pct = int(round((top_category_amount / month_spend) * 100)) if month_spend > 0 else 0
            lines.append(f'- **Top category:** {top_category} — {fmt(top_category_amount, currency)} ({pct}%)')
        for c in categories[:4]:
            lines.append(f"- {c.get('category')}: {fmt(c.get('total'), currency)}")
        if top_category and top_category_amount > 0:
            lines.extend(['', f'*Easy win:* Trimming **10%** on **{top_category}** saves **{fmt(top_category_amount * 0.1, currency)}** this month.'])
        return {
            'reply': '\n'.join(lines),
            'actions': [
                {'label': 'Open Expenses', 'to': '/expenses'},
                {'label': 'Open Bills', 'to': '/bills'},
            ],
            'followUps': ['How to save more money?', 'Divide 50000 salary', 'Emergency fund plan'],
        }

    # 12. Emergency fund
    if re.search(r'(emergency|rainy day|unexpected|backup fund|safety net)', lower):
        base = month_spend if month_spend > 0 else 25000
        return {
            'reply': (
                'An **emergency fund** protects your family against surprise expenses:\n\n'
                f'- **Starter (1 month):** {fmt(base, currency)}\n'
                f'- **Comfort (3 months):** {fmt(base * 3, currency)}\n'
                f'- **Full Safety (6 months):** {fmt(base * 6, currency)}\n\n'
                'Keep it in a **separate savings account** away from daily spending.'
            ),
            'actions': [{'label': 'Plan a Savings Goal', 'prompt': f'Save {int(round(base * 3))} in 12 months'}],
            'followUps': ['Divide 50000 salary', 'How to save more money?', 'Investment basics'],
        }

    # 13. Saving tips
    if re.search(r'(save|saving|cut|reduce|less|stop spending|tips|hack|idea)', lower):
        lines = [
            '**5 simple habits** that help save money every month:',
            '',
            '1. **Pay yourself first:** Move 10%–20% to savings on payday.',
            '2. **24-hour rule:** Wait a day before non-essential shopping.',
            '3. **Separate bills money:** Keep rent & utilities away from spending cash.',
            '4. **Weekly grocery list:** Prevents impulse food buying.',
            '5. **Cancel unused plans:** Audit OTT, apps, and gym memberships quarterly.',
        ]
        if top_category and top_category_amount > 0:
            lines.extend(['', f'*Quick win:* Saving **15%** on **{top_category}** keeps **{fmt(top_category_amount * 0.15, currency)}**.'])
        return {
            'reply': '\n'.join(lines),
            'actions': [{'label': 'Review My Spending', 'prompt': 'Review my spending'}],
            'followUps': ['Divide 50000 salary', 'Save 50000 in 10 months', 'Emergency fund plan'],
        }

    # 14. Debt / Loan / EMI
    if re.search(r'(debt|loan|emi|credit card|interest|repay)', lower):
        return {
            'reply': (
                'Simple ways to clear loans and EMIs calmly:\n\n'
                '- **Always pay minimums on time** to avoid penalties.\n'
                '- **Avalanche method:** Pay extra toward the highest-interest debt first.\n'
                '- **Snowball method:** Clear the smallest balance first for fast momentum.\n'
                '- Keep total EMIs under **30%–35%** of monthly take-home pay.'
            ),
            'actions': [{'label': 'Open Bills', 'to': '/bills'}],
            'followUps': ['Divide 50000 salary', 'How to save more money?', 'Emergency fund plan'],
        }

    # 15. Investment basics
    if re.search(r'(invest|sip|mutual fund|fd|fixed deposit|rd|ppf|gold|stock)', lower):
        return {
            'reply': (
                'A safe, beginner-friendly order before investing:\n\n'
                '1. Build a **3–6 month emergency fund** first.\n'
                '2. Clear high-interest credit card dues.\n'
                '3. Match time horizon: **FD/RD/Savings** (<2 yrs); diversified long-term options (**SIP/Index**) (5+ yrs).\n'
                '4. Start small and stay consistent.\n\n'
                '*Educational guidance only — consult a certified financial advisor for personal choices.*'
            ),
            'followUps': ['Emergency fund plan', 'Divide 50000 salary', 'Save 100000 in 12 months'],
        }

    # 16. App guide
    if re.search(r'(how (to|do i)|upload|photo|picture|dark mode|theme|password|logout|settings)', lower):
        return {
            'reply': (
                'Quick **LifeAdmin Guide**:\n\n'
                '- **Upload photos/PDFs:** Open Settings, Family, Vehicles, Documents, Bills, Health, Expenses, or Quick Add and tap **Upload Image** / **Take Photo**.\n'
                '- **Dark mode & text size:** Open **Settings → Theme Selection**.\n'
                '- **Currency (₹ / $ / €):** Open **Settings → Account Preferences**.\n'
                '- **Private Django accounts:** Every new email starts completely empty with its own isolated database records.'
            ),
            'actions': [{'label': 'Open Settings', 'to': '/settings'}],
            'followUps': ['Today overview', 'Divide 50000 salary', 'Review my spending'],
        }

    # 17. Greetings / Thanks
    if re.search(r'^(thanks|thank you|thx|awesome|great|nice|cool|ok|okay)', lower):
        return {
            'reply': 'You are welcome! 😊 Let me know anytime you want to check bills, plan a budget, calculate a split, or organize your day.',
            'followUps': ['Today overview', 'Divide 50000 salary', 'How to save more money?'],
        }

    if re.search(r'^(hi|hello|hey|namaste|good morning|good afternoon|good evening|help|start)', lower):
        return {
            'reply': (
                'Hello! 👋 I am your **LifeAdmin Assistant** (powered by Django).\n\n'
                'Ask me **anything**:\n'
                '- **Your live data:** Bills due, pending tasks, expiring documents, vehicle alerts & health reminders.\n'
                '- **Money & Budget:** Salary splits (50/30/20 or family 60/20/20), savings goals, and spending reviews.\n'
                '- **Quick math:** e.g., *"20% of 45000"* or *"12000 + 3500"*.'
            ),
            'actions': [
                {'label': 'Check My Overview', 'prompt': 'Today overview'},
                {'label': 'Divide 50000', 'prompt': 'Divide 50000 salary'},
            ],
            'followUps': ['Review my spending', 'Show pending bills', 'How to save more money?'],
        }

    return {
        'reply': (
            'I can help with **your LifeAdmin account** and **everyday money questions**! Try asking:\n\n'
            '- *"Today overview"* — Check bills, tasks, docs, vehicles & health\n'
            '- *"Divide 45000 salary"* — Visual 50/30/20 or family budget split\n'
            '- *"Save 100000 in 12 months"* — Monthly & daily saving target\n'
            '- *"20% of 40000"* or *"15000 - 4200"* — Instant calculation'
        ),
        'actions': [
            {'label': 'Today Overview', 'prompt': 'Today overview'},
            {'label': 'Review Spending', 'prompt': 'Review my spending'},
        ],
        'followUps': ['Divide 50000 salary', 'Show pending bills', 'How to save more money?'],
    }
