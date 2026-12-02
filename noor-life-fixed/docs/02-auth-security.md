# সমস্যা ২: Login ও Admin নিরাপত্তা

## আগের সমস্যা
Plain-text password, public `admin123`, `demoAdmin()` দিলেই admin panel।

## সমাধান
- `User` model-এ `AbstractUser` + email login
- Password Django-র PBKDF2 hasher দিয়ে hash হয়—কখনো plain text নয়
- JWT access token ৩০ মিনিট, refresh token ৭ দিন; refresh rotation চালু
- `IsAdmin` permission সব admin API-তে বাধ্যতামূলক
- `IsVerified` permission payment/tracking/schedule-এ বাধ্যতামূলক
- `create_admin` management command; কোনো built-in password নেই
- Login throttle production-এ 5/minute, registration ও API-তে rate limit
- Password validation: minimum 8, common/numeric password block
- Identity document আর public `/media/` URL-এ নেই
- Security headers (`DEBUG=0`): HTTPS redirect, HSTS, secure cookies, nosniff,
  clickjacking protection

## Commands
```bash
python manage.py create_admin --email admin@yourdomain.com --password 'শক্ত-পাসওয়ার্ড'
```

## যাচাই
- `test_admin_login_has_real_role_not_demo_switch`
- `test_private_identity_document_only_for_admin`: সাধারণ user admin document
  endpoint-এ 403 পায়
- `test_registration_stores_real_document_and_hashes_password`

## সীমা
JWT `localStorage`-এ থাকায় XSS হলে token চুরির ঝুঁকি থাকে। তাই user content
escape করা হয়েছে। আরও শক্ত করতে production-এ HttpOnly Secure Cookie-based
refresh flow এবং strict CSP ব্যবহার করা যায়।