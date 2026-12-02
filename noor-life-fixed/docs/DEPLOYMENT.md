# Production Deployment — NOOR LIFE

## ১. Architecture

```
Browser (static frontend, HTTPS)
        │  JSON/JWT + multipart uploads
        ▼
Nginx ──► Gunicorn (Django/DRF) ──► PostgreSQL
              │
              ├── private_media (outside public web root)
              └── cron send_prayer_alarms ──► Web Push service
```

Frontend-কে `index.html`, `app.js`, `styles.css`, `config.js`, `sw.js`,
`manifest.webmanifest` static host-এ দিন (Nginx/Netlify/Vercel/GitHub Pages)।
API-কে আলাদা `https://api.yourdomain.com`-এ দিন। GitHub Pages শুধু frontend
host করতে পারে—Django/PostgreSQL/cron সেখানে চলবে না।

## ২. Server packages

```bash
sudo apt update
sudo apt install python3-venv python3-pip postgresql nginx certbot python3-certbot-nginx
```

## ৩. Database

```bash
sudo -u postgres psql <<'SQL'
CREATE DATABASE noorlife;
CREATE USER noorlife WITH PASSWORD 'শক্ত-ডাটাবেস-পাসওয়ার্ড';
GRANT ALL PRIVILEGES ON DATABASE noorlife TO noorlife;
ALTER DATABASE noorlife OWNER TO noorlife;
SQL
```

## ৪. Application install

```bash
sudo mkdir -p /srv/noorlife /srv/noorlife/private_media /srv/noorlife/secrets
sudo chown -R $USER:www-data /srv/noorlife
git clone <your-repo> /srv/noorlife/app
cd /srv/noorlife/app
python3 -m venv /srv/noorlife/venv
source /srv/noorlife/venv/bin/activate
pip install -r backend/requirements.txt
cp .env.example .env
# .env-এ DEBUG=0, SECRET_KEY, hosts, DB, allowed origins ও VAPID দিন
python deploy/generate_vapid.py --private-out /srv/noorlife/secrets/vapid_private.pem
cd backend
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py create_admin --email admin@yourdomain.com --password 'খুব-শক্ত-পাসওয়ার্ড'
python manage.py check --deploy
```

`collectstatic`-এর জন্য settings-এ `STATIC_ROOT` যোগ করুন:
`STATIC_ROOT = BASE_DIR / "staticfiles"`।

## ৫. Gunicorn (systemd)

`/etc/systemd/system/noorlife.service`:

```ini
[Unit]
Description=NOOR LIFE Django API
After=network.target postgresql.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=/srv/noorlife/app/backend
EnvironmentFile=/srv/noorlife/app/.env
ExecStart=/srv/noorlife/venv/bin/gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 3 --timeout 60
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now noorlife
```

## ৬. Nginx

`/etc/nginx/sites-available/noorlife`:

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    client_max_body_size 6m;

    location /static/ {
        alias /srv/noorlife/app/backend/staticfiles/;
    }

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Do NOT add a location for private_media. Django admin-only endpoints serve files.
}

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    root /srv/noorlife/app/frontend;
    index index.html;
    location / { try_files $uri $uri/ /index.html; }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/noorlife /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d api.yourdomain.com -d yourdomain.com -d www.yourdomain.com
```

## ৭. Frontend config

`frontend/config.js`:
- `PRODUCTION_API` → `https://api.yourdomain.com/api`
- `VAPID_PUBLIC_KEY` → `generate_vapid.py` তৈরি public key

`backend/.env`:
- `CORS_ALLOWED_ORIGINS` ও `CSRF_TRUSTED_ORIGINS` → frontend origin
- `DJANGO_ALLOWED_HOSTS` → `api.yourdomain.com`
- `DJANGO_DEBUG=0`

## ৮. Cron alarms

```cron
* * * * * cd /srv/noorlife/app/backend && /srv/noorlife/venv/bin/python manage.py send_prayer_alarms >> /var/log/noorlife-alarms.log 2>&1
```

প্রতি মিনিটে চললে first ও second alarm due window (৫ মিনিট) কাজ করে।

## ৯. Backup

```bash
pg_dump -U noorlife noorlife | gzip > /backup/noorlife-$(date +%F).sql.gz
tar -czf /backup/noorlife-media-$(date +%F).tar.gz /srv/noorlife/private_media
```

Private key-এর নিরাপদ offline backup রাখুন—হারালে সবাইকে আবার push subscribe
করতে হবে।

## ১০. Go-live checklist

- [ ] `DEBUG=0`, শক্তিশালী `SECRET_KEY`
- [ ] HTTPS/HSTS
- [ ] PostgreSQL, daily backup restore test
- [ ] `private_media` public নয়
- [ ] Admin password নিজের; কোনো demo password নেই
- [ ] CORS শুধু নিজের domain
- [ ] VAPID private key permission 600
- [ ] cron প্রতি মিনিটে চলছে
- [ ] AlAdhan method/school স্থানীয় mosque-এর সঙ্গে মিলানো
- [ ] bKash/Nagad statement দিয়ে ম্যানুয়াল verification process
- [ ] Privacy policy, consent, NID retention/delete policy
- [ ] Terms-এ prize eligibility ও distribution নিয়ম
- [ ] `python manage.py check --deploy` ও test suite pass
- [ ] Monitoring/log alerting
- [ ] Security review by a qualified developer