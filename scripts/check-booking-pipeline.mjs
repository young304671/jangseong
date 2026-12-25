import { bundledHolidayYear } from '../holidays-shared.js';
// Offline compatibility test of the real server -> webhook adapter -> existing
// Apps Script intake/notification worker. Every Google API below is an in-memory stub.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { createHandler, policy, ticket } from '../server/booking.js';
import { saveWithAppsScript } from '../server/apps-script.js';

if (!process.argv[2]) throw new Error('Pass the existing BookingIntake.gs path. This script never deploys or modifies it.');
const code = readFileSync(resolve(process.argv[2]), 'utf8');
globalThis.fetch = () => { throw new Error('External network is prohibited in this test'); };
const checks = [];
function runtime() {
  const rows = [Array(13).fill('').concat(['접수 ID','관리자 알림 상태','관리자 알림 기록'])];
  const props = new Map([['BOOKING_WEBHOOK_SECRET','test-only']]);
  const mails = []; let locked = false;
  const range = (r, c, h = 1, w = 1) => ({
    getValues: () => rows.slice(r - 1, r - 1 + h).map(row => row.slice(c - 1, c - 1 + w)),
    setValues(values) { for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) rows[r - 1 + i][c - 1 + j] = values[i][j]; return this; },
    createTextFinder(value) { return { matchEntireCell() { return this; }, useRegularExpression() { return this; }, findNext() { const i = rows.findIndex((row, index) => index > 0 && row[13] === value); return i < 0 ? null : { getRow: () => i + 1 }; } }; },
  });
  const sheet = { getLastRow: () => rows.length, getRange: range, getSheetId: () => 678343994, getParent: () => ({ getUrl: () => 'https://example.invalid/local-sheet' }), appendRow: row => rows.push(row) };
  const context = vm.createContext({
    Date, console: { error() {}, log() {} }, bookingSheet_: () => sheet,
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => props.get(key), setProperty: (key, value) => props.set(key, value) }) },
    LockService: { getScriptLock: () => ({ waitLock() { locked = true; }, tryLock() { locked = true; return true; }, releaseLock() { locked = false; } }) },
    SpreadsheetApp: { flush() {} },
    Utilities: { formatDate(date, zone) { assert.equal(zone, 'Asia/Seoul'); return new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 19).replace('T', ' '); } },
    MailApp: { sendEmail(mail) { assert.equal(locked, false); mails.push(mail); }, getRemainingDailyQuota: () => 100 },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: body => ({ body, setMimeType() { return this; } }) },
  });
  vm.runInContext(code, context);
  return { rows, mails, drain: () => context.processBookingNotifications(), post: payload => JSON.parse(context.doPost({ postData: { contents: JSON.stringify(payload) } }).body) };
}
const env = { BOOKING_APPS_SCRIPT_URL: 'https://script.google.com/macros/s/offline-test/exec', BOOKING_WEBHOOK_SECRET: 'test-only' };
const closure = { start_date: '2027-01-02', end_date: '2027-01-02', enabled: true, message: '2027년 1월 2일(토)은 휴무입니다.' };
function harness() {
  const script = runtime(); let unavailable = false, publicUnavailable = false, webhookCalls = 0; const payloads = [];
  const handler = createHandler({ readHolidays: async year => { if (publicUnavailable) throw Error('offline public holiday source outage'); return bundledHolidayYear(year); }, env, readClosures: async () => { if (unavailable) throw Error('offline simulated manual closure lookup failure'); return [closure]; }, save: data => saveWithAppsScript(data, env, async (url, options) => {
    webhookCalls++;
    assert.equal(url.hostname, 'script.google.com'); assert.equal(options.method, 'POST');
    assert.equal(options.headers['Content-Type'], 'text/plain;charset=utf-8');
    const payload = JSON.parse(options.body); payloads.push(payload);
    assert.deepEqual(Object.keys(payload).sort(), ['requestId','name','phone','car','service','date','symptom','year','agree','secret'].sort());
    return { ok: true, json: async () => script.post(payload) };
  }) });
  const body = () => ({ ...ticket(env), policyVersion: policy(env).version, name: 'LOCAL_PRIVATE_NAME', phone: '01000000000', car: 'LOCAL_TEST_CAR', year: '2020', service: '엔진오일과 기본점검', date: '2027-01-04', symptom: 'LOCAL_PRIVATE_SYMPTOM', agree: true });
  const call = async payload => {
    const response = { setHeader() {}, status(code) { this.code = code; return this; }, json(value) { this.body = value; return this; } };
    await handler({ method: 'POST', headers: { origin: 'https://www.jangseongcar.com', 'content-type': 'application/json' }, body: payload }, response);
    return response;
  };
  return { script, call, body, payloads, failLookup(value) { unavailable = value; }, failPublicLookup(value) { publicUnavailable = value; }, get webhookCalls() { return webhookCalls; } };
}
function pass(value) { checks.push(value); console.log('PASS ' + value); }

