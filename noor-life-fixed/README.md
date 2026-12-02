# NOOR LIFE — ১০টি সমস্যার সংশোধিত সংস্করণ

এটি আগের একটি মাত্র `index.html` ডেমোর জায়গায় একটি **কার্যকর full-stack সংস্করণ**।

- **Frontend:** responsive, bilingual (বাংলা/English), hash-router SPA, Web Push service worker
- **Backend:** Django 5.1 + Django REST Framework + JWT
- **Database:** PostgreSQL (production), SQLite (শুধু local demo)
- **Files:** private identity/mosque document upload; admin-only download
- **Payments:** server-fixed fee, unique TrxID, admin verification; **কোনো ভুয়া bKash/Nagad API নেই**
- **Prayer times:** তারিখ/লোকেশন অনুযায়ী AlAdhan; approved mosque schedule অগ্রাধিকার পায়
- **Alarms:** server cron + Web Push, প্রতি alarm একবারই পাঠানো হয়
- **Tests:** backend 19 tests + browser E2E 41 checks

## দ্রুত চালানো (local)

### ১. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example .env           # মানগুলো নিজের মতো বদলান
python manage.py migrate
python manage.py create_admin --email admin@yourdomain.com --password 'খুব-শক্ত-পাসওয়ার্ড'
python manage.py runserver 0.0.0.0:8000
```

### ২. Frontend (নতুন terminal)

```bash
cd frontend
python -m http.server 3000 --bind 0.0.0.0
```

ব্রাউজারে `http://localhost:3000` খুলুন। `frontend/config.js` ডিফল্টভাবে
`http://127.0.0.1:8000/api` ব্যবহার করে। অন্য API ঠিকানা হলে:

```js
localStorage.setItem('noorlife_api_base', 'https://api.yourdomain.com/api');
```

### ৩. নামাজের alarm (production-এ বাধ্যতামূলক)

`config.js`-এ VAPID public key এবং backend-এ private key দিন। প্রতি মিনিটে cron:

```cron
* * * * * cd /path/to/backend && /path/to/.venv/bin/python manage.py send_prayer_alarms >> /var/log/noorlife-alarms.log 2>&1
```

বিস্তারিত: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

## ডেমো অ্যাকাউন্ট

কোনো hard-coded demo/admin password **নেই**। Local development-এর সময়
`create_admin` দিয়ে নিজের admin তৈরি করুন। Browser E2E test নিজে একটি
random test user তৈরি করে।

## যা যাচাই করা হয়েছে

| পরীক্ষা | ফলাফল |
|---|---|
| `python manage.py test` | 18/18 pass |
| Browser route/responsive/E2E | 41/41 pass |
| Django system check | 0 issues |
| Frontend JS syntax | pass |
| Fake `localStorage` DB | নেই |
| Hard-coded `admin123`/`demoAdmin()` | নেই |
| Random live ticker | নেই |
| Public identity document URL | নেই |

পরীক্ষার ফল: `test-results/results.json` এবং screenshots।

## গুরুত্বপূর্ণ সীমা

- bKash/Nagad **merchant API** এখানে অনুকরণ করা হয়নি। অ্যাডমিন বাস্তব
  লেনদেন দেখে ম্যানুয়ালি verify করবেন। API credentials পেলে পরে যোগ করা যাবে।
- AlAdhan হিসাব স্থানীয় mosque committee-র সঙ্গে মিলিয়ে নিন; যে কোনো
  mosque schedule আপলোড করলে তা approve না হওয়া পর্যন্ত প্রযোজ্য হবে না।
- Web Push-এর জন্য HTTPS, VAPID এবং cron লাগে। iOS/iPadOS-এ PWA Home Screen-এ
  যোগ করা প্রয়োজন।
- جایزه বিতরণের `indicative_prize` কেবল সম্ভাব্য পুরস্কার; বাস্তব distribution
  record/পেমেন্ট আলাদাভাবে রাখতে হবে।
- Production-এ experienced developer দিয়ে security review, backup, monitoring
  এবং legal/privacy compliance করান।