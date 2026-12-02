/* NOOR LIFE frontend — all business state comes from the Django API.
 * No localStorage database, no hard-coded admin/user credentials, no fake live ticker.
 */
"use strict";

const API = (window.NOOR_CONFIG?.API_BASE || "http://127.0.0.1:8000/api").replace(/\/$/, "");
const VAPID_PUBLIC_KEY = window.NOOR_CONFIG?.VAPID_PUBLIC_KEY || "";
const KEYS = { access: "noorlife_access", refresh: "noorlife_refresh", user: "noorlife_user", lang: "noorlife_lang" };
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const PRAYER_BN = { Fajr: "ফজর", Dhuhr: "যোহর", Asr: "আসর", Maghrib: "মাগরিব", Isha: "এশা" };
const PRAYER_ICON = { Fajr: "🌅", Dhuhr: "☀️", Asr: "🌤️", Maghrib: "🌇", Isha: "🌙" };
const PRAYER_EN = { Fajr: "Fajr", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" };
const PRIZES = { 21: [10000, 7000, 5000], 40: [20000, 15000, 10000] };
const I18N = {
  bn: {
    home: "হোম", campaigns: "ক্যাম্পেইন", stats: "পরিসংখ্যান", prizes: "পুরস্কার", donate: "ডোনেশন",
    login: "লগইন", register: "রেজিস্ট্রেশন", logout: "লগআউট", dashboard: "ড্যাশবোর্ড", admin: "অ্যাডমিন",
    heroTitle: "পাঁচ ওয়াক্ত নামাজ, আলোকিত জীবনের পথে", heroText: "২১ ও ৪০ দিনের চ্যালেঞ্জে যোগ দিন, নামাজের সময়সূচি অনুযায়ী READY ও COMPLETED নিশ্চিত করুন এবং প্রকৃত পয়েন্ট অর্জন করুন।",
    join: "এখনই জয়েন করুন", viewCampaigns: "ক্যাম্পেইন দেখুন", todayTimes: "আজকের নামাজের সময়", useDhaka: "ঢাকা",
    useLocation: "আমার লোকেশন", locationSaved: "লোকেশন অনুযায়ী সময় দেখানো হচ্ছে", statsTitle: "লাইভ পরিসংখ্যান",
    statsText: "এই সংখ্যাগুলো সরাসরি ডেটাবেসের যাচাইকৃত তথ্য থেকে আসে—কোনো কৃত্রিম ticker নেই।",
    users: "মোট ব্যবহারকারী", participants: "অংশগ্রহণকারী", fund21: "২১ দিনের ফান্ড", fund40: "৪০ দিনের ফান্ড",
    donations: "মোট ডোনেশন", sponsors: "স্পন্সর ফান্ড", successful: "সফল অংশগ্রহণকারী", points: "মোট পয়েন্ট",
    days: "দিন", entryFee: "এন্ট্রি ফি", maxPoints: "সর্বোচ্চ পয়েন্ট", joinNow: "জয়েন করুন",
    active: "সক্রিয়", pending: "যাচাইয়ের অপেক্ষায়", notJoined: "যোগ দেওয়া হয়নি", myCampaigns: "আমার ক্যাম্পেইন",
    leaderboard: "লিডারবোর্ড", rank: "অবস্থান", name: "নাম", district: "জেলা", completed: "সম্পন্ন", eligible: "যোগ্য",
    prizeTitle: "পুরস্কার বিতরণ", prizeText: "দুই ক্যাম্পেইনের হিসাব ও লিডারবোর্ড সম্পূর্ণ আলাদা। পুরস্কার eligibility এবং actual distribution এক বিষয় নয়।",
    donateTitle: "ডোনেশন / স্পন্সর", donateText: "আপনার TrxID জমা দিন। অ্যাডমিন যাচাই করার পরেই তা তহবিলে যোগ হবে।",
    amount: "পরিমাণ (৳)", trxId: "লেনদেন নম্বর (TrxID)", gateway: "পেমেন্ট মাধ্যম", submit: "জমা দিন",
    fullName: "সম্পূর্ণ নাম", email: "ইমেইল", password: "পাসওয়ার্ড", mobile: "মোবাইল নম্বর", division: "বিভাগ",
    upazila: "উপজেলা/থানা", village: "গ্রাম/এলাকা", idDocument: "NID বা School/College ID",
    idHelp: "JPG, PNG বা PDF; সর্বোচ্চ ৫ MB। ফাইলটি私有—শুধু অ্যাডমিন দেখতে পারবেন।",
    confirmPassword: "পাসওয়ার্ড আবার দিন", haveAccount: "আগেই অ্যাকাউন্ট আছে?", noAccount: "অ্যাকাউন্ট নেই?",
    loginTitle: "আপনার অ্যাকাউন্টে লগইন করুন", registerTitle: "নতুন অ্যাকাউন্ট তৈরি করুন",
    pendingVerification: "আপনার অ্যাকাউন্ট যাচাইয়ের অপেক্ষায়। অ্যাডমিন অনুমোদনের পর পেমেন্ট ও নামাজ ট্র্যাকার ব্যবহার করা যাবে।",
    overview: "সারসংক্ষেপ", profile: "আমার প্রোফাইল", tracker: "নামাজ ট্র্যাকার", progress: "অগ্রগতি",
    rewards: "পুরস্কার", payments: "পেমেন্ট ইতিহাস", donationHistory: "ডোনেশন ইতিহাস", setup: "নামাজের সময়",
    notifications: "নোটিফিকেশন", alarmSettings: "অ্যালার্ম সেটিংস", today: "আজ", total: "মোট",
    ready: "READY (+5)", complete: "COMPLETED (+10)", done: "সম্পন্ন", waiting: "অপেক্ষমাণ",
    enableNotifications: "পুশ নোটিফিকেশন চালু করুন", disableNotifications: "পুশ নোটিফিকেশন বন্ধ করুন",
    testNotification: "টেস্ট নোটিফিকেশন", save: "সংরক্ষণ করুন", secondAlarm: "দ্বিতীয় অ্যালার্ম (মিনিট)",
    mosqueName: "মসজিদের নাম", scheduleFile: "সময়সূচির ফাইল", submitSchedule: "অনুমোদনের জন্য জমা দিন",
    scheduleNote: "নতুন বা পরিবর্তিত সময়সূচি অ্যাডমিন অনুমোদনের আগে কার্যকর হবে না।",
    status: "অবস্থা", action: "অ্যাকশন", date: "তারিখ", type: "ধরন", verify: "যাচাই করুন", reject: "বাতিল করুন",
    approve: "অনুমোদন", document: "ডকুমেন্ট", usersAdmin: "ব্যবহারকারী", paymentAdmin: "পেমেন্ট", donationAdmin: "ডোনেশন",
    scheduleAdmin: "মসজিদ সময়সূচি", records: "নামাজের রেকর্ড", reports: "রিপোর্ট", prizesAdmin: "পুরস্কার",
    downloadCsv: "CSV ডাউনলোড", noData: "এখনো কোনো তথ্য নেই", loading: "লোড হচ্ছে…", error: "সমস্যা হয়েছে",
    backHome: "হোমে ফিরুন", close: "বন্ধ করুন", required: "প্রয়োজনীয়", campaignProgress: "ক্যাম্পেইন অগ্রগতি",
    completedPrayers: "সম্পন্ন নামাজ", requiredPrayers: "প্রয়োজনীয় নামাজ", elapsedDays: "অতিবাহিত দিন",
    notEligible: "এখনো পুরস্কারের যোগ্য নন", eligibleText: "আপনি সব নামাজ সম্পন্ন করেছেন—অ্যাডমিন যাচাইয়ের পর পুরস্কার।",
    noCampaign: "আপনি এখনো কোনো সক্রিয় ক্যাম্পেইনে নেই", joinFirst: "আগে ক্যাম্পেইনে জয়েন করুন",
    secureNote: "এই সংস্করণে পাসওয়ার্ড সার্ভারে হ্যাশ হয় এবং ডেটাবেস ব্যবহার হয়।",
    alarmHelp: "ব্রাউজার বন্ধ থাকলেও server-sent Web Push alarm পেতে subscription ও cron দুটোই চালু থাকতে হবে। iPhone-এ PWA ইনস্টল করা লাগে।",
    source: "উৎস", calculated: "হিসাবকৃত সময়", mosqueSchedule: "অনুমোদিত মসজিদ সময়সূচি", liveDb: "লাইভ ডেটাবেস",
  },
  en: {
    home: "Home", campaigns: "Campaigns", stats: "Statistics", prizes: "Prizes", donate: "Donate",
    login: "Login", register: "Register", logout: "Logout", dashboard: "Dashboard", admin: "Admin",
    heroTitle: "Five Daily Prayers, a Path to an Enlightened Life", heroText: "Join the 21 or 40-day challenge, confirm READY and COMPLETED against real prayer times, and earn genuine points.",
    join: "Join now", viewCampaigns: "View campaigns", todayTimes: "Today's prayer times", useDhaka: "Dhaka",
    useLocation: "Use my location", locationSaved: "Showing times for your location", statsTitle: "Live statistics",
    statsText: "These numbers come directly from verified database records—never a simulated ticker.",
    users: "Total users", participants: "Participants", fund21: "21-day fund", fund40: "40-day fund",
    donations: "Total donations", sponsors: "Sponsor fund", successful: "Successful participants", points: "Total points",
    days: "days", entryFee: "Entry fee", maxPoints: "Maximum points", joinNow: "Join now",
    active: "Active", pending: "Pending verification", notJoined: "Not joined", myCampaigns: "My campaigns",
    leaderboard: "Leaderboard", rank: "Rank", name: "Name", district: "District", completed: "Completed", eligible: "Eligible",
    prizeTitle: "Prize distribution", prizeText: "The two campaigns have separate accounts and leaderboards. Eligibility and actual distribution are different.",
    donateTitle: "Donate / Sponsor", donateText: "Submit your TrxID. It is added to the fund only after admin verification.",
    amount: "Amount (BDT)", trxId: "Transaction ID (TrxID)", gateway: "Payment method", submit: "Submit",
    fullName: "Full name", email: "Email", password: "Password", mobile: "Mobile number", division: "Division",
    upazila: "Upazila/Thana", village: "Village/Area", idDocument: "NID or School/College ID",
    idHelp: "JPG, PNG or PDF; max 5 MB. The file is private—only admins can view it.",
    confirmPassword: "Confirm password", haveAccount: "Already have an account?", noAccount: "No account?",
    loginTitle: "Log in to your account", registerTitle: "Create a new account",
    pendingVerification: "Your account is pending verification. Payment and prayer tracking open after admin approval.",
    overview: "Overview", profile: "My Profile", tracker: "Prayer Tracker", progress: "Progress",
    rewards: "Rewards", payments: "Payment History", donationHistory: "Donation History", setup: "Prayer Times",
    notifications: "Notifications", alarmSettings: "Alarm Settings", today: "Today", total: "Total",
    ready: "READY (+5)", complete: "COMPLETED (+10)", done: "Completed", waiting: "Waiting",
    enableNotifications: "Enable push notifications", disableNotifications: "Disable push notifications",
    testNotification: "Test notification", save: "Save", secondAlarm: "Second alarm (minutes)",
    mosqueName: "Mosque name", scheduleFile: "Schedule file", submitSchedule: "Submit for approval",
    scheduleNote: "A new or changed schedule is not used until an admin approves it.",
    status: "Status", action: "Action", date: "Date", type: "Type", verify: "Verify", reject: "Reject",
    approve: "Approve", document: "Document", usersAdmin: "Users", paymentAdmin: "Payments", donationAdmin: "Donations",
    scheduleAdmin: "Mosque Schedules", records: "Prayer Records", reports: "Reports", prizesAdmin: "Prizes",
    downloadCsv: "Download CSV", noData: "No data yet", loading: "Loading…", error: "Something went wrong",
    backHome: "Back home", close: "Close", required: "Required", campaignProgress: "Campaign progress",
    completedPrayers: "Completed prayers", requiredPrayers: "Required prayers", elapsedDays: "Elapsed days",
    notEligible: "Not yet eligible for a prize", eligibleText: "You completed all required prayers—prizes follow admin review.",
    noCampaign: "You are not in an active campaign yet", joinFirst: "Join a campaign first",
    secureNote: "In this version passwords are hashed on the server and data is stored in a database.",
    alarmHelp: "For alarms with the browser closed, both a push subscription and the server cron must be active. iPhone requires an installed PWA.",
    source: "Source", calculated: "Calculated times", mosqueSchedule: "Approved mosque schedule", liveDb: "Live database",
  },
};
let lang = localStorage.getItem(KEYS.lang) || "bn";
let currentUser = JSON.parse(localStorage.getItem(KEYS.user) || "null");
let refreshing = null;
let lastFocused = null;
let geoTimes = null;

const app = document.getElementById("app");
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");

function t(key) { return I18N[lang]?.[key] || I18N.bn[key] || key; }
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
function money(value) { return "৳" + Number(value || 0).toLocaleString("en-IN"); }
function fmtDate(value) { return value ? new Date(value).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB") : "—"; }
function fmtTime(hhmm) {
  if (!hhmm) return "—";
  const [h, m] = String(hhmm).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return esc(hhmm);
  const d = new Date(); d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-US", { hour: "numeric", minute: "2-digit" });
}
function prayerName(name) { return lang === "bn" ? PRAYER_BN[name] : PRAYER_EN[name]; }
function statusBadge(status) {
  const labels = { active: t("active"), verified: t("verified") || "Verified", approved: t("approve"), pending: t("pending"), rejected: t("reject"), done: t("done"), ready: t("ready") };
  return `<span class="badge ${esc(status)}">${esc(labels[status] || status)}</span>`;
}
function empty(message) { return `<div class="empty">${esc(message)}</div>`; }
function loading() { return `<div class="card center"><span class="spinner" aria-hidden="true"></span> ${esc(t("loading"))}</div>`; }
function pageError(message) { return `<div class="card"><h2>${esc(t("error"))}</h2><p>${esc(message)}</p><button class="btn" onclick="location.hash='#home'">${esc(t("backHome"))}</button></div>`; }
function showNotice(message, type = "info") {
  const el = document.getElementById("notice");
  el.className = `notice ${type}`;
  el.textContent = message;
  el.setAttribute("role", type === "error" ? "alert" : "status");
}
function clearNotice() { const el = document.getElementById("notice"); el.className = "notice"; el.textContent = ""; }
function toast(message) {
  const el = document.createElement("div");
  el.className = "toast"; el.setAttribute("role", "status"); el.textContent = message;
  document.body.appendChild(el); setTimeout(() => el.remove(), 4000);
}
function setLang(next) {
  lang = next; localStorage.setItem(KEYS.lang, next);
  document.documentElement.lang = next;
  document.querySelectorAll(".lang").forEach((b) => b.classList.toggle("active", b.dataset.lang === next));
  renderNav(); renderRoute();
}
function setUser(user) { currentUser = user; if (user) localStorage.setItem(KEYS.user, JSON.stringify(user)); else localStorage.removeItem(KEYS.user); renderNav(); }
function logout() { [KEYS.access, KEYS.refresh, KEYS.user].forEach((k) => localStorage.removeItem(k)); currentUser = null; renderNav(); location.hash = "#home"; }
function saveTokens(tokens) { localStorage.setItem(KEYS.access, tokens.access); if (tokens.refresh) localStorage.setItem(KEYS.refresh, tokens.refresh); }

function renderNav() {
  document.querySelectorAll(".nav-links a").forEach((a) => {
    a.textContent = t(a.dataset.route);
    a.classList.toggle("active", (location.hash.slice(1) || "home") === a.dataset.route);
  });
  const auth = document.getElementById("authButtons");
  auth.innerHTML = currentUser
    ? `<a class="btn small outline hide-mobile" href="#${currentUser.is_admin ? "admin" : "dashboard"}">${esc(currentUser.is_admin ? t("admin") : t("dashboard"))}</a><button class="btn small" onclick="logout()">${esc(t("logout"))}</button>`
    : `<a class="btn small outline" href="#login">${esc(t("login"))}</a><a class="btn small" href="#register">${esc(t("register"))}</a>`;
}

function normalizeApiPath(path) {
  const [rawPath, query] = path.split("?");
  const p = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  return `${p.endsWith("/") ? p : p + "/"}${query ? `?${query}` : ""}`;
}

async function refreshAccessToken() {
  const refresh = localStorage.getItem(KEYS.refresh);
  if (!refresh) throw new Error("Session expired");
  if (!refreshing) {
    refreshing = fetch(`${API}/auth/refresh/`, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh }),
    }).then(async (r) => {
      if (!r.ok) throw new Error("Session expired");
      const data = await r.json(); saveTokens(data); return data.access;
    }).finally(() => { refreshing = null; });
  }
  return refreshing;
}

