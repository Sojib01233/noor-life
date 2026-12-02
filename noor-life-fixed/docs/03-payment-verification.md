# সমস্যা ৩: পেমেন্ট যাচাইয়ের আগেই ক্যাম্পেইন/ফান্ড যোগ

## আগের সমস্যা
Browser-এ যেকোনো TrxID ও amount দিলে campaign membership, participant count এবং
fund বেড়ে যেত।

## সমাধান
- Browser-এর amount আর ব্যবহার হয় না; server campaign entry fee থেকে amount বসায়
- TrxID normalize ও validate হয়; `Payment.trx_id` unique
- Join করলে শুধু `pending` payment ও `pending` membership তৈরি হয়
- `pending` অবস্থায় campaign access/tracker/leaderboard-এ সক্রিয় পয়েন্ট নেই
- Admin `verify` চাপলে:
  - payment `verified` হয়
  - `verified_at` ও `verified_by` সংরক্ষিত হয়
  - membership `active` ও `joined_at` পায়
  - user notification পায়
- Campaign fund-এ শুধু verified payment গোনা হয়
- Donationও verify না হলে তহবিলে যোগ হয় না
- Reject করার endpoint ও notification আছে
- Transaction atomic + row lock duplicate/double verification ঠেকায়

## গুরুত্বপূর্ণ endpoint
```text
POST /api/campaigns/{id}/join/
POST /api/admin/payments/{id}/verify/
POST /api/admin/payments/{id}/reject/
POST /api/donations/
POST /api/admin/donations/{id}/verify/
```

## যাচাই
`test_payment_pending_does_not_activate_or_change_stats`,
`test_duplicate_trx_rejected`,
`test_donation_requires_verification_before_counting` এবং E2E-তে
admin verify না করা পর্যন্ত ফান্ড অপরিবর্তিত থাকে।

## সীমা
bKash/Nagad API অনুকরণ করা হয়নি। Merchant API credential পেলে server-side
verification যোগ করা যাবে। Production-এ payment screenshot/TrxID-এর সঙ্গে
gateway statement মিলিয়ে verify করুন।