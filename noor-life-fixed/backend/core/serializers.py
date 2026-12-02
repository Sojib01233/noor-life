from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from rest_framework import serializers


def validate_real_document(value):
    """Check actual file signatures rather than trusting browser MIME labels."""
    head = value.read(16)
    value.seek(0)
    is_jpeg = head.startswith(b"\xff\xd8\xff")
    is_png = head.startswith(b"\x89PNG\r\n\x1a\n")
    is_pdf = head.startswith(b"%PDF-")
    if not (is_jpeg or is_png or is_pdf):
        raise serializers.ValidationError("File content must be a real JPG, PNG, or PDF.")
    if value.size > 5 * 1024 * 1024:
        raise serializers.ValidationError("File must be at most 5 MB.")
    return value


from .models import Campaign, Donation, Membership, MosqueSchedule, Notification, Payment, PrayerRecord, User


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    id_document = serializers.FileField(write_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "password", "full_name", "mobile", "division", "district",
                  "upazila", "village", "id_document", "latitude", "longitude"]
        read_only_fields = ["id"]

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_mobile(self, value):
        if len(value) != 11 or not value.isdigit() or not value.startswith("01"):
            raise serializers.ValidationError("Use an 11-digit Bangladeshi mobile number.")
        return value

    def validate_id_document(self, value):
        return validate_real_document(value)

    def create(self, validated):
        password = validated.pop("password")
        user = User.objects.create_user(password=password, **validated)
        return user


class UserSerializer(serializers.ModelSerializer):
    is_admin = serializers.BooleanField(read_only=True)
    is_verified = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "mobile", "division", "district", "upazila",
                  "village", "status", "role", "is_admin", "is_verified", "latitude", "longitude", "created_at"]
        read_only_fields = ["email", "status", "role", "created_at"]


class AdminUserSerializer(UserSerializer):
    # Files are downloaded through an admin-only endpoint; never expose a media URL.
    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(self.context["request"], username=attrs["email"], password=attrs["password"])
        if not user:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("Account is disabled.")
        attrs["user"] = user
        return attrs


class CampaignSerializer(serializers.ModelSerializer):
    max_points = serializers.IntegerField(read_only=True)

    class Meta:
        model = Campaign
        fields = ["id", "kind", "entry_fee", "max_points", "is_active"]


class MembershipSerializer(serializers.ModelSerializer):
    campaign = CampaignSerializer(read_only=True)
    progress = serializers.SerializerMethodField()

    class Meta:
        model = Membership
        fields = ["id", "campaign", "status", "joined_at", "progress"]

    def get_progress(self, obj):
        return self.context["progress"](obj)


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ["id", "campaign", "gateway", "trx_id", "amount", "status", "created_at", "verified_at"]
        read_only_fields = ["amount", "status", "created_at", "verified_at"]

    def validate_trx_id(self, value):
        value = value.strip().upper()
        if len(value) < 6 or not value.replace("-", "").isalnum():
            raise serializers.ValidationError("Enter a valid transaction ID.")
        if Payment.objects.filter(trx_id=value).exists():
            raise serializers.ValidationError("This transaction ID was already submitted.")
        return value

    def validate(self, attrs):
        campaign = attrs.get("campaign")
        if campaign and not campaign.is_active:
            raise serializers.ValidationError("Campaign is not active.")
        return attrs


class DonationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Donation
        fields = ["id", "name", "kind", "amount", "trx_id", "status", "created_at"]
        read_only_fields = ["name", "status", "created_at"]

    def validate_amount(self, value):
        if value < 10:
            raise serializers.ValidationError("Minimum donation is 10 BDT.")
        return value

    def validate_trx_id(self, value):
        value = value.strip().upper()
        if len(value) < 6 or not value.replace("-", "").isalnum():
            raise serializers.ValidationError("Enter a valid transaction ID.")
        if Donation.objects.filter(trx_id=value).exists() or Payment.objects.filter(trx_id=value).exists():
            raise serializers.ValidationError("This transaction ID was already submitted.")
        return value


class PrayerRecordSerializer(serializers.ModelSerializer):
    points = serializers.IntegerField(read_only=True)

    class Meta:
        model = PrayerRecord
        fields = ["id", "date", "prayer", "status", "points", "ready_at", "completed_at"]
        read_only_fields = fields


class MosqueScheduleSerializer(serializers.ModelSerializer):
    document = serializers.FileField(required=False, allow_null=True, write_only=True)
    has_document = serializers.SerializerMethodField()

    class Meta:
        model = MosqueSchedule
        fields = ["id", "mosque", "fajr", "dhuhr", "asr", "maghrib", "isha", "document", "has_document", "status", "created_at", "approved_at"]
        read_only_fields = ["status", "created_at", "approved_at", "has_document"]

    def get_has_document(self, obj):
        return bool(obj.document)

    def validate_document(self, value):
        return validate_real_document(value) if value else value


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "text", "read", "created_at"]
        read_only_fields = ["text", "created_at"]