async function api(path, { method = "GET", body, auth = true, form = false, retry = true } = {}) {
  const url = `${API}${normalizeApiPath(path)}`;
  const headers = { Accept: "application/json" };
  if (auth && localStorage.getItem(KEYS.access)) headers.Authorization = `Bearer ${localStorage.getItem(KEYS.access)}`;
  const options = { method, headers };
  if (body !== undefined) {
    if (form || body instanceof FormData) options.body = body;
    else { headers["Content-Type"] = "application/json"; options.body = JSON.stringify(body); }
  }
  let response = await fetch(url, options);
  if (response.status === 401 && auth && retry && localStorage.getItem(KEYS.refresh)) {
    try { await refreshAccessToken(); return api(path, { method, body, auth, form, retry: false }); }
    catch (_) { logout(); throw new Error(lang === "bn" ? "সেশন শেষ হয়েছে। আবার লগইন করুন।" : "Your session expired. Please log in again."); }
  }
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const data = await response.json();
      if (typeof data === "string") message = data;
      else if (data.detail) message = data.detail;
      else message = Object.entries(data).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(" ") : value}`).join(" | ");
    } catch (_) { /* non-JSON error */ }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

async function downloadFile(path, filename) {
  let response = await fetch(`${API}${normalizeApiPath(path)}`, { headers: { Authorization: `Bearer ${localStorage.getItem(KEYS.access)}` } });
  if (response.status === 401) { await refreshAccessToken(); response = await fetch(`${API}${normalizeApiPath(path)}`, { headers: { Authorization: `Bearer ${localStorage.getItem(KEYS.access)}` } }); }
  if (!response.ok) throw new Error(`Download failed (${response.status})`);
  const url = URL.createObjectURL(await response.blob());
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openModal(title, html) {
  lastFocused = document.activeElement;
  modalTitle.textContent = title; modalBody.innerHTML = html; modal.hidden = false;
  document.getElementById("modalClose").focus();
}
function closeModal() { modal.hidden = true; modalBody.innerHTML = ""; if (lastFocused?.focus) lastFocused.focus(); }

function campaignCard(campaign, membership) {
  const joined = membership?.status === "active";
  const pending = membership?.status === "pending";
  return `<article class="card campaign ${campaign.kind === 21 ? "c21" : "c40"}">
    <h3>${campaign.kind} ${esc(t("days"))}</h3>
    <p>${esc(t("entryFee"))}: <b>${money(campaign.entry_fee)}</b> · ${esc(t("maxPoints"))}: <b>${Number(campaign.max_points).toLocaleString()}</b></p>
    <ul><li>${esc(t("completedPrayers"))}: ${campaign.kind * 5}</li><li>${lang === "bn" ? "দৈনিক সর্বোচ্চ" : "Daily maximum"}: 50</li><li>${joined ? esc(t("active")) : pending ? esc(t("pending")) : esc(t("notJoined"))}</li></ul>
    ${joined ? `<a class="btn gold" href="#dashboard/tracker">${esc(t("tracker"))}</a>`
      : pending ? `<button class="btn gold" disabled>${esc(t("pending"))}</button>`
      : `<button class="btn gold" onclick="openJoin(${campaign.id}, ${campaign.kind}, ${campaign.entry_fee})">${esc(t("joinNow"))} →</button>`}
  </article>`;
}

async function renderHome() {
  const [statsResult, timesResult, campaignsResult] = await Promise.allSettled([
    api("/stats/", { auth: false }), api("/prayer-times/", { auth: false }), api("/campaigns/", { auth: false }),
  ]);
  const stats = statsResult.status === "fulfilled" ? statsResult.value : null;
  const times = geoTimes || (timesResult.status === "fulfilled" ? timesResult.value : null);
  const campaigns = campaignsResult.status === "fulfilled" ? campaignsResult.value : [];
  const statCards = stats ? [
    [t("users"), stats.users], [t("participants"), stats.participants], [t("fund21"), money(stats.fund_21)],
    [t("fund40"), money(stats.fund_40)], [t("donations"), money(stats.donations)],
    [t("sponsors"), money(stats.sponsor_fund)], [t("successful"), stats.successful], [t("points"), stats.points],
  ].map(([label, value]) => `<div class="card stat"><div class="num">${esc(value)}</div><div class="label">${esc(label)}</div></div>`).join("") : `<div class="card">${esc(t("error"))}</div>`;
  app.innerHTML = `
    <section class="hero"><div class="hero-grid"><div>
      <span class="eyebrow"><span class="live-dot"></span> ${esc(t("liveDb"))}</span>
      <h1>NOOR LIFE<br><span>${esc(t("heroTitle"))}</span></h1>
      <p>${esc(t("heroText"))}</p>
      <div class="btn-row"><a class="btn gold" href="#register">${esc(t("join"))}</a><a class="btn outline" style="color:#fff;border-color:#fff;background:transparent" href="#campaigns">${esc(t("viewCampaigns"))}</a></div>
    </div>
    <aside class="prayer-card" aria-label="${esc(t("todayTimes"))}">
      <h3>🕌 ${esc(t("todayTimes"))}</h3>
      ${times ? PRAYERS.map((p) => `<div class="prayer-line"><span>${PRAYER_ICON[p]} ${esc(prayerName(p))}</span><b>${fmtTime(times[p])}</b></div>`).join("") : `<p>${esc(t("loading"))}</p>`}
      <p class="source-note">${esc(t("source"))}: ${esc(times?.source === "approved-mosque-schedule" ? t("mosqueSchedule") : t("calculated"))}</p>
      <div class="btn-row"><button class="btn small gold" onclick="useMyLocation()">📍 ${esc(t("useLocation"))}</button><button class="btn small outline" style="color:#fff;border-color:#fff;background:transparent" onclick="useDhakaTimes()">${esc(t("useDhaka"))}</button></div>
    </aside></div></section>
    <section class="section"><div class="section-head"><div class="kicker">${esc(t("liveDb"))}</div><h2>${esc(t("statsTitle"))}</h2><p>${esc(t("statsText"))}</p></div><div class="grid stats">${statCards}</div></section>
    <section class="section"><div class="section-head"><h2>${esc(t("campaigns"))}</h2></div><div class="grid two">${campaigns.map((c) => campaignCard(c, null)).join("")}</div></section>`;
}

async function useMyLocation() {
  if (!navigator.geolocation) return toast("Geolocation is not supported");
  navigator.geolocation.getCurrentPosition(async (pos) => {
    try {
      const { latitude, longitude } = pos.coords;
      geoTimes = await api(`/prayer-times/?latitude=${latitude}&longitude=${longitude}`, { auth: false });
      if (currentUser) {
        try { const user = await api("/auth/me/", { method: "PATCH", body: { latitude, longitude } }); setUser({ ...currentUser, ...user }); } catch (_) { /* display still works */ }
      }
      toast(t("locationSaved")); renderHome();
    } catch (error) { toast(error.message); }
  }, () => toast(lang === "bn" ? "লোকেশন অনুমতি পাওয়া যায়নি" : "Location permission denied"));
}
function useDhakaTimes() { geoTimes = null; renderHome(); }

async function renderCampaigns() {
  const [campaigns, mine] = await Promise.all([
    api("/campaigns/", { auth: false }),
    currentUser ? api("/campaigns/my/").catch(() => []) : Promise.resolve([]),
  ]);
  const memberships = new Map(mine.map((m) => [m.campaign.id, m]));
  app.innerHTML = `<section class="section"><div class="section-head"><div class="kicker">NOOR LIFE</div><h2>${esc(t("campaigns"))}</h2><p>${esc(t("heroText"))}</p></div>
    <div class="grid two">${campaigns.map((c) => campaignCard(c, memberships.get(c.id))).join("")}</div>
    ${currentUser && mine.length ? `<div class="section"><h2 class="center">${esc(t("myCampaigns"))}</h2><div class="grid two">${mine.map(membershipCard).join("")}</div></div>` : ""}
  </section>`;
}

function membershipCard(m) {
  const p = m.progress;
  return `<article class="card"><h3>${m.campaign.kind} ${esc(t("days"))} ${statusBadge(m.status)}</h3>
    <p>${esc(t("campaignProgress"))}: <b>${p.percent}%</b></p>
    <div class="progress" role="progressbar" aria-valuenow="${p.percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.min(100, p.percent)}%"></span></div>
    <p>${esc(t("completedPrayers"))}: <b>${p.completed_prayers}/${p.required_prayers}</b><br>${esc(t("points"))}: <b>${p.points}/${p.max_points}</b><br>${esc(t("elapsedDays"))}: <b>${p.elapsed_days}/${m.campaign.kind}</b></p>
    <p>${p.eligible ? `🎉 ${esc(t("eligibleText"))}` : esc(t("notEligible"))}</p>
    ${m.status === "active" ? `<a class="btn small" href="#dashboard/tracker">${esc(t("tracker"))}</a>` : `<span class="muted">${esc(t("pendingVerification"))}</span>`}
  </article>`;
}

async function openJoin(id, kind, fee) {
  if (!currentUser) { location.hash = "#register"; return; }
  let fresh;
  try { fresh = await api("/auth/me/"); setUser(fresh); }
  catch (error) { toast(error.message); return; }
  if (!fresh.is_verified && fresh.status !== "verified") { showNotice(t("pendingVerification"), "info"); return; }
  openModal(`${kind} ${t("days")} — ${money(fee)}`, `
    <p>${esc(t("donateText"))}</p>
    <form onsubmit="submitJoin(event, ${id})">
      <div class="field"><label for="joinGateway">${esc(t("gateway"))}</label><select id="joinGateway" required><option>bKash</option><option>Nagad</option></select></div>
      <div class="field"><label for="joinTrx">${esc(t("trxId"))}</label><input id="joinTrx" required minlength="6" maxlength="40" autocomplete="off" placeholder="9HX7K2M4N1"></div>
      <p class="help">${lang === "bn" ? "ফি সার্ভার নির্ধারণ করে। ভুল বা পুনঃব্যবহৃত TrxID গ্রহণ করা হবে না।" : "The server fixes the fee. Invalid or reused TrxIDs are rejected."}</p>
      <button class="btn gold" type="submit">${esc(t("submit"))}</button>
    </form>`);
}
async function submitJoin(event, id) {
  event.preventDefault();
  const button = event.target.querySelector("button[type=submit]"); button.disabled = true;
  try {
    const data = await api(`/campaigns/${id}/join/`, { method: "POST", body: { gateway: document.getElementById("joinGateway").value, trx_id: document.getElementById("joinTrx").value.trim() } });
    closeModal(); toast(data.message); location.hash = "#dashboard/campaigns";
  } catch (error) { toast(error.message); button.disabled = false; }
}

async function renderStats() {
  const s = await api("/stats/", { auth: false });
  const cards = [[t("users"), s.users], [t("participants"), s.participants], [t("fund21"), money(s.fund_21)], [t("fund40"), money(s.fund_40)], [t("donations"), money(s.donations)], [t("sponsors"), money(s.sponsor_fund)], [t("successful"), s.successful], [t("points"), s.points]];
  app.innerHTML = `<section class="section"><div class="section-head"><div class="kicker">${esc(t("liveDb"))}</div><h2>${esc(t("statsTitle"))}</h2><p>${esc(t("statsText"))}</p></div><div class="grid stats">${cards.map(([l,v]) => `<div class="card stat"><div class="num">${esc(v)}</div><div class="label">${esc(l)}</div></div>`).join("")}</div></section>`;
}

function prizeTable(kind) {
  return `<div class="card"><h3>${kind === 21 ? "🎯" : "🏆"} ${kind} ${esc(t("days"))}</h3><div class="table-wrap"><table><thead><tr><th>${esc(t("rank"))}</th><th>${esc(t("amount"))}</th></tr></thead><tbody>
    <tr><td>🥇 1st</td><td>${money(PRIZES[kind][0])}</td></tr><tr><td>🥈 2nd</td><td>${money(PRIZES[kind][1])}</td></tr><tr><td>🥉 3rd</td><td>${money(PRIZES[kind][2])}</td></tr><tr><td>4th–10th</td><td>${money(2000)} × 7</td></tr>
  </tbody></table></div></div>`;
}
async function renderPrizes() {
  const campaigns = await api("/campaigns/", { auth: false });
  const boards = await Promise.all(campaigns.map((c) => api(`/campaigns/${c.id}/leaderboard/`, { auth: false }).catch(() => ({ campaign: c.kind, results: [] }))));
  app.innerHTML = `<section class="section"><div class="section-head"><div class="kicker">${esc(t("prizeTitle"))}</div><h2>${esc(t("prizeTitle"))}</h2><p>${esc(t("prizeText"))}</p></div>
    <div class="grid two">${[21, 40].map(prizeTable).join("")}</div>
    <div class="section grid two">${boards.map((b) => `<div class="card"><h3>${b.campaign} ${esc(t("days"))} — ${esc(t("leaderboard"))}</h3>${leaderboardTable(b.results)}</div>`).join("")}</div></section>`;
}
function leaderboardTable(rows) {
  if (!rows?.length) return empty(t("noData"));
  return `<div class="table-wrap"><table><thead><tr><th>${esc(t("rank"))}</th><th>${esc(t("name"))}</th><th>${esc(t("district"))}</th><th>${esc(t("points"))}</th><th>${esc(t("completed"))}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.rank}</td><td>${esc(r.name)}</td><td>${esc(r.district)}</td><td><b>${r.points}</b></td><td>${r.completed_prayers}/${r.required_prayers}</td></tr>`).join("")}</tbody></table></div>`;
}

