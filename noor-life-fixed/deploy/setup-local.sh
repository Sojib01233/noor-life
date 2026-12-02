#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
[ -f .env ] || cp .env.example .env
mkdir -p private_media
cd backend
python manage.py migrate
python manage.py check
cd ..
python deploy/generate_vapid.py --private-out "$(pwd)/deploy/vapid_private.pem"
echo
echo "Next:"
echo "  1) Edit .env (DEBUG=1 and SQLite are fine locally)"
echo "  2) cd backend && source ../.venv/bin/activate && python manage.py create_admin --email admin@example.com --password 'your-strong-password'"
echo "  3) cd backend && python manage.py runserver 0.0.0.0:8000"
echo "  4) cd frontend && python -m http.server 3000 --bind 0.0.0.0"
