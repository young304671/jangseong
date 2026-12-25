import { holidaySnapshots } from './holiday-data.js';
import { closureOn, validDate } from './closures-shared.js';
export const closureTypes = { weekly: '정기휴무', public: '공휴일', custom: '임시휴무' };
export const bundledHolidayYear = year => holidaySnapshots[year] || { year: Number(year), holidays: [], source: '', published: false, retrievedAt: null };
export function dayClosures(rows, date, calendar = bundledHolidayYear(date?.slice(0, 4))) {
  if (!validDate(date)) return [];
  const result = [];
  const custom = closureOn(rows, date);
  if (custom) result.push({ type: 'custom', label: '임시휴무', message: custom.message });
  const holiday = calendar.holidays.find(day => day.date === date);
  if (holiday) result.push({ type: 'public', label: '공휴일', message: holiday.names.join(' · ') });
  if (new Date(`${date}T00:00:00Z`).getUTCDay() === 0) result.push({ type: 'weekly', label: '정기휴무', message: '매주 일요일 정기휴무입니다.' });
  return result;
}
