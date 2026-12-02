# দ্রুত শুরু (বাংলা)

## যা লাগবে
- Python 3.12/3.13
- Node.js (শুধু browser test-এর জন্য)
- Production-এ PostgreSQL ও Nginx

## Local-এ চালু করা

```bash
cd noor-life-fixed
bash deploy/setup-local.sh
```

এরপর `.env` ফাইলটি খুলে দেখুন। Local-এ `DJANGO_DEBUG=1` ও SQLite যথেষ্ট;
production-এ অবশ্যই `DJANGO_DEBUG=0` ও PostgreSQL ব্যবহার করুন।

### Admin তৈরি

```bash
cd backend
source ../.venv/bin/activate
python manage.py create_admin --email apnar-email@example.com --password 'onek-strong-password'
```

### Server চালু

```bash
# Terminal 1
cd backend
python manage.py runserver 0.0.0.0:8000

# Terminal 2
cd frontend
python -m http.server 3000 --bind 0.0.0.0
```

তারপর খুলুন: http://localhost:3000

## নিজের API address বসানো

`frontend/config.js`-এ `PRODUCTION_API` বদলান, অথবা browser console-এ:

```js
localStorage.setItem('noorlife_api_base', 'https://api.apnar-domain.com/api');
```

## Alarm চালু করতে

1. `python deploy/generate_vapid.py --private-out /path/private.pem`
2. `.env`-এ `VAPID_PRIVATE_KEY_FILE` দিন।
3. Frontend-এ user login করে **Alarm Settings → Enable push notifications** চাপুন।
4. Server cron-এ প্রতি মিনিটে:

```cron
* * * * * cd /path/backend && /path/venv/bin/python manage.py send_prayer_alarms
```

## Test

```bash
cd backend
python manage.py test

cd ../frontend
npm install --no-save playwright
node e2e_test.js
```

Browser test-এর আগে frontend ও backend দুটোই চালু থাকতে হবে।

## সমাধানগুলো কোথায়

| সমস্যা | ডকুমেন্ট |
|---|---|
| ১. Backend/Database | `docs/01-backend-database.md` |
| ২. Login/Admin নিরাপত্তা | `docs/02-auth-security.md` |
| ৩. Payment verification | `docs/03-payment-verification.md` |
| ৪. NID/File upload | `docs/04-private-file-upload.md` |
| ৫. ভুয়া Live stats | `docs/05-real-live-statistics.md` |
| ৬. Navigation | `docs/06-navigation-routing.md` |
| ৭. Progress logic | `docs/07-real-progress.md` |
| ৮. Prayer time/Alarm | `docs/08-prayer-times-and-alarms.md` |
| ৯. Schedule/Prayer validation | `docs/09-prayer-and-schedule-validation.md` |
| ১০. Code/ভাষা/Leaderboard | `docs/10-code-conflicts-i18n-leaderboards.md` |

Production বিস্তারিত: `docs/DEPLOYMENT.md`।
