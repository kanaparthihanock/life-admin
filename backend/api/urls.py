from django.urls import path
from . import views

urlpatterns = [
    path('health/', views.health_view, name='health'),

    # Authentication
    path('auth/register/', views.register_view, name='auth-register'),
    path('auth/login/', views.login_view, name='auth-login'),
    path('auth/logout/', views.logout_view, name='auth-logout'),
    path('auth/me/', views.me_view, name='auth-me'),
    path('auth/profile/', views.profile_update_view, name='auth-profile'),
    path('auth/change-password/', views.change_password_view, name='auth-change-password'),
    path('auth/reset-password/', views.reset_password_view, name='auth-reset-password'),

    # Preferences & Isolated Workspace
    path('preferences/', views.preferences_view, name='preferences'),
    path('workspace/', views.workspace_get_view, name='workspace-get'),
    path('workspace/sync/', views.workspace_sync_view, name='workspace-sync'),
    path('workspace/reset/', views.workspace_reset_view, name='workspace-reset'),

    # File Uploads (Authenticated, stored in backend/media/uploads/)
    path('uploads/', views.uploads_view, name='uploads'),
    path('uploads/<int:file_id>/', views.upload_delete_view, name='upload-delete'),

    # Interactive AI Assistant & Chat History
    path('chat/', views.chat_view, name='chat'),
    path('chat/history/', views.chat_history_view, name='chat-history'),
]
