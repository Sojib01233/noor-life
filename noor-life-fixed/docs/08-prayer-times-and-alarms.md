# সমস্যা ৮: স্থির নামাজের সময় ও অসম্পূর্ণ Alarm

## আগের সমস্যা
ঢাকার সময় hard-coded ছিল; alarm ছিল ২০ সেকেন্ডের demo। পেজ বন্ধ থাকলে alarm
আসত না।

## সমাধান
### সময়
- তারিখ ও location অনুযায়ী AlAdhan API
- ডিফল্ট location ঢাকা; browser geolocation দিয়ে বদলানো যায়
- ১২ ঘণ্টা cache; error হলে API error দেখায়, ভুয়া সময় নয়
- User-এর **approved** mosque schedule থাকলে সেটিই অগ্রাধিকার পায়
- Pending schedule কখনো ব্যবহার হয় না
- Home, tracker এবং schedule page সব একই API থেকে সময় নেয়

### Alarm
- Browser timer আর source of truth নয়
- Web Push subscription: `POST /api/auth/push/subscribe/`
- Service worker: `frontend/sw.js` notification ও click handling করে
- Server cron: `python manage.py send_prayer_alarms` প্রতি মিনিটে
- Prayer time-এ প্রথম alarm; configurable (ডিফল্ট ২০) মিনিট পরে দ্বিতীয় alarm
- `PrayerNotificationLog` unique constraint নিশ্চিত করে একই alarm দুবার যায় না
- Prayer completed হলে দ্বিতীয় alarm বাদ যায়
- User নিজে alarm on/off ও interval বদলাতে পারে
- Push subscription 404/410 হলে নিষ্ক্রিয় হয়

## যাচাই
- `test_pending_schedule_is_not_used_and_approval_activates_it`
- `test_alarms_are_sent_once_and_second_is_20_minutes_later`
- `test_second_alarm_skipped_after_completion`

## Production সীমা
HTTPS, VAPID key, cron এবং notification permission বাধ্যতামূলক। iOS/iPadOS-এ
PWA install করতে হয়। AlAdhan method/school (`ALADHAN_METHOD`,
`ALADHAN_SCHOOL`) স্থানীয় mosque-এর সঙ্গে মিলিয়ে নিন।