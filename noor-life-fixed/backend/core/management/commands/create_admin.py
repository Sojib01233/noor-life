from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model


class Command(BaseCommand):
    help = "Create or update the single initial admin without shipping a known password."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)
        parser.add_argument("--password", required=True)
        parser.add_argument("--name", default="Admin")

    def handle(self, *args, **options):
        if len(options["password"]) < 10:
            raise CommandError("Password must be at least 10 characters.")
        User = get_user_model()
        user, created = User.objects.get_or_create(
            email=options["email"],
            defaults={
                "full_name": options["name"], "mobile": "01000000000",
                "division": "-", "district": "-", "upazila": "-", "village": "-",
                "role": User.Role.ADMIN, "status": User.Status.VERIFIED,
                "is_staff": True, "is_superuser": True,
            },
        )
        user.set_password(options["password"])
        user.role = User.Role.ADMIN
        user.status = User.Status.VERIFIED
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        user.save()
        self.stdout.write(self.style.SUCCESS(f"{'Created' if created else 'Updated'} admin: {user.email}"))