function renderDonate() {
  app.innerHTML = `<section class="section"><div class="section-head"><div class="kicker">${esc(t("donateTitle"))}</div><h2>${esc(t("donateTitle"))}</h2><p>${esc(t("donateText"))}</p></div>
    <div class="card auth-card">${currentUser ? donationForm() : `<p>${lang === "bn" ? "ডোনেশন জমা দিতে লগইন করুন।" : "Please log in to submit a donation."}</p><a class="btn" href="#login">${esc(t("login"))}</a>`}</div></section>`;
}
function donationForm() {
  return `<form onsubmit="submitDonation(event)">
    <div class="form-grid"><div class="field"><label for="donKind">${esc(t("type"))}</label><select id="donKind"><option value="Donation">${esc(t("donate"))}</option><option value="Sponsor">Sponsor</option></select></div>
    <div class="field"><label for="donAmount">${esc(t("amount"))}</label><input id="donAmount" type="number" min="10" step="1" required></div></div>
    <div class="field"><label for="donTrx">${esc(t("trxId"))}</label><input id="donTrx" required minlength="6" maxlength="40" autocomplete="off"></div>
    <p class="help">${lang === "bn" ? "bKash/Nagad-এ পেমেন্টের পর প্রাপ্ত TrxID দিন। যাচাইয়ের আগে তহবিলে যোগ হবে না।" : "Enter the TrxID received after paying via bKash/Nagad. It will not count until verified."}</p>
    <button class="btn gold" type="submit">${esc(t("submit"))}</button></form>`;
}
async function submitDonation(event) {
  event.preventDefault();
  const button = event.target.querySelector("button[type=submit]"); button.disabled = true;
  try {
    await api("/donations/", { method: "POST", body: { kind: document.getElementById("donKind").value, amount: document.getElementById("donAmount").value, trx_id: document.getElementById("donTrx").value.trim() } });
    toast(lang === "bn" ? "ডোনেশন জমা হয়েছে—অ্যাডমিন যাচাইয়ের অপেক্ষায়।" : "Donation submitted—pending admin verification.");
    location.hash = "#dashboard/donations";
  } catch (error) { toast(error.message); button.disabled = false; }
}

