import json
import os
import urllib.error
import urllib.request
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.db import transaction
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .advisor import generate_assistant_reply
from .models import (
    Appointment,
    Bill,
    ChatMessage,
    CustomReminder,
    DocumentRecord,
    Expense,
    FamilyActivity,
    FamilyMember,
    FamilyProfile,
    Medicine,
    NotificationState,
    Task,
    UploadedFile,
    User,
    Vehicle,
)
from .serializers import (
    ChangePasswordSerializer,
    ChatMessageSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserSerializer,
    merge_prefs,
    serialize_uploaded_file,
    serialize_workspace,
)


def _to_decimal(val):
    try:
        return Decimal(str(val or 0))
    except (InvalidOperation, ValueError, TypeError):
        return Decimal('0')


def _to_int_or_none(val):
    if val in (None, ''):
        return None
    try:
        return int(val)
    except (ValueError, TypeError):
        return None


def _sync_workspace_for_user(user, data):
    """Atomically sync the authenticated user's isolated workspace records."""
    with transaction.atomic():
        if 'family' in data and isinstance(data['family'], dict):
            fam = data['family']
            profile, _ = FamilyProfile.objects.get_or_create(user=user)
            profile.name = str(fam.get('name') or '')[:150]
            profile.description = str(fam.get('description') or '')
            profile.save()

            if 'members' in fam and isinstance(fam['members'], list):
                FamilyMember.objects.filter(user=user).delete()
                FamilyMember.objects.bulk_create([
                    FamilyMember(
                        user=user,
                        client_id=str(m.get('id') or f'fam_{idx}'),
                        name=str(m.get('name') or '')[:150],
                        relation=str(m.get('relation') or '')[:80],
                        age=_to_int_or_none(m.get('age')),
                        phone=str(m.get('phone') or '')[:30],
                        email=str(m.get('email') or '')[:150],
                        responsibilities=m.get('responsibilities') if isinstance(m.get('responsibilities'), list) else [],
                        avatar_color=str(m.get('avatarColor') or '#3454D1')[:20],
                        photo=m.get('photo') if isinstance(m.get('photo'), dict) else None,
                        order=idx,
                    )
                    for idx, m in enumerate(fam['members'])
                ])

            if 'activities' in fam and isinstance(fam['activities'], list):
                FamilyActivity.objects.filter(user=user).delete()
                FamilyActivity.objects.bulk_create([
                    FamilyActivity(
                        user=user,
                        client_id=str(a.get('id') or f'act_{idx}'),
                        member=str(a.get('member') or '')[:150],
                        action=str(a.get('action') or '')[:300],
                        date=str(a.get('date') or '')[:20],
                        order=idx,
                    )
                    for idx, a in enumerate(fam['activities'][:30])
                ])

        if 'bills' in data and isinstance(data['bills'], list):
            Bill.objects.filter(user=user).delete()
            Bill.objects.bulk_create([
                Bill(
                    user=user,
                    client_id=str(b.get('id') or f'bill_{idx}'),
                    name=str(b.get('name') or '')[:180],
                    category=str(b.get('category') or 'Other')[:60],
                    provider=str(b.get('provider') or '')[:150],
                    amount=_to_decimal(b.get('amount')),
                    due_date=str(b.get('dueDate') or '')[:20],
                    paid_date=str(b.get('paidDate') or '')[:20],
                    status=str(b.get('status') or 'Pending')[:20],
                    notes=str(b.get('notes') or ''),
                    receipt=b.get('receipt') if isinstance(b.get('receipt'), dict) else None,
                    order=idx,
                )
                for idx, b in enumerate(data['bills'])
            ])

        if 'documents' in data and isinstance(data['documents'], list):
            DocumentRecord.objects.filter(user=user).delete()
            docs_to_create = []
            for idx, d in enumerate(data['documents']):
                file_obj = d.get('file') if isinstance(d.get('file'), dict) else None
                if not file_obj and (d.get('fileUrl') or d.get('fileData')):
                    file_obj = {
                        'name': d.get('fileName') or 'Document',
                        'type': d.get('fileType') or '',
                        'size': d.get('fileSize') or 0,
                        'url': d.get('fileUrl') or '',
                        'data': d.get('fileData') or '',
                        'uploadedAt': d.get('fileUploadedAt') or '',
                        'storage': 'server' if d.get('fileUrl') else 'local',
                    }
                docs_to_create.append(
                    DocumentRecord(
                        user=user,
                        client_id=str(d.get('id') or f'doc_{idx}'),
                        title=str(d.get('title') or '')[:200],
                        category=str(d.get('category') or 'Other')[:80],
                        owner=str(d.get('owner') or '')[:150],
                        doc_number=str(d.get('docNumber') or '')[:120],
                        issue_date=str(d.get('issueDate') or '')[:20],
                        expiry_date=str(d.get('expiryDate') or '')[:20],
                        notes=str(d.get('notes') or ''),
                        file=file_obj,
                        order=idx,
                    )
                )
            DocumentRecord.objects.bulk_create(docs_to_create)

        if 'vehicles' in data and isinstance(data['vehicles'], list):
            Vehicle.objects.filter(user=user).delete()
            Vehicle.objects.bulk_create([
                Vehicle(
                    user=user,
                    client_id=str(v.get('id') or f'veh_{idx}'),
                    name=str(v.get('name') or '')[:150],
                    number=str(v.get('number') or '')[:60],
                    vehicle_type=str(v.get('type') or 'Car')[:40],
                    insurance_expiry=str(v.get('insuranceExpiry') or '')[:20],
                    puc_expiry=str(v.get('pucExpiry') or '')[:20],
                    last_service_date=str(v.get('lastServiceDate') or '')[:20],
                    next_service_date=str(v.get('nextServiceDate') or '')[:20],
                    notes=str(v.get('notes') or ''),
                    photo=v.get('photo') if isinstance(v.get('photo'), dict) else None,
                    order=idx,
                )
                for idx, v in enumerate(data['vehicles'])
            ])

        if 'medicines' in data and isinstance(data['medicines'], list):
            Medicine.objects.filter(user=user).delete()
            Medicine.objects.bulk_create([
                Medicine(
                    user=user,
                    client_id=str(m.get('id') or f'med_{idx}'),
                    name=str(m.get('name') or '')[:150],
                    person=str(m.get('person') or '')[:150],
                    dosage=str(m.get('dosage') or '')[:100],
                    timing=str(m.get('timing') or 'Morning')[:40],
                    time_label=str(m.get('timeLabel') or '')[:40],
                    frequency=str(m.get('frequency') or '')[:120],
                    taken_date=str(m.get('takenDate') or '')[:20],
                    attachment=m.get('attachment') if isinstance(m.get('attachment'), dict) else None,
                    order=idx,
                )
                for idx, m in enumerate(data['medicines'])
            ])

        if 'appointments' in data and isinstance(data['appointments'], list):
            Appointment.objects.filter(user=user).delete()
            Appointment.objects.bulk_create([
                Appointment(
                    user=user,
                    client_id=str(a.get('id') or f'appt_{idx}'),
                    doctor_name=str(a.get('doctorName') or '')[:150],
                    specialty=str(a.get('specialty') or '')[:120],
                    hospital=str(a.get('hospital') or '')[:180],
                    person=str(a.get('person') or '')[:150],
                    date=str(a.get('date') or '')[:20],
                    time=str(a.get('time') or '')[:40],
                    purpose=str(a.get('purpose') or '')[:250],
                    status=str(a.get('status') or 'Upcoming')[:30],
                    attachment=a.get('attachment') if isinstance(a.get('attachment'), dict) else None,
                    order=idx,
                )
                for idx, a in enumerate(data['appointments'])
            ])

        if 'tasks' in data and isinstance(data['tasks'], list):
            Task.objects.filter(user=user).delete()
            Task.objects.bulk_create([
                Task(
                    user=user,
                    client_id=str(t.get('id') or f'task_{idx}'),
                    title=str(t.get('title') or '')[:220],
                    description=str(t.get('description') or ''),
                    assigned_to=str(t.get('assignedTo') or '')[:150],
                    priority=str(t.get('priority') or 'Medium')[:20],
                    due_date=str(t.get('dueDate') or '')[:20],
                    status=str(t.get('status') or 'Pending')[:30],
                    order=idx,
                )
                for idx, t in enumerate(data['tasks'])
            ])

        if 'expenses' in data and isinstance(data['expenses'], list):
            Expense.objects.filter(user=user).delete()
            Expense.objects.bulk_create([
                Expense(
                    user=user,
                    client_id=str(e.get('id') or f'exp_{idx}'),
                    title=str(e.get('title') or '')[:180],
                    category=str(e.get('category') or 'Other')[:60],
                    amount=_to_decimal(e.get('amount')),
                    date=str(e.get('date') or '')[:20],
                    notes=str(e.get('notes') or ''),
                    receipt=e.get('receipt') if isinstance(e.get('receipt'), dict) else None,
                    order=idx,
                )
                for idx, e in enumerate(data['expenses'])
            ])

        if 'customReminders' in data and isinstance(data['customReminders'], list):
            CustomReminder.objects.filter(user=user).delete()
            CustomReminder.objects.bulk_create([
                CustomReminder(
                    user=user,
                    client_id=str(r.get('id') or f'rem_{idx}'),
                    title=str(r.get('title') or '')[:220],
                    category=str(r.get('category') or 'Personal')[:60],
                    date=str(r.get('date') or '')[:20],
                    notes=str(r.get('notes') or ''),
                    order=idx,
                )
                for idx, r in enumerate(data['customReminders'])
            ])

        if 'readNotifIds' in data or 'dismissedNotifIds' in data:
            notif_state, _ = NotificationState.objects.get_or_create(user=user)
            if isinstance(data.get('readNotifIds'), list):
                notif_state.read_ids = data['readNotifIds']
            if isinstance(data.get('dismissedNotifIds'), list):
                notif_state.dismissed_ids = data['dismissedNotifIds']
            notif_state.save()


