# সমস্যা ৫: “Live” পরিসংখ্যান কৃত্রিম

## আগের সমস্যা
`tickLive()` random participant/user সংখ্যা বাড়িয়ে `localStorage`-এ save করত;
কাল্পনিক নাম ও donation ticker দেখাত।

## সমাধান
- Random ticker সম্পূর্ণ সরানো হয়েছে
- `GET /api/stats/` সরাসরি database aggregate করে
- Users = verified users
- Participants = distinct users with active membership
- Fund = verified campaign payments only
- Donations/sponsors = verified donations only
- Points = actual prayer records
- Successful = distinct users whose actual completed prayers meet campaign target
- Response-এ `source: "live-database"`
- Homepage ও stats page একই server data দেখায়
- কোনো API call stats পরিবর্তন করে না—GET idempotent

## যাচাই
`test_stats_do_not_have_random_ticker_side_effects` পরপর দুই GET-এ একই ফল
নিশ্চিত করে। `test_payment_pending_does_not_activate_or_change_stats` দেখায়
pending payment stats বদলায় না।

## Production
বড় হলে stats cache করা যায়, কিন্তু cache invalidation payment/verification
event-এর সঙ্গে করতে হবে। Random simulated data আর যোগ করবেন না।