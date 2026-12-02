from django.conf import settings
from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        extra.setdefault("role", User.Role.ADMIN)
        extra.setdefault("status", User.Status.VERIFIED)
        return self.create_user(email, password, **extra)


class User(AbstractUser):
    class Role(models.TextChoices):
        USER = "user", "User"
        ADMIN = "admin", "Admin"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        VERIFIED = "verified", "Verified"
        REJECTED = "rejected", "Rejected"

    username = None
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    mobile = models.CharField(max_length=11)
    division = models.CharField(max_length=50)
    district = models.CharField(max_length=50)
    upazila = models.CharField(max_length=80)
    village = models.CharField(max_length=120)
    id_document = models.FileField(
        upload_to="identity/%Y/%m/", null=True, blank=True,
        validators=[FileExtensionValidator(["jpg", "jpeg", "png", "pdf"])],
        help_text="Private file: only admins can download it.",
    )
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.USER)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    latitude = models.DecimalField(max_digits=8, decimal_places=5, null=True, blank=True)
    longitude = models.DecimalField(max_digits=8, decimal_places=5, null=True, blank=True)
    fcm_token = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    @property
    def is_admin(self):
        return self.role == self.Role.ADMIN or self.is_superuser

    @property
    def is_verified(self):
        return self.status == self.Status.VERIFIED


class Campaign(models.Model):
    class Kind(models.IntegerChoices):
        DAYS_21 = 21, "21 days"
        DAYS_40 = 40, "40 days"

    kind = models.PositiveSmallIntegerField(choices=Kind.choices, unique=True)
    entry_fee = models.DecimalField(max_digits=10, decimal_places=2, default=100)
    is_active = models.BooleanField(default=True)

    @property
    def max_points(self):
        return self.kind * 50

    def __str__(self):
        return f"{self.kind}-day campaign"


class Membership(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ACTIVE = "active", "Active"
        CANCELLED = "cancelled", "Cancelled"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships")
    campaign = models.ForeignKey(Campaign, on_delete=models.PROTECT, related_name="memberships")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    joined_at = models.DateTimeField(null=True, blank=True)
    payment = models.ForeignKey("Payment", on_delete=models.PROTECT, null=True, blank=True, related_name="memberships")

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "campaign"], name="unique_user_campaign")]

    def activate(self):
        if self.status != self.Status.ACTIVE:
            self.status = self.Status.ACTIVE
            self.joined_at = timezone.now()
            self.save(update_fields=["status", "joined_at"])


class Payment(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        VERIFIED = "verified", "Verified"
        REJECTED = "rejected", "Rejected"

    class Gateway(models.TextChoices):
        BKASH = "bKash", "bKash"
        NAGAD = "Nagad", "Nagad"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="payments")
    campaign = models.ForeignKey(Campaign, on_delete=models.PROTECT, null=True, blank=True)
    gateway = models.CharField(max_length=10, choices=Gateway.choices)
    trx_id = models.CharField(max_length=40, unique=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(1)])
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="verified_payments")
    note = models.CharField(max_length=255, blank=True)


class Donation(models.Model):
    class Kind(models.TextChoices):
        DONATION = "Donation", "Donation"
        SPONSOR = "Sponsor", "Sponsor"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    name = models.CharField(max_length=150)
    kind = models.CharField(max_length=10, choices=Kind.choices, default=Kind.DONATION)
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(1)])
    trx_id = models.CharField(max_length=40, unique=True)
    status = models.CharField(max_length=10, choices=Payment.Status.choices, default=Payment.Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)


class PrayerRecord(models.Model):
    class Prayer(models.TextChoices):
        FAJR = "Fajr", "Fajr"
        DHUHR = "Dhuhr", "Dhuhr"
        ASR = "Asr", "Asr"
        MAGHRIB = "Maghrib", "Maghrib"
        ISHA = "Isha", "Isha"

    class Status(models.TextChoices):
        READY = "ready", "Ready"
        DONE = "done", "Done"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="prayer_records")
    date = models.DateField(default=timezone.localdate)
    prayer = models.CharField(max_length=10, choices=Prayer.choices)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.READY)
    ready_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "date", "prayer"], name="unique_daily_user_prayer")
        ]
        ordering = ["date", "prayer"]

    @property
    def points(self):
        return 10 if self.status == self.Status.DONE else 5

    def clean(self):
        if self.completed_at and self.ready_at and self.completed_at < self.ready_at:
            raise ValidationError("Completion cannot precede READY.")


class MosqueSchedule(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="schedules")
    mosque = models.CharField(max_length=180)
    fajr = models.TimeField()
    dhuhr = models.TimeField()
    asr = models.TimeField()
    maghrib = models.TimeField()
    isha = models.TimeField()
    document = models.FileField(
        upload_to="mosque-schedules/%Y/%m/", null=True, blank=True,
        validators=[FileExtensionValidator(["jpg", "jpeg", "png", "pdf"])],
    )
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)
    approved_at = models.DateTimeField(null=True, blank=True)


class Notification(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    text = models.CharField(max_length=500)
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

class PushSubscription(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="push_subscriptions")
    endpoint = models.TextField(unique=True)
    p256dh = models.TextField()
    auth = models.TextField()
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_used_at = models.DateTimeField(null=True, blank=True)


class AlarmPreference(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="alarm_preference")
    enabled = models.BooleanField(default=True)
    second_alarm_minutes = models.PositiveSmallIntegerField(default=20)


class PrayerNotificationLog(models.Model):
    class Kind(models.TextChoices):
        FIRST = "first", "First"
        SECOND = "second", "Second"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="prayer_notification_logs")
    date = models.DateField()
    prayer = models.CharField(max_length=10, choices=PrayerRecord.Prayer.choices)
    kind = models.CharField(max_length=10, choices=Kind.choices)
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "date", "prayer", "kind"], name="unique_prayer_alarm_delivery")]
