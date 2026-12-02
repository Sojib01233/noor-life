"""Web Push delivery. Called by cron; browser timers are never the source of truth."""
import json
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from pywebpush import WebPushException, webpush

from .models import AlarmPreference, PrayerNotificationLog, PrayerRecord, PushSubscription, User
from .services import PRAYER_NAMES, prayer_times_for_user, scheduled_datetime


def send_push_to_user(user, title, body, tag):
    if not settings.VAPID_PRIVATE_KEY:
        return 0
    payload = json.dumps({"title": title, "body": body, "tag": tag, "url": "/"})
    sent = 0
    for sub in PushSubscription.objects.filter(user=user, active=True):
        subscription = {"endpoint": sub.endpoint, "keys": {"p256dh": sub.p256dh, "auth": sub.auth}}
        try:
            webpush(
                subscription_info=subscription,
                data=payload,
                vapid_private_key=settings.VAPID_PRIVATE_KEY,
                vapid_claims={"sub": settings.VAPID_SUBJECT},
                ttl=300,
            )
            sub.last_used_at = timezone.now()
            sub.save(update_fields=["last_used_at"])
            sent += 1
        except WebPushException as exc:
            status = getattr(getattr(exc, "response", None), "status_code", None)
            if status in (404, 410):
                sub.active = False
                sub.save(update_fields=["active"])
            else:
                print(f"Push failed for subscription {sub.id}: {exc}")
    return sent


def send_due_alarms(now=None, window_minutes=5):
    """Send each due prayer alarm once per user/day/prayer/kind.

    Run every minute via cron. READY is sent at the prayer time; the second
    alarm is sent 20 minutes later (configurable) if the first was delivered.
    """
    now = now or timezone.localtime()
    sent_total = 0
    if not settings.VAPID_PRIVATE_KEY:
        return 0
    users = User.objects.filter(status=User.Status.VERIFIED, is_active=True).select_related("alarm_preference")
    for user in users:
        pref = getattr(user, "alarm_preference", None)
        if pref and not pref.enabled:
            continue
        second_delay = pref.second_alarm_minutes if pref else 20
        times = prayer_times_for_user(user, now.date())
        for prayer in PRAYER_NAMES:
            start = scheduled_datetime(now.date(), times[prayer])
            for kind, target in (
                (PrayerNotificationLog.Kind.FIRST, start),
                (PrayerNotificationLog.Kind.SECOND, start + timedelta(minutes=second_delay)),
            ):
                if not (target <= now < target + timedelta(minutes=window_minutes)):
                    continue
                record = PrayerRecord.objects.filter(user=user, date=now.date(), prayer=prayer).first()
                if kind == PrayerNotificationLog.Kind.SECOND and record and record.status == PrayerRecord.Status.DONE:
                    continue
                with transaction.atomic():
                    log, created = PrayerNotificationLog.objects.select_for_update().get_or_create(
                        user=user, date=now.date(), prayer=prayer, kind=kind
                    )
                if not created:
                    continue
                if kind == PrayerNotificationLog.Kind.FIRST:
                    title, body, tag = f"{prayer} — READY", "It is prayer time. Open NOOR LIFE and press READY.", f"{now.date()}-{prayer}-first"
                else:
                    title, body, tag = f"{prayer} — COMPLETED", "20 minutes have passed. Confirm completion in NOOR LIFE.", f"{now.date()}-{prayer}-second"
                sent_total += send_push_to_user(user, title, body, tag)
    return sent_total