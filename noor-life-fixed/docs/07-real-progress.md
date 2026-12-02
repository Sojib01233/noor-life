# সমস্যা ৭: campaign progresselapsed days থেকে 100% হয়ে যেত

## আগের সমস্যা
শুধু `joined` থেকে দিন পার হলেই progress 100% ও prize eligible দেখাত—নামাজ
পড়া হোক বা না হোক।

## সমাধান
`core/services.py::campaign_progress()` এখন হিসাব করে:
- `joined_at` থেকে campaign-এর 21/40-day window
- ওই window-এর মধ্যে actual `PrayerRecord`
- Completed prayers / required prayers:
  - 21 days: 21 × 5 = **105**
  - 40 days: 40 × 5 = **200**
- Points: READY = 5, DONE = 10; দৈনিক সর্বোচ্চ 50
- `eligible = completed >= required`; দিন পার হলে eligible হয় না
- Campaign window শেষ হলে নতুন record গ্রহণ করা হয় না
- `is_current`, `ended`, `start_date`, `end_date` API-তে দেখানো হয়
- 21 ও 40 দিনের leaderboard/prize হিসাব আলাদা
- একই daily prayer record দুই campaign-এর progress-এ গণনা হতে পারে (দ্বিগুণ
  ভিন্ন campaign-এ), কিন্তু user-এর মোট points-এ একবারই দেখায়
- Completed prayer-এর unique constraint: user + date + prayer একটিই

## যাচাই
`test_progress_uses_actual_completed_prayers_not_elapsed_days`: 30 দিন পার হলেও
0 completed prayer = 0%, ineligible। `test_prayer_record_rejected_outside_campaign_window`:
campaign শেষ হলে নতুন record 400 পায়।