def clear_user_workspace(user):
    with transaction.atomic():
        profile, _ = FamilyProfile.objects.get_or_create(user=user)
        profile.name = ''
        profile.description = ''
        profile.save()
        FamilyMember.objects.filter(user=user).delete()
        FamilyActivity.objects.filter(user=user).delete()
        Bill.objects.filter(user=user).delete()
        DocumentRecord.objects.filter(user=user).delete()
        Vehicle.objects.filter(user=user).delete()
        Medicine.objects.filter(user=user).delete()
        Appointment.objects.filter(user=user).delete()
        Task.objects.filter(user=user).delete()
        Expense.objects.filter(user=user).delete()
        CustomReminder.objects.filter(user=user).delete()
        notif_state, _ = NotificationState.objects.get_or_create(user=user)
        notif_state.read_ids = []
        notif_state.dismissed_ids = []
        notif_state.save()


def populate_demo_data(user):
    """Populates realistic, date-relative demo data ONLY for the demo account."""
    today = date.today()

    def d_plus(days):
        return (today + timedelta(days=days)).strftime('%Y-%m-%d')

    def m_offset(months, day_of_month=12):
        y = today.year
        m = today.month + months
        while m <= 0:
            m += 12
            y -= 1
        while m > 12:
            m -= 12
            y += 1
        return f'{y:04d}-{m:02d}-{min(day_of_month, 28):02d}'

    demo_ws = {
        'family': {
            'name': 'Sharma Family',
            'description': 'Home bills, health schedules, school tasks, and shared family reminders.',
            'members': [
                {'id': 'fam_1', 'name': user.full_name, 'relation': 'Self', 'age': 34, 'phone': '9876543210', 'email': user.email, 'responsibilities': ['Monthly bills', 'Family health records', 'Grocery planning'], 'avatarColor': '#3454D1'},
                {'id': 'fam_2', 'name': 'Rohan Sharma', 'relation': 'Spouse', 'age': 36, 'phone': '9876543211', 'email': 'rohan.sharma@example.com', 'responsibilities': ['Vehicle servicing', 'Insurance renewals', 'School fee payments'], 'avatarColor': '#6C63FF'},
                {'id': 'fam_3', 'name': 'Meera Sharma', 'relation': 'Mother', 'age': 62, 'phone': '9876543212', 'email': 'meera.sharma@example.com', 'responsibilities': ['Evening medicine schedule', 'Garden care'], 'avatarColor': '#28A745'},
                {'id': 'fam_4', 'name': 'Aarav Sharma', 'relation': 'Son', 'age': 9, 'phone': '', 'email': '', 'responsibilities': ['Homework before 7 PM', 'Keep school bag ready'], 'avatarColor': '#E07A2E'},
            ],
            'activities': [
                {'id': 'act_1', 'member': 'Rohan Sharma', 'action': 'Paid the monthly broadband internet bill', 'date': d_plus(-2)},
                {'id': 'act_2', 'member': user.full_name, 'action': 'Updated house rent reminder for next month', 'date': d_plus(-1)},
                {'id': 'act_3', 'member': 'Meera Sharma', 'action': 'Confirmed dental checkup appointment date', 'date': d_plus(0)},
            ],
        },
        'bills': [
            {'id': 'bill_1', 'name': 'Electricity Bill', 'category': 'Electricity', 'provider': 'BESCOM', 'amount': 2450, 'dueDate': d_plus(3), 'status': 'Pending', 'notes': 'Auto-reminder set 3 days before due date.'},
            {'id': 'bill_2', 'name': 'House Rent', 'category': 'House Rent', 'provider': 'Green Valley Apartments', 'amount': 22000, 'dueDate': d_plus(8), 'status': 'Pending', 'notes': 'Pay via UPI or bank transfer.'},
            {'id': 'bill_3', 'name': 'Broadband Internet', 'category': 'Internet', 'provider': 'Airtel Xstream', 'amount': 999, 'dueDate': d_plus(-2), 'paidDate': d_plus(-2), 'status': 'Paid', 'notes': '200 Mbps family plan.'},
            {'id': 'bill_4', 'name': 'Water Bill', 'category': 'Water', 'provider': 'City Water Board', 'amount': 420, 'dueDate': d_plus(12), 'status': 'Pending', 'notes': 'Monthly apartment water charge.'},
            {'id': 'bill_5', 'name': 'Mobile Postpaid Plan', 'category': 'Mobile', 'provider': 'Jio Family Plan', 'amount': 749, 'dueDate': d_plus(-5), 'paidDate': d_plus(-6), 'status': 'Paid', 'notes': 'Covers 3 family SIM numbers.'},
            {'id': 'bill_6', 'name': 'Society Maintenance', 'category': 'Other', 'provider': 'Green Valley RWA', 'amount': 3200, 'dueDate': d_plus(1), 'status': 'Pending', 'notes': 'Monthly upkeep.'},
        ],
        'documents': [
            {'id': 'doc_1', 'title': 'Aadhaar Card - Ananya', 'category': 'Aadhaar Card', 'owner': user.full_name, 'docNumber': 'XXXX-XXXX-4821', 'issueDate': '2016-05-14', 'expiryDate': '', 'notes': 'Stored safely in home folder.'},
            {'id': 'doc_2', 'title': 'PAN Card - Rohan', 'category': 'PAN Card', 'owner': 'Rohan Sharma', 'docNumber': 'ABCPS4910K', 'issueDate': '2014-09-21', 'expiryDate': '', 'notes': 'Required for tax filing.'},
            {'id': 'doc_3', 'title': 'Passport - Ananya', 'category': 'Passport', 'owner': user.full_name, 'docNumber': 'P7834120', 'issueDate': '2017-01-10', 'expiryDate': d_plus(22), 'notes': 'Renewal appointment due soon.'},
            {'id': 'doc_4', 'title': 'Driving Licence - Rohan', 'category': 'Driving Licence', 'owner': 'Rohan Sharma', 'docNumber': 'KA05 20150048211', 'issueDate': '2015-03-11', 'expiryDate': d_plus(410), 'notes': 'Car & two-wheeler.'},
            {'id': 'doc_5', 'title': 'Family Health Insurance Policy', 'category': 'Insurance', 'owner': 'Sharma Family', 'docNumber': 'POL-HI-908124', 'issueDate': d_plus(-350), 'expiryDate': d_plus(15), 'notes': 'Annual floater policy.'},
        ],
        'vehicles': [
            {'id': 'veh_1', 'name': 'Honda City VX', 'number': 'KA-05-MN-4821', 'type': 'Car', 'insuranceExpiry': d_plus(14), 'pucExpiry': d_plus(45), 'lastServiceDate': d_plus(-130), 'nextServiceDate': d_plus(20), 'notes': 'Authorized service center on MG Road.'},
            {'id': 'veh_2', 'name': 'Honda Activa 6G', 'number': 'KA-05-JK-1904', 'type': 'Scooter', 'insuranceExpiry': d_plus(190), 'pucExpiry': d_plus(9), 'lastServiceDate': d_plus(-75), 'nextServiceDate': d_plus(55), 'notes': 'Daily commute scooter.'},
        ],
        'medicines': [
            {'id': 'med_1', 'name': 'Vitamin D3 Supplement', 'person': user.full_name, 'dosage': '1 tablet', 'timing': 'Morning', 'timeLabel': '08:30 AM', 'frequency': 'After breakfast', 'takenDate': ''},
            {'id': 'med_2', 'name': 'Blood Pressure Tablet', 'person': 'Meera Sharma', 'dosage': '1 tablet', 'timing': 'Morning', 'timeLabel': '08:00 AM', 'frequency': 'Before breakfast', 'takenDate': d_plus(0)},
            {'id': 'med_3', 'name': 'Calcium Supplement', 'person': 'Meera Sharma', 'dosage': '1 tablet', 'timing': 'Evening', 'timeLabel': '07:30 PM', 'frequency': 'After dinner', 'takenDate': ''},
        ],
        'appointments': [
            {'id': 'appt_1', 'doctorName': 'Dr. Kavita Rao', 'specialty': 'General Physician', 'hospital': 'City Care Clinic', 'person': 'Meera Sharma', 'date': d_plus(4), 'time': '10:30 AM', 'purpose': 'Routine health checkup', 'status': 'Upcoming'},
            {'id': 'appt_2', 'doctorName': 'Dr. Arjun Nair', 'specialty': 'Dentist', 'hospital': 'Bright Smile Dental', 'person': 'Aarav Sharma', 'date': d_plus(11), 'time': '04:00 PM', 'purpose': 'Annual dental cleaning', 'status': 'Upcoming'},
            {'id': 'appt_3', 'doctorName': 'Dr. Priya Menon', 'specialty': 'Eye Specialist', 'hospital': 'ClearView Eye Center', 'person': user.full_name, 'date': d_plus(-10), 'time': '11:00 AM', 'purpose': 'Vision checkup', 'status': 'Completed'},
        ],
        'tasks': [
            {'id': 'task_1', 'title': 'Pay electricity bill before due date', 'description': 'Check meter reading and clear online.', 'assignedTo': user.full_name, 'priority': 'High', 'dueDate': d_plus(0), 'status': 'Pending'},
            {'id': 'task_2', 'title': 'Book PUC renewal for Activa', 'description': 'Visit nearby emission testing center.', 'assignedTo': 'Rohan Sharma', 'priority': 'Medium', 'dueDate': d_plus(2), 'status': 'In Progress'},
            {'id': 'task_3', 'title': 'Buy weekly fruits and vegetables', 'description': 'Apples, bananas, spinach, milk.', 'assignedTo': user.full_name, 'priority': 'Low', 'dueDate': d_plus(0), 'status': 'Completed'},
            {'id': 'task_4', 'title': 'Organize passport renewal papers', 'description': 'Keep address proof copies ready.', 'assignedTo': user.full_name, 'priority': 'High', 'dueDate': d_plus(5), 'status': 'Pending'},
        ],
        'expenses': [
            {'id': 'exp_1', 'title': 'Monthly Groceries', 'category': 'Food', 'amount': 6400, 'date': d_plus(-1), 'notes': 'Supermarket order'},
            {'id': 'exp_2', 'title': 'Electricity Bill', 'category': 'Electricity', 'amount': 2310, 'date': d_plus(-6), 'notes': 'Previous cycle'},
            {'id': 'exp_3', 'title': 'Petrol Refill - Car', 'category': 'Transport', 'amount': 3200, 'date': d_plus(-4), 'notes': 'Full tank'},
            {'id': 'exp_4', 'title': 'School Books & Stationery', 'category': 'Education', 'amount': 1850, 'date': d_plus(-3), 'notes': 'Term notebooks'},
            {'id': 'exp_5', 'title': 'Pharmacy Medicines', 'category': 'Medical', 'amount': 1240, 'date': d_plus(-2), 'notes': 'Supplements'},
            {'id': 'exp_6', 'title': 'Groceries & Food', 'category': 'Food', 'amount': 7800, 'date': m_offset(-1, 14), 'notes': 'Household food'},
            {'id': 'exp_7', 'title': 'Electricity & Bills', 'category': 'Electricity', 'amount': 2480, 'date': m_offset(-1, 8), 'notes': 'Monthly power'},
            {'id': 'exp_8', 'title': 'Fuel', 'category': 'Transport', 'amount': 3600, 'date': m_offset(-1, 19), 'notes': 'Commute'},
            {'id': 'exp_9', 'title': 'Household Food', 'category': 'Food', 'amount': 7200, 'date': m_offset(-2, 12), 'notes': 'Groceries'},
            {'id': 'exp_10', 'title': 'Home Shopping', 'category': 'Shopping', 'amount': 4900, 'date': m_offset(-2, 18), 'notes': 'Kitchen items'},
            {'id': 'exp_11', 'title': 'Groceries & Dining', 'category': 'Food', 'amount': 8100, 'date': m_offset(-3, 10), 'notes': 'Family meals'},
            {'id': 'exp_12', 'title': 'School Activity Fee', 'category': 'Education', 'amount': 5500, 'date': m_offset(-3, 4), 'notes': 'Quarterly fee'},
        ],
        'customReminders': [
            {'id': 'rem_1', 'title': 'Renew family gym membership', 'category': 'Personal', 'date': d_plus(6), 'notes': 'Ask for annual discount.'},
        ],
        'readNotifIds': [],
        'dismissedNotifIds': [],
    }
    _sync_workspace_for_user(user, demo_ws)


