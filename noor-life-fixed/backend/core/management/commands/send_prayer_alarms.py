from django.core.management.base import BaseCommand
from core.push import send_due_alarms


class Command(BaseCommand):
    help = "Send due Web Push prayer alarms. Run every minute from cron."

    def handle(self, *args, **options):
        count = send_due_alarms()
        self.stdout.write(self.style.SUCCESS(f"Sent {count} push notification(s)."))