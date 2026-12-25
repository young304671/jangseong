import { bundledHolidayYear } from '../holidays-shared.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { koreanDate, validDate, validateClosure, closureOn, upcomingClosures } from '../closures-shared.js';
import { loadClosures, createClosuresHandler } from '../server/closures.js';
import { closureMessageHtml } from '../closures-client.js';
import { createHandler, ticket, policy } from '../server/booking.js';
const single = { id: 'test-closure', start_date: '2027-01-02', end_date: '2027-01-02', enabled: true, message: '2027년 1월 2일(토)은 휴무입니다. 방문 및 정비 예약에 참고 부탁드립니다.' };
test('notice emphasizes the original date and closure text without interpreting administrator HTML', () => {
  const html = closureMessageHtml(single.message);
  assert.ok(html.includes('<strong class="closure-emphasis">2027년 1월 2일(토)</strong>'));
  assert.ok(html.includes('<strong class="closure-emphasis">휴무입니다</strong>'));
  assert.equal(html.replace(/<[^>]+>/g, ''), single.message);
  const escaped = closureMessageHtml('<img src=x onerror=alert(1)>\n휴무');
  assert.ok(!escaped.includes('<img')); assert.ok(escaped.includes('&lt;img')); assert.ok(escaped.includes('<br>'));
});
const env = { BOOKING_APPS_SCRIPT_URL: 'test-only', BOOKING_WEBHOOK_SECRET: 'test-only' };
const response = () => ({ headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(code) { this.code = code; return this; }, json(value) { this.body = value; return this; } });
async function booking(date, readClosures = async () => [single]) {
  let saved = 0;
  const res = response();
  const body = { ...ticket(env), name: '로컬 테스트', phone: '01000000000', car: '테스트', year: '', service: '엔진오일과 기본점검', date, symptom: '테스트', agree: true, policyVersion: policy(env).version };
  await createHandler({ readHolidays: async year => bundledHolidayYear(year), env, readClosures, save: async () => { saved++; } })({ method: 'POST', headers: { origin: 'https://www.jangseongcar.com', 'content-type': 'application/json' }, body }, res);
  return { res, saved };
}
test('banner expires exactly at the next midnight in Korea, including year boundary', () => {
  assert.equal(koreanDate(new Date('2027-01-02T14:59:59.999Z')), '2027-01-02');
  assert.equal(upcomingClosures([single], koreanDate(new Date('2027-01-02T14:59:59.999Z'))).length, 1);
  assert.equal(upcomingClosures([single], koreanDate(new Date('2027-01-02T15:00:00.000Z'))).length, 0);
  assert.equal(koreanDate(new Date('2026-12-31T15:00:00Z')), '2027-01-01');
  assert.equal(upcomingClosures([single], '2026-12-25').length, 1);
});
test('single date, inclusive period, overlapping closures and disabled records', () => {
  const period = { ...single, start_date: '2026-12-31', end_date: '2027-01-03' };
  for (const date of ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']) assert.ok(closureOn([period, single], date));
  for (const date of ['2026-12-30', '2027-01-04']) assert.equal(closureOn([period], date), undefined);
  assert.equal(closureOn([{ ...single, enabled: false }], single.start_date), undefined);
  assert.equal(upcomingClosures([{ ...single, enabled: false }], '2026-12-25').length, 0);
});
test('invalid dates, reversed periods and empty/oversized messages fail validation', () => {
  for (const value of ['2027-02-29', '2027-02-30', '2027-1-02', '0000-01-01', '2027-13-01', '']) assert.equal(validDate(value), false);
  assert.equal(validDate('2028-02-29'), true);
  for (const change of [{ end_date: '2027-01-01' }, { message: '  ' }, { message: 'a'.repeat(501) }, { start_date: '2027-02-30' }]) assert.throws(() => validateClosure({ ...single, ...change }));
});
test('direct requests for closures return 422 before any Sheets/email saver runs', async () => {
  const { res, saved } = await booking('2027-01-02');
  assert.equal(res.code, 422); assert.equal(saved, 0); assert.match(res.body.message, /다른 방문일/);
  const ordinary = await booking('2027-01-04');
  assert.equal(ordinary.res.code, 200); assert.equal(ordinary.saved, 1);
});
test('every request checks fresh data and a database outage prevents saving', async () => {
  let rows = [];
  const read = async () => rows;
  assert.equal((await booking('2027-01-02', read)).saved, 1);
  rows = [single];
  assert.equal((await booking('2027-01-02', read)).res.code, 422);
  const failure = await booking('2027-01-04', async () => { throw new Error('private-database-error'); });
  assert.equal(failure.res.code, 503); assert.equal(failure.saved, 0);
  assert.doesNotMatch(JSON.stringify(failure.res.body), /private-database-error/);
});
test('public closure endpoint is read-only and never caches stale notices', async () => {
  const handler = createClosuresHandler({ read: async () => [single], now: () => new Date('2026-12-25T00:00:00Z') });
  const res = response(); await handler({ method: 'GET' }, res);
  assert.equal(res.code, 200); assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.deepEqual(res.body, { closures: [single], serverNow: '2026-12-25T00:00:00.000Z' });
  const denied = response(); await handler({ method: 'POST' }, denied); assert.equal(denied.code, 405);
  const unavailable = response(); await createClosuresHandler({ read: async () => { throw Error('secret'); } })({ method: 'GET' }, unavailable);
  assert.equal(unavailable.code, 503); assert.doesNotMatch(JSON.stringify(unavailable.body), /secret/);
});
test('database reader only sends GET with a public key and paginates beyond 1000 closures', async () => {
  const urls = [];
  const rows = await loadClosures({ VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'public-test-key' }, async (url, options) => {
    urls.push(url); assert.equal(options.method, undefined); assert.equal(options.headers.apikey, 'public-test-key');
    assert.equal(url.searchParams.get('enabled'), 'eq.true'); assert.equal(options.cache, 'no-store');
    return { ok: true, json: async () => urls.length === 1 ? Array(1000).fill(single) : [single] };
  });
  assert.equal(rows.length, 1001); assert.equal(urls[1].searchParams.get('offset'), '1000');
  await assert.rejects(loadClosures({}, async () => { throw Error('must not run'); }), /not configured/);
});