function renderLogin() {
  app.innerHTML = `<section class="section"><div class="card auth-card"><h2>${esc(t("loginTitle"))}</h2>
    <form onsubmit="submitLogin(event)"><div class="field"><label for="loginEmail">${esc(t("email"))}</label><input id="loginEmail" type="email" required autocomplete="username"></div>
    <div class="field"><label for="loginPass">${esc(t("password"))}</label><input id="loginPass" type="password" required autocomplete="current-password"></div>
    <button class="btn" type="submit">${esc(t("login"))}</button></form>
    <p>${esc(t("noAccount"))} <a href="#register" style="color:var(--green2);font-weight:750">${esc(t("register"))}</a></p>
    <p class="help">🔒 ${esc(t("secureNote"))}</p></div></section>`;
}
async function submitLogin(event) {
  event.preventDefault();
  const button = event.target.querySelector("button[type=submit]"); button.disabled = true;
  try {
    const data = await api("/auth/login/", { method: "POST", auth: false, body: { email: document.getElementById("loginEmail").value.trim(), password: document.getElementById("loginPass").value } });
    saveTokens(data); setUser(data.user); toast(`🌙 ${data.user.full_name}`);
    location.hash = data.user.is_admin ? "#admin" : "#dashboard";
  } catch (error) { toast(error.message); button.disabled = false; }
}

