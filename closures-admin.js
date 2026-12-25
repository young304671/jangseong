import { escapeHtml as esc } from './board-shared.js';
import { validateClosure, closurePeriod, koreanDate } from './closures-shared.js';
import { holidaySnapshots } from './holiday-data.js';

export async function initClosureAdmin(root, supabase, onBusy = () => {}) {
  let rows = [], busy = false;
  root.innerHTML = '<div class="closure-rules"><strong>자동 휴무 안내</strong><p>매주 일요일은 정기휴무입니다. 대한민국 공휴일·대체공휴일·정부 지정 임시공휴일은 한국천문연구원 공개 공휴일 자료에 반영된 일정으로 자동 갱신합니다.</p><p>설날·추석은 전날부터 다음 날까지 법정 연휴 전체와 대체공휴일을 포함합니다. 공휴일 조회가 실패하면 보관된 자료를 사용해 정상 날짜의 접수를 유지합니다.</p><p>평일 08:30~17:30 · 토요일 08:30~12:00 · 일요일 및 공휴일 휴무</p><a href="https://astro.kasi.re.kr/kor/life/post/calendarData" target="_blank" rel="noopener noreferrer">공휴일 자료 출처 확인</a></div><h2>임시휴무 관리</h2><p class="admin-note">여름휴가·직원 교육·명절 추가 휴무 등을 직접 등록하세요. 하루 휴무는 시작일과 종료일을 같게 입력합니다. 2027-01-02는 해당 날짜에만 적용되며 매년 반복되지 않습니다. 임시휴무 배너는 종료일 다음 날 00:00(한국시간)에 자동 종료됩니다.</p><button class="btn primary" data-new-closure>휴무일 등록</button><p class="admin-msg" role="status" data-closure-msg hidden></p><div class="admin-editor closure-editor" data-closure-editor hidden></div><div data-closure-list aria-live="polite">휴무일을 불러오고 있습니다.</div>';
  const coverage = document.createElement('p');
  coverage.textContent = `현재 보관된 공식 발표 연도: ${Object.values(holidaySnapshots).filter(year => year.published).map(year => year.year).join(', ')}. 발표 전 연도는 임의로 확정하지 않으며 공식 자료 공개 후 자동으로 선택할 수 있습니다.`;
  root.querySelector('.closure-rules').append(coverage);
  const editor = root.querySelector('[data-closure-editor]');
  const list = root.querySelector('[data-closure-list]');
  const message = text => { const el = root.querySelector('[data-closure-msg]'); el.textContent = text; el.hidden = !text; };
  const setBusy = value => { busy = value; onBusy(value); root.querySelectorAll('button').forEach(b => b.disabled = value); };
  root.querySelector('[data-new-closure]').onclick = () => { if (!busy) edit(); };
  async function refresh() {
    const { data, error } = await supabase.from('closures').select('*').order('start_date', { ascending: false }).order('id');
    if (!root.isConnected) return;
    if (error) { list.innerHTML = '<p>휴무일을 불러오지 못했습니다.</p><button class="btn outline" data-retry>다시 시도</button>'; list.querySelector('button').onclick = refresh; return; }
    rows = data;
    list.innerHTML = rows.length ? rows.map(row => `<article class="admin-row"><div><strong>${esc(closurePeriod(row))}</strong><p class="closure-admin-message">${esc(row.message)}</p><span class="closure-admin-status">${!row.enabled ? '사용 안 함' : row.end_date < koreanDate() ? '종료 · 배너 자동 숨김' : '안내 중 · 해당 날짜 예약 차단'}</span></div><div><button data-edit="${esc(row.id)}">수정</button> <button data-delete="${esc(row.id)}">삭제</button></div></article>`).join('') : '<p>등록된 휴무일이 없습니다.</p>';
    list.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { if (!busy) edit(rows.find(row => row.id === b.dataset.edit)); });
    list.querySelectorAll('[data-delete]').forEach(b => b.onclick = async () => {
      if (busy || !confirm('이 휴무일을 삭제하시겠습니까? 삭제하면 해당 날짜의 휴무 안내와 예약 차단이 해제됩니다.')) return;
      setBusy(true);
      try {
        const { data, error } = await supabase.from('closures').delete().eq('id', b.dataset.delete).select('id');
        if (error || !data?.length) throw new Error();
        editor.hidden = true; message('휴무일을 삭제했습니다.'); await refresh();
      } catch { message('삭제하지 못했습니다. 관리자 권한과 연결 상태를 확인해 주세요.'); }
      finally { setBusy(false); }
    });
  }
  function edit(row = {}) {
    editor.hidden = false;
    editor.innerHTML = `<form data-closure-form><h2>${row.id ? '휴무일 수정' : '휴무일 등록'}</h2><div class="closure-admin-dates"><label>휴무 시작일<input type="date" name="start_date" min="1900-01-01" max="9999-12-31" value="${esc(row.start_date || '')}" required></label><label>휴무 종료일<input type="date" name="end_date" min="1900-01-01" max="9999-12-31" value="${esc(row.end_date || '')}" required></label></div><label>안내 문구<textarea name="message" maxlength="500" required>${esc(row.message || '')}</textarea></label><label class="agree"><input type="checkbox" name="enabled" ${row.enabled !== false ? 'checked' : ''}>휴무 안내 및 해당 날짜 예약 차단 사용</label><div class="admin-actions"><button type="submit" class="btn primary">저장</button><button type="button" class="btn outline" data-cancel>취소</button></div></form>`;
    const form = editor.querySelector('form');
    form.elements.start_date.onchange = () => { if (!form.elements.end_date.value) form.elements.end_date.value = form.elements.start_date.value; };
    editor.querySelector('[data-cancel]').onclick = () => { if (!busy) editor.hidden = true; };
    form.onsubmit = async event => {
      event.preventDefault(); if (busy) return;
      let values;
      try { values = validateClosure({ start_date: form.elements.start_date.value, end_date: form.elements.end_date.value, message: form.elements.message.value, enabled: form.elements.enabled.checked }); }
      catch (error) { message(error.message); return; }
      setBusy(true); message('저장 중입니다.');
      try {
        const query = row.id ? supabase.from('closures').update(values).eq('id', row.id) : supabase.from('closures').insert(values);
        const { data, error } = await query.select('id');
        if (error || !data?.length) throw new Error();
        editor.hidden = true; message('휴무일을 저장했습니다. 새로 연 화면에는 즉시, 열려 있는 화면에는 1분 이내에 반영됩니다.'); await refresh();
      } catch { message('저장하지 못했습니다. 입력 내용, 관리자 권한과 연결 상태를 확인해 주세요.'); }
      finally { setBusy(false); }
    };
    editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  await refresh();
}
