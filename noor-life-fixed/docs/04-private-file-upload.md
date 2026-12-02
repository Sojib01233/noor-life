# সমস্যা ৪: NID/ID Card ও Mosque Schedule আপলোড কাজ করছিল না

## আগের সমস্যা
`previewId()` শুধু filename দেখাত; file save/upload হত না। Admin-এর দেখারও
কোনো ব্যবস্থা ছিল না।

## সমাধান
- Registration-এ real `multipart/form-data` upload
- `FileField` + extension validator
- File signature/magic-byte check: আসল JPG/PNG/PDF না হলে reject
- সর্বোচ্চ আকার 5 MB
- File `private_media/`-এ যায়—public web root-এ নয়
- `config/urls.py` থেকে public `MEDIA_URL` serving সরানো হয়েছে
- `GET /api/admin/{user_id}/document/` শুধু admin-এর জন্য
- Mosque schedule-এর file-ও admin-only
  `GET /api/admin/schedules/{id}/document/` দিয়ে download হয়
- API response-এ document URL নেই, শুধু `has_document` boolean
- Nginx config-এ `private_media` serve করতে নিষেধ করা আছে

## যাচাই
- `test_registration_stores_real_document_and_hashes_password`
- `test_fake_image_is_rejected`
- `test_private_identity_document_only_for_admin`

## Production
`private_media` কখনো GitHub-এ commit করবেন না। HTTPS, encrypted disk/backup,
retention policy এবং প্রয়োজন ছাড়া ডাউনলোড না করার নিয়ম রাখুন।