def _format_drf_error(errors):
    if isinstance(errors, dict):
        for key, value in errors.items():
            if isinstance(value, list) and value:
                return str(value[0])
            return str(value)
    if isinstance(errors, list) and errors:
        return str(errors[0])
    return 'Invalid request data.'


def _build_db_context(user, client_ctx=None):
    """Builds assistant context directly from the authenticated user's Django DB records."""
    client_ctx = client_ctx if isinstance(client_ctx, dict) else {}
    today = date.today().strftime('%Y-%m-%d')
    month_key = today[:7]
    prefs = merge_prefs(user.preferences)
    currency = prefs.get('currency', 'INR')

    month_expenses = [e for e in Expense.objects.filter(user=user) if (e.date or '').startswith(month_key)]
    monthly_spend = sum(float(e.amount) for e in month_expenses)

    cat_map = {}
    for e in month_expenses:
        cat_map[e.category] = cat_map.get(e.category, 0.0) + float(e.amount)
    categories = sorted(
        [{'category': k, 'total': v} for k, v in cat_map.items()],
        key=lambda x: x['total'],
        reverse=True,
    )

    pending_bills_qs = Bill.objects.filter(user=user, status='Pending').order_by('due_date')
    pending_bills = [{'name': b.name, 'amount': float(b.amount), 'dueDate': b.due_date} for b in pending_bills_qs]

    pending_tasks_qs = Task.objects.filter(user=user).exclude(status='Completed')
    pending_tasks = [{'title': t.title, 'priority': t.priority, 'dueDate': t.due_date} for t in pending_tasks_qs]
    completed_tasks_count = Task.objects.filter(user=user, status='Completed').count()

    cutoff = (date.today() + timedelta(days=30)).strftime('%Y-%m-%d')
    expiring_docs = [
        {'title': d.title, 'category': d.category, 'expiryDate': d.expiry_date}
        for d in DocumentRecord.objects.filter(user=user)
        if d.expiry_date and d.expiry_date <= cutoff
    ]

    vehicle_alerts = []
    for v in Vehicle.objects.filter(user=user):
        for label, dt in (
            ('Insurance expiry', v.insurance_expiry),
            ('PUC expiry', v.puc_expiry),
            ('Service due', v.next_service_date),
        ):
            if dt and dt <= cutoff:
                vehicle_alerts.append({'name': v.name, 'label': label, 'date': dt})

    pending_meds = [
        {'name': m.name, 'person': m.person, 'timing': m.timing, 'timeLabel': m.time_label}
        for m in Medicine.objects.filter(user=user)
        if m.taken_date != today
    ]
    upcoming_appts = [
        {'doctorName': a.doctor_name, 'person': a.person, 'date': a.date, 'time': a.time}
        for a in Appointment.objects.filter(user=user).exclude(status='Completed')
    ]
    family_members = [
        {'name': m.name, 'relation': m.relation, 'responsibilities': m.responsibilities or []}
        for m in FamilyMember.objects.filter(user=user)
    ]

    return {
        'currency': client_ctx.get('currency') or currency,
        'monthlySpend': monthly_spend,
        'pendingBillsCount': len(pending_bills),
        'pendingBillsTotal': sum(b['amount'] for b in pending_bills),
        'pendingBills': pending_bills,
        'topCategory': categories[0]['category'] if categories else '',
        'topCategoryAmount': categories[0]['total'] if categories else 0,
        'categories': categories,
        'pendingTasks': pending_tasks,
        'completedTasksCount': completed_tasks_count,
        'expiringDocs': expiring_docs,
        'vehicleAlerts': vehicle_alerts,
        'pendingMeds': pending_meds,
        'upcomingAppts': upcoming_appts,
        'familyMembers': family_members,
    }


