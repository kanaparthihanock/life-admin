from django.contrib.auth import authenticate
from rest_framework import serializers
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
    default_preferences,
)


def merge_prefs(raw):
    base = default_preferences()
    if isinstance(raw, dict):
        for k in ('theme', 'fontSize', 'currency', 'dateFormat'):
            if k in raw and raw[k]:
                base[k] = raw[k]
        if isinstance(raw.get('notifications'), dict):
            base['notifications'].update(raw['notifications'])
    return base


class UserSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source='full_name')
    accountType = serializers.CharField(source='account_type')
    isDemo = serializers.BooleanField(source='is_demo', read_only=True)
    profilePhoto = serializers.JSONField(source='profile_photo', allow_null=True, required=False)
    createdAt = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'fullName',
            'email',
            'mobile',
            'accountType',
            'isDemo',
            'profilePhoto',
            'preferences',
            'createdAt',
        ]
        read_only_fields = ['id', 'isDemo', 'createdAt']

    def get_createdAt(self, obj):
        return obj.date_joined.strftime('%Y-%m-%d') if obj.date_joined else ''


class RegisterSerializer(serializers.Serializer):
    fullName = serializers.CharField(max_length=150, min_length=2)
    email = serializers.EmailField()
    mobile = serializers.CharField(max_length=20, allow_blank=True, required=False)
    password = serializers.CharField(min_length=6, write_only=True)
    accountType = serializers.ChoiceField(
        choices=['Individual', 'Family'],
        default='Individual',
        required=False,
    )

    def validate_email(self, value):
        clean = value.strip().lower()
        if User.objects.filter(email=clean).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return clean

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            full_name=validated_data['fullName'].strip(),
            mobile=(validated_data.get('mobile') or '').strip(),
            account_type=validated_data.get('accountType', 'Individual'),
            is_demo=False,
        )
        # Every new email starts with a completely empty workspace
        FamilyProfile.objects.create(user=user)
        NotificationState.objects.create(user=user)
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs['email'].strip().lower()
        password = attrs['password']
        user = authenticate(request=self.context.get('request'), email=email, password=password)
        if not user:
            raise serializers.ValidationError('Invalid email address or password.')
        if not user.is_active:
            raise serializers.ValidationError('This account is disabled.')
        attrs['user'] = user
        return attrs


class ProfileUpdateSerializer(serializers.Serializer):
    fullName = serializers.CharField(max_length=150, required=False)
    email = serializers.EmailField(required=False)
    mobile = serializers.CharField(max_length=20, allow_blank=True, required=False)
    accountType = serializers.ChoiceField(choices=['Individual', 'Family'], required=False)
    profilePhoto = serializers.JSONField(allow_null=True, required=False)

    def validate_email(self, value):
        user = self.context['user']
        clean = value.strip().lower()
        if User.objects.exclude(id=user.id).filter(email=clean).exists():
            raise serializers.ValidationError('Another account already uses this email.')
        return clean


class ChangePasswordSerializer(serializers.Serializer):
    currentPassword = serializers.CharField(write_only=True)
    newPassword = serializers.CharField(min_length=6, write_only=True)


class ResetPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()
    newPassword = serializers.CharField(min_length=6, write_only=True)