function renderRegister() {
  app.innerHTML = `<section class="section"><div class="card auth-card"><h2>${esc(t("registerTitle"))}</h2>
    <form onsubmit="submitRegister(event)">
      <div class="form-grid">
        <div class="field"><label for="regName">${esc(t("fullName"))} *</label><input id="regName" required maxlength="150" autocomplete="name"></div>
        <div class="field"><label for="regEmail">${esc(t("email"))} *</label><input id="regEmail" type="email" required autocomplete="email"></div>
        <div class="field"><label for="regMobile">${esc(t("mobile"))} *</label><input id="regMobile" required pattern="01[0-9]{9}" maxlength="11" inputmode="numeric" placeholder="01XXXXXXXXX" autocomplete="tel"></div>
        <div class="field"><label for="regDivision">${esc(t("division"))} *</label><input id="regDivision" required maxlength="50"></div>
        <div class="field"><label for="regDistrict">${esc(t("district"))} *</label><input id="regDistrict" required maxlength="50"></div>
        <div class="field"><label for="regUpazila">${esc(t("upazila"))} *</label><input id="regUpazila" required maxlength="80"></div>
        <div class="field"><label for="regVillage">${esc(t("village"))} *</label><input id="regVillage" required maxlength="120"></div>
        <div class="field"><label for="regPass">${esc(t("password"))} *</label><input id="regPass" type="password" required minlength="8" autocomplete="new-password"></div>
        <div class="field"><label for="regPass2">${esc(t("confirmPassword"))} *</label><input id="regPass2" type="password" required minlength="8" autocomplete="new-password"></div>
      </div>
      <div class="field"><label for="regDoc">${esc(t("idDocument"))} *</label><input id="regDoc" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" required><div class="help">${esc(t("idHelp"))}</div></div>
      <button class="btn" type="submit">${esc(t("register"))}</button>
    </form><p>${esc(t("haveAccount"))} <a href="#login" style="color:var(--green2);font-weight:750">${esc(t("login"))}</a></p></div></section>`;
}
async function submitRegister(event) {
  event.preventDefault();
  const pass = document.getElementById("regPass").value;
  if (pass !== document.getElementById("regPass2").value) return toast(lang === "bn" ? "পাসওয়ার্ড মিলছে না" : "Passwords do not match");
  const file = document.getElementById("regDoc").files[0];
  if (!file || file.size > 5 * 1024 * 1024) return toast(lang === "bn" ? "ফাইল ৫ MB-এর কম হতে হবে" : "File must be under 5 MB");
  const fd = new FormData();
  const values = { full_name: "regName", email: "regEmail", mobile: "regMobile", division: "regDivision", district: "regDistrict", upazila: "regUpazila", village: "regVillage", password: "regPass" };
  Object.entries(values).forEach(([key, id]) => fd.append(key, document.getElementById(id).value.trim()));
  fd.append("id_document", file);
  const button = event.target.querySelector("button[type=submit]"); button.disabled = true;
  try {
    const data = await api("/auth/register/", { method: "POST", auth: false, body: fd, form: true });
    toast(data.message); location.hash = "#login";
  } catch (error) { toast(error.message); button.disabled = false; }
}
// ------------------------- User dashboard -------------------------
function dashboardLayout(active, title, content) {
  const links = [
    ["overview", t("overview")], ["profile", t("profile")], ["campaigns", t("myCampaigns")],
    ["tracker", t("tracker")], ["progress", t("progress")], ["leaderboard", t("leaderboard")],
    ["setup", t("setup")], ["alarms", t("alarmSettings")], ["payments", t("payments")],
    ["donations", t("donationHistory")], ["notifications", t("notifications")],
  ];
  return `<div class="dashboard"><aside class="side" aria-label="Dashboard menu"><div class="user"><b>${esc(currentUser.full_name)}</b><small>${esc(currentUser.email)}</small><div style="margin-top:7px">${statusBadge(currentUser.status)}</div></div>
    ${links.map(([key, label]) => `<button class="${key === active ? "active" : ""}" onclick="location.hash='#dashboard/${key}'">${esc(label)}</button>`).join("")}
    <button onclick="logout()">↩ ${esc(t("logout"))}</button></aside>
    <section class="content"><div class="dash-head"><h2>${esc(title)}</h2><button class="btn small outline" onclick="renderRoute()">↻ Refresh</button></div>${content}</section></div>`;
}
async function requireUser() {
  if (!currentUser || !localStorage.getItem(KEYS.access)) { location.hash = "#login"; return false; }
  try {
    const user = await api("/auth/me/");
    currentUser = user; localStorage.setItem(KEYS.user, JSON.stringify(user)); renderNav();
    return true;
  } catch (error) {
    if (!currentUser) location.hash = "#login";
    throw error;
  }
}

async function renderDashboard(section = "overview") {
  if (!(await requireUser())) return;
  if (section === "overview" || section === "profile") return renderProfile(section);
  if (section === "campaigns") return renderMyCampaigns();
  if (section === "tracker") return renderTracker();
  if (section === "progress") return renderProgress();
  if (section === "leaderboard") return renderUserLeaderboard();
  if (section === "setup") return renderScheduleSetup();
  if (section === "alarms") return renderAlarmSettings();
  if (section === "payments") return renderPayments();
  if (section === "donations") return renderDonations();
  if (section === "notifications") return renderNotifications();
  location.hash = "#dashboard/overview";
}

async function renderProfile(section) {
  const [memberships, records] = await Promise.all([api("/campaigns/my/"), api("/prayers/history/")]);
  const active = memberships.filter((m) => m.status === "active");
  // One prayer record can count toward both campaigns, but it is shown once here.
  const points = records.reduce((sum, record) => sum + record.points, 0);
  app.innerHTML = dashboardLayout(section, section === "profile" ? t("profile") : t("overview"), `
    ${currentUser.status !== "verified" ? `<div class="notice info">${esc(t("pendingVerification"))}</div>` : ""}
    <div class="mini-stats"><div class="mini"><b>${points}</b><small>${esc(t("points"))}</small></div>
      <div class="mini"><b>${active.length}</b><small>${esc(t("myCampaigns"))}</small></div>
      <div class="mini"><b>${statusBadge(currentUser.status)}</b><small>${esc(t("status"))}</small></div></div>
    <div class="card"><h3>${esc(t("profile"))}</h3><div class="table-wrap"><table><tbody>
      <tr><th>${esc(t("fullName"))}</th><td>${esc(currentUser.full_name)}</td></tr>
      <tr><th>${esc(t("email"))}</th><td>${esc(currentUser.email)}</td></tr>
      <tr><th>${esc(t("mobile"))}</th><td>${esc(currentUser.mobile)}</td></tr>
      <tr><th>${esc(t("district"))}</th><td>${esc(currentUser.village)}, ${esc(currentUser.upazila)}, ${esc(currentUser.district)}, ${esc(currentUser.division)}</td></tr>
      <tr><th>${esc(t("date"))}</th><td>${fmtDate(currentUser.created_at)}</td></tr>
    </tbody></table></div></div>
    <div class="btn-row"><a class="btn" href="#dashboard/tracker">🕌 ${esc(t("tracker"))}</a><a class="btn gold" href="#dashboard/alarms">🔔 ${esc(t("alarmSettings"))}</a><a class="btn outline" href="#campaigns">🎯 ${esc(t("join"))}</a></div>`);
}

async function renderMyCampaigns() {
  const memberships = await api("/campaigns/my/");
  app.innerHTML = dashboardLayout("campaigns", t("myCampaigns"),
    memberships.length ? `<div class="grid two">${memberships.map(membershipCard).join("")}</div>` : `<div class="card">${empty(t("noCampaign"))}<div class="center"><a class="btn" href="#campaigns">${esc(t("joinFirst"))}</a></div></div>`);
}

