// health-ui.js — 건강 화면의 클릭 처리와 창 네 개(성장 기록, 검진·접종의 받은 날, 아픈 기록, 시력·치아). app.js가 initHealth()를 한 번 부른다.
// ctx = { store, state, render, load: 저장된 것을 state로 다시 읽는다, source: 원본 자료(data의 health, 없으면 undefined), today: 'YYYY-MM-DD', user: () => 로그인한 사람({ sub, name }) 또는 null }
import { WHERE, CHECK_GROUPS, allGrowth, growthRows, checkGrowth, tallerBefore, saveGrowth, removeGrowth, checkRows, setCheck, setChecks, clearCheck, checkSick, saveSick, removeSick, CARE, TOOTH, checkCare, saveCare, removeCare } from './health.js';
import { RECS, SOURCES, TEACHERS, windowDates } from './recommend.js';

export function initHealth({ store, state, render, load, source, today, user }) {
  const $ = id => document.getElementById(id);
  const main = $('main'), dialog = $('growth-dialog'), form = $('growth-form'), f = form.elements;
  form.querySelector('[data-wheres]').innerHTML = WHERE.map(([k, l]) => `<label><input type="radio" name="where" value="${k}"><span>${l}</span></label>`).join('');
  const stored = () => state.progress.health?.growth ?? [];
  const by = was => { const who = user(); return was?.by ?? (who && { sub: who.sub, name: who.name }); }; // 적은 사람. 모으기만 하고 화면에 보이지 않는다

  // 다른 창에서 바뀐 진도를 덮지 않게 저장된 값을 읽어 고친다. also = 함께 저장할 것(계획 항목). 실패하면 알리고 저장된 값으로 다시 그린다.
  async function save(change, also) {
    try { await store.saveProgress(change(await store.getProgress())); await also?.(); } catch (err) { console.error(err); alert('저장 실패'); }
    await load();
    render();
  }

  // ---- 성장 기록 창 ----
  // rec가 있으면 고치기, 없으면 새 기록(날짜는 오늘, 잰 곳은 집). init = 새 기록에 미리 넣을 값(검진에서 이어질 때)
  function open(rec, init = {}) {
    form.reset();
    f.id.value = rec?.id ?? '';
    f.date.value = rec?.date ?? init.date ?? today;
    for (const k of ['height', 'weight', 'head']) f[k].value = rec?.[k] ?? '';
    f.where.value = rec?.where ?? init.where ?? 'home';
    f.memo.value = rec?.memo ?? init.memo ?? '';
    $('growth-head').open = rec?.head != null;
    $('growth-dialog-title').textContent = rec ? '성장 기록 고치기' : '성장 기록';
    $('growth-delete').hidden = !rec;
    dialog.showModal();
  }

  $('growth-cancel').addEventListener('click', () => dialog.close());
  $('growth-delete').addEventListener('click', () => {
    if (!confirm('이 기록을 지울까요?')) return;
    dialog.close();
    save(p => removeGrowth(p, f.id.value));
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const num = k => f[k].value.trim() === '' ? null : Number(f[k].value);
    const was = stored().find(r => r.id === f.id.value);
    const rec = { id: f.id.value || crypto.randomUUID(), date: f.date.value, where: f.where.value || 'home' };
    for (const k of ['height', 'weight', 'head']) if (num(k) != null) rec[k] = num(k);
    if (f.memo.value.trim()) rec.memo = f.memo.value.trim();
    if (by(was)) rec.by = by(was);
    const err = checkGrowth(rec);
    if (err) return alert(err); // 창은 그대로 둔다
    const taller = tallerBefore(growthRows(allGrowth(source, state.progress.health)), rec);
    if (taller != null && !confirm(`지난번(${taller})보다 작습니다. 그대로 저장할까요?`)) return;
    dialog.close();
    save(p => saveGrowth(p, rec));
  });

  // ---- 검진·접종: 받은 날 창 ----
  const cd = $('check-dialog'), cf = $('check-form'), c = cf.elements;
  const rows = () => checkRows(RECS, state.settings.child.birth, today, source, state.progress.health);
  // 계획에 같은 제목의 건강 항목이 있으면 완료(또는 되돌림)를 맞춘다
  async function syncItems(titles, done) {
    for (const i of state.items.filter(i => i.category === 'health' && titles.includes(i.title) && !!i.done !== done)) await store.saveItem({ ...i, done, updatedAt: new Date().toISOString() });
  }

  function openCheck(title) {
    const row = rows().find(r => r.rec.title === title);
    if (!row) return;
    const past = row.status === 'done' || row.status === 'unknown';
    cf.reset();
    c.title.value = title;
    c.date.value = row.status === 'done' ? row.date : row.status === 'unknown' ? '' : today; // 지난 것은 날짜를 모르는 일이 많다
    $('check-dialog-title').textContent = title;
    $('check-growth-row').hidden = row.group !== 'checkup';
    c.growth.checked = row.group === 'checkup' && !past;
    $('check-clear').hidden = row.status !== 'done';
    cd.showModal();
  }

  $('check-cancel').addEventListener('click', () => cd.close());
  $('check-clear').addEventListener('click', () => {
    const title = c.title.value;
    cd.close();
    save(p => clearCheck(p, title), () => syncItems([title], false));
  });
  cf.addEventListener('submit', async e => {
    e.preventDefault();
    const title = c.title.value, date = c.date.value;
    if (date > today) return alert('받은 날이 오늘보다 뒤입니다'); // 창은 그대로 둔다
    const growth = c.growth.checked && !$('check-growth-row').hidden && date;
    cd.close();
    await save(p => setCheck(p, title, date), () => syncItems([title], true));
    if (growth) open(null, { date, where: 'checkup', memo: title.split(' (')[0] });
  });

  function markPast(group) {
    const titles = rows().filter(r => r.group === group && r.status === 'unknown').map(r => r.rec.title);
    if (!titles.length || !confirm(`지난 ${CHECK_GROUPS.find(g => g[0] === group)[1]} ${titles.length}개를 받은 날 없이 받음으로 바꿀까요?`)) return;
    save(p => setChecks(p, titles), () => syncItems(titles, true));
  }

  // 계획에 넣기: 추천 창과 같은 항목을 만든다(기간은 생년월일로 계산한 받을 수 있는 기간).
  async function addPlan(title) {
    const rec = RECS.find(r => r.title === title), src = SOURCES.find(s => s.id === rec?.source);
    if (!rec) return;
    try {
      await store.saveItem({ id: crypto.randomUUID(), category: 'health', title, ...windowDates(state.settings.child.birth, rec.from, rec.to), done: false, memo: src ? `${TEACHERS.health.name} 추천 · 출처: ${src.name} (${src.year})\n${src.url}` : '', updatedAt: new Date().toISOString() });
    } catch (err) { console.error(err); alert('저장 실패'); }
    await load();
    render();
  }

  // ---- 아픈 기록 창 ----
  const sd = $('sick-dialog'), sf = $('sick-form'), s = sf.elements;
  const TEXTS = ['title', 'clinic', 'dx', 'meds', 'memo'];
  const sicks = () => state.progress.health?.sick ?? [];

  function openSick(rec) {
    sf.reset();
    s.id.value = rec?.id ?? '';
    s.start.value = rec?.start ?? today;
    s.end.value = rec?.end ?? '';
    s.temp.value = rec?.temp ?? '';
    for (const k of TEXTS) s[k].value = rec?.[k] ?? '';
    $('sick-dialog-title').textContent = rec ? '아픈 기록 고치기' : '아픈 기록';
    $('sick-delete').hidden = !rec;
    sd.showModal();
  }

  $('sick-cancel').addEventListener('click', () => sd.close());
  $('sick-delete').addEventListener('click', () => {
    if (!confirm('이 기록을 지울까요?')) return;
    sd.close();
    save(p => removeSick(p, s.id.value));
  });
  sf.addEventListener('submit', e => {
    e.preventDefault();
    const was = sicks().find(r => r.id === s.id.value);
    const rec = { id: s.id.value || crypto.randomUUID(), start: s.start.value };
    if (s.end.value) rec.end = s.end.value;
    if (s.temp.value.trim() !== '') rec.temp = Number(s.temp.value);
    for (const k of TEXTS) if (s[k].value.trim()) rec[k] = s[k].value.trim();
    if (by(was)) rec.by = by(was);
    const err = checkSick(rec);
    if (err) return alert(err); // 창은 그대로 둔다
    sd.close();
    save(p => saveSick(p, rec));
  });

  // ---- 시력·치아 창 ----
  // 종류(시력, 치아)는 누른 + 기록 단추가 정한다. 창에서는 그 종류의 칸만 보인다.
  const kd = $('care-dialog'), kf = $('care-form'), k = kf.elements;
  kf.querySelector('[data-tooth]').innerHTML = TOOTH.map(w => `<label class="check"><input type="checkbox" name="what" value="${w}"> ${w}</label>`).join('');
  const cares = () => state.progress.health?.care ?? [];

  function openCare(kind, rec) {
    kf.reset();
    k.id.value = rec?.id ?? '';
    k.kind.value = kind;
    k.date.value = rec?.date ?? today;
    for (const key of ['left', 'right', 'clinic', 'memo']) k[key].value = rec?.[key] ?? '';
    for (const box of k.what) box.checked = !!rec?.what?.includes(box.value);
    for (const el of kf.querySelectorAll('[data-care]')) el.hidden = el.dataset.care !== kind;
    $('care-dialog-title').textContent = `${CARE.find(c => c[0] === kind)[1]} 기록${rec ? ' 고치기' : ''}`;
    $('care-delete').hidden = !rec;
    kd.showModal();
  }

  $('care-cancel').addEventListener('click', () => kd.close());
  $('care-delete').addEventListener('click', () => {
    if (!confirm('이 기록을 지울까요?')) return;
    kd.close();
    save(p => removeCare(p, k.id.value));
  });
  kf.addEventListener('submit', e => {
    e.preventDefault();
    const was = cares().find(r => r.id === k.id.value), kind = k.kind.value;
    const rec = { id: k.id.value || crypto.randomUUID(), kind, date: k.date.value };
    if (kind === 'eye') { for (const key of ['left', 'right']) if (k[key].value.trim() !== '') rec[key] = Number(k[key].value); }
    else { const what = [...k.what].filter(b => b.checked).map(b => b.value); if (what.length) rec.what = what; }
    for (const key of ['clinic', 'memo']) if (k[key].value.trim()) rec[key] = k[key].value.trim();
    if (by(was)) rec.by = by(was);
    const err = checkCare(rec);
    if (err) return alert(err); // 창은 그대로 둔다
    kd.close();
    save(p => saveCare(p, rec));
  });

  // ---- 화면의 클릭 ----
  main.addEventListener('click', e => {
    if (state.view !== 'health') return;
    const b = e.target.closest('[data-hadd], [data-hedit], [data-hkind], [data-hrange], [data-hcheck], [data-hpast], [data-hplan], [data-hsick], [data-hsickedit], [data-hcare], [data-hcareedit], [data-hprint]');
    if (!b) return;
    const d = b.dataset;
    if ('hadd' in d) open();
    else if ('hedit' in d) open(stored().find(r => r.id === d.hedit));
    else if ('hkind' in d) { state.hkind = d.hkind; render(); }
    else if ('hrange' in d) { state.hrange = d.hrange; render(); }
    else if ('hcheck' in d) openCheck(d.hcheck);
    else if ('hpast' in d) markPast(d.hpast);
    else if ('hplan' in d) addPlan(d.hplan);
    else if ('hsick' in d) openSick();
    else if ('hsickedit' in d) openSick(sicks().find(r => r.id === d.hsickedit));
    else if ('hcare' in d) openCare(d.hcare);
    else if ('hcareedit' in d) { const rec = cares().find(r => r.id === d.hcareedit); if (rec) openCare(rec.kind, rec); }
    else if ('hprint' in d) print();
  });
}
