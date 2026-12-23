from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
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


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ['-date_joined']
    list_display = ['email', 'full_name', 'account_type', 'is_demo', 'is_staff']
    list_filter = ['account_type', 'is_demo', 'is_staff']
    search_fields = ['email', 'full_name', 'mobile']
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal Info', {'fields': ('full_name', 'mobile', 'account_type', 'is_demo', 'profile_photo', 'preferences')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Dates', {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'full_name', 'mobile', 'account_type', 'password1', 'password2'),
        }),
    )


admin.site.register(FamilyProfile)
admin.site.register(FamilyMember)
admin.site.register(FamilyActivity)
admin.site.register(Bill)
admin.site.register(DocumentRecord)
admin.site.register(Vehicle)
admin.site.register(Medicine)
admin.site.register(Appointment)
admin.site.register(Task)
admin.site.register(Expense)
admin.site.register(CustomReminder)
admin.site.register(NotificationState)
admin.site.register(UploadedFile)
admin.site.register(ChatMessage)
