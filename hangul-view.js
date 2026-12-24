// hangul-view.js — 한글 화면(#ko)의 HTML. 자료와 기록을 받아 문자열을 돌려준다. 상태와 저장소를 모른다.
import { esc } from './edu-view.js';
import { KNOW, topics, volOf, noteOf, label, sample, isDone, knowLv, topicDone, nextTopic, reviewList, volStat, koStat } from './hangul.js';

const bar = `<a class="back" href="#edu">‹ 교육</a><h1>한글</h1>`;

// 교재 한 줄: 색 점, 이름과 권, 체크. 구매 전이면 흐리고 체크가 눌리지 않는다.
function bookRow(b, t, progress) {
  const note = noteOf(t, b.key);
  return `<label class="ko-bk ko-b-${esc(b.key)}${b.own ? '' : ' off'}"><i></i><span>${esc(b.short)} ${volOf(t, b.key)}권${note ? ` <small>${esc(note)}</small>` : ''}</span>${b.own ? '' : '<em class="ko-wait">구매 전</em>'}<input type="checkbox" data-kdone="${esc(b.key)}/${esc(t.id)}" aria-label="${esc(b.short)} ${esc(label(t))}"${isDone(progress, b.key, t.id) ? ' checked' : ''}${b.own ? '' : ' disabled'}></label>`;
}

// 주제 카드. 글자면 동그라미 속 글자와 소리, 이름만 있는 주제면 이름.
function card(hangul, progress, t, next) {
  const lv = knowLv(progress, t.id), isNext = next?.id === t.id;
  const head = t.ch
    ? `<span class="ko-ch">${esc(t.ch)}</span><div><b>"${esc(t.sound)}"</b><small>${esc(sample(t))}</small></div>`
    : `<div><b>${esc(t.name)}</b></div>`;
  const tag = isNext ? '<em class="on">다음</em>' : t.month ? `<em>${t.month}월</em>` : '';
  const rows = hangul.books.filter(b => volOf(t, b.key) !== undefined).map(b => bookRow(b, t, progress)).join('');
  const line = (k, v) => v ? `<p class="ko-ln">${k} <b>${esc(v)}</b></p>` : '';
  return `<article class="ko-card${isNext ? ' next' : ''}${topicDone(hangul, progress, t) ? ' fin' : ''}" id="ko-${esc(t.id)}"><header>${head}${tag}</header>
    <div class="ko-know" role="group" aria-label="${esc(label(t))} 아는 정도">${KNOW.map((k, n) => `<button type="button" data-know="${esc(t.id)}" data-lv="${n}" aria-pressed="${lv === n}">${k}</button>`).join('')}</div>
    ${rows}${line('하는 법', t.how)}${line('볼 것', t.look)}${line('읽어 볼 낱말', t.words?.join(' · '))}${line('345처음한글', t.read)}</article>`;
}

