// math-ui.js — 수학 화면의 클릭 처리와 기록 창. app.js가 initMath()를 한 번 부른다.
// ctx = { store, state, render, math: 자료, today: 'YYYY-MM-DD', user: () => 로그인한 사람({ sub, name }) 또는 null }
import { HOWS, allObs, skillState, saveObs, removeObs, setAt, snooze, setKit, toggleSeen, toggleRead, toggleDone } from './math.js';

export function initMath({ store, state, render, math, today, user }) {
  const main = document.getElementById('main'), dialog = document.getElementById('obs-dialog'), form = document.getElementById('obs-form'), f = form.elements;
  f.skill.innerHTML = math.areas.map(a => `<optgroup label="${a.name}">${math.skills.filter(s => s.area === a.key).map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</optgroup>`).join('');
  form.querySelector('[data-hows]').innerHTML = HOWS.map(([k, l]) => `<label><input type="radio" name="how" value="${k}" required><span>${l}</span></label>`).join('');

  // 다른 창에서 바뀐 진도를 덮지 않게 저장된 값을 읽어 고친다. 실패하면 알리고 저장된 값으로 다시 그린다.
  async function save(change) {
    try { await store.saveProgress(change(await store.getProgress())); } catch (err) { console.error(err); alert('저장 실패'); }
    state.progress = await store.getProgress();
    const open = [...document.querySelectorAll('.mfold[open]')].map(d => d.dataset.fold); // 펼쳐 둔 관찰 기록은 저장 뒤에도 그대로(삭제, 고치기)
    render();
    for (const d of document.querySelectorAll('.mfold')) if (open.includes(d.dataset.fold)) d.open = true;
  }

  // 기록 창. ob가 있으면 고치기, 없으면 새 기록(개념과 수 범위는 누른 놀이에서 온다).
  function openObs(ob, skill, range) {
    form.reset();
    f.id.value = ob?.id ?? '';
    f.skill.value = ob?.skill ?? skill;
    f.at.value = ob?.at ?? today;
    if (ob) f.how.value = ob.how;
    [f.lo.value, f.hi.value] = ob?.range ?? range ?? ['', ''];
    f.ctx.value = ob?.ctx ?? '';
    f.fresh.checked = !!ob?.fresh;
    f.say.value = ob?.say ?? '';
    f.note.value = ob?.note ?? '';
    // 지난 재료·상황을 고를 수 있게 보인다
    const ctxs = skillState(f.skill.value, allObs(math, state.progress.math)).ctxs;
    document.getElementById('obs-ctxs').innerHTML = [...new Set((state.progress.math?.obs ?? []).map(o => o.ctx).concat(ctxs).filter(Boolean))].map(c => `<option value="${c.replace(/"/g, '&quot;')}">`).join('');
    document.getElementById('obs-dialog-title').textContent = ob ? '관찰 고치기' : '관찰 기록';
    document.getElementById('obs-delete').hidden = !ob;
    dialog.showModal();
  }

  main.addEventListener('click', e => {
    if (state.view !== 'math') return;
    const b = e.target.closest('[data-mfilter], [data-mat], [data-mobs], [data-medit], [data-mdel], [data-mlater], [data-mgo]');
    if (!b) return;
    const d = b.dataset;
    if ('mfilter' in d) { state.mfilter = d.mfilter; render(); }
    else if ('mat' in d) save(p => setAt(p, d.mat, today)); // 이 주부터 하기
    else if ('mgo' in d) location.hash = d.mgo; // hashchange가 그린다
    else if ('mlater' in d) save(p => snooze(p, d.mlater, today));
    else if ('mobs' in d) openObs(null, d.mobs, d.range ? d.range.split(',') : null);
    else if ('mdel' in d) { if (confirm('이 기록을 지울까요?')) save(p => removeObs(p, d.mdel)); }
    else if ('medit' in d) openObs((state.progress.math?.obs ?? []).find(o => o.id === d.medit));
  });

  // 교구 상태, 본 영상, 읽은 권(자료 화면, 달 상세, 화요일 카드)
  main.addEventListener('change', e => {
    if (state.view !== 'math') return;
    const d = e.target.dataset;
    if ('mkit' in d) save(p => setKit(p, d.mkit, e.target.value));
    else if ('mread' in d) save(p => toggleRead(p, Number(d.mread), today));
    else if ('mseen' in d) save(p => toggleSeen(p, d.mseen, today));
    else if ('mdone' in d) save(p => toggleDone(p, d.mdone, today));
  });

  document.getElementById('obs-cancel').addEventListener('click', () => dialog.close());
  document.getElementById('obs-delete').addEventListener('click', () => {
    if (!confirm('이 기록을 지울까요?')) return;
    dialog.close();
    save(p => removeObs(p, f.id.value));
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const lo = f.lo.value, hi = f.hi.value || lo, who = user();
    const was = (state.progress.math?.obs ?? []).find(o => o.id === f.id.value);
    const ob = {
      id: f.id.value || crypto.randomUUID(), skill: f.skill.value, at: f.at.value || today, how: f.how.value,
      ...(lo !== '' && { range: [Math.min(lo, hi), Math.max(lo, hi)] }),
      ...(f.ctx.value.trim() && { ctx: f.ctx.value.trim() }), ...(f.fresh.checked && { fresh: true }),
      ...(f.say.value && { say: f.say.value }), ...(f.note.value.trim() && { note: f.note.value.trim() }),
      ...(was?.by ? { by: was.by } : who && { by: { sub: who.sub, name: who.name } }), // 적은 사람. 모으기만 하고 화면에 보이지 않는다
    };
    dialog.close();
    save(p => saveObs(p, ob));
  });
}
