import csv
from django.conf import settings
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from django.http import FileResponse, HttpResponse
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AlarmPreference, Campaign, Donation, Membership, MosqueSchedule, Notification, Payment, PrayerRecord, PushSubscription
from .permissions import IsAdmin, IsVerified
from .serializers import (LoginSerializer, AdminUserSerializer,
                          CampaignSerializer, DonationSerializer, MembershipSerializer,
                          MosqueScheduleSerializer, NotificationSerializer, PaymentSerializer,
                          PrayerRecordSerializer, RegisterSerializer, UserSerializer)
from .push import send_push_to_user
from .services import PRAYER_NAMES, campaign_progress, membership_accepts_records, prayer_times_for_user, public_stats, user_can_mark_ready

User = get_user_model()


class LoginRateThrottle(AnonRateThrottle):
    scope = "login"


class AuthViewSet(viewsets.GenericViewSet):
    queryset = User.objects.all()

    def get_permissions(self):
        if self.action in {"register", "login"}:
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_throttles(self):
        return [LoginRateThrottle()] if self.action == "login" else super().get_throttles()

    @action(detail=False, methods=["post"])
    def register(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({"id": user.id, "status": user.status,
                         "message": "Registration received. An admin must verify your document."},
                        status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["post"])
    def login(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        refresh = RefreshToken.for_user(user)
        return Response({"access": str(refresh.access_token), "refresh": str(refresh),
                         "user": UserSerializer(user).data})

    @action(detail=False, methods=["get", "patch"])
    def me(self, request):
        if request.method == "PATCH":
            serializer = UserSerializer(request.user, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
        return Response(UserSerializer(request.user).data)

    @action(detail=False, methods=["post"], url_path="push/subscribe")
    def push_subscribe(self, request):
        endpoint = str(request.data.get("endpoint", "")).strip()
        keys = request.data.get("keys") or {}
        p256dh = str(keys.get("p256dh", "")).strip()
        auth = str(keys.get("auth", "")).strip()
        if not endpoint.startswith("https://") or not p256dh or not auth:
            return Response({"detail": "Invalid push subscription."}, status=400)
        PushSubscription.objects.update_or_create(
            endpoint=endpoint, defaults={"user": request.user, "p256dh": p256dh, "auth": auth, "active": True}
        )
        AlarmPreference.objects.get_or_create(user=request.user)
        return Response({"saved": True})

    @action(detail=False, methods=["post"], url_path="push/unsubscribe")
    def push_unsubscribe(self, request):
        endpoint = str(request.data.get("endpoint", "")).strip()
        PushSubscription.objects.filter(user=request.user, endpoint=endpoint).update(active=False)
        return Response({"saved": True})

    @action(detail=False, methods=["post"], url_path="push/test")
    def push_test(self, request):
        sent = send_push_to_user(request.user, "NOOR LIFE test", "Prayer alarms are connected.", "test")
        if not sent:
            return Response({"detail": "No active push subscription or VAPID key is configured."}, status=400)
        return Response({"sent": sent})

    @action(detail=False, methods=["get", "patch"], url_path="alarm-preferences")
    def alarm_preferences(self, request):
        pref, _ = AlarmPreference.objects.get_or_create(user=request.user)
        if request.method == "PATCH":
            pref.enabled = bool(request.data.get("enabled", pref.enabled))
            try:
                minutes = int(request.data.get("second_alarm_minutes", pref.second_alarm_minutes))
            except (TypeError, ValueError):
                return Response({"detail": "Invalid interval."}, status=400)
            if not 5 <= minutes <= 60:
                return Response({"detail": "Second alarm must be 5-60 minutes."}, status=400)
            pref.second_alarm_minutes = minutes
            pref.save()
        return Response({"enabled": pref.enabled, "second_alarm_minutes": pref.second_alarm_minutes})

    @action(detail=False, methods=["get"])
    def notifications(self, request):
        return Response(NotificationSerializer(request.user.notifications.all()[:100], many=True).data)

    @action(detail=False, methods=["post"], url_path="notifications/read")
    def notifications_read(self, request):
        request.user.notifications.filter(read=False).update(read=True)
        return Response({"read": True})


class StatsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(public_stats())


class PublicPrayerTimesView(APIView):
    """Location-aware public times; signed-in users get their approved schedule."""
    permission_classes = [AllowAny]

    def get(self, request):
        from .services import calculated_prayer_times
        day = timezone.localdate()
        if request.query_params.get("date"):
            try:
                day = timezone.datetime.fromisoformat(request.query_params["date"]).date()
            except ValueError:
                return Response({"detail": "Use YYYY-MM-DD."}, status=400)
        try:
            lat = float(request.query_params.get("latitude", settings.DEFAULT_PRAYER_LATITUDE))
            lon = float(request.query_params.get("longitude", settings.DEFAULT_PRAYER_LONGITUDE))
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                raise ValueError
        except ValueError:
            return Response({"detail": "Invalid coordinates."}, status=400)
        return Response(calculated_prayer_times(day, lat, lon))


class CampaignViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Campaign.objects.filter(is_active=True)
    serializer_class = CampaignSerializer
    permission_classes = [AllowAny]

    def get_permissions(self):
        if self.action == "join":
            return [IsVerified()]
        if self.action == "my":
            return [IsAuthenticated()]
        return super().get_permissions()

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def join(self, request, pk=None):
        campaign = self.get_object()
        trx_id = str(request.data.get("trx_id", "")).strip().upper()
        gateway = request.data.get("gateway")
        if gateway not in Payment.Gateway.values:
            return Response({"detail": "Choose bKash or Nagad."}, status=400)
        if len(trx_id) < 6 or not trx_id.replace("-", "").isalnum():
            return Response({"detail": "Enter a valid transaction ID."}, status=400)
        if Payment.objects.filter(trx_id=trx_id).exists():
            return Response({"detail": "This transaction ID was already submitted."}, status=400)

        membership = Membership.objects.select_for_update().filter(user=request.user, campaign=campaign).first()
        if membership and membership.status == Membership.Status.ACTIVE:
            return Response({"detail": "You are already active in this campaign."}, status=400)
        if membership and membership.payment and membership.payment.status == Payment.Status.PENDING:
            return Response({"detail": "Your previous payment is still pending."}, status=400)

        # Amount is calculated on the server; never trust a browser-supplied amount.
        payment = Payment.objects.create(
            user=request.user, campaign=campaign, gateway=gateway,
            trx_id=trx_id, amount=campaign.entry_fee,
        )
        if membership:
            membership.payment = payment
            membership.status = Membership.Status.PENDING
            membership.save(update_fields=["payment", "status"])
        else:
            membership = Membership.objects.create(
                user=request.user, campaign=campaign, payment=payment, status=Membership.Status.PENDING
            )
        return Response({
            "membership": MembershipSerializer(membership, context={"progress": campaign_progress}).data,
            "message": "Payment submitted. Campaign access starts only after admin verification.",
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"])
    def my(self, request):
        memberships = request.user.memberships.select_related("campaign", "payment")
        return Response(MembershipSerializer(memberships, many=True, context={"progress": campaign_progress}).data)

    @action(detail=True, methods=["get"])
    def leaderboard(self, request, pk=None):
        campaign = self.get_object()
        rows = []
        memberships = Membership.objects.filter(
            campaign=campaign, status=Membership.Status.ACTIVE
        ).select_related("user", "campaign")
        for membership in memberships:
            progress = campaign_progress(membership)
            rows.append({
                "user_id": membership.user_id,
                "name": membership.user.full_name,
                "district": membership.user.district,
                "points": progress["points"],
                "completed_prayers": progress["completed_prayers"],
                "required_prayers": progress["required_prayers"],
                "eligible": progress["eligible"],
            })
        rows.sort(key=lambda row: (-row["points"], -row["completed_prayers"], row["name"]))
        for index, row in enumerate(rows, 1):
            row["rank"] = index
        return Response({"campaign": campaign.kind, "entry_fee": campaign.entry_fee,
                         "max_points": campaign.max_points, "results": rows})


class PrayerViewSet(viewsets.GenericViewSet):
    permission_classes = [IsVerified]

    def _membership(self, request):
        membership_id = request.data.get("membership") or request.query_params.get("membership")
        return Membership.objects.select_related("campaign").filter(
            id=membership_id, user=request.user, status=Membership.Status.ACTIVE
        ).first()

    @action(detail=False, methods=["get"])
    def today(self, request):
        day = timezone.localdate()
        times = prayer_times_for_user(request.user, day)
        memberships = [m for m in request.user.memberships.filter(
            status=Membership.Status.ACTIVE).select_related("campaign")
            if membership_accepts_records(m, day)]
        records = PrayerRecord.objects.filter(user=request.user, date=day)
        return Response({
            "date": day.isoformat(), "times": times,
            "prayers": [{"name": name, "time": times[name]} for name in PRAYER_NAMES],
            "records": PrayerRecordSerializer(records, many=True).data,
            "memberships": [{"id": m.id, "campaign": m.campaign.kind,
                             "progress": campaign_progress(m)} for m in memberships],
        })

    @action(detail=False, methods=["get"])
    def history(self, request):
        return Response(PrayerRecordSerializer(request.user.prayer_records.all()[:200], many=True).data)

    @action(detail=False, methods=["post"])
    @transaction.atomic
    def ready(self, request):
        membership = self._membership(request)
        prayer = request.data.get("prayer")
        if not membership:
            return Response({"detail": "Active, paid campaign membership required."}, status=400)
        if not membership_accepts_records(membership):
            return Response({"detail": "This campaign is not currently accepting prayer records."}, status=400)
        allowed, reason = user_can_mark_ready(request.user, prayer)
        if not allowed:
            return Response({"detail": reason}, status=400)
        record, created = PrayerRecord.objects.select_for_update().get_or_create(
            user=request.user, date=timezone.localdate(), prayer=prayer,
            defaults={"status": PrayerRecord.Status.READY},
        )
        if not created and record.status == PrayerRecord.Status.DONE:
            return Response({"detail": "This prayer is already completed."}, status=400)
        return Response(PrayerRecordSerializer(record).data, status=201 if created else 200)

    @action(detail=False, methods=["post"])
    @transaction.atomic
    def complete(self, request):
        membership = self._membership(request)
        prayer = request.data.get("prayer")
        if not membership:
            return Response({"detail": "Active, paid campaign membership required."}, status=400)
        if not membership_accepts_records(membership):
            return Response({"detail": "This campaign is not currently accepting prayer records."}, status=400)
        record = PrayerRecord.objects.select_for_update().filter(
            user=request.user, date=timezone.localdate(), prayer=prayer
        ).first()
        if not record:
            return Response({"detail": "Press READY first."}, status=400)
        if record.status == PrayerRecord.Status.DONE:
            return Response({"detail": "This prayer is already completed."}, status=400)
        if timezone.now() < record.ready_at + timedelta(minutes=20):
            return Response({"detail": "COMPLETED opens 20 minutes after READY."}, status=400)
        record.status = PrayerRecord.Status.DONE
        record.completed_at = timezone.now()
        record.full_clean()
        record.save(update_fields=["status", "completed_at"])
        Notification.objects.create(user=request.user, text=f"{prayer} completed: +10 points")
        return Response(PrayerRecordSerializer(record).data)


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer

    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user).select_related("campaign")


class DonationViewSet(viewsets.ModelViewSet):
    serializer_class = DonationSerializer
    http_method_names = ["get", "post", "head", "options"]

    def get_permissions(self):
        return [IsVerified()] if self.action == "create" else [IsAuthenticated()]

    def get_queryset(self):
        return Donation.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        # A donation remains pending until an admin verifies the real transaction.
        serializer.save(user=self.request.user, name=self.request.user.full_name,
                        status=Payment.Status.PENDING)


class ScheduleViewSet(viewsets.ModelViewSet):
    serializer_class = MosqueScheduleSerializer
    http_method_names = ["get", "post", "head", "options"]

    def get_permissions(self):
        return [IsVerified()] if self.action == "create" else [IsAuthenticated()]

    def get_queryset(self):
        return MosqueSchedule.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        # Every new/changed schedule must be approved again.
        MosqueSchedule.objects.filter(user=self.request.user, status="pending").delete()
        serializer.save(user=self.request.user, status=MosqueSchedule.Status.PENDING)

    @action(detail=False, methods=["get"], permission_classes=[IsAuthenticated])
    def times(self, request):
        day = timezone.localdate()
        if request.query_params.get("date"):
            try:
                day = timezone.datetime.fromisoformat(request.query_params["date"]).date()
            except ValueError:
                return Response({"detail": "Use YYYY-MM-DD."}, status=400)
        return Response(prayer_times_for_user(request.user, day))


class AdminViewSet(viewsets.GenericViewSet):
    permission_classes = [IsAdmin]
    queryset = User.objects.all()

    @action(detail=False, methods=["get"])
    def overview(self, request):
        return Response({"stats": public_stats(),
                         "pending_users": User.objects.filter(status="pending").count(),
                         "pending_payments": Payment.objects.filter(status="pending").count(),
                         "pending_donations": Donation.objects.filter(status="pending").count(),
                         "pending_schedules": MosqueSchedule.objects.filter(status="pending").count()})

    @action(detail=False, methods=["get"])
    def users(self, request):
        qs = User.objects.exclude(role="admin").order_by("-created_at")
        if request.query_params.get("status"):
            qs = qs.filter(status=request.query_params["status"])
        return Response(AdminUserSerializer(qs, many=True, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def verify(self, request, pk=None):
        user = self.get_object()
        if user.role == User.Role.ADMIN:
            return Response({"detail": "Cannot change another admin here."}, status=400)
        user.status = User.Status.VERIFIED
        user.save(update_fields=["status"])
        Notification.objects.create(user=user, text="Your ID was verified. Your account is active.")
        return Response(AdminUserSerializer(user, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        user = self.get_object()
        user.status = User.Status.REJECTED
        user.save(update_fields=["status"])
        Notification.objects.create(user=user, text="Your ID verification was rejected. Contact support.")
        return Response(AdminUserSerializer(user, context={"request": request}).data)

    @action(detail=True, methods=["get"], url_path="document")
    def document(self, request, pk=None):
        user = self.get_object()
        if not user.id_document:
            return Response({"detail": "No document."}, status=404)
        return FileResponse(user.id_document.open("rb"), as_attachment=True,
                            filename=Path(user.id_document.name).name)

    @action(detail=False, methods=["get"])
    def payments(self, request):
        qs = Payment.objects.select_related("user", "campaign").order_by("-created_at")
        if request.query_params.get("status"):
            qs = qs.filter(status=request.query_params["status"])
        data = [{"id": p.id, "user": p.user.full_name, "email": p.user.email,
                 "campaign": p.campaign.kind if p.campaign else None,
                 "gateway": p.gateway, "trx_id": p.trx_id, "amount": p.amount,
                 "status": p.status, "created_at": p.created_at} for p in qs]
        return Response(data)

    @action(detail=False, methods=["post"], url_path=r"payments/(?P<payment_id>[^/.]+)/verify")
    @transaction.atomic
    def verify_payment(self, request, payment_id=None):
        payment = Payment.objects.select_for_update().select_related("campaign").get(id=payment_id)
        if payment.status != Payment.Status.PENDING:
            return Response({"detail": "Only pending payments can be verified."}, status=400)
        if payment.campaign and payment.amount != payment.campaign.entry_fee:
            return Response({"detail": "Amount does not match the campaign fee."}, status=400)
        payment.status = Payment.Status.VERIFIED
        payment.verified_at = timezone.now()
        payment.verified_by = request.user
        payment.save(update_fields=["status", "verified_at", "verified_by"])
        if payment.campaign:
            membership = Membership.objects.select_for_update().get(payment=payment)
            membership.activate()
            Notification.objects.create(user=payment.user,
                                        text=f"Payment verified. Your {payment.campaign.kind}-day campaign is now active.")
        return Response({"status": "verified", "membership_active": bool(payment.campaign)})

    @action(detail=False, methods=["post"], url_path=r"payments/(?P<payment_id>[^/.]+)/reject")
    @transaction.atomic
    def reject_payment(self, request, payment_id=None):
        payment = Payment.objects.select_for_update().get(id=payment_id)
        if payment.status != Payment.Status.PENDING:
            return Response({"detail": "Only pending payments can be rejected."}, status=400)
        payment.status = Payment.Status.REJECTED
        payment.verified_by = request.user
        payment.note = str(request.data.get("note", ""))[:255]
        payment.save(update_fields=["status", "verified_by", "note"])
        Notification.objects.create(user=payment.user, text="Your payment was rejected. Contact support with your TrxID.")
        return Response({"status": "rejected"})

    @action(detail=False, methods=["get"])
    def donations(self, request):
        return Response(DonationSerializer(Donation.objects.order_by("-created_at"), many=True).data)

    @action(detail=False, methods=["post"], url_path=r"donations/(?P<donation_id>[^/.]+)/verify")
    def verify_donation(self, request, donation_id=None):
        donation = Donation.objects.get(id=donation_id)
        if donation.status != Payment.Status.PENDING:
            return Response({"detail": "Only pending donations can be verified."}, status=400)
        donation.status = Payment.Status.VERIFIED
        donation.save(update_fields=["status"])
        return Response({"status": "verified"})

    @action(detail=False, methods=["get"])
    def schedules(self, request):
        schedules = MosqueSchedule.objects.select_related("user").order_by("-created_at")
        return Response([{
            **MosqueScheduleSerializer(schedule).data,
            "user": schedule.user.full_name,
            "email": schedule.user.email,
        } for schedule in schedules])

    @action(detail=False, methods=["get"], url_path=r"schedules/(?P<schedule_id>[^/.]+)/document")
    def schedule_document(self, request, schedule_id=None):
        schedule = MosqueSchedule.objects.get(id=schedule_id)
        if not schedule.document:
            return Response({"detail": "No document."}, status=404)
        return FileResponse(schedule.document.open("rb"), as_attachment=True,
                            filename=Path(schedule.document.name).name)

    @action(detail=False, methods=["post"], url_path=r"schedules/(?P<schedule_id>[^/.]+)/approve")
    def approve_schedule(self, request, schedule_id=None):
        schedule = MosqueSchedule.objects.get(id=schedule_id)
        schedule.status = MosqueSchedule.Status.APPROVED
        schedule.approved_at = timezone.now()
        schedule.save(update_fields=["status", "approved_at"])
        Notification.objects.create(user=schedule.user, text=f"Mosque schedule approved: {schedule.mosque}")
        return Response({"status": "approved"})

    @action(detail=False, methods=["get"])
    def records(self, request):
        records = PrayerRecord.objects.select_related("user").order_by("-date", "-ready_at")[:500]
        return Response([{
            **PrayerRecordSerializer(record).data,
            "user": record.user.full_name,
            "email": record.user.email,
        } for record in records])

    @action(detail=False, methods=["get"])
    def prizes(self, request):
        """Separate 21/40-day rankings; eligibility never means auto-paid."""
        prize_tables = {
            21: {1: 10000, 2: 7000, 3: 5000},
            40: {1: 20000, 2: 15000, 3: 10000},
        }
        result = {}
        for kind in (21, 40):
            rows = []
            memberships = Membership.objects.filter(
                campaign__kind=kind, status=Membership.Status.ACTIVE
            ).select_related("user", "campaign")
            for membership in memberships:
                progress = campaign_progress(membership)
                rows.append({"user_id": membership.user_id, "user": membership.user.full_name,
                             "name": membership.user.full_name, "district": membership.user.district,
                             "email": membership.user.email,
                             "campaign": kind, "points": progress["points"],
                             "completed_prayers": progress["completed_prayers"],
                             "required_prayers": progress["required_prayers"],
                             "eligible": progress["eligible"]})
            rows.sort(key=lambda row: (-row["points"], -row["completed_prayers"], row["user"]))
            for rank, row in enumerate(rows, 1):
                row["rank"] = rank
                if row["eligible"]:
                    row["indicative_prize"] = prize_tables[kind].get(rank, 2000 if rank <= 10 else 0)
                else:
                    row["indicative_prize"] = 0
                row["distribution_status"] = "not-recorded"
            result[str(kind)] = rows
        return Response(result)

    @action(detail=False, methods=["get"], url_path=r"reports/(?P<kind>[^/.]+)")
    def reports(self, request, kind=None):
        if kind not in {"users", "payments", "records", "donations"}:
            return Response({"detail": "Unknown report."}, status=404)
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="{kind}.csv"'
        writer = csv.writer(response)
        if kind == "users":
            writer.writerow(["Name", "Email", "Mobile", "District", "Status", "Created"])
            for u in User.objects.exclude(role="admin"):
                writer.writerow([u.full_name, u.email, u.mobile, u.district, u.status, u.created_at.isoformat()])
        elif kind == "payments":
            writer.writerow(["Date", "User", "Campaign", "Gateway", "TrxID", "Amount", "Status"])
            for p in Payment.objects.select_related("user", "campaign"):
                writer.writerow([p.created_at.isoformat(), p.user.email, p.campaign.kind if p.campaign else "", p.gateway, p.trx_id, p.amount, p.status])
        elif kind == "records":
            writer.writerow(["Date", "User", "Prayer", "Status", "Points"])
            for r in PrayerRecord.objects.select_related("user"):
                writer.writerow([r.date, r.user.email, r.prayer, r.status, r.points])
        elif kind == "donations":
            writer.writerow(["Date", "Name", "Kind", "TrxID", "Amount", "Status"])
            for d in Donation.objects.all():
                writer.writerow([d.created_at.isoformat(), d.name, d.kind, d.trx_id, d.amount, d.status])
        return response