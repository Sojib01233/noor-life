"""Business rules that must live on the server, not in browser JavaScript."""
from datetime import date, datetime, time, timedelta
from decimal import Decimal

import requests
from django.conf import settings
from django.core.cache import cache
from django.db.models import Count, Q, Sum
from django.utils import timezone

from .models import Donation, Membership, Payment, PrayerRecord, User

PRAYER_NAMES = ("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")


def membership_window(membership):
    """Return (start_date, end_date) for a paid membership, or (None, None)."""
    if not membership.joined_at:
        return None, None
    start = timezone.localtime(membership.joined_at).date()
    return start, start + timedelta(days=membership.campaign.kind - 1)


def membership_accepts_records(membership, day=None):
    """Only active memberships inside their 21/40-day window can record prayers."""
    day = day or timezone.localdate()
    start, end = membership_window(membership)
    return bool(
        membership.status == Membership.Status.ACTIVE and start and end and start <= day <= end
    )


def campaign_progress(membership):
    """Progress from actual completed prayers, never from elapsed calendar days."""
    total_required = membership.campaign.kind * len(PRAYER_NAMES)
    start, end = membership_window(membership)
    if start and end:
        records = PrayerRecord.objects.filter(user=membership.user, date__gte=start, date__lte=end)
        days = (timezone.localdate() - start).days + 1
        elapsed_days = max(0, min(days, membership.campaign.kind))
    else:
        records = PrayerRecord.objects.none()
        elapsed_days = 0
    completed = records.filter(status=PrayerRecord.Status.DONE).count()
    points = sum(r.points for r in records)
    return {
        "campaign": membership.campaign.kind,
        "status": membership.status,
        "joined_at": membership.joined_at,
        "elapsed_days": elapsed_days,
        "completed_prayers": completed,
        "required_prayers": total_required,
        "points": points,
        "max_points": membership.campaign.max_points,
        "percent": round(completed * 100 / total_required, 1),
        "eligible": completed >= total_required,
        "daily_max": 50,
        "start_date": start,
        "end_date": end,
        "is_current": membership_accepts_records(membership),
        "ended": bool(end and timezone.localdate() > end),
    }


def public_stats():
    verified_entries = Payment.objects.filter(status=Payment.Status.VERIFIED, campaign__isnull=False)
    verified_donations = Donation.objects.filter(status=Payment.Status.VERIFIED)
    return {
        "users": User.objects.filter(role=User.Role.USER, status=User.Status.VERIFIED).count(),
        "participants": Membership.objects.filter(status=Membership.Status.ACTIVE).values("user").distinct().count(),
        "fund_21": verified_entries.filter(campaign__kind=21).aggregate(v=Sum("amount"))["v"] or Decimal("0"),
        "fund_40": verified_entries.filter(campaign__kind=40).aggregate(v=Sum("amount"))["v"] or Decimal("0"),
        "donations": verified_donations.aggregate(v=Sum("amount"))["v"] or Decimal("0"),
        "sponsor_fund": verified_donations.filter(kind=Donation.Kind.SPONSOR).aggregate(v=Sum("amount"))["v"] or Decimal("0"),
        "successful": len({m.user_id for m in Membership.objects.filter(
            status=Membership.Status.ACTIVE).select_related("campaign")
            if campaign_progress(m)["eligible"]}),
        "points": sum(r.points for r in PrayerRecord.objects.all()),
        "source": "live-database",
    }


def _parse_aladhan_time(value):
    return datetime.strptime(value.split(" ")[0], "%H:%M").time()


def calculated_prayer_times(day, latitude, longitude):
    """Get times for the requested date and coordinates; cache per day/location.

    Uses AlAdhan by default. A mosque-approved schedule takes precedence in the
    API. The method/school are configurable and should be checked locally.
    """
    lat = round(float(latitude), 4)
    lon = round(float(longitude), 4)
    key = f"prayer:{day.isoformat()}:{lat}:{lon}:{settings.ALADHAN_METHOD}:{settings.ALADHAN_SCHOOL}"
    cached = cache.get(key)
    if cached:
        return cached
    response = requests.get(
        f"https://api.aladhan.com/v1/timings/{day.strftime('%d-%m-%Y')}",
        params={
            "latitude": lat, "longitude": lon,
            "method": settings.ALADHAN_METHOD,
            "school": settings.ALADHAN_SCHOOL,
            "timezonestring": settings.TIME_ZONE,
        },
        timeout=10,
    )
    response.raise_for_status()
    payload = response.json()
    if payload.get("code") != 200:
        raise ValueError("Prayer-time provider returned an error")
    timings = payload["data"]["timings"]
    result = {name: _parse_aladhan_time(timings[name]).strftime("%H:%M") for name in PRAYER_NAMES}
    result["Sunrise"] = _parse_aladhan_time(timings["Sunrise"]).strftime("%H:%M")
    result["date"] = day.isoformat()
    result["source"] = "calculated"
    cache.set(key, result, 60 * 60 * 12)
    return result


def prayer_times_for_user(user, day=None):
    day = day or timezone.localdate()
    schedule = user.schedules.filter(status="approved").order_by("-approved_at", "-created_at").first()
    if schedule:
        return {
            "date": day.isoformat(),
            "source": "approved-mosque-schedule",
            "mosque": schedule.mosque,
            **{name: getattr(schedule, name.lower()).strftime("%H:%M") for name in PRAYER_NAMES},
        }
    lat = user.latitude if user.latitude is not None else settings.DEFAULT_PRAYER_LATITUDE
    lon = user.longitude if user.longitude is not None else settings.DEFAULT_PRAYER_LONGITUDE
    return calculated_prayer_times(day, lat, lon)


def scheduled_datetime(day, hhmm):
    return timezone.make_aware(datetime.combine(day, datetime.strptime(hhmm, "%H:%M").time()))


def user_can_mark_ready(user, prayer, now=None):
    now = now or timezone.localtime()
    if prayer not in PRAYER_NAMES:
        return False, "Unknown prayer"
    times = prayer_times_for_user(user, now.date())
    start = scheduled_datetime(now.date(), times[prayer])
    # Allow a small clock tolerance; no future-day or arbitrary backdated entries.
    if now < start - timedelta(minutes=2):
        return False, f"{prayer} time has not started"
    return True, ""