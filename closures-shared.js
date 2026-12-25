// Date-only values always represent calendar dates in Korea, inclusive at both ends.
export function koreanDate(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1900-01-01' && value <= '9999-12-31' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
export function validateClosure(value) {
  if (!validDate(value.start_date) || !validDate(value.end_date)) throw new Error('올바른 휴무 시작일과 종료일을 입력해 주세요.');
  if (value.end_date < value.start_date) throw new Error('종료일은 시작일보다 빠를 수 없습니다.');
  const message = String(value.message || '').trim();
  if (!message || message.length > 500) throw new Error('안내 문구는 1~500자로 입력해 주세요.');
  return { start_date: value.start_date, end_date: value.end_date, message, enabled: value.enabled === true };
}
export const closureOn = (rows, date) => rows.find(row => row.enabled && row.start_date <= date && date <= row.end_date);
export const upcomingClosures = (rows, today) => rows.filter(row => row.enabled && row.end_date >= today);
export const closurePeriod = row => row.start_date === row.end_date ? row.start_date : `${row.start_date} ~ ${row.end_date}`;
