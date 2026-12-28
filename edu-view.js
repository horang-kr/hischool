// edu-view.js — 교육 화면의 HTML. 자료를 받아 문자열을 돌려준다. 상태와 저장소를 모른다.
import { shelves, isGame, plannedCount, wbDone, solvedKey, BOOK_GROUPS, classDay, kakaoKey, eggKey, beeKey, sightKey, kakaoStat, eggStat, beeStat, sightBooks, sightStat, eggFocus, termWeeks, CLASSES, classOver, wordGroups, wordKey, wordStat, wordIndex, wordCats, WORD_LEVELS, wordLevel } from './edu.js';
// 단어장의 주제와 뜻(data/, git 제외). 없으면 모든 단어가 기타로 나온다
const { WORD_CATS = [], WORD_KO = {} } = await import('./data/word-categories.js').catch(() => ({}));
import { SUBJECTS } from './roadmap.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const COVER_NONE = '<span class="cv none">표지</span>'; // 표지 자리. 그림을 못 읽으면 app.js가 이것으로 바꾼다
const LEVEL = { Yellow: 'lv-Y', Green: 'lv-G', Blue: 'lv-B' }; // 잉글리시 에그 단계 색

const cover = src => src ? `<img class="cv" src="${esc(src)}" alt="">` : COVER_NONE;

const dot = date => esc(date).replaceAll('-', '.'); // 2026-12-10 → 2026.12.10

// 책 카드. gone = 처분한 날짜(없으면 가진 책). 누르면 책 상세(#library/<책 키>). 진도표는 상세에서 간다.
// 워크북은 다 푼 권을 흐리게 줄 긋고, 모든 권을 다 풀면 카드를 흐리게 한다(solved).
function bookCard(b, gone, solved = {}) {
  const fin = wbDone(b, solved);
  const tags = b.tags?.length ? `<div class="btags">${b.tags.map(t => `<span class="chip ${LEVEL[t] || 'ver'}${solved[solvedKey(b, t)] ? ' solved' : ''}">${esc(t)}</span>`).join('')}</div>` : '';
  const plan = fin ? `<small>${dot(fin)} 다 풂</small>` : gone ? `<small>${dot(gone)} 처분</small>` : b.program ? `<div class="bp p-${esc(b.program)}"><b>계획</b> ${esc(b.plan)}</div>` : '';
  const body = `${cover(b.cover)}<div class="bi">${b.brand ? `<small>${esc(b.brand)}</small>` : ''}<b>${esc(b.name)}</b>${b.cat ? `<small>${b.cat.map(esc).join(' › ')}</small>` : ''}${tags}${plan}</div>`;
  return `<a class="bkc${gone || fin ? ' gone' : ''}" href="#library/${esc(b.key)}">${body}</a>`;
}

// 교육자료 탭: 보유 도서. 묶음마다 제목과 책 카드. gone = { <책 키>: 처분한 날짜 }. 처분한 책은 제자리에 흐리게 두고 보유 수에서 뺀다.
// wish = 사고 싶은 책 [{ id, name, brand, memo, at }]. + 단추가 아래 입력 칸을 연다. group이 'game'인 책과 wish는 아래 보드게임 구역에 따로 보인다.
export function renderLibrary(items, gone = {}, wishAll = [], solved = {}) {
  if (!items.length) return '<p class="empty">자료 없음</p>';
  const all = items.filter(b => !isGame(b)), games = items.filter(isGame), wish = wishAll.filter(w => !isGame(w));
  const own = list => list.filter(b => !gone[b.key]), books = own(all);
  const list = shelves(all);
  const info = `<div class="libh"><h1>보유 도서 <em>${books.length}</em></h1><span>${list.map(s => `${s.label} ${own(s.books).length}`).join(' · ')}</span><span class="pill">계획표에 있는 책 <b>${plannedCount(books)}</b></span><a class="pill" href="#library/game">보드게임 <b>${own(games).length}</b></a></div>`;
  const wishes = `<h2 class="lg wish-h"><i></i>사고 싶은 책 <span>${wish.length}</span><button type="button" class="wadd" data-wish-add aria-label="사고 싶은 책 추가" aria-expanded="false">+</button></h2>
    <form class="wform" hidden><input name="name" required maxlength="80" placeholder="책 이름" aria-label="책 이름"><input name="brand" maxlength="40" placeholder="출판사" aria-label="출판사"><input name="memo" maxlength="120" placeholder="메모 (가격, 파는 곳 등)" aria-label="메모"><button>추가</button></form>
    ${wish.length ? `<ul class="wish">${wish.map(w => `<li>${w.brand ? `<small>${esc(w.brand)}</small>` : ''}<b>${esc(w.name)}</b>${w.memo ? `<small>${esc(w.memo)}</small>` : ''}<em>${dot(w.at)}</em><select class="wown" data-wish-own="${esc(w.id)}" aria-label="${esc(w.name)} 산 책으로 보유 도서에 옮기기"><option value="">샀어요 · 보유로</option>${BOOK_GROUPS.map(g => `<option value="${g.key}">${g.label}에 넣기</option>`).join('')}</select><button type="button" data-wish-del="${esc(w.id)}" aria-label="${esc(w.name)} 빼기">빼기</button></li>`).join('')}</ul>` : '<p class="wempty">아직 없음. + 로 추가</p>'}`;
  return info + list.map(s => `<h2 class="lg ${s.cls}"><i></i>${s.label} <span>${own(s.books).length}</span></h2><div class="shelf">${s.books.map(b => bookCard(b, gone[b.key], solved)).join('')}</div>`).join('') + wishes + renderGames(games, own(games).length, gone, wishAll.filter(isGame));
}

// 보드게임 구역 (#library/game). 입력 칸 하나에 단추 둘: 산 게임으로 넣기, 사고 싶은 목록에 넣기.
function renderGames(games, count, gone, wish) {
  const row = w => `<li>${w.brand ? `<small>${esc(w.brand)}</small>` : ''}<b>${esc(w.name)}</b>${w.memo ? `<small>${esc(w.memo)}</small>` : ''}<em>${dot(w.at)}</em><button type="button" class="wown" data-game-own="${esc(w.id)}" aria-label="${esc(w.name)} 산 게임으로 옮기기">샀어요</button><button type="button" data-wish-del="${esc(w.id)}" aria-label="${esc(w.name)} 빼기">빼기</button></li>`;
  return `<section class="games" id="lib-game"><div class="libh"><h1>보드게임 <em>${count}</em></h1><button type="button" class="wadd" data-wish-add aria-label="보드게임 추가" aria-expanded="false">+</button></div>
    <form class="wform" data-game hidden><input name="name" required maxlength="80" placeholder="게임 이름" aria-label="게임 이름"><input name="brand" maxlength="40" placeholder="회사" aria-label="회사"><input name="memo" maxlength="120" placeholder="메모 (연령, 인원, 가격 등)" aria-label="메모"><button value="own">산 게임으로 추가</button><button value="wish" class="sub">사고 싶은 목록에</button></form>
    ${games.length ? `<div class="shelf">${games.map(b => bookCard(b, gone[b.key])).join('')}</div>` : '<p class="wempty">아직 없음. + 로 추가</p>'}
    <h2 class="lg wish-h"><i></i>사고 싶은 보드게임 <span>${wish.length}</span></h2>${wish.length ? `<ul class="wish">${wish.map(row).join('')}</ul>` : '<p class="wempty">아직 없음</p>'}</section>`;
}

