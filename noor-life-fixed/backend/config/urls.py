from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from core.views import (AdminViewSet, AuthViewSet, CampaignViewSet, DonationViewSet,
                        PaymentViewSet, PrayerViewSet, PublicPrayerTimesView, ScheduleViewSet, StatsView)

router = DefaultRouter()
router.register("auth", AuthViewSet, basename="auth")
router.register("campaigns", CampaignViewSet, basename="campaigns")
router.register("prayers", PrayerViewSet, basename="prayers")
router.register("payments", PaymentViewSet, basename="payments")
router.register("donations", DonationViewSet, basename="donations")
router.register("schedules", ScheduleViewSet, basename="schedules")
router.register("admin", AdminViewSet, basename="admin")

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/", include(router.urls)),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/stats/", StatsView.as_view(), name="stats"),
    path("api/prayer-times/", PublicPrayerTimesView.as_view(), name="public-prayer-times"),
]
# Identity documents and mosque files are intentionally NOT served publicly.
# Use /api/admin/users/{id}/document/ (admin-only) for identity documents.