def serialize_workspace(user):
    profile, _ = FamilyProfile.objects.get_or_create(user=user)
    notif_state, _ = NotificationState.objects.get_or_create(user=user)

    members = [
        {
            'id': m.client_id,
            'name': m.name,
            'relation': m.relation,
            'age': m.age if m.age is not None else '',
            'phone': m.phone,
            'email': m.email,
            'responsibilities': m.responsibilities or [],
            'avatarColor': m.avatar_color or '#3454D1',
            'photo': m.photo,
        }
        for m in FamilyMember.objects.filter(user=user).order_by('order', 'id')
    ]

    activities = [
        {
            'id': a.client_id,
            'member': a.member,
            'action': a.action,
            'date': a.date,
        }
        for a in FamilyActivity.objects.filter(user=user).order_by('order', 'id')
    ]

    bills = [
        {
            'id': b.client_id,
            'name': b.name,
            'category': b.category,
            'provider': b.provider,
            'amount': float(b.amount),
            'dueDate': b.due_date,
            'paidDate': b.paid_date,
            'status': b.status,
            'notes': b.notes,
            'receipt': b.receipt,
        }
        for b in Bill.objects.filter(user=user).order_by('order', 'id')
    ]

    documents = [
        {
            'id': d.client_id,
            'title': d.title,
            'category': d.category,
            'owner': d.owner,
            'docNumber': d.doc_number,
            'issueDate': d.issue_date,
            'expiryDate': d.expiry_date,
            'notes': d.notes,
            'file': d.file,
            'fileName': (d.file or {}).get('name', '') if isinstance(d.file, dict) else '',
            'fileType': (d.file or {}).get('type', '') if isinstance(d.file, dict) else '',
            'fileUrl': (d.file or {}).get('url', '') if isinstance(d.file, dict) else '',
            'fileSize': (d.file or {}).get('size', 0) if isinstance(d.file, dict) else 0,
            'fileUploadedAt': (d.file or {}).get('uploadedAt', '') if isinstance(d.file, dict) else '',
            'fileData': (d.file or {}).get('data', '') if isinstance(d.file, dict) and (d.file or {}).get('storage') == 'local' else '',
        }
        for d in DocumentRecord.objects.filter(user=user).order_by('order', 'id')
    ]

    vehicles = [
        {
            'id': v.client_id,
            'name': v.name,
            'number': v.number,
            'type': v.vehicle_type,
            'insuranceExpiry': v.insurance_expiry,
            'pucExpiry': v.puc_expiry,
            'lastServiceDate': v.last_service_date,
            'nextServiceDate': v.next_service_date,
            'notes': v.notes,
            'photo': v.photo,
        }
        for v in Vehicle.objects.filter(user=user).order_by('order', 'id')
    ]

    medicines = [
        {
            'id': m.client_id,
            'name': m.name,
            'person': m.person,
            'dosage': m.dosage,
            'timing': m.timing,
            'timeLabel': m.time_label,
            'frequency': m.frequency,
            'takenDate': m.taken_date,
            'attachment': m.attachment,
        }
        for m in Medicine.objects.filter(user=user).order_by('order', 'id')
    ]

    appointments = [
        {
            'id': a.client_id,
            'doctorName': a.doctor_name,
            'specialty': a.specialty,
            'hospital': a.hospital,
            'person': a.person,
            'date': a.date,
            'time': a.time,
            'purpose': a.purpose,
            'status': a.status,
            'attachment': a.attachment,
        }
        for a in Appointment.objects.filter(user=user).order_by('order', 'id')
    ]

    tasks = [
        {
            'id': t.client_id,
            'title': t.title,
            'description': t.description,
            'assignedTo': t.assigned_to,
            'priority': t.priority,
            'dueDate': t.due_date,
            'status': t.status,
        }
        for t in Task.objects.filter(user=user).order_by('order', 'id')
    ]

    expenses = [
        {
            'id': e.client_id,
            'title': e.title,
            'category': e.category,
            'amount': float(e.amount),
            'date': e.date,
            'notes': e.notes,
            'receipt': e.receipt,
        }
        for e in Expense.objects.filter(user=user).order_by('order', 'id')
    ]

    custom_reminders = [
        {
            'id': r.client_id,
            'title': r.title,
            'category': r.category,
            'date': r.date,
            'notes': r.notes,
        }
        for r in CustomReminder.objects.filter(user=user).order_by('order', 'id')
    ]

    return {
        'family': {
            'name': profile.name,
            'description': profile.description,
            'members': members,
            'activities': activities,
        },
        'bills': bills,
        'documents': documents,
        'vehicles': vehicles,
        'medicines': medicines,
        'appointments': appointments,
        'tasks': tasks,
        'expenses': expenses,
        'customReminders': custom_reminders,
        'readNotifIds': notif_state.read_ids or [],
        'dismissedNotifIds': notif_state.dismissed_ids or [],
    }


def serialize_uploaded_file(obj):
    return {
        'id': str(obj.id),
        'name': obj.original_name,
        'type': obj.content_type,
        'size': obj.size,
        'module': obj.module,
        'recordId': obj.record_id,
        'url': obj.file.url if obj.file else '',
        'uploadedAt': obj.uploaded_at.strftime('%Y-%m-%d') if obj.uploaded_at else '',
        'storage': 'server',
    }


class ChatMessageSerializer(serializers.ModelSerializer):
    followUps = serializers.JSONField(source='follow_ups')
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = ChatMessage
        fields = ['id', 'role', 'text', 'breakdown', 'actions', 'followUps', 'source', 'createdAt']