// 책 상세 (#library/<책 키>). info = data/books-info.js의 그 책(없을 수 있다). areas = 이 책을 쓰는 영어 루틴 영역 [{ key, name }].
// gone = 처분한 날짜(없으면 가진 책). buy = { from: 구입처, price: 가격(원), at: 구매시기(YYYY-MM) }. 앱에서 적은 값이 먼저이고, 없으면 자료의 book.buy.
export function renderBook(b, info = {}, areas = [], gone = '', buy = {}, solved = {}) {
  const game = isGame(b), wb = b.group === 'wb' && b.tags?.length, fin = wbDone(b, solved);
  const tags = b.tags?.length ? `<div class="btags">${b.tags.map(t => `<span class="chip ${LEVEL[t] || 'ver'}">${esc(t)}</span>`).join('')}</div>` : '';
  const price = buy.price !== undefined && buy.price !== '' && `${Number(buy.price).toLocaleString('ko')}원`;
  const bought = [buy.at && `<span class="chip ver">${dot(buy.at)} 구매</span>`, buy.from && `<span>${esc(buy.from)}</span>`, price && `<b>${price}</b>`].filter(Boolean).join('');
  const spec = [...(b.cat ? [['분류', b.cat.join(' › ')]] : []), ...(info.spec ?? [])];
  const link = [
    b.program && `<a class="bgo p-${esc(b.program)}" href="#${esc(b.program)}"><b>${esc(b.plan)}</b> 진도표 ›</a>`,
    ...areas.map(a => `<a class="chip ver" href="#goals/${esc(a.key)}">${esc(a.name)} ›</a>`),
    ...(info.videos ?? []).map(([n, u]) => `<a class="chip ver" href="${esc(u)}" target="_blank" rel="noopener">▶ ${esc(n)} ↗</a>`),
    info.link && `<a class="bout" href="${esc(info.link[1])}" target="_blank" rel="noopener">${esc(info.link[0])} ${info.link[2] ? '공식 페이지' : '책 정보'} ↗</a>`,
  ].filter(Boolean).join('');
  const parts = (info.parts ?? []).map(p => {
    const pics = p.items.some(Array.isArray);
    const list = !p.items.length ? '' : pics
      ? `<ul class="bpics">${p.items.map(([t, src]) => `<li>${cover(src)}<span>${esc(t)}</span></li>`).join('')}</ul>`
      : `<ol class="btitles" start="${p.start ?? 1}">${p.items.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`;
    return `<section class="bpart"><h2>${esc(p.label)}${p.items.length ? ` <span>${p.items.length}</span>` : ''}</h2>${list}${p.note ? `<p class="bnote">${esc(p.note)}</p>` : ''}</section>`;
  }).join('');
  const src = info.sources?.length ? `<p class="bsrc">출처 ${info.sources.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>` : '';
  return {
    bar: game ? crumb('#library/game', '교육자료', '보드게임') : crumb('#library', '교육자료', '보유 도서'),
    html: `<article class="bdt${gone || fin ? ' gone' : ''}"><header class="bhero">${cover(b.cover)}<div>${b.brand ? `<small>${esc(b.brand)}</small>` : ''}<h2>${esc(b.name)}</h2>${wb ? "" : tags}${info.about ? `<p>${esc(info.about)}</p>` : '<p class="bnote">아직 내용이 없다.</p>'}${link ? `<div class="blinks">${link}</div>` : ''}<div class="bfoot"><details class="buy"><summary>${bought}<small>${bought ? '고치기' : '+ 구매 기록'}</small></summary><div class="bown"><label>구매시기 <input type="month" pattern="[0-9]{4}-[0-9]{2}" placeholder="2026-12" data-buy="at" data-book="${esc(b.key)}" value="${esc(buy.at)}"></label><label>구입처 <input type="text" data-buy="from" data-book="${esc(b.key)}" value="${esc(buy.from)}" placeholder="예: 알라딘, 당근"></label><label>가격 <input type="number" min="0" inputmode="numeric" data-buy="price" data-book="${esc(b.key)}" value="${esc(buy.price)}"> 원</label></div></details>${wb ? '' : `<div class="bown">${gone ? `<label>처분한 날 <input type="date" data-gone="${esc(b.key)}" value="${esc(gone)}" required></label>` : ''}<button type="button" data-dispose="${esc(b.key)}">${gone ? '다시 보유로' : `처분한 ${game ? '게임' : '책'}으로 표시`}</button>${game && b.key.startsWith('my-') ? `<button type="button" data-drop="${esc(b.key)}">지우기</button>` : ''}</div>`}</div></div></header>`
      + (wb ? `<section class="wbv"><h2>다 푼 권 <span>${b.tags.filter(t => solved[solvedKey(b, t)]).length}/${b.tags.length}</span>${fin ? `<em>${dot(fin)} 모두 풂</em>` : ''}</h2><div>${b.tags.map(t => { const k = solvedKey(b, t), at = solved[k]; return `<label class="${at ? 'on' : ''}"><input type="checkbox" data-solve="${esc(k)}"${at ? ' checked' : ''}>${esc(t)}${at ? `<small>${dot(at)}</small>` : ''}</label>`; }).join('')}</div></section>` : '')
      + (spec.length ? `<dl class="bspec">${spec.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '')
      + (info.note ? `<p class="bnote">${esc(info.note)}</p>` : '') + parts + src + '</article>',
  };
}

// ---- 교육, 영어 (진도표로 내려가는 화면) ----
// 화면 순서: 교육 > 영어 > 프로그램 진도표. 위 막대의 "‹"는 한 칸 위로 간다. 교육은 위 탭이라 "‹"가 없다(href가 빈 값).
const crumb = (href, up, title, desc) => `${href ? `<a class="back" href="${href}">‹ ${up}</a>` : '<span class="back"></span>'}<h1>${title}</h1>${desc ? `<span class="desc">${esc(desc)}</span>` : ''}`;

// 교육 화면: 세부 과목 카드. 프로그램이 있는 과목은 안에 프로그램과 지금 진도. list = programList(), owners = { en: '엄마', ... }.
// 영어가 아닌 과목은 extra[과목 키]에 같은 모양의 줄([{ key, name, status }])을 받는다(수학: math-view.js의 mathSummary). 줄이 있는 과목만 열린다.
export function renderEdu(list, owners, extra = {}) {
  const html = SUBJECTS.map(s => {
    const progs = [...list.filter(p => (p.subj ?? 'en') === s.key), ...extra[s.key] ?? []]; // 프로그램의 과목은 subj(없으면 영어)
    const head = `<h2>${s.label}${progs.length ? ' ›' : ''}</h2>${owners[s.key] ? `<small>${esc(owners[s.key])}</small>` : ''}`;
    const body = progs.length ? `<ul>${progs.map(p => `<li class="p-${p.key}${p.over ? ' over' : ''}"><i></i>${esc(p.name)}<b>${esc(p.status)}</b></li>`).join('')}</ul>` : '<p>프로그램 없음</p>';
    return progs.length ? `<a class="subj ${s.cls}" href="#${s.key}">${head}${body}</a>` : `<div class="subj off ${s.cls}">${head}${body}</div>`;
  }).join('');
  return { bar: crumb('', '', '교육'), html: `<div class="subjs">${html}</div>` };
}

// 영어 화면: 프로그램 진도표를 위아래로 다 보인다(카카오 잉글리시, 잉글리시 에그, 회차 수업). 구역 id는 sec-<프로그램>.
// 구역 제목을 누르면 그 프로그램의 상세 화면(#kakao, #egg, #littlebee)이다. only가 있으면 그 프로그램만 그린다.
// 영어 화면(only 없음)은 구역 3개를 옆으로 나란히(.psecs), 구역마다 지금 할 카드 4장만 세로로(brief). 전부는 상세 화면에서.
export function renderEn(programs, progress, unitN, today, only, goals, period, eterm, slevel, cterm) {
  const secs = [
    programs.kakao && ['kakao', renderKakao(programs.kakao, progress.kakao ?? {}, unitN, !only)],
    programs.egg && ['egg', renderEgg(programs.egg, progress.egg ?? {}, today, !only, eterm)],
    ...CLASSES.filter(k => programs[k] && !programs[k].subj && (only ? k === only : !classOver(programs[k], today))).map(k => [k, renderLittlebee(programs[k], progress[k] ?? {}, today, !only, cterm)]),
    programs.sight && ['sight', renderSight(programs.sight, progress.sight ?? {}, today, !only, slevel)],
    programs.laugh && ['laugh', renderSight(programs.laugh, progress.laugh ?? {}, today, !only, slevel)],
  ].filter(s => s && (!only || s[0] === only));
  const st = wordStat(wordGroups(programs), progress.words ?? {});
  const html = secHtml(secs, only), pastc = only ? '' : pastClasses(programs, today, p => !p.subj);
  const wlink = `<a class="more" href="#words">단어장 · ${st.count}/${st.total} ›</a>`;
  return { bar: (only ? crumb('#en', '영어', esc(programs[only].name), secs[0]?.[1].desc) : crumb('#edu', '교육', '영어', `프로그램 ${secs.length}`)) + wlink, html: !html && !pastc ? EMPTY : only ? html : `${goals ? goalStrip(goals, period, progress.goals ?? {}, today) : ''}${html ? `<div class="psecs">${html}</div>` : ''}${pastc}` };
}

// 구역들: 과목 화면(only 없음)은 나란히 brief, 상세(only)는 머리 카드(왼쪽 300px)와 panel(단추, 범례)을 나란히, 그 아래 본문. panel이 없으면(회차 수업) 본문이 옆에 온다.
function secHtml(secs, only) {
  const sec = (k, v) => !only ? `<header class="sech p-${k}">${v.bar}</header>${v.html}` : `<div class="dtop"><header class="sech p-${k}">${v.head ?? v.bar}</header>${v.panel ?? v.html}</div>${v.panel ? v.html : ''}`;
  return secs.map(([k, v]) => `<section class="psec${only ? ' one' : ''}" id="sec-${k}">${sec(k, v)}</section>`).join('');
}

// 과목 화면 아래 '지난 수업': 끝난 회차 수업의 이름과 들은 해. 누르면 그 상세(학기 단추로 지난 학기도 본다).
function pastClasses(programs, today, pick) {
  const list = CLASSES.map(k => programs[k]).filter(p => p && pick(p) && classOver(p, today));
  const years = p => { const ys = [...(p.past ?? []), p].map(t => t.year).filter(Boolean); return ys.length ? [...new Set([Math.min(...ys), Math.max(...ys)])].join('~') : ''; };
  return list.length ? `<nav class="units pastc"><b>지난 수업</b>${list.map(p => `<a class="p-${esc(p.key)}" href="#${esc(p.key)}">${esc(p.name)}<small>${years(p)}</small></a>`).join('')}</nav>` : '';
}

// 체육 화면(#pe)과 그 프로그램 상세(#ballet). 영어 화면과 같은 구성. 프로그램은 자료의 subj가 'pe'인 회차 수업.
export function renderPe(programs, progress, today, only, cterm) {
  const secs = CLASSES.filter(k => programs[k]?.subj === 'pe' && (only ? k === only : !classOver(programs[k], today))).map(k => [k, renderLittlebee(programs[k], progress[k] ?? {}, today, !only, cterm)]);
  const html = secHtml(secs, only), pastc = only ? '' : pastClasses(programs, today, p => p.subj === 'pe');
  return { bar: only ? crumb('#pe', '체육', esc(programs[only].name), secs[0]?.[1].desc) : crumb('#edu', '교육', '체육', `프로그램 ${secs.length}`), html: !html && !pastc ? EMPTY : only ? html : `${html ? `<div class="psecs">${html}</div>` : ''}${pastc}` };
}

// 미술 화면(#art): 가진 교구로 하는 놀이(data/art.js)와 교구 돌려 쓰기(weeks, seasons, how. 없으면 안 보인다). 날짜와 체크가 없다.
export const artSummary = art => (art?.plays ?? []).map(p => ({ key: 'art', name: p.name, status: p.tools.length > 1 ? `교구 ${p.tools.length}가지` : p.tools[0] ?? '' }));
export function renderArt(art) {
  const card = (name, tags, text) => `<section class="dc s-art"><b class="mdt">${esc(name)}</b>${tags.length ? `<div class="arts">${tags.map(t => `<span class="chip pg">${esc(t)}</span>`).join('')}</div>` : ''}${text ? `<span>${esc(text)}</span>` : ''}</section>`;
  const sec = (title, note, body) => `<h2 class="mh2">${title}${note ? ` <small>${esc(note)}</small>` : ''}</h2>${body}`;
  return {
    bar: crumb('#edu', '교육', '미술', '가진 교구로 자유롭게'),
    html: `<div class="unit words">${art.plays.map(p => card(p.name, p.tools)).join('')}</div>`
      + (art.weeks ? sec('한 달에 교구 한 번씩', ['주 1번', art.weeksNote].filter(Boolean).join(' · '), `<div class="unit">${art.weeks.map(([n, tool, text]) => card(n, [tool], text)).join('')}</div>`) : '')
      + (art.seasons ? sec('철마다 조금씩', '', `<div class="unit">${art.seasons.map(([when, name, text]) => card(name, [when], text)).join('')}</div>`) : '')
      + (art.how ? sec('하는 방법', '', `<section class="keyx"><ul class="arth">${art.how.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>`) : ''),
  };
}

// ---- 영어 목표 ----
// 자료는 data/goals.js. 영어 화면 맨 위에 영역 카드(goalStrip), 누르면 목표 화면(#goals/<영역>)의 그 영역으로 간다.
// 영역 아이콘은 Lucide(https://lucide.dev)의 모양이다. ISC License, Copyright (c) Lucide Contributors. 일부는 Feather(MIT License, Copyright (c) Cole Bemis)에서 왔다.
const GOAL_ICON = {
  phonics: '<path d="M21 14h-5"/><path d="M16 16v-3.5a2.5 2.5 0 0 1 5 0V16"/><path d="M4.5 13h6"/><path d="m3 16 4.5-9 4.5 9"/>',
  reading: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  speaking: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  listening: '<path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0"/><path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4"/>',
  writing: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
  sight: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  activity: '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
  vocabulary: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
};
const goalIcon = key => `<span class="gi"><svg viewBox="0 0 24 24" aria-hidden="true">${GOAL_ICON[key] ?? ''}</svg></span>`;
// 목표의 기간 4가지. 영어 화면과 목표 화면이 같은 기간(period)을 본다. 처음은 일간.
const PERIODS = [['day', '일간'], ['week', '주간'], ['month', '월간'], ['year', '연간']];
const periodNav = p => `<nav class="units seg">${PERIODS.map(([k, l]) => `<button type="button" data-gperiod="${k}"${k === p ? ' class="on"' : ''}>${l}</button>`).join('')}</nav>`;
// 연간 목표는 기본과 도전 둘이다(도전이 없으면 하나).
const goalOf = (a, p) => p !== 'year' ? esc(a[p]) : a.stretch ? `<span class="gl"><i>기본</i>${esc(a.goal)}</span><span class="gl up"><i>도전</i>${esc(a.stretch)}</span>` : esc(a.goal);
// 일간 목표 체크: 진도의 goals에 "날짜/영역"으로 저장한다. 날짜가 열쇠라 다음 날에는 빈칸에서 시작하고 지난 기록은 남는다.
const goalCheck = (a, done, today) => `<label class="gck wkn"><input type="checkbox" data-check="${today}/${esc(a.key)}" aria-label="${esc(a.name)} 오늘 했어요"${done[`${today}/${a.key}`] ? ' checked' : ''}></label>`;
const goalCount = (g, done, today) => `<span class="gcount">오늘 <b>${g.areas.filter(a => done[`${today}/${a.key}`]).length}/${g.areas.length}</b></span>`;
const goalStrip = (g, p = 'day', done, today) => `<section class="psec goalbar" id="sec-goals"><div class="ghead"><h2><a href="#goals">${esc(g.title)} ›</a></h2>${p === 'day' ? goalCount(g, done, today) : ''}${periodNav(p)}</div><div class="gcards">${g.areas.map(a => `<div class="gcard">${goalIcon(a.key)}<b><a href="#goals/${esc(a.key)}">${esc(a.name)}</a></b>${p === 'day' ? goalCheck(a, done, today) : ''}<span class="gtx">${goalOf(a, p)}</span></div>`).join('')}</div></section>`;

// 목표 화면: 영역마다 고른 기간의 목표와 교재. 일간·주간에는 빈도와 방법, 연간에는 지금 수준과 확인 방법도 보인다. 교재 이름은 보유 도서(books)에서 찾는다. 계획 = 계획표에 있는 책, 보유 = 가지고만 있는 책.
export function renderGoals(g, books, programs, p = 'day', done = {}, today = '') {
  const often = p === 'day' || p === 'week', year = p === 'year';
  const mats = a => {
    const list = (a.books ?? []).map(k => books.find(b => b.key === k) ?? (programs[k] && { key: k, name: programs[k].name, program: k })).filter(Boolean); // 책이 아닌 프로그램(슈퍼매직파닉스)도 계획으로
    const line = (label, bs) => bs.length ? `<span>${label}</span>${bs.map(b => b.program ? `<span class="chip pg p-${esc(b.program)}">${esc(programs[b.program]?.name ?? b.name)}</span>` : `<span class="chip ver">${esc(b.name)}</span>`).join('')}` : '';
    return list.length ? line('계획', list.filter(b => b.program)) + line('보유', list.filter(b => !b.program)) : `<b>교재 없음</b><span>${esc(a.none)}</span>`;
  };
  const row = (label, html) => html ? `<dt>${label}</dt><dd>${html}</dd>` : '';
  const card = a => `<section class="goal" id="goal-${esc(a.key)}">${goalIcon(a.key)}<div><h2>${esc(a.name)}${often && a.freq ? `<small>${esc(a.freq)}</small>` : ''}${p === 'day' ? goalCheck(a, done, today) : ''}</h2><p class="gt">${goalOf(a, p)}</p>`
    + `<dl>${row('방법', often && [...(a.how ?? []).map(h => `<p>${esc(h)}</p>`), ...(a.say ?? []).map(([en, ko]) => `<p><q>${esc(en)}</q> ${esc(ko)}</p>`)].join(''))}${row('지금', year && a.now && `${esc(a.now[1])} <small>${esc(a.now[0])}</small>`)}${row('확인', year && a.check && esc(a.check))}${row('교재', `<div class="gm">${mats(a)}</div>`)}</dl></div></section>`;
  return { bar: crumb('#en', '영어', esc(g.title), g.basis), html: `<section class="psec" id="sec-goals"><div class="ghead">${periodNav(p)}${p === 'day' ? goalCount(g, done, today) : ''}</div><div class="goals">${g.areas.map(card).join('')}</div></section>` };
}

// 단어장: 단어마다 뜻과 이해도 4단계를 고른다(같은 단어는 다른 책에서도 같이 바뀐다). all = wordGroups(), known = progress.words.
// 보기: 전체 단어(처음 보기) = 단어마다 가르치는 곳(프로그램과 책), book = 교재별(책마다 카드). 전체 단어는 cat = 주제별(처음 정렬, word-categories.js), abc = A–Z순.
// part = 'sight'이면 사이트워드 페이지(#words/sight: 사이트워드 스토리북과 사이트 워드 분류의 단어), 아니면 일반 단어 페이지(#words: 그 밖의 단어).
const SIGHT_WORDS = new Set(WORD_CATS.find(c => c.key === 'sight')?.words ?? []);
export function renderWords(all, known, mode = 'cat', part = '') {
  // 사이트워드 스토리북의 단어는 다른 분류(water, up 등)에 있어도 사이트워드 페이지에 다 나온다. 그 단어가 다른 교재에도 있으면 일반 단어 페이지에도 나온다.
  const sight = part === 'sight', keep = (w, g) => sight ? g.prog === 'sight' || SIGHT_WORDS.has(wordKey(w)) : g.prog !== 'sight' && !SIGHT_WORDS.has(wordKey(w));
  const groups = all.map(g => ({ ...g, sets: g.sets.map(s => ({ ...s, words: s.words.filter(w => keep(w, g)) })).filter(s => s.words.length) })).filter(g => g.sets.length);
  const st = wordStat(groups, known);
  // 묶음: 일반 단어는 주제(word-categories.js), 사이트워드는 스토리북 단계(Level A~D). 단계에 없는 단어(카카오, 에그의 사이트 워드)는 "다른 교재"
  const cats = sight ? groups.filter(g => g.prog === 'sight').map(g => ({ key: g.title, label: `${g.title} · ${g.note}`, words: g.sets.flatMap(x => x.words.map(wordKey)) })) : WORD_CATS;
  let n = 0; // 라디오 묶음 이름. 교재별에서는 같은 단어가 여러 번 나온다
  const item = (w, src = '') => {
    const key = wordKey(w), lv = wordLevel(known[key]), name = `w${n++}`;
    return `<div class="wrow"><p class="wn"><b lang="en">${esc(w)}</b>${WORD_KO[key] ? `<span>${esc(WORD_KO[key])}</span>` : ''}</p><div class="seg-row wlv" role="radiogroup" aria-label="${esc(w)} 이해도">${WORD_LEVELS.map((l, i) => `<label><input type="radio" name="${name}" data-word="${esc(key)}" value="${i}"${i === lv ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>${src}</div>`;
  };
  const card = g => `<div class="dc p-${g.prog}"><div class="dl"><span class="chip solid">${esc(g.name)}</span><b class="wt">${esc(g.title)}</b><em>${esc(g.note)}</em></div>`
    + g.sets.map(s => `${s.label ? `<small class="wl${s.mat ? ` t-${s.mat}` : ''}">${esc(s.label)}</small>` : ''}<div>${s.words.map(w => item(w)).join('')}</div>`).join('') + '</div>';
  const idx = wordIndex(groups), both = idx.filter(w => new Set(w.sources.map(s => s.prog)).size > 1).length;
  const row = w => item(w.word, `<ul>${w.sources.map(s => `<li><span class="src p-${s.prog}">${esc(s.name)}</span> ${esc(s.note)} · ${esc(s.title)}</li>`).join('')}</ul>`);
  const btn = (k, l, on) => `<button type="button" data-wmode="${k}"${on ? ' class="on"' : ''}>${l}</button>`;
  const parts = `<nav class="units seg s-en wparts"><button type="button" data-wpart=""${sight ? '' : ' class="on"'}>일반 단어</button><button type="button" data-wpart="sight"${sight ? ' class="on"' : ''}>사이트워드</button></nav>`;
  const modes = `<nav class="units seg s-en">${btn('cat', '전체 단어', mode !== 'book')}${btn('book', '교재별', mode === 'book')}</nav>`
    + (mode === 'book' ? '' : `<nav class="units minor"><span>정렬</span>${btn('cat', sight ? '단계별' : '주제별', mode === 'cat')}${btn('abc', 'A–Z', mode === 'abc')}</nav>`);
  const info = `<p class="uinfo">단어마다 아이의 이해도를 누른다 · ${WORD_LEVELS.slice(1).map((l, i) => `${l} <b>${st.levels[i + 1]}</b>`).join(' · ')} · 여러 프로그램에 나오는 단어 <b>${both}</b></p>`;
  const body = mode === 'abc' ? `<div class="wlist">${idx.map(row).join('')}</div>`
    : mode === 'cat' ? `<div class="wcats">${wordCats(idx, cats, sight ? '다른 교재' : '기타').map(c => `<section class="wcat${c.key === 'etc' ? ' etc' : ''}"><h3 class="gh">${esc(c.label)}<span>${esc(sight ? '' : c.key + ' · ')}${c.words.length}</span></h3>${c.words.map(row).join('')}</section>`).join('')}</div>`
    : `<div class="unit words">${groups.map(card).join('')}</div>`;
  return {
    bar: crumb('#en', '영어', sight ? '단어장 · 사이트워드' : '단어장') + `<div class="prog"><span>아는 단어 ${st.count}/${st.total}</span><div class="pbar"><i style="width:${st.total ? Math.round(st.count / st.total * 100) : 0}%"></i></div></div>`,
    html: groups.length ? `<section class="psec" id="sec-words"><div class="wbar">${parts}${modes}${info}</div>${body}</section>` : EMPTY,
  };
}

// ---- 진도표 (영어 화면의 구역) ----
// 두 함수 모두 { bar, html }을 돌려준다. bar = 구역 머리(이름과 진도), html = 본문. 체크 상자의 data-check가 진도 키다.
const EMPTY = '<p class="empty">자료 없음</p>';
const md = d => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`; // 2027-01-04 → 1/4
const toolBadge = (tool, no) => tool === 'cd' ? `<span class="tool cd">CD${no ? `<b>${esc(no)}</b>` : ''}</span> ` : tool === 'pen' ? '<span class="tool pen">키즈펜</span> ' : '';
// 간추린 보기의 카드 4장: i번째(지금 할 것)부터, 끝에 닿으면 끝의 4장.
const four = (cards, i) => { const s = Math.max(0, Math.min(i, cards.length - 4)); return cards.slice(s, s + 4).join(''); };
const brief = (cls, cards) => `<div class="${cls}"><div class="unit brief">${cards}</div></div>`;
const gauge = (text, count, total) => `<div class="prog"><span>${text}</span><div class="pbar"><i style="width:${total ? Math.round(count / total * 100) : 0}%"></i></div></div>`;
const programBar = (p, text, count, total) => `<h2><a href="#${esc(p.key)}">${esc(p.name)}</a></h2>${gauge(text, count, total)}`;
// 상세 화면의 머리 카드: 큰 글자(Unit 1, Yellow, 1/4회), 진도, 다음 할 일
const detailHead = (big, text, count, total, nx) => `<b class="big">${esc(big)}</b>${gauge(text, count, total)}${nx ? `<div class="nx">${nx}</div>` : ''}`;

// 카카오 잉글리시: Unit 선택, 배우는 내용, Day 카드. unitN이 없으면 아직 할 Day가 남은 첫 Unit.
export function renderKakao(p, done, unitN, short) {
  const ready = p.units.filter(u => u.days);
  const unit = ready.find(u => u.n === unitN) ?? ready.find(u => kakaoStat(u, done).next) ?? ready[0];
  if (!unit) return { bar: programBar(p, '', 0, 0), html: EMPTY };
  const st = kakaoStat(unit, done);
  const month = u => `${+u.month.slice(5)}월`;
  const ucv = u => u.story?.cover ? `<img class="ucv" src="${esc(u.story.cover)}" alt="" title="${esc(u.story.title)}">` : ''; // Unit 단추의 작은 표지
  const units = p.units.map(u => u.days
    ? `<button type="button" data-unit="${u.n}"${u === unit ? ' class="on"' : ''}>${ucv(u)}Unit ${u.n}<small>${month(u)} · ${kakaoStat(u, done).count}/${u.days.length}</small></button>`
    : `<button type="button" disabled title="${u.story ? `${esc(u.story.title)} · ` : ''}가이드를 받으면 채움">${ucv(u)}Unit ${u.n}<small>${month(u)}</small></button>`).join('');
  const matChip = m => p.mats[m] ? `<span class="chip m-${esc(m)}">${esc(p.mats[m])}</span>` : '';
  const info = `<div class="uinfo"><span>교재 ${Object.keys(p.mats).map(matChip).join(' ')}</span><span>도구 ${toolBadge('cd')}${toolBadge('pen')}</span></div>`;

  const mark = en => esc(en).replace(/\{(.+?)\}/g, '<mark>$1</mark>').replace(/___/g, '<span class="bl"></span>'); // {낱말} = 바꿔 넣는 말, ___ = 빈칸
  const { story, friends, abc, sight } = unit;
  const learn = [
    story && `<section class="keyx"><div class="bkh">${cover(story.cover)}<div><span class="chip m-story">${esc(p.mats.story ?? '스토리북')} · 주요 표현</span><b class="stt">${esc(story.title)}</b></div></div>
      <div>${story.lines.map(([en, ko]) => `<p><span class="en">${mark(en)}</span><span class="ko">${esc(ko)}</span></p>`).join('')}</div>
      <div class="sw">${story.swaps.map(([verb, words]) => `<p><mark>${esc(verb)}</mark>${esc(words)}</p>`).join('')}</div></section>`,
    friends && `<section class="keyx"><h3>${esc(p.mats.friends ?? '프렌즈북')} · ${esc(friends.label)}</h3><p class="sws">${friends.words.map(w => `<mark>${esc(w)}</mark>`).join('')}</p></section>`,
    abc && `<section class="keyx"><h3>알파벳 단어</h3>${abc.map(([lt, words]) => `<p class="abc"><span class="lt">${esc(lt)}</span>${words.map(w => `<i>${esc(w[0])}</i>${esc(w.slice(1))}`).join(' · ')}</p>`).join('')}</section>`,
    sight && `<section class="keyx"><h3>사이트 워드</h3><p class="sws">${sight.words.map(w => `<mark>${esc(w)}</mark>`).join('')}</p>${sight.lines.map(l => `<p class="st">${l.split(' ').map(w => sight.words.some(x => x.toLowerCase() === w.toLowerCase()) ? `<b>${esc(w)}</b>` : esc(w)).join(' ')}</p>`).join('')}</section>`,
  ].filter(Boolean).join('');

  const cards = unit.days.map((tasks, i) => {
    const d = i + 1, key = kakaoKey(unit.n, d), at = done[key], next = d === st.next;
    return `<div class="dc${at ? ' done' : ''}${next ? ' next' : ''}"><label class="dl wkc"><span class="wkn"><input type="checkbox" data-check="${key}"${at ? ' checked' : ''}>Day ${d}</span>${at ? `<em>${md(at)} 완료</em>` : ''}${next ? '<b class="badge">다음 할 일</b>' : ''}</label>`
      + tasks.map(([m, tx, tool, no]) => `<div class="task${at ? ' done' : ''}">${toolBadge(tool, no)}${matChip(m)}${matChip(m) ? ' ' : ''}${esc(tx)}</div>`).join('') + '</div>';
  });
  return {
    bar: programBar(p, `Unit ${unit.n} · ${st.count}/${st.total}`, st.count, st.total),
    html: short ? brief('p-kakao', four(cards, st.next ? st.next - 1 : cards.length))
      : `<div class="p-kakao">${learn ? `<div class="learn">${learn}</div>` : ''}<div class="unit"><h3 class="gh">Day</h3>${cards.join('')}</div></div>`,
    desc: p.plan, head: detailHead(`Unit ${unit.n}`, `${st.count}/${st.total} Day`, st.count, st.total, st.next ? `다음 할 일 <b>Day ${st.next}</b>` : ''),
    panel: `<div class="dpanel p-kakao"><nav class="units">${units}</nav>${info}</div>`,
  };
}

// 잉글리시 에그: 센터 수업 시간표. 단계 단추로 고른다(eterm = 단계 key). 없으면 책 목록이 있는 첫 단계. 다녀온 주에 체크.
// 날짜(date)가 없는 주는 수업일 없이 책만 보인다(27 SS 시간표 전).
export function renderEgg(p, done, today, short, eterm) {
  const ready = p.terms.filter(t => t.groups), term = ready.find(t => t.key === eterm) ?? ready[0];
  if (!term) return { bar: programBar(p, '', 0, 0), html: EMPTY };
  const weeks = termWeeks(term), st = eggStat(term, done), focus = eggFocus(weeks.filter(w => w.date), today);
  const levels = p.terms.map(t => t.groups
    ? `<button type="button" data-eterm="${esc(t.key)}"${t === term ? ` class="on lvbtn-${esc(t.lv)}"` : ''}>${esc(t.label)}<small>${esc(t.months)}</small></button>`
    : `<button type="button" disabled title="시간표가 나오면 채움">${esc(t.label)}<small>${esc(t.months)}</small></button>`).join('');
  const lv = esc(term.lv);
  const fw = weeks.find(w => w.n === focus.n);
  const info = `<div class="uinfo"><span><span class="chip st-${lv}">${esc(term.label)}</span> 스토리북</span><span>${p.terms.map(t => `<span class="chip lvp-${esc(t.lv)}">${esc(t.label)}+</span>`).join(' ')} 플러스북</span></div>`;
  const lvName = Object.fromEntries(p.terms.map(t => [t.lv, t.label])); // 캡슐에는 이니셜 대신 단계 이름
  const swap = s => esc(s).replace(/\[(.+?)\]/g, (_, g) => g.split(' / ').map(a => `<mark>${a}</mark>`).join('&nbsp;/ ')); // [a / b] = 바꿔 넣는 말

  const card = w => {
    const key = eggKey(term.key, w.n), at = done[key], cur = w.n === focus.n;
    const sub = w.sub ? `<p class="sub">${esc(w.sub)}${w.subUnsure ? ' <small>(확인 필요)</small>' : ''}</p>` : '';
    const text = w.text ? `<dt>본문</dt><dd class="story">${w.text.map(t => `<p>${esc(t)}</p>`).join('')}</dd>` : '';
    const notes = w.words ? `<dl class="bkx"><dt>단어</dt><dd class="wds">${w.words.map(x => `<span>${esc(x)}</span>`).join('')}</dd><dt>표현</dt><dd><ul>${w.expr.map(e => `<li>${swap(e)}</li>`).join('')}</ul></dd>${text}</dl>` : '';
    const [plv, plus, unsure] = w.plus;
    return `<div class="dc${cur ? ' next' : ''}${at ? ' done' : ''}"><label class="dl wkc"><span class="wkn"><input type="checkbox" data-check="${key}"${at ? ' checked' : ''}>${w.n}주</span>${w.date ? `<em>${classDay(w.date)}</em>` : ''}${cur ? `<b class="badge">${focus.label}</b>` : ''}</label>`
      + `<div class="bk${notes ? ' bkn' : ''}"><div class="bkh">${cover(w.cover)}<div><span class="chip st-${lv}">${esc(term.label)}</span> <b class="bt">${esc(w.story)}</b>${sub}</div></div>${notes}</div>`
      + `<div class="bk">${w.plusCover ? `<img class="pcv" src="${esc(w.plusCover)}" alt="">` : ''}<span class="chip lvp-${esc(plv)}">${esc(lvName[plv] ?? plv)}+</span> ${esc(plus)}${unsure ? ' <small>(확인 필요)</small>' : ''}${w.plusExpr ? `<dl class="bkx"><dt>표현</dt><dd><ul>${w.plusExpr.map(e => `<li>${swap(e)}</li>`).join('')}</ul></dd></dl>` : ''}</div></div>`;
  };
  if (short) { // 이번 주가 든 달(묶음) 하나
    const g = term.groups.find(g => g.weeks.some(w => w.n === focus.n)) ?? term.groups.find(g => g.weeks.some(w => !done[eggKey(term.key, w.n)])) ?? term.groups.at(-1);
    return { bar: programBar(p, `금요일 수업 ${st.count}/${st.total}주`, st.count, st.total), html: brief('p-egg', four(g.weeks.map(card), 0)) };
  }
  const grid = term.groups.map(g => `<h3 class="gh">${esc(g.label)}<span>${esc(g.theme)}${g.note ? ` · ${esc(g.note)}` : ''}</span></h3>${g.weeks.map(card).join('')}`).join('');
  return {
    bar: programBar(p, `금요일 수업 ${st.count}/${st.total}주`, st.count, st.total),
    html: `<div class="p-egg"><div class="unit">${grid}</div></div>`,
    desc: '매주 금요일 센터 수업 · 주마다 책 2권 · 다녀온 주에 체크' + (weeks.some(w => w.date) ? '' : ' · 수업일은 27 SS 시간표가 나오면 (책 순서는 센터 26 FW 스케줄표)'), head: detailHead(term.label, `${st.count}/${st.total}주`, st.count, st.total, fw ? `${focus.label} <b>${fw.n}주 · ${classDay(fw.date)}</b>` : ''),
    panel: `<div class="dpanel p-egg"><nav class="units">${levels}</nav>${info}</div>`,
  };
}

// 부모 가이드 구역: 한 주 흐름(표), 핵심, 잘 되고 있다는 신호. 자료는 프로그램의 guide.
const guideSec = g => `<section class="pguide"><h3 class="gh">부모 가이드<span>한 주에 한 권 · 하루 5분</span></h3><div class="pgw"><table>${g.week.map(([d, t, m]) => `<tr><th>${esc(d)}</th><td>${esc(t)}</td><td class="m">${esc(m)}</td></tr>`).join('')}</table>`
  + `<div class="pgs"><div><h4>핵심</h4><dl>${g.keys.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div><div><h4>잘 되고 있다는 신호</h4><ul>${g.signs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div></div></section>`;
// 한 주에 한 권 읽는 책 묶음(사이트워드 스토리북, 래프어랏 파닉스): 단계 고르기, 달마다 권 카드. 읽은 권에 체크. 처음 단계는 오늘이 끝나기 전인 첫 단계.
export function renderSight(p, done, today, short, slevel) {
  const level = p.levels.find(l => l.key === slevel) ?? p.levels.find(l => sightBooks(l).at(-1).date >= today) ?? p.levels.at(-1);
  const books = sightBooks(level), st = sightStat(level, done), focus = eggFocus(books, today), label = focus.label === '이번 주' ? '이번 주' : '다음 책';
  const fb = books.find(b => b.n === focus.n);
  const card = b => {
    const key = sightKey(level.key, b.n), at = done[key], cur = b.n === focus.n;
    return `<div class="dc${cur ? ' next' : ''}${at ? ' done' : ''}"><label class="dl wkc"><span class="wkn"><input type="checkbox" data-check="${key}"${at ? ' checked' : ''}>${b.no}권</span><em>${md(b.date)} 주</em>${cur ? `<b class="badge">${label}</b>` : ''}</label><div class="bk"><div class="bkh">${cover(b.cover ?? p.cover)}<div>${b.word ? `<span class="chip sw">${esc(b.word)}</span> ` : ''}<b class="bt">${esc(b.title)}</b></div></div></div></div>`;
  };
  const bar = programBar(p, `${level.label} ${st.count}/${st.total}권`, st.count, st.total);
  if (short) return { bar, html: brief(`p-${esc(p.key)}`, four(books.map(card), Math.max(0, books.findIndex(b => focus.n ? b.n === focus.n : !done[sightKey(level.key, b.n)])))) };
  const levels = p.levels.map(l => `<button type="button" data-slevel="${esc(l.key)}"${l === level ? ' class="on"' : ''}>${esc(l.label)}<small>${l.start.slice(2, 4)}년 ${+l.start.slice(5, 7)}~${+sightBooks(l).at(-1).date.slice(5, 7)}월</small></button>`).join('');
  const grid = Object.entries(Object.groupBy(books, b => +b.date.slice(5, 7))).map(([m, bs]) => `<h3 class="gh">${m}월<span>${bs.length}권</span></h3>${bs.map(card).join('')}`).join('');
  return {
    bar, html: `${p.guide ? guideSec(p.guide) : ''}<div class="p-${esc(p.key)}"><div class="unit">${grid}</div></div>`,
    desc: `${p.plan} · 읽은 권에 체크`, head: detailHead(level.label, `${st.count}/${st.total}권`, st.count, st.total, fb ? `${label} <b>${fb.no}권 · ${esc([fb.word, fb.title].filter(Boolean).join(' · '))}</b>` : ''),
    panel: `<div class="dpanel p-${esc(p.key)}"><nav class="units">${levels}</nav>${p.note ? `<div class="uinfo"><span>${esc(p.note)}</span></div>` : ''}</div>`,
  };
}

// 회차 수업의 주차 카드. 다녀온 주에 체크. 수업일(date)이 있으면 날짜와 이번 주를 보인다.
// 상세(카카오 잉글리시와 같은 배치): 머리 카드 옆 panel에 학기 단추와 강좌 정보, 그 아래 회차 카드 4열.
// 학기 단추로 지난 학기(p.past)를 고르면 그 학기의 회차와 강좌 정보를 보인다. 지난 학기 회차도 체크한다(중간부터 들은 학기). cterm = '<프로그램>:<지난 학기 순서>', 없으면 이번 학기.
export function renderLittlebee(p, done, today, short, cterm = '') {
  const st = beeStat(p, done), focus = eggFocus(p.weeks.filter(w => w.date), today);
  const fw = p.weeks.find(w => w.n === focus.n);
  const body = w => {
    const story = w.story ? '<span class="chip pg">Story Time</span> ' : '';
    return w.title ? `<div class="bk"><b class="bt">${story}${esc(w.title)}</b>${w.sub ? `<p class="sub">${esc(w.sub)}</p>` : ''}${w.words ? `<dl class="bkx"><dt>단어</dt><dd class="wds">${w.words.map(x => `<span>${esc(x)}</span>`).join('')}</dd></dl>` : ''}</div>` : '';
  };
  const card = (w, key = beeKey(w.n), cur = w.n === focus.n) => {
    const at = done[key];
    const day = w.date ? classDay(w.date) : at ? `${md(at)} 체크` : '';
    return `<div class="dc${cur ? ' next' : ''}${at ? ' done' : ''}"><label class="dl wkc"><span class="wkn"><input type="checkbox" data-check="${key}"${at ? ' checked' : ''}>${w.n}회</span>${day ? `<em>${day}</em>` : ''}${cur ? `<b class="badge">${focus.label}</b>` : ''}</label>${body(w)}</div>`;
  };
  const past = p.past ?? [], [ck, ci] = cterm.split(':'), sel = ck === p.key && ci ? past[+ci] : undefined; // 고른 지난 학기. 이번 학기 단추는 순서가 빈칸('<프로그램>:')
  const pk = x => `${x.year ?? ''}${x.term}-`, pastDone = x => (x.weeks ?? []).filter(w => done[pk(x) + beeKey(w.n)]).length; // 지난 학기 체크 키: '2026봄-w3'
  const t = sel ?? p, infoRows = t.info ? [...t.info, ...(t.url ? [['강좌 페이지', t.url]] : [])] : [];
  const info = infoRows.length ? `<dl class="pinfo">${infoRows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${k === '강좌 페이지' ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v)}</dd></div>`).join('')}</dl>` : '';
  // 학기 단추는 연도별 줄로 묶는다: 왼쪽에 연도, 오른쪽에 그 해 학기의 작은 단추(학기 이름 + 다녀온 회수). 학기가 많아도 줄이 정리된다
  const yearOf = x => String(x.year ?? x.weeks?.find(w => w.date)?.date.slice(0, 4) ?? x.span?.[0].slice(0, 4) ?? '');
  const btn = (x, i, label) => `<button type="button" data-cterm="${esc(p.key)}:${i}"${x === t ? ' class="on"' : ''}>${esc(x.term ?? '이번 학기')}${label ? `<small>${esc(label)}</small>` : ''}</button>`;
  const all = [...past.map((x, i) => [x, i, [x.story, x.weeks && `${pastDone(x)}/${x.weeks.length}${x.weeks[0]?.date ? '회' : '주'}`].filter(Boolean).join(' · ')]), [p, '', [p.story, `${st.count}/${st.total}회`].filter(Boolean).join(' · ')]];
  const byYear = [...Map.groupBy(all, ([x]) => yearOf(x))]; // Map: 연도를 학기 순서대로(Object는 숫자 키를 앞으로 정렬)
  const terms = past.length ? `<nav class="units terms">${byYear.map(([y, xs]) => `<div class="ty"><b>${esc(y)}</b>${xs.map(a => btn(...a)).join('')}</div>`).join('')}</nav>` : '';
  const panel = terms || info ? `<div class="dpanel p-${esc(p.key)}">${terms}${info}</div>` : undefined;
  return {
    bar: programBar(p, `${p.day ?? '토요일'} 수업 ${st.count}/${st.total}회`, st.count, st.total),
    html: short ? brief(`p-${esc(p.key)}`, four(p.weeks.map(w => card(w)), Math.max(0, p.weeks.findIndex(w => focus.n ? w.n === focus.n : !done[beeKey(w.n)]))))
      : `<div class="p-${esc(p.key)}"><div class="unit">${sel ? (sel.weeks ?? []).map(w => card(w, pk(sel) + beeKey(w.n), false)).join('') || '<p class="empty">이 학기는 기간만 있어요.</p>' : p.weeks.map(w => card(w)).join('')}</div></div>`,
    panel,
    desc: `${[p.plan, p.place].filter(Boolean).join(' · ')} · 다녀온 주에 체크`, head: detailHead(p.level ?? `${p.day ?? '토요일'} 수업`, `${st.count}/${st.total}회`, st.count, st.total, fw ? `${focus.label} <b>${fw.n}회 · ${classDay(fw.date)}</b>` : ''),
  };
}
