import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayClosures, bundledHolidayYear } from '../holidays-shared.js';
import { parseHolidayPage, isPublishedHolidayYear } from '../server/holiday-source.js';
import { createHolidayProvider, createHolidaysHandler } from '../server/holidays.js';
import { createHandler, policy, ticket } from '../server/booking.js';
const source = year => readFileSync(new URL(`./fixtures/kasi-${year}.html`, import.meta.url), 'utf8');
const original = source(2027);
const single = { start_date: '2027-01-02', end_date: '2027-01-02', message: '하루 임시휴무', enabled: true };
const env = { BOOKING_APPS_SCRIPT_URL: 'test-only', BOOKING_WEBHOOK_SECRET: 'test-only' };
const response = () => ({ headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
async function submit(date, readHolidays, closures = [single]) {
  let saves = 0;
  const handler = createHandler({ env, readClosures: async () => closures, readHolidays, save: async () => { saves++; } });
  const res = response();
  await handler({ method: 'POST', headers: { origin: 'https://www.jangseongcar.com', 'content-type': 'application/json' }, body: { ...ticket(env), policyVersion: policy(env).version, name: '오프라인 테스트', phone: '01000000000', car: '테스트', year: '', service: '엔진오일과 기본점검', date, symptom: '오프라인 테스트', agree: true } }, res);
  return { res, saves };
}
test('weekly Sundays are computed by the Korean calendar date and ordinary Saturdays stay open', () => {
  for (const date of ['2027-01-03','2027-01-10','2028-01-02','2030-06-02']) assert.ok(dayClosures([], date).some(row => row.type === 'weekly'));
  assert.equal(dayClosures([], '2027-01-09').length, 0);
  assert.equal(dayClosures([], '2027-01-04').length, 0);
});
test('manual 2027-01-02 does not recur in another year; overlaps retain distinct types', () => {
  assert.deepEqual(dayClosures([single], '2027-01-02').map(row => row.type), ['custom']);
  assert.ok(!dayClosures([single], '2028-01-02').some(row => row.type === 'custom'));
  const overlap = { ...single, start_date: '2027-02-07', end_date: '2027-02-07' };
  assert.deepEqual(dayClosures([overlap], '2027-02-07').map(row => row.type), ['custom','public','weekly']);
});
test('KASI source expands whole Seollal and Chuseok ranges and substitute days for different years', () => {
  assert.equal(parseHolidayPage(original, 2027).holidays.length, 24);
  for (const date of ['2027-02-06','2027-02-07','2027-02-08','2027-02-09','2027-09-14','2027-09-15','2027-09-16']) assert.ok(dayClosures([], date).some(row => row.type === 'public'), date);
  for (const date of ['2028-01-26','2028-01-27','2028-01-28','2028-10-02','2028-10-03','2028-10-04','2028-10-05']) assert.ok(dayClosures([], date, parseHolidayPage(source(2028), 2028)).some(row => row.type === 'public'), date);
  assert.ok(!dayClosures([], '2027-09-13').length); assert.ok(!dayClosures([], '2027-09-17').length);
});
test('commemorative days are ignored and malformed, wrong-year or incomplete pages never replace the cache', () => {
  assert.equal(dayClosures([], '2027-04-05').length, 0);
  for (const html of ['<html>Provider unavailable</html>', original.replace('2027년 달력자료','2028년 달력자료'), original.replace('2월 6일~ 2월 8일','2월 7일')]) assert.throws(() => parseHolidayPage(html, 2027));
});
test('provider adopts a newly announced temporary public holiday and keeps it across later outages', async () => {
  let clock = 0, unavailable = false, calls = 0;
  const updated = original.replace('</tbody>', '<tr><td>임시공휴일</td><td>7월 20일 (화)</td><td></td><td></td></tr></tbody>');
  const read = createHolidayProvider({ now: () => clock, request: async () => { calls++; if (unavailable) throw Error('offline'); return { ok: true, text: async () => updated }; } });
  const first = await read(2027);
  assert.ok(dayClosures([], '2027-07-20', first).some(row => row.type === 'public'));
  unavailable = true; clock += 301000;
  const cached = await read(2027);
  assert.equal(cached.syncStatus, 'cached');
  assert.ok(dayClosures([], '2027-07-20', cached).some(row => row.type === 'public'));
  assert.equal(calls, 2);
});
test('cold-start provider failure and timeout fall back to the bundled calendar without failing normal bookings', async () => {
  const failed = createHolidayProvider({ request: async () => { throw Error('simulated public source outage'); } });
  const stalled = createHolidayProvider({ timeout: 10, request: () => new Promise(() => {}) });
  assert.equal((await stalled(2027)).holidays.length, 24);
  assert.equal((await submit('2027-01-04', failed)).res.code, 200);
  assert.equal((await submit('2027-01-09', failed)).saves, 1);
  for (const date of ['2027-01-02','2027-01-03','2027-02-06','2027-02-07','2027-02-08','2027-02-09','2027-09-14','2027-09-15','2027-09-16','2027-05-03']) {
    const result = await submit(date, failed); assert.equal(result.res.code, 422, date); assert.equal(result.saves, 0);
  }
});
test('even an unexpected holiday-loader exception falls back instead of returning 503', async () => {
  const read = async () => { throw Error('unexpected loader failure'); };
  assert.equal((await submit('2027-01-04', read)).saves, 1);
  assert.equal((await submit('2027-02-09', read)).res.code, 422);
});
test('holiday endpoint serves a useful cached calendar on upstream failure and disallows writes', async () => {
  const handler = createHolidaysHandler({ read: async () => { throw Error('offline'); } });
  const res = response(); await handler({ method: 'GET', url: '/api/holidays?year=2027' }, res);
  assert.equal(res.code, 200); assert.equal(res.body.holidays.length, 24); assert.equal(res.headers['Cache-Control'], 'no-store');
  const denied = response(); await handler({ method: 'POST', url: '/api/holidays?year=2027' }, denied); assert.equal(denied.code, 405);
  assert.equal(bundledHolidayYear(2027).year, 2027);
});
test('unannounced years are distinguished from network outages and never treated as confirmed dates', async () => {
  const read = async year => bundledHolidayYear(year);
  const future = await submit('2028-02-01', read);
  assert.equal(future.res.code, 422); assert.equal(future.saves, 0);
  assert.match(future.res.body.message, /아직 공식 발표되지/);
  assert.equal(bundledHolidayYear(2027).published, true);
  assert.equal(bundledHolidayYear(2028).published, false);
  assert.equal(isPublishedHolidayYear('<h2 class="boardlist_tit">2028년 월력요항</h2><a href="https://www.gwanbo.go.kr/example">관보</a>', 2028), true);
  assert.equal(isPublishedHolidayYear('<h2 class="boardlist_tit">2027년 월력요항</h2><a href="https://www.gwanbo.go.kr/example">관보</a>', 2028), false);
});
test('a future year activates automatically after the publication page and full calendar become available', async () => {
  const publication = '<h2 class="boardlist_tit">2028년 월력요항</h2><a href="https://www.gwanbo.go.kr/example">관보</a>';
  const read = createHolidayProvider({ request: async url => ({ ok: true, text: async () => String(url).includes('/almanac?') ? publication : source(2028) }) });
  const calendar = await read(2028);
  assert.equal(calendar.published, true); assert.equal(calendar.syncStatus, 'live');
  assert.equal((await submit('2028-02-01', async () => calendar)).res.code, 200);
  assert.equal((await submit('2028-10-05', async () => calendar)).res.code, 422);
});