async function renderTracker() {
  const data = await api("/prayers/today/");
  const records = Object.fromEntries((data.records || []).map((r) => [r.prayer, r]));
  const membershipOptions = data.memberships || [];
  const rows = (data.prayers || []).map((p) => {
    const record = records[p.name];
    const done = record?.status === "done";
    const ready = record?.status === "ready";
    return `<div class="prayer-row"><div class="name"><b>${PRAYER_ICON[p.name]} ${esc(prayerName(p.name))}</b><br><time>${fmtTime(p.time)}</time></div>
      <div>${done ? statusBadge("done") : ready ? statusBadge("ready") : statusBadge("pending")}</div>
      <div>${membershipOptions.length && !done ? `<button class="btn small ${ready ? "gold" : ""}" onclick="${ready ? `completePrayer('${p.name}')` : `readyPrayer('${p.name}')`}">${esc(ready ? t("complete") : t("ready"))}</button>` : done ? `<b>+${record.points}</b>` : ""}</div></div>`;
  }).join("");
  app.innerHTML = dashboardLayout("tracker", t("tracker"), `
    ${currentUser.status !== "verified" ? `<div class="notice info">${esc(t("pendingVerification"))}</div>` : ""}
    ${!membershipOptions.length ? `<div class="notice info">${esc(t("noCampaign"))} <a href="#campaigns"><b>${esc(t("joinFirst"))}</b></a></div>` : ""}
    <div class="card"><h3>🕌 ${esc(t("today"))} — ${fmtDate(data.date)}</h3>${rows}</div>
    <div class="card"><h3>${esc(t("todayTimes"))}</h3><p>${esc(t("source"))}: ${esc(data.times?.source === "approved-mosque-schedule" ? t("mosqueSchedule") : t("calculated"))}</p>${data.times?.mosque ? `<p>🕌 ${esc(data.times.mosque)}</p>` : ""}</div>`);
}
async function membershipForAction() {
  const data = await api("/prayers/today/");
  const active = (data.memberships || []).filter((m) => m.status === "active");
  if (!active.length) { toast(t("noCampaign")); location.hash = "#campaigns"; return null; }
  if (active.length === 1) return active[0].id;
  return new Promise((resolve) => {
    openModal(t("myCampaigns"), `<p>${lang === "bn" ? "কোন ক্যাম্পেইনের জন্য রেকর্ড করবেন?" : "Which campaign is this record for?"}</p>${active.map((m) => `<button class="btn" style="margin:5px" onclick="closeModal();window.__resolveMembership(${m.id})">${m.campaign} ${esc(t("days"))}</button>`).join("")}`);
    window.__resolveMembership = (id) => { delete window.__resolveMembership; resolve(id); };
  });
}
async function readyPrayer(prayer) {
  const membership = await membershipForAction(); if (!membership) return;
  try { await api("/prayers/ready/", { method: "POST", body: { membership, prayer } }); toast(t("ready")); renderTracker(); }
  catch (error) { toast(error.message); }
}
async function completePrayer(prayer) {
  const membership = await membershipForAction(); if (!membership) return;
  try { await api("/prayers/complete/", { method: "POST", body: { membership, prayer } }); toast(t("complete")); renderTracker(); }
  catch (error) { toast(error.message); }
}

async function renderProgress() {
  const [memberships, records] = await Promise.all([api("/campaigns/my/"), api("/prayers/history/")]);
  const active = memberships.filter((m) => m.status === "active");
  const done = records.filter((r) => r.status === "done").length;
  app.innerHTML = dashboardLayout("progress", t("progress"), `
    <div class="mini-stats"><div class="mini"><b>${done}</b><small>${esc(t("completedPrayers"))}</small></div><div class="mini"><b>${records.length}</b><small>${esc(t("records"))}</small></div></div>
    ${active.length ? active.map(membershipCard).join("") : empty(t("noCampaign"))}
    <div class="card"><h3>${esc(t("records"))}</h3>${records.length ? `<div class="table-wrap"><table><thead><tr><th>${esc(t("date"))}</th><th>${lang === "bn" ? "নামাজ" : "Prayer"}</th><th>${esc(t("status"))}</th><th>${esc(t("points"))}</th></tr></thead><tbody>${records.slice(0, 100).map((r) => `<tr><td>${fmtDate(r.date)}</td><td>${PRAYER_ICON[r.prayer] || "⭐"} ${esc(prayerName(r.prayer) || r.prayer)}</td><td>${statusBadge(r.status)}</td><td><b>+${r.points}</b></td></tr>`).join("")}</tbody></table></div>` : empty(t("noData"))}</div>`);
}

async function renderUserLeaderboard() {
  const [campaigns, mine] = await Promise.all([api("/campaigns/", { auth: false }), api("/campaigns/my/")]);
  const joined = new Set(mine.map((m) => m.campaign.kind));
  const boards = await Promise.all(campaigns.filter((c) => joined.has(c.kind)).map((c) => api(`/campaigns/${c.id}/leaderboard/`)));
  app.innerHTML = dashboardLayout("leaderboard", t("leaderboard"), boards.length
    ? boards.map((b) => `<div class="card"><h3>${b.campaign} ${esc(t("days"))} — ${b.max_points} ${esc(t("points"))}</h3>${leaderboardTable(b.results)}</div>`).join("")
    : `<div class="card">${empty(t("noCampaign"))}<div class="center"><a class="btn" href="#campaigns">${esc(t("joinFirst"))}</a></div></div>`);
}

async function renderScheduleSetup() {
  const [schedules, times] = await Promise.all([api("/schedules/"), api("/schedules/times/")]);
  const latest = schedules[0];
  app.innerHTML = dashboardLayout("setup", t("setup"), `
    <div class="card"><p>${esc(t("scheduleNote"))}</p><p>${esc(t("source"))}: <b>${esc(times.source === "approved-mosque-schedule" ? t("mosqueSchedule") : t("calculated"))}</b></p></div>
    <div class="card"><h3>${esc(t("setup"))}</h3><form onsubmit="submitSchedule(event)"><div class="form-grid">
      ${PRAYERS.map((p) => `<div class="field"><label for="sch_${p}">${PRAYER_ICON[p]} ${esc(prayerName(p))} *</label><input id="sch_${p}" type="time" required value="${esc(latest?.[p.toLowerCase()] || "")}"></div>`).join("")}
      <div class="field"><label for="schMosque">${esc(t("mosqueName"))} *</label><input id="schMosque" required maxlength="180" value="${esc(latest?.mosque || "")}"></div>
      <div class="field"><label for="schDoc">${esc(t("scheduleFile"))}</label><input id="schDoc" type="file" accept=".jpg,.jpeg,.png,.pdf"><div class="help">${esc(t("idHelp"))}</div></div>
    </div><button class="btn" type="submit">${esc(t("submitSchedule"))}</button></form></div>
    ${schedules.length ? `<div class="card"><h3>${esc(t("status"))}</h3><div class="table-wrap"><table><thead><tr><th>${esc(t("date"))}</th><th>${esc(t("mosqueName"))}</th><th>${esc(t("status"))}</th></tr></thead><tbody>${schedules.map((s) => `<tr><td>${fmtDate(s.created_at)}</td><td>${esc(s.mosque)}</td><td>${statusBadge(s.status)}</td></tr>`).join("")}</tbody></table></div></div>` : ""}`);
}
async function submitSchedule(event) {
  event.preventDefault();
  const fd = new FormData();
  PRAYERS.forEach((p) => fd.append(p.toLowerCase(), document.getElementById(`sch_${p}`).value));
  fd.append("mosque", document.getElementById("schMosque").value.trim());
  const file = document.getElementById("schDoc").files[0];
  if (file) fd.append("document", file);
  const button = event.target.querySelector("button[type=submit]"); button.disabled = true;
  try { await api("/schedules/", { method: "POST", body: fd, form: true }); toast(t("pending")); renderScheduleSetup(); }
  catch (error) { toast(error.message); button.disabled = false; }
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((ch) => ch.charCodeAt(0)));
}
async function registerPush(enable) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error(lang === "bn" ? "এই ব্রাউজারে Push সমর্থিত নয়" : "Push is not supported in this browser");
  if (!VAPID_PUBLIC_KEY || VAPID_PUBLIC_KEY.includes("REPLACE")) throw new Error("VAPID public key is not configured");
  const registration = await navigator.serviceWorker.register("sw.js");
  await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (enable) {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") throw new Error(lang === "bn" ? "নোটিফিকেশনের অনুমতি দেওয়া হয়নি" : "Notification permission was not granted");
    if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) });
    await api("/auth/push/subscribe/", { method: "POST", body: subscription.toJSON() });
    toast(lang === "bn" ? "পুশ অ্যালার্ম চালু হয়েছে" : "Push alarms enabled");
  } else {
    if (subscription) { await api("/auth/push/unsubscribe/", { method: "POST", body: { endpoint: subscription.endpoint } }); await subscription.unsubscribe(); }
    toast(lang === "bn" ? "পুশ অ্যালার্ম বন্ধ হয়েছে" : "Push alarms disabled");
  }
  renderAlarmSettings();
}
async function testPush() { try { const r = await api("/auth/push/test/", { method: "POST" }); toast(`Sent: ${r.sent}`); } catch (e) { toast(e.message); } }
async function renderAlarmSettings() {
  let pref = { enabled: true, second_alarm_minutes: 20 };
  try { pref = await api("/auth/alarm-preferences/"); } catch (_) { /* defaults */ }
  const subscribed = await getPushStatus();
  app.innerHTML = dashboardLayout("alarms", t("alarmSettings"), `
    <div class="card"><h3>🔔 ${esc(t("alarmSettings"))}</h3><p>${esc(t("alarmHelp"))}</p>
      <p>${lang === "bn" ? "এই ডিভাইস" : "This device"}: ${subscribed ? statusBadge("active") : statusBadge("pending")}</p>
      <div class="btn-row">${subscribed ? `<button class="btn danger" onclick="registerPush(false)">${esc(t("disableNotifications"))}</button><button class="btn outline" onclick="testPush()">${esc(t("testNotification"))}</button>` : `<button class="btn gold" onclick="registerPush(true)">${esc(t("enableNotifications"))}</button>`}</div>
    </div>
    <div class="card"><form onsubmit="saveAlarmPrefs(event)"><div class="field"><label for="alarmEnabled">${esc(t("status"))}</label><select id="alarmEnabled"><option value="true" ${pref.enabled ? "selected" : ""}>${lang === "bn" ? "চালু" : "Enabled"}</option><option value="false" ${!pref.enabled ? "selected" : ""}>${lang === "bn" ? "বন্ধ" : "Disabled"}</option></select></div>
      <div class="field"><label for="alarmMinutes">${esc(t("secondAlarm"))}</label><input id="alarmMinutes" type="number" min="5" max="60" required value="${pref.second_alarm_minutes}"></div>
      <button class="btn" type="submit">${esc(t("save"))}</button></form></div>`);
}
async function getPushStatus() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;
  try { const reg = await navigator.serviceWorker.getRegistration("sw.js"); return Boolean(await reg?.pushManager.getSubscription()); } catch (_) { return false; }
}
async function saveAlarmPrefs(event) {
  event.preventDefault();
  try { await api("/auth/alarm-preferences/", { method: "PATCH", body: { enabled: document.getElementById("alarmEnabled").value === "true", second_alarm_minutes: Number(document.getElementById("alarmMinutes").value) } }); toast(t("save")); }
  catch (error) { toast(error.message); }
}

