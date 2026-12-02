# সমস্যা ১০: Code conflict, ভাষা, leaderboard ও prize جدا

## আগের সমস্যা
- `renderHomeStats()` দুবার; দ্বিতীয়টি প্রথমটি override করত
- `<unused1118>`, `<unused5226>`-এর মতো ভুল text
- Dashboard/admin-এ ভাষা toggle অসম্পূর্ণ
- 21/40-day leaderboard ও prize হিসাব একসঙ্গে

## সমাধান
- একক `renderStats`/`renderHome`; duplicate function নেই
- কোনো `<unused...>` placeholder নেই
- নতুন `I18N` dictionary (`bn`/`en`) সব প্রধান page, dashboard, admin-এ প্রযোজ্য
- ভাষা `localStorage`-এ থাকে এবং route বদলালেও থাকে; `html lang` বদলায়
- `renderNav()`, সব form label, table header, status ও button অনুবাদিত
- `GET /api/campaigns/{id}/leaderboard/` campaign অনুযায়ী আলাদা
- Leaderboard points/user/date window campaign-নির্দিষ্ট; rank ও required prayers
  আলাদা
- `GET /api/admin/prizes/` 21 ও 40 দিনের জন্য আলাদা ranking
- 21 দিনের max 1,050 points; 40 দিনের max 2,000 points
- Prize table: 21: 10k/7k/5k/2k; 40: 20k/15k/10k/3k
- `indicative_prize` ও `distribution_status` আলাদা—eligible মানেই টাকা paid নয়
- Responsive table wrapper, mobile menu, reduced-motion ও keyboard/focus support

## যাচাই
- `test_leaderboard_is_filtered_by_campaign`
- E2E-তে English toggle → stats route-এ ভাষা টিকে থাকা যাচাই
- সব admin/user route এবং mobile layout-এর browser test