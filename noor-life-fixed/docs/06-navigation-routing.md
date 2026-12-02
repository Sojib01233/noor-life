# সমস্যা ৬: Section navigation ও tab ভুল

## আগের সমস্যা
`showSection()` `section-campaigns`-এর মতো ভুল ID খুঁজত। `renderAll()` প্রতিবার
active tab জোর করে Home করে দিত। ফলে Campaigns/Stats/Prize tab ঠিকমতো কাজ
করত না।

## সমাধান
- পুরোনো section show/hide logic বাদ
- পরিষ্কার hash router: `#home`, `#campaigns`, `#stats`, `#prizes`, `#donate`,
  `#login`, `#register`, `#dashboard/tracker`, `#admin/payments` ইত্যাদি
- `currentRoute()` route ও subsection আলাদা করে
- `renderRoute()` active nav ও page দুটোই ঠিক করে
- Render queue করা হয়েছে—দ্রুত route বদলালে পুরোনো request নতুন page-কে
  overwrite করতে পারে না
- Mobile hamburger menu, `aria-expanded`, active navigation যোগ হয়েছে
- Browser back/forward ও direct URL সমর্থিত
- Login-এর পর admin/user-কে সঠিক dashboard-এ নেওয়া হয়

## যাচাই
E2E test 41টি check-এ সব public route, 11টি user dashboard route এবং 8টি admin
route direct URL দিয়ে খুলে। Mobile menu ও language persistence-ও যাচাই করা
হয়েছে।