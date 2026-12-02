const { chromium, request } = require('playwright');
const fs = require('fs');
const path = require('path');

const FRONTEND = 'http://127.0.0.1:3000';
const API = 'http://127.0.0.1:8000/api';
const OUT = path.join(__dirname, '..', 'test-results');
fs.mkdirSync(OUT, { recursive: true });

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
let failures = [];
let passes = [];
function check(name, condition, detail = '') {
  (condition ? passes : failures).push({ name, detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}: ${name}${detail ? ' — ' + detail : ''}`);
}

(async () => {
  const apiContext0 = await request.newContext();
  const unique = Date.now();
  const userEmail = `e2e${unique}@noorlife.test`;
  const userPassword = 'UserPass123';
  const reg = await apiContext0.post(`${API}/auth/register/`, {
    multipart: {
      email: userEmail, password: userPassword, full_name: 'E2E Test User',
      mobile: '01712345678', division: 'Dhaka', district: 'Dhaka',
      upazila: 'Mirpur', village: 'Kazipara',
      id_document: { name: 'id.jpg', mimeType: 'image/jpeg', buffer: JPEG },
    },
  });
  const regData = await reg.json();
  if (reg.status() !== 201) throw new Error('Registration fixture failed: ' + JSON.stringify(regData));
  const adminLogin0 = await apiContext0.post(`${API}/auth/login/`, { data: { email: 'admin@noorlife.test', password: 'AdminPass123' } });
  const adminData0 = await adminLogin0.json();
  const adminAuth0 = { Authorization: `Bearer ${adminData0.access}` };
  const verifyUserRes = await apiContext0.post(`${API}/admin/${regData.id}/verify/`, { headers: adminAuth0 });
  if (verifyUserRes.status() !== 200) throw new Error('User verification fixture failed');
  await apiContext0.dispose();

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const errors = [];
  const failed = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  page.on('requestfailed', req => failed.push(req.url() + ' ' + req.failure()?.errorText));
  page.on('response', res => { if (res.status() >= 500) failed.push(`${res.status()} ${res.url()}`); });

  await page.goto(FRONTEND, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hero', { timeout: 15000 });
  check('home renders hero', await page.locator('h1').innerText().then(t => t.includes('NOOR LIFE')));
  check('home has no fake ticker', await page.locator('#liveTicker').count() === 0);
  check('stats source is live database', await page.locator('body').innerText().then(t => t.includes('লাইভ ডেটাবেস')));

  // Route navigation for all public pages.
  for (const route of ['campaigns', 'stats', 'prizes', 'donate', 'login', 'register']) {
    await page.goto(`${FRONTEND}/#${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const body = await page.locator('#app').innerText();
    check(`route #${route} renders`, body.length > 50, body.slice(0, 80).replace(/\n/g, ' '));
  }

  // Language toggle on multiple pages, ensure no JS errors.
  await page.goto(`${FRONTEND}/#home`, { waitUntil: 'networkidle' });
  await page.click('.lang[data-lang="en"]');
  await page.waitForTimeout(500);
  check('English toggle works', await page.locator('body').innerText().then(t => t.includes('Live statistics')));
  await page.goto(`${FRONTEND}/#stats`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body.innerText.includes('Live statistics'), { timeout: 10000 });
  check('language persists across route', true);
  await page.click('.lang[data-lang="bn"]');
  await page.waitForTimeout(300);

  // Login as user through UI.
  await page.goto(`${FRONTEND}/#login`, { waitUntil: 'networkidle' });
  await page.fill('#loginEmail', userEmail);
  await page.fill('#loginPass', userPassword);
  await Promise.all([page.waitForURL(/#dashboard/, { timeout: 15000 }), page.click('button[type=submit]')]);
  await page.waitForSelector('.dashboard', { timeout: 15000 });
  check('user login reaches dashboard', page.url().includes('#dashboard'));
  check('user identity shown', await page.locator('.side').innerText().then(t => t.includes('E2E Test User')));

  const dashRoutes = ['overview', 'profile', 'campaigns', 'tracker', 'progress', 'leaderboard', 'setup', 'alarms', 'payments', 'donations', 'notifications'];
  for (const route of dashRoutes) {
    await page.goto(`${FRONTEND}/#dashboard/${route}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.dashboard', { timeout: 15000 });
    const body = await page.locator('.content').innerText();
    check(`dashboard/${route} renders`, body.length > 20, body.slice(0, 90).replace(/\n/g, ' '));
  }

  // Join campaign (payment must stay pending).
  await page.goto(`${FRONTEND}/#campaigns`, { waitUntil: 'networkidle' });
  const joinButtons = page.locator('button', { hasText: 'জয়েন করুন' });
  await joinButtons.first().click();
  await page.waitForSelector('#joinTrx', { timeout: 5000 });
  await page.fill('#joinTrx', 'E2E' + Date.now());
  await page.click('#modal button[type=submit]');
  await page.waitForURL(/#dashboard\/campaigns/, { timeout: 15000 });
  await page.waitForTimeout(800);
  const campText = await page.locator('.content').innerText();
  check('join creates pending membership', campText.includes('যাচাইয়ের অপেক্ষায়'), campText.slice(0, 160).replace(/\n/g, ' '));
  check('no active tracker before verification', !(await page.locator('.content').innerText()).includes('READY (+5)'));

  // Mobile navigation and layout.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${FRONTEND}/#home`, { waitUntil: 'networkidle' });
  await page.click('#menuBtn');
  check('mobile menu opens', await page.locator('#mainNav').evaluate(el => getComputedStyle(el).display !== 'none'));
  await page.screenshot({ path: path.join(OUT, 'mobile-home.png'), fullPage: true });

  // Admin login and verification.
  await page.goto(`${FRONTEND}/#login`, { waitUntil: 'networkidle' });
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'networkidle' });
  await page.fill('#loginEmail', 'admin@noorlife.test');
  await page.fill('#loginPass', 'AdminPass123');
  await Promise.all([page.waitForURL(/#admin/, { timeout: 15000 }), page.click('button[type=submit]')]);
  await page.waitForSelector('.dashboard', { timeout: 15000 });
  check('admin login reaches admin panel', page.url().includes('#admin'));
  for (const route of ['overview', 'users', 'payments', 'donations', 'schedules', 'records', 'prizes', 'reports']) {
    await page.goto(`${FRONTEND}/#admin/${route}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.dashboard', { timeout: 15000 });
    const body = await page.locator('.content').innerText();
    check(`admin/${route} renders`, body.length > 20, body.slice(0, 90).replace(/\n/g, ' '));
  }

  // Find E2E payment and verify.
  const apiContext = await request.newContext();
  const loginRes = await apiContext.post(`${API}/auth/login/`, { data: { email: 'admin@noorlife.test', password: 'AdminPass123' } });
  const loginData = await loginRes.json();
  const authHeaders = { Authorization: `Bearer ${loginData.access}` };
  const payments = await (await apiContext.get(`${API}/admin/payments/`, { headers: authHeaders })).json();
  const pending = payments.find(p => p.trx_id.startsWith('E2E') && p.status === 'pending');
  check('admin API sees pending e2e payment', Boolean(pending), pending ? pending.trx_id : 'not found');
  if (pending) {
    const verify = await apiContext.post(`${API}/admin/payments/${pending.id}/verify/`, { headers: authHeaders });
    check('admin verifies payment', verify.status() === 200, String(verify.status()));
    const stats = await (await apiContext.get(`${API}/stats/`)).json();
    check('verified payment updates campaign fund', Number(stats.fund_21) >= 100, JSON.stringify(stats));
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${FRONTEND}/#admin/overview`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(OUT, 'admin-overview.png'), fullPage: true });

  check('no browser JavaScript page errors', errors.length === 0, errors.join(' || '));
  check('no failed network requests/5xx', failed.length === 0, failed.join(' || '));

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ passes, failures, errors, failed }, null, 2));
  console.log(`\n${passes.length} passed, ${failures.length} failed`);
  if (failures.length) process.exit(1);
})();