async function renderPayments() {
  const payments = await api("/payments/");
  app.innerHTML = dashboardLayout("payments", t("payments"), `<div class="card">${payments.length ? `<div class="table-wrap"><table><thead><tr><th>${esc(t("date"))}</th><th>${esc(t("type"))}</th><th>${esc(t("gateway"))}</th><th>${esc(t("trxId"))}</th><th>${esc(t("amount"))}</th><th>${esc(t("status"))}</th></tr></thead><tbody>${payments.map((p) => `<tr><td>${fmtDate(p.created_at)}</td><td>${esc(p.campaign ? `${p.campaign} ${t("days")}` : p.type || "Campaign")}</td><td>${esc(p.gateway)}</td><td>${esc(p.trx_id)}</td><td><b>${money(p.amount)}</b></td><td>${statusBadge(p.status)}</td></tr>`).join("")}</tbody></table></div>` : empty(t("noData"))}</div>`);
}
async function renderDonations() {
  const donations = await api("/donations/");
  app.innerHTML = dashboardLayout("donations", t("donationHistory"), `<div class="card">${donations.length ? `<div class="table-wrap"><table><thead><tr><th>${esc(t("date"))}</th><th>${esc(t("type"))}</th><th>${esc(t("trxId"))}</th><th>${esc(t("amount"))}</th><th>${esc(t("status"))}</th></tr></thead><tbody>${donations.map((d) => `<tr><td>${fmtDate(d.created_at)}</td><td>${esc(d.kind)}</td><td>${esc(d.trx_id)}</td><td><b>${money(d.amount)}</b></td><td>${statusBadge(d.status)}</td></tr>`).join("")}</tbody></table></div>` : empty(t("noData"))}<div class="btn-row"><a class="btn gold" href="#donate">💝 ${esc(t("donate"))}</a></div></div>`);
}
async function renderNotifications() {
  const items = await api("/auth/notifications/");
  if (items.some((n) => !n.read)) { await api("/auth/notifications/read/", { method: "POST" }); items.forEach((n) => { n.read = true; }); }
  app.innerHTML = dashboardLayout("notifications", t("notifications"), `<div class="card">${items.length ? items.map((n) => `<div style="padding:12px 0;border-bottom:1px solid var(--border)"><div>${esc(n.text)}</div><small class="muted">${new Date(n.created_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB")}</small></div>`).join("") : empty(t("noData"))}</div>`);
}

// ------------------------- Admin -------------------------
function adminLayout(active, title, content) {
  const links = [["overview", t("overview")], ["users", t("usersAdmin")], ["payments", t("paymentAdmin")], ["donations", t("donationAdmin")], ["schedules", t("scheduleAdmin")], ["records", t("records")], ["prizes", t("prizesAdmin")], ["reports", t("reports")]];
  return `<div class="dashboard"><aside class="side"><div class="user"><b>🛡️ ${esc(currentUser.full_name)}</b><small>${esc(currentUser.email)}</small></div>
    ${links.map(([key, label]) => `<button class="${key === active ? "active" : ""}" onclick="location.hash='#admin/${key}'">${esc(label)}</button>`).join("")}<button onclick="logout()">↩ ${esc(t("logout"))}</button></aside>
    <section class="content"><div class="dash-head"><h2>${esc(title)}</h2><button class="btn small outline" onclick="renderRoute()">↻ Refresh</button></div>${content}</section></div>`;
}
async function renderAdmin(section = "overview") {
  if (!(await requireUser())) return;
  if (!currentUser.is_admin) { location.hash = "#dashboard"; return; }
  if (section === "overview") return renderAdminOverview();
  if (section === "users") return renderAdminUsers();
  if (section === "payments") return renderAdminPayments();
  if (section === "donations") return renderAdminDonations();
  if (section === "schedules") return renderAdminSchedules();
  if (section === "records") return renderAdminRecords();
  if (section === "prizes") return renderAdminPrizes();
  if (section === "reports") return renderAdminReports();
  location.hash = "#admin/overview";
}
async function renderAdminOverview() {
  const data = await api("/admin/overview/");
  const s = data.stats;
  app.innerHTML = adminLayout("overview", t("overview"), `<div class="mini-stats">
    ${[[t("users"), s.users], [t("participants"), s.participants], [t("paymentAdmin"), data.pending_payments], [t("usersAdmin"), data.pending_users], [t("donationAdmin"), data.pending_donations], [t("scheduleAdmin"), data.pending_schedules]].map(([l,v]) => `<div class="mini"><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join("")}</div>
    <div class="grid three"><div class="card"><h3>${esc(t("fund21"))}</h3><h2>${money(s.fund_21)}</h2></div><div class="card"><h3>${esc(t("fund40"))}</h3><h2>${money(s.fund_40)}</h2></div><div class="card"><h3>${esc(t("donations"))}</h3><h2>${money(s.donations)}</h2></div></div>`);
}
async function renderAdminUsers() {
  const users = await api("/admin/users/");
  app.innerHTML = adminLayout("users", t("usersAdmin"), `<div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t("name"))}</th><th>${esc(t("email"))}</th><th>${esc(t("mobile"))}</th><th>${esc(t("district"))}</th><th>${esc(t("status"))}</th><th>${esc(t("action"))}</th></tr></thead><tbody>${users.map((u) => `<tr><td>${esc(u.full_name)}</td><td>${esc(u.email)}</td><td>${esc(u.mobile)}</td><td>${esc(u.district)}</td><td>${statusBadge(u.status)}</td><td><div class="btn-row" style="margin:0"><button class="btn small outline" onclick="downloadFile('/admin/${u.id}/document/','identity-document-${u.id}')">${esc(t("document"))}</button>${u.status === "pending" ? `<button class="btn small" onclick="verifyUser(${u.id})">${esc(t("verify"))}</button><button class="btn small danger" onclick="rejectUser(${u.id})">${esc(t("reject"))}</button>` : ""}</div></td></tr>`).join("")}</tbody></table></div></div>`);
}
async function verifyUser(id) { try { await api(`/admin/${id}/verify/`, { method: "POST" }); toast(t("verify")); renderAdminUsers(); } catch (e) { toast(e.message); } }
async function rejectUser(id) { if (!confirm(t("reject") + "?")) return; try { await api(`/admin/${id}/reject/`, { method: "POST" }); toast(t("reject")); renderAdminUsers(); } catch (e) { toast(e.message); } }
async function renderAdminPayments() {
  const payments = await api("/admin/payments/");
  app.innerHTML = adminLayout("payments", t("paymentAdmin"), `<div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t("date"))}</th><th>${esc(t("name"))}</th><th>${esc(t("type"))}</th><th>${esc(t("gateway"))}</th><th>${esc(t("trxId"))}</th><th>${esc(t("amount"))}</th><th>${esc(t("status"))}</th><th>${esc(t("action"))}</th></tr></thead><tbody>${payments.map((p) => `<tr><td>${fmtDate(p.created_at)}</td><td>${esc(p.user)}<br><small>${esc(p.email)}</small></td><td>${p.campaign ? `${p.campaign} ${esc(t("days"))}` : "—"}</td><td>${esc(p.gateway)}</td><td>${esc(p.trx_id)}</td><td><b>${money(p.amount)}</b></td><td>${statusBadge(p.status)}</td><td>${p.status === "pending" ? `<div class="btn-row" style="margin:0"><button class="btn small" onclick="verifyPayment(${p.id})">${esc(t("verify"))}</button><button class="btn small danger" onclick="rejectPayment(${p.id})">${esc(t("reject"))}</button></div>` : "—"}</td></tr>`).join("")}</tbody></table></div></div>`);
}
async function verifyPayment(id) { try { await api(`/admin/payments/${id}/verify/`, { method: "POST" }); toast(t("verify")); renderAdminPayments(); } catch (e) { toast(e.message); } }
async function rejectPayment(id) { if (!confirm(t("reject") + "?")) return; try { await api(`/admin/payments/${id}/reject/`, { method: "POST", body: { note: "Rejected by admin" } }); toast(t("reject")); renderAdminPayments(); } catch (e) { toast(e.message); } }
async function renderAdminDonations() {
  const donations = await api("/admin/donations/");
  app.innerHTML = adminLayout("donations", t("donationAdmin"), `<div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t("date"))}</th><th>${esc(t("name"))}</th><th>${esc(t("type"))}</th><th>${esc(t("trxId"))}</th><th>${esc(t("amount"))}</th><th>${esc(t("status"))}</th><th>${esc(t("action"))}</th></tr></thead><tbody>${donations.map((d) => `<tr><td>${fmtDate(d.created_at)}</td><td>${esc(d.name)}</td><td>${esc(d.kind)}</td><td>${esc(d.trx_id)}</td><td><b>${money(d.amount)}</b></td><td>${statusBadge(d.status)}</td><td>${d.status === "pending" ? `<button class="btn small" onclick="verifyDonation(${d.id})">${esc(t("verify"))}</button>` : "—"}</td></tr>`).join("")}</tbody></table></div></div>`);
}
async function verifyDonation(id) { try { await api(`/admin/donations/${id}/verify/`, { method: "POST" }); toast(t("verify")); renderAdminDonations(); } catch (e) { toast(e.message); } }
async function renderAdminSchedules() {
  const schedules = await api("/admin/schedules/");
  app.innerHTML = adminLayout("schedules", t("scheduleAdmin"), `<div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t("date"))}</th><th>${esc(t("name"))}</th><th>${esc(t("mosqueName"))}</th><th>${esc(t("status"))}</th><th>${esc(t("action"))}</th></tr></thead><tbody>${schedules.map((s) => `<tr><td>${fmtDate(s.created_at)}</td><td>${esc(s.user)}<br><small>${esc(s.email)}</small></td><td>${esc(s.mosque)}</td><td>${statusBadge(s.status)}</td><td><div class="btn-row" style="margin:0">${s.has_document ? `<button class="btn small outline" onclick="downloadFile('/admin/schedules/${s.id}/document/','schedule-${s.id}')">${esc(t("document"))}</button>` : ""}${s.status === "pending" ? `<button class="btn small" onclick="approveSchedule(${s.id})">${esc(t("approve"))}</button>` : ""}</div></td></tr>`).join("")}</tbody></table></div></div>`);
}
async function approveSchedule(id) { try { await api(`/admin/schedules/${id}/approve/`, { method: "POST" }); toast(t("approve")); renderAdminSchedules(); } catch (e) { toast(e.message); } }
async function renderAdminRecords() {
  const records = await api("/admin/records/");
  app.innerHTML = adminLayout("records", t("records"), `<div class="card"><div class="table-wrap"><table><thead><tr><th>${esc(t("date"))}</th><th>${esc(t("name"))}</th><th>${lang === "bn" ? "নামাজ" : "Prayer"}</th><th>${esc(t("status"))}</th><th>${esc(t("points"))}</th></tr></thead><tbody>${records.map((r) => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.user)}</td><td>${esc(r.prayer)}</td><td>${statusBadge(r.status)}</td><td><b>+${r.points}</b></td></tr>`).join("")}</tbody></table></div></div>`);
}
async function renderAdminPrizes() {
  const boards = await api("/admin/prizes/");
  app.innerHTML = adminLayout("prizes", t("prizesAdmin"), [21, 40].map((kind) => `<div class="card"><h3>${kind} ${esc(t("days"))}</h3>${leaderboardTable(boards[String(kind)] || [])}</div>`).join(""));
}
function renderAdminReports() {
  app.innerHTML = adminLayout("reports", t("reports"), `<div class="card"><h3>${esc(t("downloadCsv"))}</h3><div class="btn-row">${["users", "payments", "records", "donations"].map((kind) => `<button class="btn outline" onclick="downloadFile('/admin/reports/${kind}/','${kind}.csv')">📄 ${esc(kind)} CSV</button>`).join("")}</div></div>`);
}

