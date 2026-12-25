import { koreanDate, validDate, validateClosure, upcomingClosures } from './closures-shared.js';
import { escapeHtml as esc } from './board-shared.js';
import { bundledHolidayYear, dayClosures } from './holidays-shared.js';
import { holidaySnapshots } from './holiday-data.js';

export function createClosureStore() {
  let rows = [], available = false, offset = 0, inFlight;
  const listeners = new Set();
  const calendars = Object.fromEntries(Object.entries(holidaySnapshots).map(([year, data]) => [year, { ...data, syncStatus: 'bundled' }]));
  const holidayRequests = new Map(), checkedYears = new Map();
  const calendar = year => calendars[year] || bundledHolidayYear(year);
  const state = () => ({ rows, available, today: koreanDate(new Date(Date.now() + offset)), calendars });
  function notify() { for (const listener of listeners) listener(state()); }
  async function refreshHolidays(year) {
    year = Number(year);
    if (holidayRequests.has(year)) return holidayRequests.get(year);
    if (Date.now() - (checkedYears.get(year) || 0) < 60000) return calendar(year);
    const task = (async () => {
      try {
        const response = await fetch(`/api/holidays?year=${year}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
        if (!response.ok) throw new Error();
        const value = await response.json();
        if (value.year !== year || !Array.isArray(value.holidays) || value.holidays.some(day => !validDate(day.date) || !day.date.startsWith(`${year}-`) || !Array.isArray(day.names) || day.names.some(name => typeof name !== 'string' || name.length > 100))) throw new Error();
        if (value.holidays.length) calendars[year] = value;
        else calendars[year] = { ...calendar(year), syncStatus: 'cached' };
      } catch { calendars[year] = { ...calendar(year), syncStatus: 'cached' }; }
      finally { checkedYears.set(year, Date.now()); holidayRequests.delete(year); notify(); }
      return calendar(year);
    })();
    holidayRequests.set(year, task); return task;
  }
  async function refresh() {
    if (inFlight) return inFlight;
    inFlight = (async () => {
      try {
        const response = await fetch('/api/closures', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.closures) || !Number.isFinite(Date.parse(data.serverNow))) throw new Error();
        data.closures.forEach(validateClosure);
        rows = data.closures; offset = Date.parse(data.serverNow) - Date.now(); available = true;
      } catch { available = false; }
      finally { inFlight = null; notify(); }
      return state();
    })();
    return inFlight;
  }
  const ready = refresh();
  refreshHolidays(Number(koreanDate().slice(0, 4)));
  // Re-render at KST midnight even when the network is unavailable. Refresh edits each minute.
  setInterval(notify, 1000);
  setInterval(refresh, 60000);
  setInterval(() => { for (const year of Object.keys(calendars)) refreshHolidays(year); }, 300000);
  const resume = () => { notify(); refresh(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
  window.addEventListener('focus', resume);
  return { ready, refresh, state, calendar, refreshHolidays, subscribe(listener) { listeners.add(listener); listener(state()); return () => listeners.delete(listener); } };
}

export function closureMessageHtml(message) {
  // Escape administrator text first. Only our own emphasis markup is rendered.
  return esc(message).replace(/\d{4}년\s*\d{1,2}월\s*\d{1,2}일(?:\s*\([월화수목금토일]\))?|\d{4}-\d{2}-\d{2}|휴무(?:입니다|일|기간)?/g, text => `<strong class="closure-emphasis">${text}</strong>`).replace(/\n/g, '<br>');
}

export function initClosureNotices(store) {
  let last = '';
  store.subscribe(({ rows, today }) => {
    const active = upcomingClosures(rows, today);
    const html = active.map(row => `<div class="closure-notice-item"><strong>휴무 안내</strong><p>${closureMessageHtml(row.message)}</p></div>`).join('');
    if (html === last) return;
    last = html;
    document.querySelectorAll('[data-closure-notices]').forEach(el => { el.hidden = !html; el.innerHTML = html; });
  });
}

export function initClosureCalendar(input, store) {
  const host = document.createElement('div');
  host.className = 'closure-date-picker';
  const label = input.closest('label');
  const field = document.createElement('div');
  field.className = 'closure-date-field';
  label.before(field); field.append(label, host);
  input.type = 'text'; input.readOnly = true; input.placeholder = '아래 달력에서 날짜를 선택해 주세요';
  input.setAttribute('aria-describedby', 'closure-date-status');
  let month, lastRender = '';
  function setMonth(date) { month = new Date(`${date.slice(0, 7)}-01T00:00:00Z`); }
  function render(force = false) {
    const state = store.state();
    if (!month) setMonth(input.value || state.today);
    const fingerprint = JSON.stringify([state, month.toISOString(), input.value]);
    if (!force && lastRender === fingerprint) return;
    lastRender = fingerprint;
    const closed = input.value && dayClosures(state.rows, input.value, calendarFor(input.value.slice(0, 4))).length;
    if (closed && !input.disabled) { input.value = ''; input.setCustomValidity('휴무일은 선택할 수 없습니다. 다른 날짜를 선택해 주세요.'); }
    const year = month.getUTCFullYear(), m = month.getUTCMonth();
    const count = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    const first = month.getUTCDay();
    const prefix = `${String(year).padStart(4, '0')}-${String(m + 1).padStart(2, '0')}`;
    host.innerHTML = `<div class="closure-calendar-head"><button type="button" data-month="-1" aria-label="이전 달" ${year <= 1900 && m === 0 ? 'disabled' : ''}>‹</button><strong aria-live="polite">${year}년 ${m + 1}월</strong><button type="button" data-month="1" aria-label="다음 달" ${year >= 9999 && m === 11 ? 'disabled' : ''}>›</button></div><div class="closure-calendar-grid" role="group" aria-label="희망 방문일 선택">${['일','월','화','수','목','금','토'].map(d => `<span class="calendar-weekday">${d}</span>`).join('')}${'<span aria-hidden="true"></span>'.repeat(first)}${Array.from({ length: count }, (_, i) => {
      const day = `${prefix}-${String(i + 1).padStart(2, '0')}`;
      const closures = dayClosures(state.rows, day, calendarFor(year));
      return `<button type="button" data-date="${day}" ${!state.available || !calendarFor(year).published || closures.length ? 'disabled' : ''} aria-label="${day}${closures.length ? ' ' + esc(closures.map(item => `${item.label}: ${item.message}`).join(' / ')) : ''}" aria-pressed="${input.value === day}" ${closures.length ? `class="calendar-closed calendar-${closures[0].type}" title="${esc(closures.map(item => `${item.label}: ${item.message}`).join(' / '))}"` : ''}>${i + 1}${closures.map(item => `<small class="holiday-kind-${item.type}">${item.label}</small>`).join('')}</button>`;
    }).join('')}</div><div class="closure-calendar-legend" aria-label="휴무 유형"><span class="holiday-kind-weekly">정기휴무 · 일요일</span><span class="holiday-kind-public">공휴일</span><span class="holiday-kind-custom">임시휴무</span></div><p id="closure-date-status" class="closure-date-status" role="status">${!state.available ? '임시휴무 정보를 확인 중이거나 연결할 수 없습니다. 확인 후 날짜를 선택할 수 있습니다.' : !calendarFor(year).published ? '해당 연도 공휴일 일정은 공식 발표 후 선택할 수 있습니다.' : closed ? '선택한 날짜가 휴무일로 변경되었습니다. 다른 날짜를 선택해 주세요.' : '정기휴무·공휴일·임시휴무 날짜는 선택할 수 없습니다.'}</p>${calendarFor(year).published && calendarFor(year).syncStatus === 'cached' ? '<p class="closure-date-status">보관된 공휴일 자료로 정상 이용할 수 있습니다.</p>' : ''}${!state.available ? '<button type="button" class="btn outline" data-retry-closures>다시 확인</button>' : ''}`;
    host.querySelectorAll('[data-month]').forEach(b => b.onclick = () => { month.setUTCMonth(month.getUTCMonth() + Number(b.dataset.month)); store.refreshHolidays(month.getUTCFullYear()); render(); });
    host.querySelectorAll('[data-date]').forEach(b => b.onclick = () => {
      if (input.disabled || !store.state().available || !calendarFor(b.dataset.date.slice(0, 4)).published || dayClosures(store.state().rows, b.dataset.date, calendarFor(b.dataset.date.slice(0, 4))).length) return;
      input.value = b.dataset.date; input.setCustomValidity(''); input.dispatchEvent(new Event('change', { bubbles: true })); render();
      host.querySelector(`[data-date="${input.value}"]`)?.focus();
    });
    host.querySelector('[data-retry-closures]')?.addEventListener('click', () => store.refresh());
  }
  function calendarFor(year) { return store.calendar(year); }
  input.addEventListener('change', () => { if (input.value && (!validDate(input.value) || dayClosures(store.state().rows, input.value, calendarFor(input.value.slice(0, 4))).length)) { input.value = ''; input.setCustomValidity('휴무일은 선택할 수 없습니다. 다른 날짜를 선택해 주세요.'); } render(); });
  store.subscribe(() => render());
  return host;
}
