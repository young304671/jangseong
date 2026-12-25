import { validDate } from '../closures-shared.js';
export const holidaySourceUrl = year => `https://astro.kasi.re.kr/kor/life/post/calendarData?year=${year}`;
export const holidayPublicationUrl = year => `https://astro.kasi.re.kr/kor/life/post/almanac?year=${year}`;
const text = value => value.replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export function isPublishedHolidayYear(html, year) {
  const heading = html.match(/<h2[^>]*class="boardlist_tit"[^>]*>([\s\S]*?)<\/h2>/i);
  return Boolean(heading && text(heading[1]) === `${year}년 월력요항` && /https:\/\/(?:www\.)?gwanbo\.go\.kr\//i.test(html));
}

// Read only the provider's holiday table, never commemorative days or solar terms.
export function parseHolidayPage(html, year) {
  const heading = html.match(/<h2[^>]*class="boardlist_tit"[^>]*>([\s\S]*?)<\/h2>/i);
  if (!heading || !text(heading[1]).includes(`${year}년 달력자료`)) throw new Error('Holiday year does not match');
  const table = html.match(/<h2[^>]*>\s*국경일과\s*공휴일\s*<\/h2>[\s\S]*?<table\b[^>]*>([\s\S]*?)<\/table>/i)?.[1];
  if (!table) throw new Error('Official holiday table is missing');
  const days = new Map();
  for (const row of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell => text(cell[1]));
    if (!cells.length) continue;
    if (cells.length % 2) throw new Error('Invalid holiday table row');
    for (let i = 0; i < cells.length; i += 2) {
      if (!cells[i] && !cells[i + 1]) continue;
      // The provider marks non-holiday national days with two stars.
      if ((cells[i].match(/\*/g) || []).length >= 2) continue;
      const name = cells[i].replace(/\*/g, '').trim();
      const dates = [...cells[i + 1].matchAll(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/g)];
      if (!name || name.length > 100 || !dates.length || dates.length > 2) throw new Error('Invalid holiday dates');
      const date = part => `${year}-${part[1].padStart(2, '0')}-${part[2].padStart(2, '0')}`;
      const start = date(dates[0]), end = date(dates.at(-1));
      if (!validDate(start) || !validDate(end) || start > end || (Date.parse(end) - Date.parse(start)) / 86400000 > 6) throw new Error('Invalid holiday range');
      for (let time = Date.parse(start); time <= Date.parse(end); time += 86400000) {
        const key = new Date(time).toISOString().slice(0, 10);
        const names = days.get(key) || []; if (!names.includes(name)) names.push(name); days.set(key, names);
      }
    }
  }
  const holidays = [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, names]) => ({ date, names }));
  // Reject error/login pages, truncated tables and accidental empty responses.
  if (holidays.length < 15 || holidays.length > 80 || !days.has(`${year}-01-01`) || !days.has(`${year}-12-25`)) throw new Error('Incomplete holiday calendar');
  for (const festival of ['설날', '추석']) {
    if (holidays.filter(day => day.names.includes(festival)).length !== 3) throw new Error('Incomplete legal festival period');
  }
  return { year, holidays, source: holidaySourceUrl(year) };
}
