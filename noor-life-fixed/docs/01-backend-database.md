# সমস্যা ১: আসল ডেটাবেস ও Backend নেই

## আগের সমস্যা
সব ডেটা `localStorage`-এ ছিল। Browser data মুছলে সব হারিয়ে যেত; এক ডিভাইসের
তথ্য অন্য ডিভাইসে যেত না।

## সমাধান
- Django REST API তৈরি: `backend/config`, `backend/core`
- PostgreSQL সমর্থিত; local-এ SQLite fallback
- Models: `User`, `Campaign`, `Membership`, `Payment`, `Donation`, `PrayerRecord`,
  `MosqueSchedule`, `Notification`, `PushSubscription`, alarm logs
- সব API call এখন `frontend/app.js`-এর `api()` ফাংশন দিয়ে backend-এ যায়
- পুরোনো `localStorage` database এবং `saveAll()` মুছে ফেলা হয়েছে
- `localStorage` এখন শুধু login token, ভাষা এবং ঐচ্ছিক API address রাখে

## গুরুত্বপূর্ণ endpoint

| কাজ | Endpoint |
|---|---|
| Register/Login | `POST /api/auth/register/`, `POST /api/auth/login/` |
| Profile | `GET/PATCH /api/auth/me/` |
| Campaigns | `GET /api/campaigns/`, `POST /api/campaigns/{id}/join/` |
| Prayer tracker | `GET /api/prayers/today/`, `POST /api/prayers/ready/`, `POST /api/prayers/complete/` |
| Live stats | `GET /api/stats/` |
| Mosque schedule | `GET/POST /api/schedules/` |
| Admin | `GET /api/admin/overview/`, `.../verify/`, `.../approve/` |

## যাচাই
`test_registration_stores_real_document_and_hashes_password`,
`test_payment_pending_does_not_activate_or_change_stats` এবং browser E2E tests
ডেটা server-side তৈরি/পড়া যাচাই করে।

## Production
`POSTGRES_DB` environment variable দিলে PostgreSQL ব্যবহার হবে। Migration:
`python manage.py migrate`।