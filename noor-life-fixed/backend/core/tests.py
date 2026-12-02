import io
import json
from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Campaign, Donation, Membership, MosqueSchedule, Payment, PrayerRecord
from .services import campaign_progress

User = get_user_model()
JPEG = b"\xff\xd8\xff\xe0" + b"0" * 100


def doc(name="id.jpg"):
    return SimpleUploadedFile(name, JPEG, content_type="image/jpeg")


class NoorLifeTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.campaign21 = Campaign.objects.get(kind=21)
        self.campaign40 = Campaign.objects.get(kind=40)
        self.user = User.objects.create_user(
            email="user@example.com", password="StrongPass123",
            full_name="Test User", mobile="01712345678", division="Dhaka",
            district="Dhaka", upazila="Mirpur", village="Kazipara",
            id_document=doc(), status=User.Status.VERIFIED,
        )
        self.admin = User.objects.create_user(
            email="admin@example.com", password="AdminPass123",
            full_name="Admin", mobile="01700000000", division="Dhaka",
            district="Dhaka", upazila="-", village="-",
            id_document=doc(), role=User.Role.ADMIN, status=User.Status.VERIFIED,
        )

    def auth(self, user):
        c = APIClient()
        c.force_authenticate(user)
        return c

    def test_registration_stores_real_document_and_hashes_password(self):
        res = self.client.post("/api/auth/register/", {
            "email": "new@example.com", "password": "StrongPass123", "full_name": "New User",
            "mobile": "01812345678", "division": "Dhaka", "district": "Dhaka",
            "upazila": "Uttara", "village": "Sector 1", "id_document": doc("new-id.jpg"),
        }, format="multipart")
        self.assertEqual(res.status_code, 201, res.content)
        u = User.objects.get(email="new@example.com")
        self.assertNotEqual(u.password, "StrongPass123")
        self.assertTrue(u.check_password("StrongPass123"))
        self.assertEqual(u.status, "pending")
        self.assertTrue(u.id_document.name.startswith("identity/"))
        # Public media URL must not be exposed.
        self.assertNotIn("id_document", res.json())

    def test_fake_image_is_rejected(self):
        res = self.client.post("/api/auth/register/", {
            "email": "fake@example.com", "password": "StrongPass123", "full_name": "Fake",
            "mobile": "01812345678", "division": "Dhaka", "district": "Dhaka",
            "upazila": "Uttara", "village": "Sector 1",
            "id_document": SimpleUploadedFile("x.jpg", b"not an image", content_type="image/jpeg"),
        }, format="multipart")
        self.assertEqual(res.status_code, 400)

    def test_admin_login_has_real_role_not_demo_switch(self):
        res = self.client.post("/api/auth/login/", {"email": "admin@example.com", "password": "AdminPass123"})
        self.assertEqual(res.status_code, 200, res.content)
        self.assertIn("access", res.json())
        self.assertTrue(res.json()["user"]["is_admin"])
        bad = self.client.post("/api/auth/login/", {"email": "admin@example.com", "password": "wrong"})
        self.assertEqual(bad.status_code, 400)

    def test_private_identity_document_only_for_admin(self):
        self.assertEqual(self.auth(self.user).get(f"/api/admin/{self.user.id}/document/").status_code, 403)
        self.assertEqual(self.auth(self.admin).get(f"/api/admin/{self.user.id}/document/").status_code, 200)

    def test_join_requires_verified_user(self):
        self.user.status = User.Status.PENDING
        self.user.save()
        res = self.auth(self.user).post(f"/api/campaigns/{self.campaign21.id}/join/", {"gateway": "bKash", "trx_id": "TRX123456"})
        self.assertEqual(res.status_code, 403)

    def test_payment_pending_does_not_activate_or_change_stats(self):
        c = self.auth(self.user)
        before = self.client.get("/api/stats/").json()
        res = c.post(f"/api/campaigns/{self.campaign21.id}/join/", {"gateway": "bKash", "trx_id": "TRX123456", "amount": 1})
        self.assertEqual(res.status_code, 201, res.content)
        payment = Payment.objects.get(trx_id="TRX123456")
        self.assertEqual(payment.amount, Decimal("100.00"))
        self.assertEqual(payment.status, "pending")
        self.assertEqual(Membership.objects.get(user=self.user, campaign=self.campaign21).status, "pending")
        after = self.client.get("/api/stats/").json()
        self.assertEqual(after["participants"], before["participants"])
        self.assertEqual(after["fund_21"], before["fund_21"])
        self.assertEqual(after["source"], "live-database")
        # Admin verification is required.
        res2 = self.auth(self.admin).post(f"/api/admin/payments/{payment.id}/verify/")
        self.assertEqual(res2.status_code, 200, res2.content)
        payment.refresh_from_db()
        membership = Membership.objects.get(user=self.user, campaign=self.campaign21)
        self.assertEqual(payment.status, "verified")
        self.assertEqual(membership.status, "active")
        self.assertIsNotNone(membership.joined_at)
        self.assertEqual(Decimal(str(self.client.get("/api/stats/").json()["fund_21"])), Decimal("100.00"))

    def test_duplicate_trx_rejected(self):
        Payment.objects.create(user=self.user, campaign=self.campaign21, gateway="bKash", trx_id="TRX123456", amount=100)
        res = self.auth(self.user).post(f"/api/campaigns/{self.campaign21.id}/join/", {"gateway": "bKash", "trx_id": "TRX123456"})
        self.assertEqual(res.status_code, 400)

    def test_pending_schedule_is_not_used_and_approval_activates_it(self):
        schedule = MosqueSchedule.objects.create(
            user=self.user, mosque="Pending Mosque", fajr="05:00", dhuhr="12:00", asr="15:30",
            maghrib="18:00", isha="19:30", status="pending",
        )
        calc = {"Fajr": "05:12", "Dhuhr": "12:08", "Asr": "15:32", "Maghrib": "17:48", "Isha": "19:02", "Sunrise": "06:20", "date": "2026-12-02", "source": "calculated"}
        with patch("core.services.calculated_prayer_times", return_value=calc):
            times = self.auth(self.user).get("/api/schedules/times/").json()
            self.assertEqual(times["source"], "calculated")
            self.assertEqual(times["Fajr"], "05:12")
            self.auth(self.admin).post(f"/api/admin/schedules/{schedule.id}/approve/")
            times2 = self.auth(self.user).get("/api/schedules/times/").json()
            self.assertEqual(times2["source"], "approved-mosque-schedule")
            self.assertEqual(times2["Fajr"], "05:00")

    def test_progress_uses_actual_completed_prayers_not_elapsed_days(self):
        joined = timezone.now() - timedelta(days=30)
        payment = Payment.objects.create(user=self.user, campaign=self.campaign21, gateway="bKash", trx_id="TRX-OLD", amount=100, status="verified")
        m = Membership.objects.create(user=self.user, campaign=self.campaign21, payment=payment, status="active", joined_at=joined)
        progress = campaign_progress(m)
        self.assertEqual(progress["percent"], 0)
        self.assertFalse(progress["eligible"])
        for i in range(5):
            PrayerRecord.objects.create(user=self.user, date=joined.date() + timedelta(days=i), prayer="Fajr", status="done")
        progress = campaign_progress(m)
        self.assertEqual(progress["completed_prayers"], 5)
        self.assertEqual(progress["required_prayers"], 105)
        self.assertEqual(progress["percent"], round(5 * 100 / 105, 1))
        self.assertEqual(progress["points"], 50)
        # 30 days elapsed must NOT make 21-day campaign complete.
        self.assertFalse(progress["eligible"])

    def test_ready_and_completed_rules(self):
        payment = Payment.objects.create(user=self.user, campaign=self.campaign21, gateway="bKash", trx_id="TRX-P", amount=100, status="verified")
        m = Membership.objects.create(user=self.user, campaign=self.campaign21, payment=payment, status="active", joined_at=timezone.now())
        c = self.auth(self.user)
        now = timezone.localtime()
        with patch("core.views.user_can_mark_ready", return_value=(False, "Fajr time has not started")):
            res = c.post("/api/prayers/ready/", {"membership": m.id, "prayer": "Fajr"})
            self.assertEqual(res.status_code, 400)
        with patch("core.views.user_can_mark_ready", return_value=(True, "")):
            res = c.post("/api/prayers/ready/", {"membership": m.id, "prayer": "Fajr"})
            self.assertEqual(res.status_code, 201, res.content)
        res = c.post("/api/prayers/complete/", {"membership": m.id, "prayer": "Fajr"})
        self.assertEqual(res.status_code, 400)
        self.assertIn("20 minutes", res.json()["detail"])
        record = PrayerRecord.objects.get(user=self.user, prayer="Fajr")
        PrayerRecord.objects.filter(id=record.id).update(ready_at=timezone.now() - timedelta(minutes=21))
        res = c.post("/api/prayers/complete/", {"membership": m.id, "prayer": "Fajr"})
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.json()["points"], 10)

    def test_user_cannot_create_record_for_another_user(self):
        other = User.objects.create_user(
            email="other@example.com", password="StrongPass123", full_name="Other", mobile="01711111111",
            division="Dhaka", district="Dhaka", upazila="-", village="-", id_document=doc(), status="verified",
        )
        payment = Payment.objects.create(user=other, campaign=self.campaign21, gateway="bKash", trx_id="TRX-O", amount=100, status="verified")
        m = Membership.objects.create(user=other, campaign=self.campaign21, payment=payment, status="active", joined_at=timezone.now())
        with patch("core.views.user_can_mark_ready", return_value=(True, "")):
            res = self.auth(self.user).post("/api/prayers/ready/", {"membership": m.id, "prayer": "Fajr"})
        self.assertEqual(res.status_code, 400)

    def test_leaderboard_is_filtered_by_campaign(self):
        p21 = Payment.objects.create(user=self.user, campaign=self.campaign21, gateway="bKash", trx_id="TRX-L21", amount=100, status="verified")
        m21 = Membership.objects.create(user=self.user, campaign=self.campaign21, payment=p21, status="active", joined_at=timezone.now())
        other = User.objects.create_user(
            email="other2@example.com", password="StrongPass123", full_name="Other User", mobile="01711111111",
            division="Dhaka", district="Dhaka", upazila="-", village="-", id_document=doc(), status="verified",
        )
        p40 = Payment.objects.create(user=other, campaign=self.campaign40, gateway="bKash", trx_id="TRX-L40", amount=100, status="verified")
        m40 = Membership.objects.create(user=other, campaign=self.campaign40, payment=p40, status="active", joined_at=timezone.now())
        today = timezone.localdate()
        PrayerRecord.objects.create(user=self.user, date=today, prayer="Fajr", status="done")
        PrayerRecord.objects.create(user=self.user, date=today, prayer="Dhuhr", status="done")
        PrayerRecord.objects.create(user=other, date=today, prayer="Fajr", status="done")
        c = self.auth(self.user)
        r21 = c.get(f"/api/campaigns/{self.campaign21.id}/leaderboard/")
        r40 = c.get(f"/api/campaigns/{self.campaign40.id}/leaderboard/")
        self.assertEqual(r21.status_code, 200, r21.content)
        self.assertEqual(r40.status_code, 200, r40.content)
        self.assertEqual(r21.json()["campaign"], 21)
        self.assertEqual(r21.json()["max_points"], 1050)
        self.assertEqual(r21.json()["results"][0]["user_id"], self.user.id)
        self.assertEqual(r21.json()["results"][0]["points"], 20)
        self.assertEqual(r21.json()["results"][0]["required_prayers"], 105)
        self.assertEqual(r40.json()["campaign"], 40)
        self.assertEqual(r40.json()["results"][0]["user_id"], other.id)
        self.assertEqual(r40.json()["results"][0]["required_prayers"], 200)

    def test_stats_do_not_have_random_ticker_side_effects(self):
        a = self.client.get("/api/stats/").json()
        b = self.client.get("/api/stats/").json()
        self.assertEqual(a, b)

    def test_donation_requires_verification_before_counting(self):
        c = self.auth(self.user)
        res = c.post("/api/donations/", {"kind": "Donation", "amount": "500", "trx_id": "DON123"})
        self.assertEqual(res.status_code, 201, res.content)
        d = Donation.objects.get(trx_id="DON123")
        self.assertEqual(d.status, "pending")
        self.assertEqual(Decimal(str(self.client.get("/api/stats/").json()["donations"])), Decimal("0.00"))
        self.auth(self.admin).post(f"/api/admin/donations/{d.id}/verify/")
        self.assertEqual(Decimal(str(self.client.get("/api/stats/").json()["donations"])), Decimal("500.00"))

    def test_prayer_record_rejected_outside_campaign_window(self):
        old_join = timezone.now() - timedelta(days=45)
        payment = Payment.objects.create(user=self.user, campaign=self.campaign21, gateway="bKash", trx_id="TRX-EXP", amount=100, status="verified")
        membership = Membership.objects.create(user=self.user, campaign=self.campaign21, payment=payment, status="active", joined_at=old_join)
        progress = campaign_progress(membership)
        self.assertTrue(progress["ended"])
        self.assertFalse(progress["is_current"])
        self.assertFalse(progress["eligible"])
        with patch("core.views.user_can_mark_ready", return_value=(True, "")):
            res = self.auth(self.user).post("/api/prayers/ready/", {"membership": membership.id, "prayer": "Fajr"})
        self.assertEqual(res.status_code, 400)
        self.assertIn("not currently accepting", res.json()["detail"])

    def test_expired_membership_not_offered_in_today_tracker(self):
        old_join = timezone.now() - timedelta(days=45)
        payment = Payment.objects.create(user=self.user, campaign=self.campaign21, gateway="bKash", trx_id="TRX-EXP2", amount=100, status="verified")
        Membership.objects.create(user=self.user, campaign=self.campaign21, payment=payment, status="active", joined_at=old_join)
        with patch("core.views.prayer_times_for_user", return_value={"Fajr": "05:00", "Dhuhr": "12:00", "Asr": "15:30", "Maghrib": "18:00", "Isha": "19:30", "source": "calculated"}):
            res = self.auth(self.user).get("/api/prayers/today/")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(res.json()["memberships"], [])

    def test_admin_reports_csv(self):
        for kind in ("users", "payments", "records", "donations"):
            res = self.auth(self.admin).get(f"/api/admin/reports/{kind}/")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res["Content-Type"], "text/csv")
