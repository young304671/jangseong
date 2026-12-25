import { bundledHolidayYear } from '../holidays-shared.js';
import { parseHolidayPage, holidaySourceUrl, holidayPublicationUrl, isPublishedHolidayYear } from './holiday-source.js';
const TTL = 5 * 60 * 1000;
export function createHolidayProvider({ request = fetch, now = Date.now, timeout = 1500 } = {}) {
  const cache = new Map(), pending = new Map();
  return async function readYear(year) {
    year = Number(year);
    if (!Number.isInteger(year) || year < 2021 || year > 2100) throw new Error('Invalid holiday year');
    const previous = cache.get(year);
    if (previous && now() - previous.checkedAt < (previous.syncStatus === 'live' ? TTL : 60000)) return previous;
    if (pending.has(year)) return pending.get(year);
    const task = (async () => {
      const fallback = previous || { ...bundledHolidayYear(year), syncStatus: 'bundled' };
      // Race the request as well as using AbortSignal: a stalled provider must
      // never hold the existing booking pipeline open indefinitely.
      let timer;
      try {
        const operation = async () => {
          if (!fallback.published) {
            const publication = await request(holidayPublicationUrl(year), { signal: AbortSignal.timeout(timeout), cache: 'no-store', redirect: 'error' });
            if (!publication.ok || !isPublishedHolidayYear(await publication.text(), year)) throw new Error('Holiday year is not officially published');
          }
          const response = await request(holidaySourceUrl(year), { signal: AbortSignal.timeout(timeout), cache: 'no-store', redirect: 'error' });
          if (!response.ok) throw new Error('Holiday source unavailable');
          const html = await response.text();
          if (html.length > 1500000) throw new Error('Holiday source too large');
          return { ...parseHolidayPage(html, year), published: true, publicationSource: holidayPublicationUrl(year), retrievedAt: new Date(now()).toISOString(), syncStatus: 'live', checkedAt: now() };
        };
        const value = await Promise.race([operation(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Holiday refresh timed out')), timeout); })]);
        cache.set(year, value); return value;
      } catch {
        const value = { ...fallback, syncStatus: fallback.holidays.length ? 'cached' : 'unavailable', checkedAt: now() };
        cache.set(year, value); return value;
      } finally { clearTimeout(timer); pending.delete(year); }
    })();
    pending.set(year, task); return task;
  };
}
export const readHolidayYear = createHolidayProvider();
export function createHolidaysHandler({ read = readHolidayYear } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ message: '조회만 가능합니다.' }); }
    const year = new URL(req.url, 'http://localhost').searchParams.get('year');
    if (!/^20\d{2}$/.test(year || '')) return res.status(400).json({ message: '조회할 연도를 확인해 주세요.' });
    try { return res.status(200).json(await read(Number(year))); }
    catch { return res.status(200).json({ ...bundledHolidayYear(year), syncStatus: 'cached' }); }
  };
}