def _call_gemini(message, history, context_summary):
    api_key = settings.GEMINI_API_KEY
    if not api_key:
        return ''
    model = settings.GEMINI_MODEL or 'gemini-2.5-flash'
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'

    system_prompt = (
        'You are the friendly LifeAdmin Assistant inside a personal & family management app backed by Django. '
        'Help users with EVERYTHING: saving money, dividing monthly salary/income (50/30/20 or 60/20/20), '
        'expense tracking, bills, tasks, documents, vehicles, health reminders, family duties, calculations, '
        'and everyday questions. Keep replies concise, calm, and formatted with bullet points. '
        'For investments or medical topics, provide general educational/organizational info only. '
        f'Live user context: {json.dumps(context_summary)}'
    )

    contents = []
    for h in (history or [])[-6:]:
        if isinstance(h, dict) and h.get('text'):
            contents.append({
                'role': 'user' if h.get('role') == 'user' else 'model',
                'parts': [{'text': str(h['text'])[:1200]}],
            })
    contents.append({'role': 'user', 'parts': [{'text': message}]})

    body = json.dumps({
        'system_instruction': {'parts': [{'text': system_prompt}]},
        'contents': contents,
        'generationConfig': {'temperature': 0.6, 'maxOutputTokens': 650},
    }).encode('utf-8')

    req = urllib.request.Request(
        url,
        data=body,
        method='POST',
        headers={'Content-Type': 'application/json', 'x-goog-api-key': api_key},
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            parts = data.get('candidates', [{}])[0].get('content', {}).get('parts', [])
            return ''.join(p.get('text', '') for p in parts).strip()
    except (urllib.error.URLError, ValueError, KeyError, IndexError, TimeoutError):
        return ''


# ===================== Health Check =====================
@api_view(['GET'])
@permission_classes([AllowAny])
def health_view(request):
    return Response({
        'status': 'ok',
        'service': 'LifeAdmin Django REST Backend',
        'aiMode': 'gemini' if settings.GEMINI_API_KEY else 'builtin',
    })


# ===================== Auth Endpoints =====================
@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    serializer = RegisterSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'ok': False, 'error': _format_drf_error(serializer.errors)}, status=status.HTTP_400_BAD_REQUEST)
    user = serializer.save()
    token, _ = Token.objects.get_or_create(user=user)
    return Response(
        {
            'ok': True,
            'token': token.key,
            'user': UserSerializer(user).data,
            'workspace': serialize_workspace(user),
            'preferences': merge_prefs(user.preferences),
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data, context={'request': request})
    if not serializer.is_valid():
        return Response({'ok': False, 'error': _format_drf_error(serializer.errors)}, status=status.HTTP_400_BAD_REQUEST)
    user = serializer.validated_data['user']
    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        'ok': True,
        'token': token.key,
        'user': UserSerializer(user).data,
        'workspace': serialize_workspace(user),
        'preferences': merge_prefs(user.preferences),
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    Token.objects.filter(user=request.user).delete()
    return Response({'ok': True})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    user = request.user
    return Response({
        'ok': True,
        'user': UserSerializer(user).data,
        'workspace': serialize_workspace(user),
        'preferences': merge_prefs(user.preferences),
    })


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def profile_update_view(request):
    user = request.user
    serializer = ProfileUpdateSerializer(data=request.data, context={'user': user})
    if not serializer.is_valid():
        return Response({'ok': False, 'error': _format_drf_error(serializer.errors)}, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    if 'fullName' in data:
        user.full_name = data['fullName'].strip()
    if 'email' in data:
        user.email = data['email'].strip().lower()
    if 'mobile' in data:
        user.mobile = (data['mobile'] or '').strip()
    if 'accountType' in data:
        user.account_type = data['accountType']
    if 'profilePhoto' in data:
        user.profile_photo = data['profilePhoto']
    user.save()
    return Response({'ok': True, 'user': UserSerializer(user).data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password_view(request):
    serializer = ChangePasswordSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'ok': False, 'error': _format_drf_error(serializer.errors)}, status=status.HTTP_400_BAD_REQUEST)

    user = request.user
    if not user.check_password(serializer.validated_data['currentPassword']):
        return Response({'ok': False, 'error': 'Current password is incorrect.'}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(serializer.validated_data['newPassword'])
    user.save()
    # Rotate token after password change
    Token.objects.filter(user=user).delete()
    new_token = Token.objects.create(user=user)
    return Response({'ok': True, 'token': new_token.key})


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password_view(request):
    serializer = ResetPasswordSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'ok': False, 'error': _format_drf_error(serializer.errors)}, status=status.HTTP_400_BAD_REQUEST)

    email = serializer.validated_data['email'].strip().lower()
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'ok': False, 'error': 'No account found with this email address.'}, status=status.HTTP_404_NOT_FOUND)

    user.set_password(serializer.validated_data['newPassword'])
    user.save()
    return Response({'ok': True})