{
  const h = harness(), body = h.body();
  assert.equal((await h.call(body)).code, 200);
  assert.equal(h.script.rows.length, 2); assert.equal(h.script.mails.length, 0);
  assert.equal(h.script.rows[1][1], body.name); assert.equal(h.script.rows[1][2], "'" + body.phone);
  assert.equal(h.script.rows[1][6], body.date); assert.equal(h.script.rows[1][8], '동의');
  h.script.drain(); h.script.drain();
  assert.equal(h.script.mails.length, 1); assert.equal(h.script.rows[1][14], '발송 완료');
  const mail = h.script.mails[0];
  assert.equal(mail.subject, '[장성카센터 예약문의] 새 문의가 접수되었습니다');
  for (const secret of [body.name, body.phone, body.symptom, body.requestId, 'test-only']) assert.ok(!mail.body.includes(secret));
  assert.equal((await h.call(body)).code, 200); h.script.drain();
  assert.equal(h.script.rows.length, 2); assert.equal(h.script.mails.length, 1);
  pass('Normal weekday preserves webhook fields, consent, phone text, one memory Sheet row and one simulated email; retry does not duplicate');
}
{
  const h = harness();
  assert.equal((await h.call({ ...h.body(), date: '2027-01-02' })).code, 422);
  h.script.drain(); assert.equal(h.webhookCalls, 0); assert.equal(h.script.rows.length, 1); assert.equal(h.script.mails.length, 0);
  pass('Closure is rejected before the webhook, Sheet or notification worker receives a booking');
}
{
  const h = harness(), body = h.body(); h.failLookup(true);
  const result = await h.call(body);
  assert.equal(result.code, 503); assert.match(result.body.message, /접수하지 않았습니다/);
  assert.equal(h.webhookCalls, 0); assert.equal(h.script.rows.length, 1); assert.equal(h.script.mails.length, 0);
  h.failLookup(false); assert.equal((await h.call(body)).code, 200); h.script.drain();
  assert.equal(h.webhookCalls, 1); assert.equal(h.script.rows.length, 2); assert.equal(h.script.mails.length, 1);
  pass('Manual closure database outage blocks a normal weekday (503), with zero downstream calls; recovery accepts the same receipt exactly once');
}
{
  const h = harness(); h.failPublicLookup(true);
  for (const date of ['2027-01-03','2027-02-06','2027-02-07','2027-02-08','2027-02-09','2027-09-14','2027-09-15','2027-09-16']) assert.equal((await h.call({ ...h.body(), date })).code, 422);
  assert.equal(h.webhookCalls, 0);
  const body = h.body(); assert.equal((await h.call(body)).code, 200); h.script.drain();
  assert.equal(h.script.rows.length, 2); assert.equal(h.script.mails.length, 1);
  assert.equal((await h.call(body)).code, 200); h.script.drain();
  assert.equal(h.script.rows.length, 2); assert.equal(h.script.mails.length, 1);
  pass('Public holiday lookup outage preserves normal weekday storage and one simulated email, while Sundays and whole legal festival periods remain blocked');
}
{
  const h = harness();
  for (const [change, status] of [[{ agree: false }, 400], [{ policyVersion: 'stale' }, 409]]) assert.equal((await h.call({ ...h.body(), ...change })).code, status);
  assert.equal(h.webhookCalls, 0); assert.equal(h.script.rows.length, 1); assert.equal(h.script.mails.length, 0);
  pass('Missing consent and stale privacy policy stop the request before storage or email');
}
mkdirSync('verification/closures', { recursive: true });
writeFileSync('verification/closures/booking-pipeline-report.json', JSON.stringify({ checks, realNetworkCalls: 0, realSheetWrites: 0, realEmails: 0, sqlStatements: 0 }, null, 2));
