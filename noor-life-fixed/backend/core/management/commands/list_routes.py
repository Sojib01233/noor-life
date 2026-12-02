from django.core.management.base import BaseCommand
from django.urls import get_resolver


class Command(BaseCommand):
    help = "Print API routes for documentation."

    def handle(self, *args, **options):
        for pattern in get_resolver().url_patterns:
            if hasattr(pattern, "url_patterns"):
                for child in pattern.url_patterns:
                    self.stdout.write(str(child.pattern))
