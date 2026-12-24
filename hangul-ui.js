// hangul-ui.js — 한글 화면(#ko)의 클릭 처리. app.js가 initKo()를 한 번 부른다.
// ctx = { store, state, render, today: 'YYYY-MM-DD' }. 열어 둔 단계는 state.kstage.
import { toggleKo, setKnow } from './hangul.js';

export function initKo({ store, state, render, today }) {
  const main = document.getElementById('main');

  // 다시 그린 뒤 펼쳐 둔 안내와 누르던 자리의 포커스를 돌려준다(sel = 누른 것의 선택자).
  function redraw(sel) {
    const open = main.querySelector('.ko-how')?.open;
    render();
    if (open) main.querySelector('.ko-how').open = true;
    main.querySelector(sel)?.focus({ preventScroll: true });
  }

  // 다른 창에서 바뀐 진도를 덮지 않게 저장된 값을 읽어 고친다. 실패하면 알리고 저장된 값으로 다시 그린다.
  async function save(change, sel) {
    try { await store.saveProgress(change(await store.getProgress())); } catch (err) { console.error(err); alert('저장 실패'); }
    state.progress = await store.getProgress();
    redraw(sel);
  }

  main.addEventListener('click', e => {
    if (state.view !== 'ko') return;
    const b = e.target.closest('[data-kstage], [data-kgo], [data-know]');
    if (!b) return;
    const { kstage, kgo, know, lv } = b.dataset;
    if (kstage) { state.kstage = Number(kstage); redraw(`[data-kstage="${kstage}"]`); } // 단계 단추
    else if (kgo) { // 다시 볼 글자: 그 단계를 열고 그 카드로
      state.kstage = Number(kgo.split('-')[0]);
      redraw();
      document.getElementById(`ko-${kgo}`)?.scrollIntoView({ block: 'center' });
    } else save(p => setKnow(p, know, Number(lv), today), `[data-know="${know}"][data-lv="${lv}"]`); // 아는 정도
  });

  // 교재 체크. data-kdone = <교재 키>/<주제 키>
  main.addEventListener('change', e => {
    const key = e.target.dataset.kdone;
    if (state.view !== 'ko' || !key) return;
    const i = key.indexOf('/');
    save(p => toggleKo(p, key.slice(0, i), key.slice(i + 1), today), `[data-kdone="${key}"]`);
  });
}
