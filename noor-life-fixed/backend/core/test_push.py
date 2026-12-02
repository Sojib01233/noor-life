from datetime import datetime, timedelta
from unittest.mock import patch
from django.test import TestCase, override_settings
from django.utils import timezone
from core.models import AlarmPreference, PrayerNotificationLog, PrayerRecord, PushSubscription
from core.push import send_due_alarms
from core.tests import JPEG, doc
from django.contrib.auth import get_user_model

User = get_user_model()


@override_settings(VAPID_PRIVATE_KEY="test-key", VAPID_SUBJECT="mailto:test@example.com")
class PushAlarmTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="push@example.com", password="StrongPass123", full_name="Push User",
            mobile="01712345678", division="Dhaka", district="Dhaka", upazila="-", village="-",
            id_document=doc(), status="verified",
        )
        self.sub = PushSubscription.objects.create(user=self.user, endpoint="https://example.com/sub", p256dh="key", auth="auth")
        AlarmPreference.objects.create(user=self.user, enabled=True, second_alarm_minutes=20)

    def fake_times(self, day):
        return {"date": day.isoformat(), "source": "calculated", "Fajr": "05:00", "Dhuhr": "12:00", "Asr": "15:30", "Maghrib": "18:00", "Isha": "19:30", "Sunrise": "06:10"}

    def test_alarms_are_sent_once_and_second_is_20_minutes_later(self):
        now = timezone.make_aware(datetime(2026, 12, 2, 5, 0))
        with patch("core.push.prayer_times_for_user", side_effect=lambda user, day: self.fake_times(day)), \
             patch("core.push.send_push_to_user", return_value=1) as send:
            self.assertEqual(send_due_alarms(now=now), 1)
            self.assertEqual(send_due_alarms(now=now), 0)
            self.assertEqual(send_due_alarms(now=now + timedelta(minutes=20)), 1)
            self.assertEqual(send_due_alarms(now=now + timedelta(minutes=20)), 0)
            self.assertEqual(send.call_count, 2)
            self.assertIn("READY", send.call_args_list[0].args[1])
            self.assertIn("COMPLETED", send.call_args_list[1].args[1])
        self.assertEqual(PrayerNotificationLog.objects.count(), 2)

    def test_second_alarm_skipped_after_completion(self):
        now = timezone.make_aware(datetime(2026, 12, 2, 5, 0))
        PrayerRecord.objects.create(user=self.user, date=now.date(), prayer="Fajr", status="done", completed_at=now)
        with patch("core.push.prayer_times_for_user", side_effect=lambda user, day: self.fake_times(day)), \
             patch("core.push.send_push_to_user", return_value=1) as send:
            self.assertEqual(send_due_alarms(now=now + timedelta(minutes=20)), 0)
            send.assert_not_called()
