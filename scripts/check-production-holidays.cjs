// Production smoke test. No valid booking, login, email, or DB mutation is sent.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base = process.argv[2] || 'https://www.jangseongcar.com';
const output = 'verification/production-holidays';
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const checks = [], errors = [], blockedWrites = [];
  const record = text => { checks.push(text); console.log('PASS ' + text); };
  const get = async path => { const response = await fetch(base + path, { cache: 'no-store' }); assert.equal(response.status, 200, path); return response; };
  const booking = await (await get('/api/booking')).json();
  const { RETENTION_TEXT } = await import('../booking-policy.js');
  assert.equal(booking.ready, true); assert.equal(booking.retention, RETENTION_TEXT);
  if (fs.existsSync('verification/release-baseline.json')) assert.equal(booking.version, JSON.parse(fs.readFileSync('verification/release-baseline.json')).policyVersion);
  assert.ok(booking.ticket?.requestId && booking.version);
  record('Booking API GET is ready; existing retention policy and receipt issuance remain available');
  const closureData = await (await get('/api/closures')).json();
  assert.ok(closureData.closures.some(row => row.start_date === '2027-01-02' && row.end_date === '2027-01-02'));
  const calendar = await (await get('/api/holidays?year=2027')).json();
  assert.equal(calendar.published, true);
  for (const date of ['2027-02-06','2027-02-07','2027-02-08','2027-02-09','2027-09-14','2027-09-15','2027-09-16']) assert.ok(calendar.holidays.some(row => row.date === date));
  record('Manual closure DB read and 2027 official holiday API work without changing data');
  // An empty body cannot pass the existing required receipt/consent validation.
  const denied = await fetch(base + '/api/booking', { method: 'POST', headers: { Origin: new URL(base).origin, 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(denied.status, 400); assert.equal((await denied.json()).ok, false);
  record('Empty booking request is rejected (400); no customer or valid booking data was submitted');
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', route => {
      const req = route.request();
      if (!['GET','HEAD','OPTIONS'].includes(req.method())) { blockedWrites.push(`${req.method()} ${new URL(req.url()).pathname}`); return route.abort(); }
      return route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.locator('[data-closure-notices]:visible').waitFor();
      assert.match(await page.locator('[data-closure-notices]').innerText(), /2027년 1월 2일/);
      assert.equal(await page.locator('[data-closure-notices] small').count(), 0);
      assert.equal(await page.locator('.home-service-grid article').count(), 12);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if ([1440,390].includes(width)) await page.screenshot({ path: `${output}/home-${width}.png` });
      await page.goto(base + '/contact/#booking', { waitUntil: 'networkidle' });
      assert.equal(await page.locator('[data-closure-notices]:visible').count(), 2);
      assert.match(await page.locator('#contact-info').innerText(), /08:30~17:30/);
      assert.match(await page.locator('#contact-info').innerText(), /08:30~12:00/);
      assert.equal(await page.locator('input[name="agree"]').isChecked(), false);
      for (let i = 0; i < 24 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2027년 1월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
      for (const [date, kind] of [['2027-01-01','공휴일'],['2027-01-02','임시휴무'],['2027-01-03','정기휴무']]) {
        assert.equal(await page.locator(`[data-date="${date}"]`).isDisabled(), true);
        assert.ok((await page.locator(`[data-date="${date}"]`).innerText()).includes(kind));
      }
      assert.equal(await page.locator('[data-date="2027-01-04"]').isEnabled(), true);
      assert.equal(await page.locator('[data-date="2027-01-09"]').isEnabled(), true);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if ([1440,390].includes(width)) await page.locator('.closure-date-field').screenshot({ path: `${output}/calendar-${width}.png`, style: 'header,.mobile-cta,.skip{visibility:hidden!important}' });
    }
    record('Production homepage banner, three closure types, ordinary weekday/Saturday and consent render at 1440/390/320px');
    await page.goto(base + '/blog/engine-oil-level-dipstick/', { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('main h1').count(), 1);
    record('Latest existing engine-oil article remains accessible');
    await page.goto(base + '/admin/', { waitUntil: 'networkidle' });
    await page.locator('#admin-login').waitFor();
    assert.equal(await page.locator('#admin-closures').count(), 0);
    record('Unauthenticated admin page still requires the existing login');
    // Exercise the deployed admin shell with a browser-only session double.
    // Auth/REST replies below never reach Supabase, and no credentials are used.
    const adminContext = await browser.newContext();
    const user = { id: '00000000-0000-4000-8000-000000000001', app_metadata: { role: 'admin', provider: 'email' }, user_metadata: {}, aud: 'authenticated', role: 'authenticated', email: 'offline-admin@example.invalid', created_at: new Date().toISOString() };
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const access = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify({ sub: user.id, exp, role: 'authenticated', app_metadata: user.app_metadata })).toString('base64url') + '.offline_test_signature';
    await adminContext.addInitScript(({ access, user, exp }) => localStorage.setItem('sb-hzcjxqiaklgyxqlovezg-auth-token', JSON.stringify({ access_token: access, refresh_token: 'offline-test-only', expires_at: exp, expires_in: 3600, token_type: 'bearer', user })), { access, user, exp });
    await adminContext.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (url.hostname.endsWith('.supabase.co')) {
        if (url.pathname === '/auth/v1/user') return route.fulfill({ json: user });
        if (url.pathname.startsWith('/rest/v1/')) return route.fulfill({ json: url.pathname.endsWith('/closures') ? closureData.closures : [] });
        return route.abort();
      }
      if (!['GET','HEAD','OPTIONS'].includes(req.method())) return route.abort();
      return route.continue();
    });
    const admin = await adminContext.newPage();
    admin.on('pageerror', e => errors.push(e.message));
    await admin.goto(base + '/admin/', { waitUntil: 'networkidle' });
    await admin.locator('#admin-closures').waitFor();
    assert.equal(await admin.locator('#admin-posts').count(), 1); assert.equal(await admin.locator('#admin-faq').count(), 1);
    await admin.locator('#admin-closures').click();
    await admin.getByRole('heading', { name: '임시휴무 관리', exact: true }).waitFor();
    await admin.locator('.admin-row').first().waitFor();
    await admin.screenshot({ path: `${output}/admin-menu-session-double.png`, fullPage: true });
    record('Deployed admin menu and closure list render with an offline session double; no real login or DB write performed');
    assert.deepEqual(errors, []); assert.deepEqual(blockedWrites, []);
    fs.writeFileSync(`${output}/report.json`, JSON.stringify({ base, checks, pageErrors: errors, browserWriteRequests: blockedWrites, validBookingPosts: 0, emptyValidationPosts: 1, realSheetWrites: 0, realEmails: 0, databaseWrites: 0, adminMenuCheck: 'browser-only session double; actual login/CRUD not performed' }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