# ===================== Preferences & Workspace =====================
@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def preferences_view(request):
    user = request.user
    if request.method == 'PATCH':
        current = merge_prefs(user.preferences)
        for k in ('theme', 'fontSize', 'currency', 'dateFormat'):
            if k in request.data:
                current[k] = request.data[k]
        if isinstance(request.data.get('notifications'), dict):
            current['notifications'].update(request.data['notifications'])
        user.preferences = current
        user.save(update_fields=['preferences'])
    return Response({'ok': True, 'preferences': merge_prefs(user.preferences)})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def workspace_get_view(request):
    return Response({'ok': True, 'workspace': serialize_workspace(request.user)})


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def workspace_sync_view(request):
    _sync_workspace_for_user(request.user, request.data if isinstance(request.data, dict) else {})
    return Response({'ok': True})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def workspace_reset_view(request):
    user = request.user
    if user.is_demo:
        populate_demo_data(user)
    else:
        clear_user_workspace(user)
    return Response({'ok': True, 'workspace': serialize_workspace(user)})


# ===================== Authenticated File Uploads =====================
ALLOWED_EXT = {'.jpg', '.jpeg', '.png', '.pdf'}
ALLOWED_MIME = {'image/jpeg', 'image/jpg', 'image/png', 'application/pdf'}
ALLOWED_MODULES = {'profile', 'family', 'vehicles', 'documents', 'bills', 'health', 'expenses', 'general'}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def uploads_view(request):
    if request.method == 'GET':
        module_filter = (request.query_params.get('module') or '').lower()
        qs = UploadedFile.objects.filter(user=request.user)
        if module_filter:
            qs = qs.filter(module=module_filter)
        return Response({'ok': True, 'files': [serialize_uploaded_file(f) for f in qs]})

    file_obj = request.FILES.get('file')
    if not file_obj:
        return Response({'ok': False, 'error': 'Please select a file to upload.'}, status=status.HTTP_400_BAD_REQUEST)

    if file_obj.size > MAX_UPLOAD_BYTES:
        return Response({'ok': False, 'error': 'File size must be 5 MB or smaller.'}, status=status.HTTP_400_BAD_REQUEST)

    ext = os.path.splitext(file_obj.name or '')[1].lower()
    mime = (getattr(file_obj, 'content_type', '') or '').lower()
    if mime not in ALLOWED_MIME and ext not in ALLOWED_EXT:
        return Response({'ok': False, 'error': 'Only JPG, JPEG, PNG, and PDF files are allowed.'}, status=status.HTTP_400_BAD_REQUEST)

    raw_module = (request.data.get('module') or 'general').lower()
    module_name = raw_module if raw_module in ALLOWED_MODULES else 'general'

    uploaded = UploadedFile.objects.create(
        user=request.user,
        file=file_obj,
        original_name=file_obj.name or 'upload',
        content_type=mime or ('application/pdf' if ext == '.pdf' else 'image/jpeg'),
        size=file_obj.size,
        module=module_name,
        record_id=str(request.data.get('recordId') or '')[:100],
    )
    return Response({'ok': True, 'file': serialize_uploaded_file(uploaded)}, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def upload_delete_view(request, file_id):
    try:
        uploaded = UploadedFile.objects.get(id=file_id, user=request.user)
    except (UploadedFile.DoesNotExist, ValueError):
        return Response({'ok': False, 'error': 'File not found.'}, status=status.HTTP_404_NOT_FOUND)
    uploaded.delete()
    return Response({'ok': True})


# ===================== AI Assistant & Chat History =====================
@api_view(['GET', 'DELETE'])
@permission_classes([IsAuthenticated])
def chat_history_view(request):
    if request.method == 'DELETE':
        ChatMessage.objects.filter(user=request.user).delete()
        return Response({'ok': True})
    msgs = ChatMessage.objects.filter(user=request.user).order_by('id')[:60]
    return Response({'ok': True, 'messages': ChatMessageSerializer(msgs, many=True).data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([JSONParser])
def chat_view(request):
    message = str(request.data.get('message') or '').strip()
    if not message:
        return Response({'ok': False, 'error': 'Please type a message first.'}, status=status.HTTP_400_BAD_REQUEST)

    history = request.data.get('history') or []
    db_ctx = _build_db_context(request.user, request.data.get('financialContext'))
    smart = generate_assistant_reply(message, db_ctx)

    ChatMessage.objects.create(user=request.user, role='user', text=message)

    ai_text = _call_gemini(message, history, db_ctx)
    if ai_text:
        reply_text = ai_text
        source = 'gemini'
    else:
        reply_text = smart.get('reply', '')
        source = 'builtin'

    ChatMessage.objects.create(
        user=request.user,
        role='assistant',
        text=reply_text,
        breakdown=smart.get('breakdown'),
        actions=smart.get('actions') or [],
        follow_ups=smart.get('followUps') or [],
        source=source,
    )

    return Response({
        'ok': True,
        'reply': reply_text,
        'breakdown': smart.get('breakdown'),
        'actions': smart.get('actions') or [],
        'followUps': smart.get('followUps') or [],
        'source': source,
    })
