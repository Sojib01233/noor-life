# NOOR LIFE - Prayer Challenge Platform (নুর লাইফ -fcast প্রজেক্ট)

## 🌟 প্রজেক্টের সারসংক্ষেপ
নুর লাইফ হলো বাংলাদেশের ৬৪ জেলার জন্য একটি দ্বিপক্ষীয় (বাংলা/ইংরেজি) প্রার্থনা-চ্যালেন্স প্ল্যাটফর্ম। এটি ২১/৪০ দিনের 회사 (Campaigns), লাইভ স্ট্যাটস, পেমেন্ট, স্পন্সর/ডনেশন এবং এডমিন প্যানেলের সাথে সম্পূর্ণ পেশাদার সফ্টওয়্যার।

## 🛠️ টেকনিক্যাল স্ট্যাক (Technical Stack)
- **Frontend:** Flutter (Android), React.js (Web/Admin)
- **Backend:** Django REST API
- **Database:** PostgreSQL
- **Notifications:** Firebase FCM
- **Cloud:** Cloud Storage & Hosting
- **Payment Gateway:** bKash/Nagad (Simulated)

## 📂 প্রজেক্ট স্ট্রাকচার (Project Structure)
- `/home/user/noor-life/index.html` — প্রধান প্রোটোটাইপ (Home, Campaigns, Sponsor/Donation, Dashboard)
- `/home/user/noor-life/PROJECT_BRIEF.md` — প্রজেক্ট মুক্তিযোদ্ধাদের
- `/home/user/noor-life/SUMMARY.md` — সারসংক্ষেপ ও টেকনিক্যাল স্ট্যাক
- `/home/user/noor-life/.gitignore` — গিটহব আপলোড করার জন্য ফাইল এড়ানো
- `/home/user/noor-life/README.md` — এই ফাইল

## 🔑 ডেমো तूतीয়্যাল (Demo Credentials)
- **ব্যবহারকারী (User):** `demo@noorlife.com / 123456`
- ** edtমিন (Admin):** `admin@noorlife.com / admin123`

## 🚀 প্রজেক্টটি কীভাবে শুরু করবেন (How to Run)
১. গিটহব থেকে কোড ডDOWNLOAD করুন।
২.垭ার স্যান্ডবক্স বা লোকাল મেশিনে টার্মিনলে নিচের ক্যান্ডটি চলো করুন:
   ```bash
   python3 -m http.server 8001 --bind 0.0.0.0 --directory /home/user/noor-life
   ```
৩. ব্রাউজারে `#http://8001-...` (Preview) খোলার পর লগইন করুন।

## 📋 প্রধান বৈশিষ্ট্য (Key Features)
- **হোম পেজ:** লোগো, আবাウト, ۲১/৪০ দিনের pedibus, লাইভ স্ট্যাটস।
- **রেজি갤럭시েশন:** নাম, জিমেল, মোবাইল, বিভাগ, জেলা,cyte/থানা, গ্রাম/এরিয়া, NID/স্কুল/কlldge ID আপলোড।
- **ইউজার ড্যাশবোর্ড:** প্রফাইল, pedibus, প্রাইヤー ট্র্যাকার, পয়েন্ট, প্রগ্রেস, পুরস্কার, পেমেন্ট/ডনেশন ইতিহাস, লিডারবোর্ড, নোটিফিকেশন।
- **প্রাইヤー ট্র্যাকার:** Intelligent Alarm (READY → COMPLETED)।
- **পয়েন্ট:** READY=৫, COMPLETED=৫, সর্বোচ্চ ৫০/দিন।
- **পেমেন্ট:** এন্ট্রি ফি, অতিরিক্ত অবদান, যাচাই, bKash/Nagad (সিমুলেটেড)।
- **স্পন্সর/ডনেশন:** স্পন্সর ফండ్, কাস্টম ডনেশন।
- **পুরস্কার:** ۲১/৪০ দিনের ফলাফল, উইনার তালিকা, পুরস্কার ফండ్।
- **লাইভ স্ট্যাটস:** অংশগ্রহণকারী, পুরস্কার, ডনেশন, ব্যবহারকারী, উইনার।
- ** edtমিন প্যানেল:** ব্যবহারকারী যাচাই, pedibus, প্রাইヤー রেকর্ড, oppon/মসজাইড স্কিডিউল, পয়েন্ট, পেমেন্ট, স্পন্সর, ডনেশন, পুরস্কার, CSV/Excel отчет, নোটিফিকেশন।

## 📊 ডেটাবেস টেবিল (Database Tables)
`Users`, `User_Verification`, `Campaigns`, `Campaign_Participants`, `Mosque_Schedules`, `Prayer_Times`, `Prayer_Records`, `Points`, `Payments`, `Donations`, `Sponsors`, `Prize_Funds`, `Rewards`, `Notifications`, `Admin_Users`

## 📜 লাইসেন্স (License)
MIT License - এই প্রজেক্টটি ব্যবহার, পরিবর্তন এবং ভাগ করার অনুমতি দেওয়া হয়েছে।

---
**নুর লাইফ - প্রজেক্টের লক্ষ্য হলো বাংলাদেশের ৬৪ জেলার মানুষের জন্য একটি পেশাদার এবং শরিয়াহ-Compatibleコスメটিক প্রজেক্ট তৈরি করা।**
EOF
