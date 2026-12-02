# সমস্যা ৯: Prayer/Schedule business rule bypass

## আগের সমস্যা
- ভবিষ্যতের নামাজ আগেভাগে READY/COMPLETED করা যেত
- Pending mosque schedule-ও `getPrayerTime()`-এ ব্যবহৃত হত
- Admin approval-এর পর schedule badলালে আবার pending হত না

## সমাধান
- `user_can_mark_ready()` server-side prayer time যাচাই করে; সময় শুরুর আগে
  READY reject
- `READY` record তৈরি/পাওয়া বাধ্যতামূলক; arbitrary `COMPLETED` নয়
- `COMPLETED` শুধু `READY`-এর ২০ মিনিট পরে
- একই user/date/prayer-এ একটিই record (unique constraint)
- Record তৈরির সময় active paid membership ও campaign window যাচাই
- `membership_accepts_records()` campaign শুরুর আগে/শেষের পরে record আটকায়
- `prayer_times_for_user()` শুধু `status="approved"` schedule ব্যবহার করে
- `approved_at` ছাড়া পুরোনো/অননুমোদিত schedule ব্যবহৃত হয় না
- নতুন schedule সবসময় `pending`; approve হলে `approved_at` বসে
- Schedule data দিয়ে admin notification
- `full_clean()` completion time ready-এর আগে হওয়া আটকায়

## যাচাই
- `test_pending_schedule_is_not_used_and_approval_activates_it`
- `test_ready_and_completed_rules`
- `test_user_cannot_create_record_for_another_user`
- `test_prayer_record_rejected_outside_campaign_window`

## সীমা
20-minute completion window-টি2026-12-02-এর মূল নিয়ম অনুযায়ী রাখা হয়েছে।
ভবিষ্যতে server-side location/verification যোগ করা যায়, কিন্তু privacy ও
ব্যবহারকারীর অভিজ্ঞতা বিবেচনা করা দরকার।