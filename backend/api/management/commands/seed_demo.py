from django.core.management.base import BaseCommand
from api.models import User
from api.views import populate_demo_data


class Command(BaseCommand):
    help = 'Create or refresh the isolated demo account (ananya.sharma@example.com / password123).'

    def handle(self, *args, **options):
        email = 'ananya.sharma@example.com'
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'full_name': 'Ananya Sharma',
                'mobile': '9876543210',
                'account_type': 'Family',
                'is_demo': True,
            },
        )
        if created or not user.is_demo:
            user.is_demo = True
            user.set_password('password123')
            user.save()
            populate_demo_data(user)
            self.stdout.write(self.style.SUCCESS(f'Demo account ready: {email} / password123'))
        else:
            # Only seed if workspace is empty
            if not user.bills.exists() and not user.family_members.exists():
                populate_demo_data(user)
                self.stdout.write(self.style.SUCCESS(f'Seeded demo workspace for {email}'))
            else:
                self.stdout.write(self.style.WARNING(f'Demo account already exists: {email}'))
