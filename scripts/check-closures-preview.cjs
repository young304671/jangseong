const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base = process.argv[2] || 'http://127.0.0.1:4174';
const message = '2027년 1월 2일(토)은 휴무입니다. 방문 및 정비 예약에 참고 부탁드립니다.';
const output = 'verification/closures';
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const errors = [], forbidden = [], checks = [];
  const record = value => { checks.push(value); console.log('PASS ' + value); };
  try {
    const context = await browser.newContext();
    // Keep automated clicks deterministic while retaining the real sticky header
    // and mobile bar. The site's smooth scrolling remains unchanged.
    await context.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'), { once: true });
    });
    await context.route('**/*', route => {
      const req = route.request();
      if (!['GET','HEAD','OPTIONS'].includes(req.method()) && new URL(req.url()).origin !== base) {
        forbidden.push(`${req.method()} ${new URL(req.url()).pathname}`); return route.abort();
      }
      return route.continue();
    });
    context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const page = await context.newPage();
    const state = async () => (await page.request.get(base + '/__preview/state')).json();
    const initial = await state();
    assert.equal(initial.localOnly, true);
    assert.ok(initial.closures.some(row => row.start_date === '2027-01-02' && row.message === message));
    const layouts = [];
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.locator('[data-closure-notices]:visible').waitFor();
      assert.match(await page.locator('[data-closure-notices]').innerText(), /2027년 1월 2일/);
      assert.equal(await page.locator('[data-closure-notices] small').count(), 0);
      assert.equal(await page.locator('[data-closure-notices] .closure-emphasis').count(), 2);
      assert.doesNotMatch(await page.locator('[data-closure-notices]').innerText(), /한국시간 기준|2027-01-02/);
      assert.equal(await page.locator('.home-service-grid article').count(), 12);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `home overflow ${width}`);
      if ([1440,390].includes(width)) await page.screenshot({ path: `${output}/home-${width}.png` });
      await page.goto(base + '/contact/#booking', { waitUntil: 'networkidle' });
      assert.equal(await page.locator('[data-closure-notices]:visible').count(), 2);
      assert.match(await page.locator('#contact-info').innerText(), /08:30~17:30/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `contact overflow ${width}`);
      const layout = await page.locator('.closure-date-picker').evaluate(el => {
        const day = el.querySelector('[data-date]');
        const nav = el.querySelector('[data-month]');
        return { calendarWidth: el.getBoundingClientRect().width, formWidth: el.closest('.form-grid').getBoundingClientRect().width, dayWidth: day.getBoundingClientRect().width, dayHeight: day.getBoundingClientRect().height, navWidth: nav.getBoundingClientRect().width, navHeight: nav.getBoundingClientRect().height };
      });
      assert.ok(Math.abs(layout.calendarWidth - layout.formWidth) < 2, `calendar spans the form at ${width}`);
      assert.ok(layout.dayWidth >= 32 && layout.dayHeight >= 54, `date targets are too small at ${width}: ${JSON.stringify(layout)}`);
      assert.ok(layout.navWidth >= 48 && layout.navHeight >= 48);
      layouts.push({ viewport: width, ...layout });
      for (let i = 0; i < 24 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2027년 1월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
      assert.equal(await page.locator('[data-date="2027-01-02"]').isDisabled(), true);
      assert.match(await page.locator('[data-date="2027-01-02"]').innerText(), /임시휴무/);
      assert.match(await page.locator('[data-date="2027-01-03"]').innerText(), /정기휴무/);
      assert.match(await page.locator('[data-date="2027-01-01"]').innerText(), /공휴일/);
      assert.equal(await page.locator('[data-date="2027-01-03"]').isDisabled(), true);
      assert.equal(await page.locator('[data-date="2027-01-01"]').isDisabled(), true);
      assert.equal(await page.locator('[data-date="2027-01-04"]').isEnabled(), true);
      await page.locator('[data-date="2027-01-04"]').click();
      assert.equal(await page.locator('input[name="date"]').inputValue(), '2027-01-04');
      if ([1440,390].includes(width)) {
        await page.locator('#booking').screenshot({ path: `${output}/booking-${width}.png`, style: 'header,.mobile-cta,.skip{visibility:hidden!important}' });
        await page.locator('.closure-date-field').screenshot({ path: `${output}/calendar-${width}.png`, style: 'header,.mobile-cta,.skip{visibility:hidden!important}' });
      }
    }
    record('Emphasized banner without duplicate date/timezone, full-width calendar and comfortable date buttons at 1440,1024,768,390,320px');
    const before = (await state()).mockBookings;
    const blocked = await page.evaluate(async () => {
      const config = await (await fetch('/api/booking')).json();
      const response = await fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...config.ticket, policyVersion: config.version, name: '로컬 테스트', phone: '01000000000', car: '테스트', year: '', service: '엔진오일과 기본점검', date: '2027-01-02', symptom: '로컬 테스트', agree: true }) });
      return { status: response.status, data: await response.json() };
    });
    assert.equal(blocked.status, 422); assert.equal((await state()).mockBookings, before);
    record('Direct POST bypass attempt returns 422; saver count unchanged');
    const fillBooking = async () => {
      await page.locator('input[name="name"]').fill('로컬 테스트');
      await page.locator('input[name="phone"]').fill('01000000000');
      await page.locator('input[name="car"]').fill('로컬 테스트');
      await page.locator('select[name="service"]').selectOption({ label: '엔진오일과 기본점검' });
      await page.locator('textarea[name="symptom"]').fill('실제 고객 문의가 아닌 로컬 테스트입니다.');
      await page.locator('input[name="agree"]').check();
    };
    await fillBooking();
    await page.getByRole('button', { name: '예약 문의 접수', exact: true }).click();
    await page.locator('.form-msg.success').waitFor();
    assert.equal((await state()).mockBookings, before + 1);
    record('Ordinary date completes through memory-only saver');
    await page.route('**/api/holidays?*', route => route.fulfill({ status: 503, json: { message: 'simulated public holiday outage' } }));
    await page.reload({ waitUntil: 'networkidle' });
    for (let i = 0; i < 24 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2027년 1월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
    for (const date of ['2027-01-01','2027-01-02','2027-01-03']) assert.equal(await page.locator(`[data-date="${date}"]`).isDisabled(), true);
    await page.locator('[data-date="2027-01-04"]').click(); await fillBooking();
    const beforePublicOutage = (await state()).mockBookings;
    await page.getByRole('button', { name: '예약 문의 접수', exact: true }).click();
    await page.locator('.form-msg.success').waitFor();
    assert.equal((await state()).mockBookings, beforePublicOutage + 1);
    // Whole lunar legal periods and their substitute day remain closed offline.
    await page.reload({ waitUntil: 'networkidle' });
    for (let i = 0; i < 24 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2027년 2월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
    for (const day of ['06','07','08','09']) assert.equal(await page.locator(`[data-date="2027-02-${day}"]`).isDisabled(), true);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator('.closure-date-field').screenshot({ path: `${output}/festival-1440.png`, style: 'header,.mobile-cta,.skip{visibility:hidden!important}' });
    await page.setViewportSize({ width: 390, height: 1000 });
    await page.locator('.closure-date-field').screenshot({ path: `${output}/festival-390.png`, style: 'header,.mobile-cta,.skip{visibility:hidden!important}' });
    for (let i = 0; i < 12 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2027년 9월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
    for (const day of ['14','15','16']) assert.equal(await page.locator(`[data-date="2027-09-${day}"]`).isDisabled(), true);
    assert.equal(await page.locator('[data-date="2027-09-13"]').isEnabled(), true);
    assert.equal(await page.locator('[data-date="2027-09-17"]').isEnabled(), true);
    await page.locator('.closure-date-field').screenshot({ path: `${output}/chuseok-390.png`, style: 'header,.mobile-cta,.skip{visibility:hidden!important}' });
    for (let i = 0; i < 12 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2028년 1월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
    assert.equal(await page.locator('.closure-calendar-grid button:enabled').count(), 0);
    assert.match(await page.locator('#closure-date-status').innerText(), /공식 발표 후/);
    assert.doesNotMatch(await page.locator('[data-date="2028-01-02"]').innerText(), /임시휴무/);
    await page.unroute('**/api/holidays?*');
    record('Public holiday outage leaves ordinary dates bookable; Sundays, all holiday types, whole Seollal/Chuseok periods stay closed; unannounced future years are not guessed and Jan 2 never recurs as a manual closure');
    // Real administration component, backed exclusively by a local memory adapter.
    const admin = await context.newPage();
    for (const width of [1440,390,320]) {
      await admin.setViewportSize({ width, height: 1000 });
      await admin.goto(base + '/preview/admin/', { waitUntil: 'networkidle' });
      await admin.locator('.admin-row').first().waitFor();
      await admin.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
      assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `admin overflow ${width}`);
      if ([1440,390].includes(width)) await admin.screenshot({ path: `${output}/admin-${width}.png`, fullPage: true });
    }
    await admin.getByRole('button', { name: '휴무일 등록', exact: true }).click();
    await admin.locator('input[name="start_date"]').fill('2027-01-05');
    await admin.locator('input[name="end_date"]').fill('2027-01-04');
    await admin.locator('textarea[name="message"]').fill('로컬 기간 휴무 테스트');
    await admin.getByRole('button', { name: '저장', exact: true }).click();
    await admin.getByText('종료일은 시작일보다 빠를 수 없습니다.', { exact: true }).waitFor();
    assert.equal((await state()).closures.length, initial.closures.length);
    await admin.locator('input[name="end_date"]').fill('2027-01-07');
    await admin.getByRole('button', { name: '저장', exact: true }).click();
    await admin.locator('.admin-row').filter({ hasText: '로컬 기간 휴무 테스트' }).waitFor();
    const periodRow = admin.locator('.admin-row').filter({ hasText: '로컬 기간 휴무 테스트' });
    await periodRow.getByRole('button', { name: '수정', exact: true }).click();
    await admin.locator('textarea[name="message"]').fill('로컬 수정 테스트 <img src=x onerror=alert(1)>');
    await admin.getByRole('button', { name: '저장', exact: true }).click();
    const updatedRow = admin.locator('.admin-row').filter({ hasText: '로컬 수정 테스트' });
    await updatedRow.waitFor(); assert.equal(await updatedRow.locator('img').count(), 0);
    await page.reload({ waitUntil: 'networkidle' });
    for (let i = 0; i < 24 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2027년 1월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
    for (const d of ['05','06','07']) assert.equal(await page.locator(`[data-date="2027-01-${d}"]`).isDisabled(), true);
    assert.equal(await page.locator('[data-date="2027-01-04"]').isEnabled(), true);
    // The SQL seed remains untouched. Only delete the new in-memory test row.
    admin.once('dialog', dialog => dialog.accept());
    await updatedRow.getByRole('button', { name: '삭제', exact: true }).click();
    await updatedRow.waitFor({ state: 'detached' });
    assert.deepEqual((await state()).closures, initial.closures);
    record('Admin create/update/delete and reversed-period validation; range selection blocked; HTML escaped');
    // Keep an ordinary date selected, then lose the public closure endpoint.
    await page.reload({ waitUntil: 'networkidle' });
    for (let i = 0; i < 24 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2027년 1월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
    await page.locator('[data-date="2027-01-04"]').click();
    await fillBooking();
    const beforeOutage = (await state()).mockBookings;
    await page.locator('input[name="agree"]').uncheck();
    await page.getByRole('button', { name: '예약 문의 접수', exact: true }).click();
    assert.equal((await state()).mockBookings, beforeOutage);
    assert.match(await page.locator('.form-msg').innerText(), /개인정보 동의/);
    await page.locator('input[name="agree"]').check();
    let attemptedPosts = 0;
    const countPost = request => { if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/booking') attemptedPosts++; };
    page.on('request', countPost);
    await page.route('**/api/closures', route => route.fulfill({ status: 503, json: { message: 'local simulated outage' } }));
    await page.getByRole('button', { name: '예약 문의 접수', exact: true }).click();
    await page.locator('.form-msg').filter({ hasText: '휴무일 정보를 확인하지 못해 접수하지 않았습니다.' }).waitFor();
    await page.getByRole('button', { name: '다시 확인', exact: true }).waitFor();
    assert.equal(await page.locator('.closure-calendar-grid button:enabled').count(), 0);
    assert.equal(attemptedPosts, 0); assert.equal((await state()).mockBookings, beforeOutage);
    assert.equal(await page.locator('input[name="name"]').inputValue(), '로컬 테스트');
    assert.equal(await page.locator('input[name="date"]').inputValue(), '2027-01-04');
    assert.equal(await page.locator('input[name="phone"]').isEnabled(), true);
    await page.unroute('**/api/closures');
    await page.getByRole('button', { name: '다시 확인', exact: true }).click();
    await page.locator('.closure-calendar-grid button:enabled').first().waitFor();
    await page.getByRole('button', { name: '예약 문의 접수', exact: true }).click();
    await page.locator('.form-msg.success').waitFor();
    assert.equal(attemptedPosts, 1); assert.equal((await state()).mockBookings, beforeOutage + 1);
    page.off('request', countPost);
    record('Missing consent prevents submission; manual closure database outage preserves input and blocks booking POST; recovery succeeds once');
    // The booking server may independently fail lookup after the browser read succeeds.
    await page.reload({ waitUntil: 'networkidle' });
    for (let i = 0; i < 24 && !(await page.locator('.closure-calendar-head strong').innerText()).includes('2027년 1월'); i++) await page.getByRole('button', { name: '다음 달', exact: true }).click();
    await page.locator('[data-date="2027-01-04"]').click(); await fillBooking();
    let failedPayload;
    await page.route('**/api/booking', route => {
      if (route.request().method() !== 'POST') return route.continue();
      failedPayload = route.request().postDataJSON();
      return route.fulfill({ status: 503, json: { ok: false, message: '휴무일 정보를 확인하지 못해 접수하지 않았습니다. 입력 내용을 유지했습니다. 잠시 후 다시 시도해 주세요.' } });
    });
    const beforeServerFailure = (await state()).mockBookings;
    await page.getByRole('button', { name: '예약 문의 접수', exact: true }).click();
    await page.locator('.form-msg').filter({ hasText: '휴무일 정보를 확인하지 못해' }).waitFor();
    assert.equal((await state()).mockBookings, beforeServerFailure);
    assert.equal(await page.locator('input[name="name"]').inputValue(), '로컬 테스트');
    await page.unroute('**/api/booking');
    const retryRequest = page.waitForRequest(request => request.method() === 'POST' && new URL(request.url()).pathname === '/api/booking');
    await page.getByRole('button', { name: '예약 문의 접수', exact: true }).click();
    assert.deepEqual((await retryRequest).postDataJSON(), failedPayload);
    await page.locator('.form-msg.success').waitFor();
    assert.equal((await state()).mockBookings, beforeServerFailure + 1);
    record('Server-side 503 never reports success; retry preserves the receipt and payload and succeeds once after recovery');
    // Verify the live tab auto-hides the notice at the KST boundary, without reloading.
    const expiry = await context.newPage();
    const boundary = new Date('2027-01-02T14:59:59.000Z');
    await expiry.clock.install({ time: boundary });
    await expiry.route('**/api/closures', route => route.fulfill({ json: { closures: initial.closures, serverNow: boundary.toISOString() } }));
    await expiry.goto(base + '/', { waitUntil: 'networkidle' });
    await expiry.locator('[data-closure-notices]:visible').waitFor();
    await expiry.clock.fastForward(2000);
    assert.equal(await expiry.locator('[data-closure-notices]').isHidden(), true);
    record('Open tab hides the banner automatically at 2027-01-03 00:00 KST');
    // Verify the actual admin shell still requires authentication.
    await page.goto(base + '/admin/', { waitUntil: 'networkidle' });
    await page.locator('#admin-login').waitFor();
    assert.equal(await page.locator('#admin-closures').count(), 0);
    record('Unauthenticated /admin/ continues to show login only');
    assert.deepEqual(forbidden, []);
    assert.deepEqual(errors, []);
    fs.writeFileSync(`${output}/report.json`, JSON.stringify({ checks, layouts, browserErrors: errors, externalWrites: forbidden, databaseWrites: 0, finalLocalState: await state() }, null, 2));
    console.log('PASS No browser errors or external write requests');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