// ------------------------- Router -------------------------
function currentRoute() {
  const raw = (location.hash.replace(/^#/, "") || "home").split("?")[0];
  const [page, section] = raw.split("/");
  return { page, section };
}
let renderQueue = Promise.resolve();
function renderRoute() {
  // Serialize renders so a slower previous page cannot overwrite a newer route.
  renderQueue = renderQueue.catch(() => {}).then(() => performRenderRoute());
  return renderQueue;
}
async function performRenderRoute() {
  clearNotice(); renderNav();
  const { page, section } = currentRoute();
  app.innerHTML = loading();
  try {
    if (page === "home") await renderHome();
    else if (page === "campaigns") await renderCampaigns();
    else if (page === "stats") await renderStats();
    else if (page === "prizes") await renderPrizes();
    else if (page === "donate") renderDonate();
    else if (page === "login") renderLogin();
    else if (page === "register") renderRegister();
    else if (page === "dashboard") await renderDashboard(section || "overview");
    else if (page === "admin") await renderAdmin(section || "overview");
    else await renderHome();
    app.focus({ preventScroll: true });
  } catch (error) {
    app.innerHTML = pageError(error.message);
  }
}

// Global handlers used by generated markup.
Object.assign(window, {
  setLang, logout, renderRoute, useMyLocation, useDhakaTimes, openJoin, submitJoin,
  submitDonation, submitLogin, submitRegister, readyPrayer, completePrayer,
  submitSchedule, registerPush, testPush, saveAlarmPrefs, verifyUser, rejectUser,
  verifyPayment, rejectPayment, verifyDonation, approveSchedule, downloadFile,
  closeModal,
});

document.getElementById("menuBtn").addEventListener("click", () => {
  const nav = document.getElementById("mainNav");
  const open = nav.classList.toggle("open");
  document.getElementById("menuBtn").setAttribute("aria-expanded", String(open));
});
document.getElementById("mainNav").addEventListener("click", (event) => {
  if (event.target.tagName === "A") { document.getElementById("mainNav").classList.remove("open"); document.getElementById("menuBtn").setAttribute("aria-expanded", "false"); }
});
document.querySelectorAll(".lang").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
document.getElementById("modalClose").addEventListener("click", closeModal);
modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
  if (event.key === "Tab" && !modal.hidden) {
    const focusable = [...modal.querySelectorAll("button, a[href], input, select, textarea")].filter((el) => !el.disabled);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
window.addEventListener("hashchange", renderRoute);
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.lang = lang;
  document.querySelectorAll(".lang").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  renderRoute();
});
