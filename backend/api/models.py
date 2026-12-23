import os
import uuid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone


def default_preferences():
    return {
        'theme': 'light',
        'fontSize': 'normal',
        'currency': 'INR',
        'dateFormat': 'DD MMM YYYY',
        'notifications': {
            'bills': True,
            'documents': True,
            'vehicles': True,
            'health': True,
            'tasks': True,
        },
    }


def upload_to_module(instance, filename):
    ext = os.path.splitext(filename or '')[1].lower() or '.bin'
    safe_module = (instance.module or 'general').lower()
    allowed = {'profile', 'family', 'vehicles', 'documents', 'bills', 'health', 'expenses', 'general'}
    if safe_module not in allowed:
        safe_module = 'general'
    unique = uuid.uuid4().hex[:12]
    return f'uploads/{safe_module}/{safe_module}_{unique}{ext}'


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('An email address is required.')
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('full_name', extra_fields.get('full_name', 'Admin'))
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    ACCOUNT_CHOICES = [
        ('Individual', 'Individual'),
        ('Family', 'Family'),
    ]

    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    mobile = models.CharField(max_length=20, blank=True, default='')
    account_type = models.CharField(max_length=20, choices=ACCOUNT_CHOICES, default='Individual')
    is_demo = models.BooleanField(default=False)
    profile_photo = models.JSONField(null=True, blank=True)
    preferences = models.JSONField(default=default_preferences)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name']

    class Meta:
        ordering = ['-date_joined']

    def __str__(self):
        return f'{self.full_name} <{self.email}>'


class FamilyProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='family_profile')
    name = models.CharField(max_length=150, blank=True, default='')
    description = models.TextField(blank=True, default='')

    def __str__(self):
        return self.name or f'{self.user.email} family'


class FamilyMember(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='family_members')
    name = models.CharField(max_length=150)
    relation = models.CharField(max_length=80, blank=True, default='')
    age = models.IntegerField(null=True, blank=True)
    phone = models.CharField(max_length=30, blank=True, default='')
    email = models.CharField(max_length=150, blank=True, default='')
    responsibilities = models.JSONField(default=list, blank=True)
    avatar_color = models.CharField(max_length=20, blank=True, default='#3454D1')
    photo = models.JSONField(null=True, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']

    def __str__(self):
        return f'{self.name} ({self.relation})'


class FamilyActivity(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='family_activities')
    member = models.CharField(max_length=150)
    action = models.CharField(max_length=300)
    date = models.CharField(max_length=20, blank=True, default='')
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class Bill(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='bills')
    name = models.CharField(max_length=180)
    category = models.CharField(max_length=60, default='Other')
    provider = models.CharField(max_length=150, blank=True, default='')
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    due_date = models.CharField(max_length=20, blank=True, default='')
    paid_date = models.CharField(max_length=20, blank=True, default='')
    status = models.CharField(max_length=20, default='Pending')
    notes = models.TextField(blank=True, default='')
    receipt = models.JSONField(null=True, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class DocumentRecord(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='documents')
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=80, default='Other')
    owner = models.CharField(max_length=150, blank=True, default='')
    doc_number = models.CharField(max_length=120, blank=True, default='')
    issue_date = models.CharField(max_length=20, blank=True, default='')
    expiry_date = models.CharField(max_length=20, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    file = models.JSONField(null=True, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class Vehicle(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='vehicles')
    name = models.CharField(max_length=150)
    number = models.CharField(max_length=60)
    vehicle_type = models.CharField(max_length=40, default='Car')
    insurance_expiry = models.CharField(max_length=20, blank=True, default='')
    puc_expiry = models.CharField(max_length=20, blank=True, default='')
    last_service_date = models.CharField(max_length=20, blank=True, default='')
    next_service_date = models.CharField(max_length=20, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    photo = models.JSONField(null=True, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class Medicine(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='medicines')
    name = models.CharField(max_length=150)
    person = models.CharField(max_length=150, blank=True, default='')
    dosage = models.CharField(max_length=100, blank=True, default='')
    timing = models.CharField(max_length=40, blank=True, default='Morning')
    time_label = models.CharField(max_length=40, blank=True, default='')
    frequency = models.CharField(max_length=120, blank=True, default='')
    taken_date = models.CharField(max_length=20, blank=True, default='')
    attachment = models.JSONField(null=True, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class Appointment(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='appointments')
    doctor_name = models.CharField(max_length=150)
    specialty = models.CharField(max_length=120, blank=True, default='')
    hospital = models.CharField(max_length=180, blank=True, default='')
    person = models.CharField(max_length=150, blank=True, default='')
    date = models.CharField(max_length=20, blank=True, default='')
    time = models.CharField(max_length=40, blank=True, default='')
    purpose = models.CharField(max_length=250, blank=True, default='')
    status = models.CharField(max_length=30, default='Upcoming')
    attachment = models.JSONField(null=True, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class Task(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='tasks')
    title = models.CharField(max_length=220)
    description = models.TextField(blank=True, default='')
    assigned_to = models.CharField(max_length=150, blank=True, default='')
    priority = models.CharField(max_length=20, default='Medium')
    due_date = models.CharField(max_length=20, blank=True, default='')
    status = models.CharField(max_length=30, default='Pending')
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class Expense(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='expenses')
    title = models.CharField(max_length=180)
    category = models.CharField(max_length=60, default='Other')
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    date = models.CharField(max_length=20, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    receipt = models.JSONField(null=True, blank=True)
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class CustomReminder(models.Model):
    client_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='custom_reminders')
    title = models.CharField(max_length=220)
    category = models.CharField(max_length=60, blank=True, default='Personal')
    date = models.CharField(max_length=20, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    order = models.IntegerField(default=0)

    class Meta:
        unique_together = ('user', 'client_id')
        ordering = ['order', 'id']


class NotificationState(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='notification_state')
    read_ids = models.JSONField(default=list, blank=True)
    dismissed_ids = models.JSONField(default=list, blank=True)


class UploadedFile(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='uploaded_files')
    file = models.FileField(upload_to=upload_to_module)
    original_name = models.CharField(max_length=255)
    content_type = models.CharField(max_length=100, blank=True, default='')
    size = models.PositiveIntegerField(default=0)
    module = models.CharField(max_length=40, default='general')
    record_id = models.CharField(max_length=100, blank=True, default='')
    uploaded_at = models.DateField(auto_now_add=True)

    class Meta:
        ordering = ['-id']

    def delete(self, *args, **kwargs):
        storage = self.file.storage
        name = self.file.name
        super().delete(*args, **kwargs)
        if name and storage.exists(name):
            storage.delete(name)


class ChatMessage(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_messages')
    role = models.CharField(max_length=20, choices=[('user', 'user'), ('assistant', 'assistant')])
    text = models.TextField()
    breakdown = models.JSONField(null=True, blank=True)
    actions = models.JSONField(default=list, blank=True)
    follow_ups = models.JSONField(default=list, blank=True)
    source = models.CharField(max_length=30, blank=True, default='builtin')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']
