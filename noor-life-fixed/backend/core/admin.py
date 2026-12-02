from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import Campaign, Donation, Membership, MosqueSchedule, Notification, Payment, PrayerRecord, User


@admin.register(User)
class NoorUserAdmin(UserAdmin):
    model = User
    ordering = ("-created_at",)
    list_display = ("email", "full_name", "status", "role", "is_staff", "created_at")
    list_filter = ("status", "role", "is_staff")
    search_fields = ("email", "full_name", "mobile")
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Profile", {"fields": ("full_name", "mobile", "division", "district", "upazila", "village", "id_document")}),
        ("Access", {"fields": ("status", "role", "is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Location/device", {"fields": ("latitude", "longitude", "fcm_token")}),
        ("Dates", {"fields": ("last_login", "created_at")}),
    )
    readonly_fields = ("created_at",)
    add_fieldsets = (
        (None, {"classes": ("wide",), "fields": ("email", "full_name", "password1", "password2", "status", "role")}),
    )


@admin.register(Campaign)
class CampaignAdmin(admin.ModelAdmin):
    list_display = ("kind", "entry_fee", "is_active")


@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ("user", "campaign", "status", "joined_at", "payment")
    list_filter = ("status", "campaign")
    search_fields = ("user__email",)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("trx_id", "user", "campaign", "gateway", "amount", "status", "created_at")
    list_filter = ("status", "gateway")
    search_fields = ("trx_id", "user__email")


@admin.register(PrayerRecord)
class PrayerRecordAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "prayer", "status", "ready_at", "completed_at")
    list_filter = ("status", "prayer", "date")
    search_fields = ("user__email",)


admin.site.register(Donation)
admin.site.register(MosqueSchedule)
admin.site.register(Notification)