// 한글 화면. open = 열어 둔 단계 번호(없으면 다음 글자가 든 단계).
export function renderKo(hangul, progress = {}, open) {
  if (!hangul) return { bar, html: '<p class="empty">자료 없음</p>' };
  const all = topics(hangul), next = nextTopic(hangul, progress), st = koStat(hangul, progress), rev = reviewList(hangul, progress);
  const stage = hangul.stages.find(s => s.n === (open ?? next?.stage ?? 1)) ?? hangul.stages[0];
  const cur = hangul.stages.find(s => s.n === next?.stage);
  const books = st.books.map(b => {
    const vol = next && volOf(next, b.key), v = vol ? volStat(hangul, progress, b.key, vol) : b;
    const name = b.own && b.lib ? `<a href="#library/${esc(b.lib)}">${esc(b.short)}</a>` : esc(b.short);
    return `<li class="ko-b-${esc(b.key)}"><i></i>${name}${b.own ? `<b>${vol ? `${vol}권 · ` : ''}${v.count}/${v.total}</b>` : '<em class="ko-wait">구매 전</em>'}</li>`;
  }).join('');
  const head = `<div class="ko-head"><div><h2>${cur ? `${cur.n}단계 ${esc(cur.name)}` : '모두 끝'}</h2>${next ? `<small>다음 글자 ${esc(label(next))}</small>` : ''}</div>
    <ul><li class="ko-kn"><i></i>아는 글자<b>${st.known}/${st.letters}</b></li>${books}</ul>
    ${rev.length ? `<p class="ko-rev">다시 볼 글자 ${rev.map(t => `<button type="button" data-kgo="${esc(t.id)}">${esc(label(t))}</button>`).join('')}</p>` : ''}</div>`;
  const how = `<details class="ko-how"><summary>한 글자를 하는 순서</summary><ol>${(hangul.steps ?? []).map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>`;
  const nav = `<nav class="units">${st.stages.map(s => `<button type="button" data-kstage="${s.n}"${s.n === stage.n ? ' class="on"' : ''}>${s.n} ${esc(s.name)}${s.total ? `<small>${s.stretch ? '심화 ' : ''}${s.count}/${s.total}</small>` : ''}</button>`).join('')}</nav>`;
  return { bar, html: `<section class="psec s-ko ko" id="sec-ko">${head}${how}${nav}<div class="ko-cards">${all.filter(t => t.stage === stage.n).map(t => card(hangul, progress, t, next)).join('')}</div></section>` };
}

// 교육 화면의 한글 카드에 들어갈 줄: 지금 단계와 아는 글자 수, 그 아래 교재마다 한 줄. 자료가 없으면 빈 배열(카드가 꺼진다).
export function koSummary(hangul, progress = {}) {
  if (!hangul) return [];
  const next = nextTopic(hangul, progress), st = koStat(hangul, progress), cur = hangul.stages.find(s => s.n === next?.stage);
  return [{ key: 'ko', name: next ? `${cur.n}단계 ${cur.name} · 다음 ${label(next)}` : '모두 끝', status: `아는 글자 ${st.known}/${st.letters}` },
    ...st.books.map(b => ({ key: 'ko', name: b.name, status: b.own ? `${b.count}/${b.total}` : '구매 전' }))];
}

// 연간 표 교육 줄의 한글 막대(수학 막대와 같은 모양): 기간(span)이 있는 단계마다 한 칸, 칸 이름에 주교재로 체크한 수. 자료의 해(hangul.year)에만 나온다.
export function koPlanBar(hangul, progress = {}, year) {
  if (!hangul || hangul.year !== year) return [];
  const st = koStat(hangul, progress), mon = ym => Number(ym.slice(5)) - 1;
  const segs = st.stages.map(s => ({ ...s, span: hangul.stages.find(x => x.n === s.n).span })).filter(s => s.span)
    .map(s => ({ label: `${s.name} ${s.count}/${s.total}`, from: mon(s.span[0]), to: mon(s.span[1]) }));
  return segs.length ? [{ key: 'ko', href: 'ko', name: '한글', status: `아는 글자 ${st.known}/${st.letters}`, more: false, segs }] : [];
}

// 계획 탭 "이번 주" 카드에 붙는 한글 한 장: 이번 주 글자 = 아직 체크하지 않은 첫 글자(날짜에 묶지 않는다).
// 예상 달이 지났으면 "늦음"(달 단위. 주 단위로 재면 너무 자주 뜬다). 심화 글자는 예상 달이 없다. 자료의 해가 시작하기 전과 다 끝난 뒤에는 [].
export function koWeekCard(hangul, progress = {}, today, owner) {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7)), next = hangul && y >= hangul.year && nextTopic(hangul, progress);
  if (!next) return [];
  const own = hangul.books.filter(b => b.own && volOf(next, b.key) !== undefined), late = next.month && (y > hangul.year || m > next.month);
  const sub = [next.month ? `${next.month}월 예상` : '심화', `교재 ${own.filter(b => isDone(progress, b.key, next.id)).length}/${own.length}`, late && '늦음'];
  return [{ prog: '', cls: 's-ko', tag: ['한글', owner].filter(Boolean).join(' · '), title: label(next), sub: sub.filter(Boolean).join(' · ') }];
}
