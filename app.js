// app.js — 상태, 렌더링, 이벤트
import { CATEGORIES, SUBJECTS, THEMES, DAYCARE_THEMES, packLanes, isDayItem, isMonthRange, parseDate, monthBounds, ymd } from './roadmap.js';
import { TEACHERS, SOURCES, RECS, ageMonths, ageLabel, pickRecs } from './recommend.js';
import { esc, renderLibrary, renderBook, renderEdu, renderEn, renderPe, renderArt, artSummary, renderGoals, renderWords, COVER_NONE } from './edu-view.js';
import { toggleDone, setWord, planBars, programList, wordGroups, ownWish, addGame, dropAdded } from './edu.js';
import { renderActivities, renderTrips, activityYear, placeOf, dayLabel } from './activity.js';
import { renderMonth, renderWeekView, weekStart, shiftDay } from './month.js';
import { CLIENT_ID, getUser, showLoginButton, logout } from './auth.js';
import { initDrive, initShare, driveLabel, shareLabel, localDay, sizeLabel } from './drive.js';
import { recordTables } from './sheet.js';
import { renderMath, mathSummary, mathPlanBar, mathWeekEvents } from './math-view.js';
import { initMath } from './math-ui.js';
import { parseBackup, backupSummary, restore } from './backup.js';
import { renderHealth, healthWeekCard } from './health-view.js';
import { initHealth } from './health-ui.js';
import { STANDARD } from './growth-standard.js';
import { renderSitemap } from './sitemap.js';
import { renderDaycare } from './daycare-view.js';
import { renderKo, koSummary, koPlanBar } from './hangul-view.js';
import { initKo } from './hangul-ui.js';
import { todayPlan, toggleToday, renderToday, renderMore } from './today.js';
import { data, demo, isSource, keepBundle, makeBundle } from './source.js';
// 주소에 ?demo 가 있으면 메모리 전용 더미 저장소(store-demo.js). 호출부는 같다.
const store = await import(demo ? './store-demo.js' : './store.js');
const { DEFAULT_SETTINGS } = store;
// 교육자료(data)는 source.js가 고른다. 없으면 빈 자료로 연다.
const books = () => [...(data.books ?? []), ...(state.progress.added ?? [])]; // data/의 책 + 사고 싶은 책에서 옮긴 책
const programs = data.programs ?? {};
const bookInfo = data.bookInfo ?? {}; // 책 상세의 내용
const goals = data.goals; // 영어 목표
const daycare = data.daycare ?? {}; // { 연도: 다닌 어린이집 이름 }
const math = data.math; // 수학 커리큘럼(data/math.js). 없으면 수학 화면이 열리지 않는다
const art = data.art; // 미술(data/art.js). 없으면 미술 화면이 열리지 않는다
const hangul = data.hangul; // 한글 연계표(data/hangul.js). 없으면 한글 화면이 열리지 않는다

// 그 화면이 어느 탭에 드는가
const navOf = v => ['today', 'plan', 'health', 'library'].includes(v) ? v : ['edu', 'en', 'words', 'goals', 'math', 'ko', 'art', 'pe'].includes(v) || programs[v] ? 'edu' : 'more';

const today = new Date();
const todayStr = ymd(today.getFullYear(), today.getMonth(), today.getDate());
// 화면은 주소의 # 뒤로 구분한다. 없거나 모르는 값이면 오늘. 뒤로 가기와 새로고침이 통한다.
// 막대 없는 화면(TABS)과 화면 막대가 붙는 화면(SUBS). 프로그램 진도표는 자료가 있을 때만 열린다. 위 탭은 navOf가 정한다.
const TABS = ['today', 'plan', 'more', 'library', 'notes'];
const SUBS = ['activity', 'edu', 'en', 'kakao', 'egg', 'littlebee', 'sight', 'laugh', 'words', 'goals', 'math', 'ko', 'art', 'pe', 'ballet', 'tnt', 'kingkong', 'yugong', 'ttolmangi', 'glendoman', 'health', 'trip', 'daycare', 'sitemap']; // 계획 > 교육(edu) > 영어(en) > 프로그램 상세(kakao, egg, littlebee), 단어장(words), 목표(goals). 교육 > 체육(pe) > 발레(ballet)
const SUB_CLS = { activity: 'activity', edu: 'edu', en: 's-en', kakao: 'p-kakao', egg: 'p-egg', littlebee: 'p-littlebee', sight: 'p-sight', laugh: 'p-laugh', words: 's-en', goals: 's-en', math: 's-math', ko: 's-ko', art: 's-art', pe: 's-pe', ballet: 'p-ballet', tnt: 'p-tnt', kingkong: 'p-kingkong', yugong: 'p-yugong', ttolmangi: 'p-ttolmangi', glendoman: 'p-glendoman', health: 'health', trip: 'activity', daycare: 'daycare', sitemap: '' };
const viewFromHash = () => { const v = location.hash.slice(1).split('/')[0]; return TABS.includes(v) || v === 'activity' || v === 'trip' || v === 'daycare' || v === 'health' || v === 'edu' || v === 'en' || v === 'words' || v === 'sitemap' || (v === 'goals' && goals) || (v === 'math' && math) || (v === 'ko' && hangul) || (v === 'art' && art) || (v === 'pe' && Object.values(programs).some(p => p.subj === 'pe')) || (SUBS.includes(v) && programs[v]) ? v : 'today'; };
const tabOf = view => SUBS.includes(view) ? 'plan' : view;
// 브라우저 탭 제목: 지금 화면 이름 - 하이스쿨. 프로그램 상세는 프로그램 이름. ?demo는 앞에 [데모].
const PAGE = { today: '오늘', more: '더보기', plan: '계획', library: '교육자료', notes: '메모', activity: '체험', trip: '여행', daycare: '어린이집', edu: '교육', en: '영어', words: '단어장', goals: '영어 루틴', math: '수학', ko: '한글', art: '미술', pe: '체육', health: '건강', sitemap: '사이트맵' };
const state = { view: viewFromHash(), tab: tabOf(viewFromHash()), unit: null, progress: {}, year: today.getFullYear(), month: today.getMonth(), week: weekStart(todayStr), items: [], notes: [], settings: DEFAULT_SETTINGS }; // load() 실패해도 그려지도록 기본 설정
const OWNER_LABEL = { mom: '엄마', dad: '아빠' };
// 연간 표 줄 머리의 과목 아이콘(선 그림): 영어는 글자 A, 수학은 더하기와 빼기, 한글은 ㄱ
const SUBJ_ICON = { en: '<path d="M5 20 12 4l7 16M8 14h8"/>', math: '<path d="M4 8h7M7.5 4.5v7M14 8h6M4.5 16.5l5 5M9.5 16.5l-5 5M14 17h6M14 21h6"/>', ko: '<path d="M5 6h13v13"/>', pe: '<circle cx="12" cy="4.5" r="2"/><path d="M5 9l7 2 7-2M12 11v4M8.5 21l3.5-6 3.5 6"/>', art: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2a10 10 0 0 0 0 20 1.7 1.7 0 0 0 1.7-1.7c0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1a1.7 1.7 0 0 1 1.7-1.7h2A5.6 5.6 0 0 0 22 11c0-5-4.5-9-10-9z"/>' }; // 체육은 사람, 미술은 팔레트(Lucide palette)

const $ = (sel, root = document) => root.querySelector(sel);

async function load() {
  state.items = await store.listItems();
  state.notes = await store.listNotes();
  state.settings = await store.getSettings();
  state.progress = await store.getProgress();
}

// 사용 중인 과목만, CATEGORIES 순서로. 전부 꺼져 있으면(비정상 데이터) 전체.
function activeCategories() {
  const a = CATEGORIES.filter(c => state.settings.categories.includes(c.key));
  return a.length ? a : CATEGORIES;
}

// 주소 #library/<책 키>의 책. 없으면 undefined(보유 도서 목록)
const bookView = () => { const [v, key] = location.hash.slice(1).split('/'); return v === 'library' ? books().find(b => b.key === key) : undefined; };
// 처분한 책: 진도의 books에 { <책 키>: 처분한 날짜 }로 저장한다.
const gone = () => state.progress.books ?? {};

function render() {
  document.body.dataset.tab = state.tab;
  document.body.dataset.view = state.view;
  document.body.dataset.plan = planView();
  $('#year-label').textContent = state.year;
  const { name, birth } = state.settings.child;
  $('#child-label').textContent = birth ? `${name || '아이'} · ${ageLabel(ageMonths(birth, todayStr))}` : '설정';
  $('#child-av').textContent = (name || '').trim()[0] ?? ''; // 아바타: 이름 첫 글자. 이름이 없으면 비워서 숨긴다
  renderUserBtn();
  $('#add-btn').textContent = state.tab === 'notes' ? '+ 메모' : '+ 추가';
  for (const b of $('#tabs').children) b.classList.toggle('on', b.dataset.tab === navOf(state.view));
  const book = bookView();
  document.title = `${demo ? '[데모] ' : ''}${book?.name ?? PAGE[state.view] ?? programs[state.view]?.name ?? ''} - 하이스쿨`;
  const sub = SUBS.includes(state.view) || !!book;
  document.body.classList.toggle('subview', sub); // 진도표에서는 위 막대 대신 #subbar가 보인다
  if (sub) {
    const v = book ? renderBook(book, bookInfo[book.key] ?? (book.memo ? { note: book.memo } : undefined), (goals?.areas ?? []).filter(a => a.books?.includes(book.key)), gone()[book.key], state.progress.buy?.[book.key] ?? book.buy, state.progress.solved)
      : state.view === 'edu' ? renderEdu(programList(programs, state.progress, todayStr), Object.fromEntries(SUBJECTS.map(s => [s.key, OWNER_LABEL[state.settings.owners[s.key]]])), { math: mathSummary(math, state.progress, todayStr), ko: koSummary(hangul, state.progress), art: artSummary(art) })
      : state.view === 'math' ? renderMath(math, state.progress, location.hash.slice(1).split('/').slice(1).join('/'), { day: state.mday, filter: state.mfilter, gate: state.mgate }, todayStr)
      : state.view === 'art' ? renderArt(art)
      : state.view === 'ko' ? renderKo(hangul, state.progress, state.kstage)
      : state.view === 'health' ? renderHealth(data.health, state.progress, state.settings.child, STANDARD, { path: location.hash.slice(1).split('/')[1] ?? '', kind: state.hkind, range: state.hrange, notes: state.notes, items: state.items }, todayStr)
      : state.view === 'activity' ? renderActivities(activities(), state.year, state.theme ?? '', seasonOf, todayStr)
      : state.view === 'trip' ? renderTrips(activities(), todayStr)
      : state.view === 'daycare' ? renderDaycare(state.items.filter(i => i.category === 'daycare'), state.year, daycare[state.year], data.birthdays?.[state.year], state.settings.child.name, todayStr)
      : state.view === 'sitemap' ? renderSitemap({ programs, math, goals, hangul, art, books: books().filter(b => !gone()[b.key]) })
      : state.view === 'words' ? renderWords(wordGroups(programs), state.progress.words ?? {}, state.wmode, location.hash.slice(1).split('/')[1] ?? '')
      : state.view === 'goals' ? renderGoals(goals, books().filter(b => !gone()[b.key]), programs, state.gperiod, state.progress.goals, todayStr)
      : state.view === 'pe' || programs[state.view]?.subj === 'pe' ? renderPe(programs, state.progress, todayStr, state.view === 'pe' ? null : state.view, state.cterm)
      : renderEn(programs, state.progress, state.unit, todayStr, state.view === 'en' ? null : state.view, goals, state.gperiod, state.eterm, state.slevel, state.cterm);
    $('#subbar').className = `utop ${SUB_CLS[state.view] ?? ''}`;
    $('#subbar').innerHTML = v.bar + ($('#child-av').textContent ? `<button type="button" class="av uav" data-settings aria-label="설정">${esc($('#child-av').textContent)}</button>` : ''); // 폰에서만 보이는 아바타
    $('#main').innerHTML = v.html;
    return;
  }
  if (state.view === 'today') { $('#main').innerHTML = renderToday(todayPlan({ programs, math, hangul, books: books(), keep: lateChecked, progress: state.progress, items: state.items.filter(i => activeCategories().some(c => c.key === i.category)) }, todayStr), todayStr, healthWeekCard(data.health, state.progress, state.settings.child, todayStr)); return; }
  if (state.view === 'more') { $('#main').innerHTML = renderMore([['#activity', '체험', `다녀온 곳 ${activities().filter(i => i.done).length}`], ['#daycare', '어린이집', '행사와 부모 일정'], ['#notes', '메모', `${state.notes.length}개`], ['#sitemap', '사이트맵', '모든 화면 한눈에']]); return; }
  $('#main').innerHTML = state.tab === 'plan' ? renderPlanTabs() + renderPlanBody() : state.tab === 'library' ? renderLibrary(books(), gone(), state.progress.wish, state.progress.solved) : renderNotes();
}

// 위 막대의 내 구글 계정. 누르면 설정 창(로그인, 로그아웃)
function renderUserBtn() {
  const b = $('#user-btn'), user = demo ? null : getUser();
  b.hidden = demo || !CLIENT_ID;
  b.classList.toggle('in', !!user);
  b.title = user ? user.email : '';
  b.innerHTML = user ? `<span class="av" aria-hidden="true">${esc([...user.name][0])}</span><span class="nm">${esc(user.name)}</span>` : '로그인';
  if (user) b.setAttribute('aria-label', `내 구글 계정 ${user.name}`); else b.removeAttribute('aria-label');
}

const activities = () => state.items.filter(i => i.category === 'activity');
// 체험 화면에 들어올 때: 보던 해에 체험이 없으면 있는 해로 옮긴다
const fitYear = () => { if (state.view === 'activity') state.year = activityYear(activities(), state.year); };

// ---- 이번 주 ----
// ---- 연간, 월간, 주간 ----
// 주소 #plan/year는 연간, #plan/month는 월간, #plan/week는 주간. #plan만 있으면 설정의 첫 화면(planView, 없으면 연간). 연간과 다른 화면은 ''
const planView = () => {
  const [v, sub] = location.hash.slice(1).split('/');
  if (v !== 'plan' && v !== '') return '';
  return ['month', 'week'].includes(sub) ? sub : sub === 'year' ? '' : state.settings.planView ?? '';
};
function renderPlanBody() {
  const view = planView(), cats = activeCategories();
  if (!view) return yearHead() + renderPlan();
  const items = state.items.filter(i => cats.some(c => c.key === i.category));
  return view === 'week' ? renderWeekView(items, programs, state.progress, state.week, todayStr, seasonOf, cats.some(c => c.key === 'edu') ? mathWeekEvents(math, state.progress, todayStr) : {})
    : renderMonth(items, programs, state.progress, state.year, state.month, todayStr, seasonOf(state.month));
}
// 연간 표 위의 연도 이동. 생일이 있으면 그 해의 나이: 세는 나이(만 나이 범위). 예: 2023년생의 2026년은 4세(만 2~3세)
function yearHead() {
  const by = Number(state.settings.child.birth?.slice(0, 4)), d = state.year - by;
  const age = by && d >= 0 ? `<small>${d + 1}세 (만 ${d ? `${d - 1}~${d}` : 0}세)</small>` : '';
  return `<div class="mhead yhead"><button type="button" data-ystep="-1" aria-label="이전 해">‹</button><h2>${state.year}년${age}</h2><button type="button" data-ystep="1" aria-label="다음 해">›</button></div>`;
}
const renderPlanTabs = () => `<nav class="ptabs" aria-label="계획 보기">${[['year', '연간'], ['month', '월간'], ['week', '주간']].map(([key, label]) => `<a href="#plan/${key}"${(key === 'year' ? '' : key) === planView() ? ' class="on" aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;

// ---- 계획표 ----
// JS는 CSS 변수만 심는다. --i 월 헤더 위치, --k 카테고리 위치, --a/--b 막대 시작/끝, --l 줄, --lanes 줄 수.
// 계절: 12~2월 겨울, 3~5월 봄, 6~8월 여름, 9~11월 가을. 월 칸의 색과 아이콘.
// 아이콘은 Lucide(https://lucide.dev)의 모양이다(봄 꽃은 직접 그림). ISC License, Copyright (c) Lucide Contributors.
const SEASONS = [
  ['winter', '겨울', '<path d="M2 12h20M12 2v20"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>'],
  ['spring', '봄', '<g class="fill"><circle cx="12" cy="6" r="4"/><circle cx="17.7" cy="10.1" r="4"/><circle cx="15.5" cy="16.9" r="4"/><circle cx="8.5" cy="16.9" r="4"/><circle cx="6.3" cy="10.1" r="4"/></g><circle class="eye" cx="12" cy="12" r="3"/>'],
  ['summer', '여름', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'],
  ['fall', '가을', '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'],
];
const seasonOf = m => SEASONS[Math.floor((m + 1) % 12 / 3)]; // m = 0~11

// 체험·어린이집 분류 알약 아이콘: Lucide(ferris-wheel, leaf, landmark, palette, plane, users, bus, gift, music, heart-pulse, sprout). ISC License, Copyright (c) Lucide Contributors.
const ACT_ICON = {
  play: '<circle cx="12" cy="12" r="2"/><path d="M12 2v4M6.8 15l-3.5 2M20.7 7l-3.5 2M6.8 9 3.3 7M20.7 17l-3.5-2M9 22l3-8 3 8M8 22h8M18 18.7a9 9 0 1 0-12 0"/>',
  nature: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  culture: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2l8 5H4z"/>',
  class: '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
  parent: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>', // 어린이집 › 부모: Lucide users
  field: '<path d="M8 6v6M15 6v6M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  holiday: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  show: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  check: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
  adapt: '<path d="M7 20h10M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  trip: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
};
const SUB_THEMES = { activity: THEMES, daycare: DAYCARE_THEMES }; // 분류로 줄을 나누는 영역
function renderPlan() {
  const cats = activeCategories();
  const cur = state.year === today.getFullYear() ? today.getMonth() : -1;
  // 체험 줄과 어린이집 줄: 분류(THEMES 순서: 놀이, 자연, 전시·문화, 클래스, 여행. 어린이집은 부모)마다 줄을 따로 모은다. 줄 머리에 분류 알약, 묶음 사이에 점선.
  // subGroups[줄] = [{ key, lane: 묶음 첫 줄(0부터) }]. 분류 없는 항목은 맨 위 묶음(알약 없음).
  const subGroups = {};
  const packs = cats.map(c => {
    const its = state.items.filter(i => i.category === c.key), themes = SUB_THEMES[c.key];
    if (!themes) return packLanes(its, state.year);
    const themeOf = i => themes.some(t => t.key === i.theme) ? i.theme : '';
    const groups = ['', ...themes.map(t => t.key)].map(key => ({ key, ...packLanes(its.filter(i => themeOf(i) === key), state.year) })).filter(g => g.laneCount);
    // 줄 머리(체험 ›, 담당)가 첫 줄을 차지한다. 첫 묶음에 알약이 있으면 막대도 한 줄 내려 알약과 같은 줄에서 시작한다(교육 줄의 과목과 같다)
    let lane = groups[0]?.key ? 1 : 0;
    const placed = [], actGroups = subGroups[c.key] = [];
    for (const g of groups) {
      actGroups.push({ key: g.key, lane, chip: lane || 1 });
      placed.push(...g.placed.map(p => ({ ...p, lane: p.lane + lane })));
      lane += g.laneCount;
    }
    return { placed, laneCount: lane };
  });
  // 교육 줄의 과목 묶음: 과목마다 첫 막대의 줄(lane, 0부터). 줄 머리의 과목 이름과 과목 사이 점선에 쓴다.
  const eduGroups = lanes => eduProgs.reduce((out, p, i) => { const key = p.subj ?? (p.key === 'math' || p.key === 'ko' ? p.key : 'en'); return out.some(g => g.key === key) ? out : [...out, { ...SUBJECTS.find(x => x.key === key), lane: lanes + i }]; }, []);
  const bars = planBars(programs, state.progress, state.year);
  const eduProgs = [...bars.filter(p => !p.subj), ...mathPlanBar(math, state.progress, state.year), ...koPlanBar(hangul, state.progress, state.year), ...bars.filter(p => p.subj)]; // 교육 줄의 프로그램 막대: 영어 프로그램, 그 아래 수학, 한글, 체육(subj가 있는 프로그램)
  let html = `<div class="plan" style="--cols:${packs.map((p, k) => cats[k].key === 'activity' && p.laneCount > 2 ? 'minmax(0,1.9fr)' : 'minmax(0,1fr)').join(' ')}"><div class="corner"></div>`;
  for (let m = 0; m < 12; m++) {
    const [key, name, icon] = seasonOf(m);
    html += `<a class="mh ${key}${m === cur ? ' cur' : ''}" href="#plan/month" data-month="${m}" title="${m + 1}월 월간 보기" style="--i:${m + 2}"><svg viewBox="0 0 24 24" role="img" aria-label="${name}">${icon}</svg><span>${m + 1}월</span></a>`;
  }
  cats.forEach((c, k) => {
    const owner = OWNER_LABEL[state.settings.owners[c.key]];
    const label = c.key === 'edu' || c.key === 'activity' || c.key === 'health' || c.key === 'daycare' ? `<a href="#${c.key}">${c.label} ›</a>` : c.label; // 건강, 교육, 어린이집, 체험 줄 머리는 그 화면으로 간다
    const sub = [c.key === 'daycare' && daycare[state.year]?.replace(/ 어린이집$/, ''), owner].filter(Boolean).join(' · '); // 어린이집 줄은 그 해의 어린이집 이름
    // 교육 줄: 프로그램 막대 왼쪽에 과목 이름(영어, 수학). 과목마다 첫 막대의 줄에 맞춘다(PC에서만 보인다).
    const subj = c.key === 'edu' ? eduGroups(Math.max(1, packs[k].laneCount)).map((g, n) => `${n ? `<hr class="chsep" style="--l:${g.lane}">` : ''}<a class="chsub ${g.cls}" href="#${g.key}" style="--l:${g.lane}"><svg viewBox="0 0 24 24" aria-hidden="true">${SUBJ_ICON[g.key]}</svg>${g.label}</a>`).join('') : '';
    const link = { trip: '#trip', parent: '#daycare/parent', ...Object.fromEntries(DAYCARE_THEMES.filter(t => t.key !== 'parent').map(t => [t.key, '#daycare/events'])) }; // 여행, 부모, 어린이집 행사 알약은 자기 화면으로 간다
    const trip = (subGroups[c.key] ?? []).map((g, n) => `${n ? `<hr class="chsep" style="--l:${g.lane}">` : ''}${g.key ? `<${link[g.key] ? `a href="${link[g.key]}"` : 'b'} class="chsub t-${g.key}" style="--l:${g.chip}"><svg viewBox="0 0 24 24" aria-hidden="true">${ACT_ICON[g.key]}</svg>${SUB_THEMES[c.key].find(t => t.key === g.key).label}</${link[g.key] ? 'a' : 'b'}>` : ''}`).join('');
    html += `<div class="ch ${c.key}" style="--k:${k + 2}"><i></i>${label}${sub ? `<small>${esc(sub)}</small>` : ''}${subj}${trip}</div>`;
  });
  cats.forEach((c, k) => {
    const { placed, laneCount } = packs[k];
    // 교육 줄 아래쪽에 영어 프로그램 막대(프로그램마다 한 줄). --rows는 PC의 줄 수. 폰은 --lanes만 쓴다(프로그램 막대를 안 보인다).
    const progs = c.key === 'edu' ? eduProgs : [];
    const lanes = Math.max(1, laneCount);
    html += `<div class="track tk-${c.key}" style="--k:${k + 2};--lanes:${lanes};--rows:${lanes + progs.length}">`;
    for (let m = 0; m < 12; m++) {
      html += `<div class="cell ${seasonOf(m)[0]}${m === cur ? ' cur' : ''}" style="--a:${m + 1}"></div>`;
    }
    for (const p of placed) html += renderBar(p, c.key);
    for (const g of (subGroups[c.key] ?? []).slice(1)) html += `<div class="psep" style="--l:${g.lane + 1}"></div>`; // 체험, 어린이집 분류 사이 점선
    if (progs.length) html += `<div class="psep" style="--l:${lanes + 1}"></div>`; // 일반 항목과 프로그램 막대 사이 점선
    progs.forEach((p, i) => { html += renderProgram(p, lanes + i, cur); });
    if (progs.length) for (const g of eduGroups(lanes).slice(1)) html += `<div class="psep" style="--l:${g.lane + 1}"></div>`; // 과목 사이 점선
    html += '</div>';
  });
  return html + '</div>';
}

function renderBar({ item, from, to, lane }, cat) {
  const act = cat === 'activity', day = isDayItem(item) && !act; // 하루 체험은 점 대신 막대: 작은 줄에 분류 대신 날짜(분류는 색으로)
  const theme = SUB_THEMES[cat]?.find(t => t.key === item.theme); // 체험과 어린이집은 분류 색
  const cls = ['bar', cat, theme && `t-${theme.key}`, day && 'day', to > from && 'v', item.done && 'done'].filter(Boolean).join(' ');
  const d = parseDate(item.start);
  const prefix = day ? `<i></i>${d.m + 1}/${d.d} ` : '';
  return `<button type="button" class="${cls}" style="--a:${from + 1};--b:${to + 2};--l:${lane + 1}" data-id="${esc(item.id)}" title="${esc(item.title)}${theme ? ` (${theme.label})` : ''}">${act ? `<small><em>${isDayItem(item) || !isMonthRange(item) ? dayLabel(item) : theme ? theme.label : '체험'}</em></small>` : ''}<span>${prefix}${esc(item.title)}</span></button>`;
}

// 프로그램 막대: 제목 막대(이름과 지금 진도)와 그 아래 월별 계획 칸. 이번 달이 든 칸을 강조. 누르면 진도표가 열린다.
// 프로그램 막대: 한 줄. 학기 칸마다 진한 프로그램 색 알약, 첫 칸에 수업 이름, 나머지 칸에 학기 이름. 회차(status)는 지금 학기 칸(없으면 마지막 칸) 오른쪽에.
function renderProgram(p, lane, cur) {
  const href = `href="#${p.href ?? p.key}"`; // 수학 막대는 수학 계획(#math/plan)으로 간다
  const now = p.segs.findIndex(s => cur >= s.from && cur <= s.to), at = now >= 0 ? now : p.segs.length - 1;
  return p.segs.map((s, n) => {
    const text = !n ? `${p.name}${p.more ? ' →' : ''}` : n === at && p.status && s.from === s.to ? '' : s.label; // 한 달짜리 칸에 회차가 붙으면 학기 이름은 뺀다(마우스를 올리면 보인다)
    return `<a class="bar edu p-${p.key} unit${n ? '' : ' pname'}${n === now ? ' now' : ''}" ${href} style="--a:${s.from + 1};--b:${s.to + 2};--l:${lane + 1}" title="${esc(p.name)} · ${esc(s.label)}"><span>${esc(text)}</span>${n === at && p.status ? `<em>${esc(p.status)}</em>` : ''}</a>`;
  }).join('');
}

// ---- 메모 ----
function renderNotes() {
  let html = '<div class="notes">';
  for (const c of activeCategories()) {
    const list = state.notes.filter(n => n.category === c.key);
    html += `<section class="note-group ${c.key}"><h2><i></i>${c.label}</h2>`;
    html += list.length
      ? list.map(n => { const first = (n.body ?? '').split('\n')[0].trim(); return `<button type="button" class="note" data-id="${esc(n.id)}"><b>${esc(n.title)}</b>${first ? `<span>${esc(first)}</span>` : ''}</button>`; }).join('') // 본문 첫 줄 미리보기
      : '<p class="empty">메모 없음</p>';
    html += '</section>';
  }
  return html + '</div>';
}

// ---- 상단 바 ----
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) location.hash = b.dataset.tab; // hashchange가 그린다
});
// 주소가 가리키는 자리로 내려간다
function jump() {
  if (state.view === 'daycare') document.getElementById(`dc-${location.hash.split('/')[1]}`)?.scrollIntoView(); // #daycare/parent, #daycare/bday
  if (location.hash === '#library/game') document.getElementById('lib-game')?.scrollIntoView(); // 교육자료의 보드게임 구역
  if (state.view === 'goals') document.getElementById(`goal-${location.hash.split('/')[1]}`)?.scrollIntoView(); // #goals/<영역>
  if (state.view === 'math') document.querySelector('.dc.focus, .msk.focus')?.scrollIntoView({ block: 'center' }); // #math/day/<주>/<요일>: 주간 보기에서 누른 요일 카드. #math/skills/<개념>: 그 개념 카드. #math: 다음 할 놀이 카드
}
addEventListener('hashchange', () => {
  state.view = viewFromHash();
  state.tab = tabOf(state.view);
  fitYear();
  render();
  scrollTo(0, 0);
  jump();
});

// ---- 진도표 ----
$('#main').addEventListener('click', e => {
  const b = e.target.closest('.units button[data-unit], .units button[data-wmode], .units button[data-gperiod], .units button[data-eterm], .units button[data-slevel], .units button[data-wpart], .units button[data-cterm]');
  if (!b) return;
  if (b.dataset.wpart !== undefined) { location.hash = b.dataset.wpart ? 'words/sight' : 'words'; return; } // 단어장 페이지: 일반 단어, 사이트워드. hashchange가 그린다
  if (b.dataset.wmode) state.wmode = b.dataset.wmode; // 단어장 보기: 전체 단어, 교재별
  else if (b.dataset.gperiod) state.gperiod = b.dataset.gperiod; // 목표의 기간: 일간, 주간, 월간, 연간
  else if (b.dataset.eterm) state.eterm = b.dataset.eterm; // 에그 단계: Yellow, Green, Blue
  else if (b.dataset.cterm !== undefined) state.cterm = b.dataset.cterm; // 회차 수업의 학기: '<프로그램>:<지난 학기 순서>', 이번 학기는 '<프로그램>:'
  else if (b.dataset.slevel) state.slevel = b.dataset.slevel; // 사이트워드·래프어랏 단계
  else state.unit = Number(b.dataset.unit);
  render();
});
// 체크를 누르면 저장하고 저장된 값으로 다시 그린다. 저장이 실패하면 체크가 되돌아간다.
$('#main').addEventListener('change', async e => {
  const key = e.target.dataset.check;
  if (!key) return;
  try { await store.saveProgress(toggleDone(await store.getProgress(), e.target.closest('.psec').id.slice(4), key, todayStr)); } catch (err) { console.error(err); alert('저장 실패'); }
  state.progress = await store.getProgress();
  render();
});
const lateChecked = new Set(); // 오늘 화면에서 방금 체크한 지난 수업
// 오늘 화면의 체크. 다시 그린 뒤 같은 체크에 포커스를 돌려준다
$('#main').addEventListener('change', async e => {
  const { today: key, at } = e.target.dataset; // at = 수업한 날
  if (!key) return;
  if (at && at < todayStr) lateChecked.add(key);
  try {
    const item = key.startsWith('item|') && state.items.find(i => i.id === key.slice(5));
    if (item) await store.saveItem({ ...item, done: e.target.checked, updatedAt: new Date().toISOString() });
    else await store.saveProgress(toggleToday(await store.getProgress(), key, at ?? todayStr));
  } catch (err) { console.error(err); alert('저장 실패'); }
  await load();
  render();
  $(`[data-today="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
});
// 단어장의 이해도. 다시 그린 뒤 누르던 자리에 포커스를 돌려준다(화살표 키로 이어서 고를 수 있게).
$('#main').addEventListener('change', async e => {
  const { word } = e.target.dataset;
  if (!word) return;
  const all = () => [...document.querySelectorAll('#sec-words [data-word]')], i = all().indexOf(e.target);
  try { await store.saveProgress(setWord(await store.getProgress(), word, Number(e.target.value), todayStr)); } catch (err) { console.error(err); alert('저장 실패'); }
  state.progress = await store.getProgress();
  render();
  (all()[i]?.closest('.wlv').querySelector(':checked'))?.focus({ preventScroll: true });
});
// 책 처분 표시, 되돌리기, 처분한 날 고치기. 다른 창에서 바뀐 진도를 덮지 않게 저장된 값을 읽어 고친다.
async function saveGone(change) {
  try { await store.saveProgress(change(await store.getProgress())); } catch (err) { console.error(err); alert('저장 실패'); }
  state.progress = await store.getProgress();
  render();
}
$('#main').addEventListener('click', e => { const b = e.target.closest('[data-dispose]'); if (b) saveGone(p => toggleDone(p, 'books', b.dataset.dispose, todayStr)); });
$('#main').addEventListener('change', e => { const k = e.target.dataset.solve; if (k) saveGone(p => toggleDone(p, 'solved', k, todayStr)); }); // 워크북의 다 푼 권
$('#main').addEventListener('change', e => {
  const { gone: key } = e.target.dataset;
  if (key && e.target.value) saveGone(p => ({ ...p, books: { ...p.books, [key]: e.target.value } })); // 지운 날짜는 저장하지 않는다
});
// 사고 싶은 책: 진도의 wish에 [{ id, name, brand, memo, at }]로 저장한다. +는 입력 칸을 열고 닫는다.
$('#main').addEventListener('click', e => {
  const add = e.target.closest('[data-wish-add]'), del = e.target.closest('[data-wish-del]');
  if (add) {
    const f = add.closest('.games, #main').querySelector('.wform'), open = f.hidden;
    f.hidden = !open; add.setAttribute('aria-expanded', open);
    if (open) f.elements.name.focus();
  }
  if (del && confirm(`"${del.closest('li').querySelector('b').textContent}"을(를) 목록에서 뺄까요?`)) saveGone(p => ({ ...p, wish: (p.wish ?? []).filter(w => w.id !== del.dataset.wishDel) }));
});
// 보드게임: 사고 싶은 목록에서 산 게임으로, 앱에서 넣은 게임 지우기
$('#main').addEventListener('click', async e => {
  const own = e.target.closest('[data-game-own]'), drop = e.target.closest('[data-drop]');
  if (own) saveGone(p => ownWish(p, own.dataset.gameOwn, 'game', todayStr));
  if (drop && confirm(`"${bookView()?.name}"을(를) 지울까요? 구매 기록도 지워집니다.`)) { await saveGone(p => dropAdded(p, drop.dataset.drop)); location.hash = 'library/game'; }
});
$('#main').addEventListener('change', e => {
  const id = e.target.dataset.wishOwn, group = e.target.value;
  if (id && group) saveGone(p => ownWish(p, id, group, todayStr));
});
$('#main').addEventListener('submit', e => {
  if (!e.target.matches('.wform')) return;
  e.preventDefault();
  const f = e.target.elements, name = f.name.value.trim();
  if (!name) return;
  const game = e.target.matches('[data-game]'), w = { id: crypto.randomUUID(), name, brand: f.brand.value.trim(), memo: f.memo.value.trim(), at: todayStr, ...(game && { group: 'game' }) };
  saveGone(p => game && e.submitter?.value !== 'wish' ? addGame(p, w, todayStr) : { ...p, wish: [...(p.wish ?? []), w] });
});
// 구매시기, 구입처, 가격: 진도의 buy에 { <책 키>: { at, from, price } }로 저장한다. 다시 그리지 않는다(다음 칸에 쓰던 글이 지워진다). 칸을 접을 때 그린다.
$('#main').addEventListener('change', async e => {
  const { buy: field, book } = e.target.dataset;
  if (!field || !e.target.validity.valid) return;
  const val = f => $(`[data-buy="${f}"]`).value.trim(); // 세 칸을 같이 저장한다(이어서 바뀌어도 서로 덮지 않게)
  const buy = { at: val('at'), from: val('from'), price: val('price') && Number(val('price')) };
  try {
    const p = await store.getProgress();
    await store.saveProgress({ ...p, buy: { ...p.buy, [book]: buy } });
  } catch (err) { console.error(err); alert('저장 실패'); }
  state.progress = await store.getProgress();
});
$('#main').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.dataset.buy) { e.target.blur(); e.target.closest('details').open = false; } });
$('#main').addEventListener('toggle', e => { if (e.target.matches('.buy') && !e.target.open) { render(); $('.buy summary').focus(); } }, true); // toggle은 위로 올라오지 않아 capture로 듣는다
// ---- 체험 화면 ----
// 분류 고르기, 체험 추가(편집창을 체험으로 연다), 다녀옴 체크(항목의 완료와 같다)
$('#main').addEventListener('click', e => {
  const b = e.target.closest('[data-theme]');
  if (b) { state.theme = b.dataset.theme; render(); }
  const add = e.target.closest('.aadd');
  if (!add) return;
  openItemDialog(null);
  const f = itemForm.elements, dc = state.view === 'daycare';
  f.category.value = dc ? 'daycare' : 'activity';
  f.startY.value = f.endY.value = state.year;
  if (dc) { // 하루 일정으로 연다. 보고 있는 학년도(3월부터)가 오늘과 다르면 그 해 3월 1일
    f.kind.value = 'day';
    if (todayStr < `${state.year}-03-01` || todayStr > `${state.year + 1}-02-29`) f.date.value = `${state.year}-03-01`;
  }
  syncKind();
  f.theme.value = dc ? add.dataset.add : state.view === 'trip' ? 'trip' : state.theme ?? '';
});
$('#main').addEventListener('change', async e => {
  const item = state.items.find(i => i.id === e.target.dataset.act);
  if (!item) return;
  try { await store.saveItem({ ...item, done: e.target.checked, updatedAt: new Date().toISOString() }); } catch (err) { console.error(err); alert('저장 실패'); }
  await load();
  render();
});
// 열어 둔 채 날짜가 바뀌면 새로 연다(todayStr이 어제로 남아 일간 목표가 어제로 저장되는 것을 막는다). 편집 중이면 두고 다음에.
document.addEventListener('visibilitychange', () => {
  const d = new Date();
  if (!document.hidden && ymd(d.getFullYear(), d.getMonth(), d.getDate()) !== todayStr && !$('dialog[open]')) location.reload();
});
// 표지 그림을 못 읽으면 표지 자리로 바꾼다. error는 위로 올라오지 않아 capture로 듣는다.
$('#main').addEventListener('error', e => { if (e.target.matches('img.cv')) e.target.outerHTML = COVER_NONE; else if (e.target.matches('img.pcv, img.ucv')) e.target.remove(); }, true);
$('#main').addEventListener('click', e => { const b = e.target.closest('[data-ystep]'); if (b) { state.year += +b.dataset.ystep; render(); } }); // 체험, 어린이집 화면의 연도(폰)
$('#year-prev').addEventListener('click', () => { state.year--; render(); });
$('#year-next').addEventListener('click', () => { state.year++; render(); });

// ---- 항목 편집창 ----
// 카테고리 세그먼트: 활성 과목 + (수정 중인 항목의 과목이 비활성이면 그것도) 으로 채운다
function fillCategorySeg(form, extraKey) {
  const cats = activeCategories();
  const list = extraKey && !cats.some(c => c.key === extraKey) ? [...cats, CATEGORIES.find(c => c.key === extraKey)] : cats;
  $('[data-cats]', form).innerHTML = list.map((c, i) => `<label class="${c.key}"><input type="radio" name="category" value="${c.key}"${i ? '' : ' checked'}><span>${c.label}</span></label>`).join('');
}
const itemDialog = $('#item-dialog');
const itemForm = $('#item-form');
let editingItemId = null;

for (const name of ['startM', 'endM']) {
  itemForm.elements[name].innerHTML = Array.from({ length: 12 }, (_, m) => `<option value="${m}">${m + 1}월</option>`).join('');
}


// 연 select: 올해 −1 ~ +2. 보고 있는 연도와 항목의 연도는 범위 밖이어도 포함.
function setYearOptions(...extra) {
  const y0 = today.getFullYear();
  const years = [...new Set([y0 - 1, y0, y0 + 1, y0 + 2, ...extra])].sort((a, b) => a - b);
  for (const name of ['startY', 'endY']) {
    itemForm.elements[name].innerHTML = years.map(y => `<option value="${y}">${y}년</option>`).join('');
  }
}

function syncKind() {
  const kind = itemForm.elements.kind.value, day = kind === 'day', days = kind === 'days';
  itemForm.elements.date.required = day;
  itemForm.elements.dfrom.required = itemForm.elements.dto.required = days;
  $('.range-fields:not(.days-fields)', itemForm).hidden = kind !== 'range';
  $('.day-fields', itemForm).hidden = !day;
  $('.days-fields', itemForm).hidden = !days; // 며칠: 날짜로 정한 기간(여행 등)
  $('.weekly-field', itemForm).hidden = kind !== 'range';
  const cat = itemForm.elements.category.value, themes = SUB_THEMES[cat], theme = itemForm.elements.theme, keep = theme.value;
  $('.theme-field', itemForm).hidden = !themes; // 분류: 체험은 놀이·자연…, 어린이집은 부모
  $('.place-field', itemForm).hidden = cat !== 'activity';
  theme.innerHTML = '<option value="">없음</option>' + (themes ?? []).map(t => `<option value="${t.key}">${t.label}</option>`).join('');
  theme.value = keep; // 없는 값이면 '없음'
}

function openItemDialog(item) {
  editingItemId = item?.id ?? null;
  const f = itemForm.elements;
  fillCategorySeg(itemForm, item?.category);
  itemForm.reset();
  $('#item-dialog-title').textContent = item ? '항목 수정' : '항목 추가';
  $('#item-delete').hidden = !item;
  const s = item && parseDate(item.start);
  const e = item && parseDate(item.end);
  const thisYear = state.year === today.getFullYear();
  const defM = thisYear ? today.getMonth() : 0;
  setYearOptions(state.year, ...(item ? [s.y, e.y] : []));
  f.title.value = item?.title ?? '';
  f.category.value = item?.category ?? activeCategories()[0].key;
  f.weekly.value = item?.weekly ?? '';
  f.place.value = item ? placeOf(item) : 'out';
  f.kind.value = !item ? 'range' : isDayItem(item) ? 'day' : isMonthRange(item) ? 'range' : 'days';
  f.startY.value = s ? s.y : state.year;
  f.startM.value = s ? s.m : defM;
  f.endY.value = e ? e.y : state.year;
  f.endM.value = e ? e.m : defM;
  f.date.value = item && isDayItem(item) ? item.start : thisYear ? todayStr : ymd(state.year, 0, 1);
  f.dfrom.value = item ? item.start : f.date.value;
  f.dto.value = item ? item.end : f.date.value;
  f.done.checked = !!item?.done;
  f.location.value = item?.location ?? '';
  f.memo.value = item?.memo ?? '';
  syncKind();
  f.theme.value = item?.theme ?? ''; // syncKind가 줄에 맞는 분류를 채운 뒤
  itemDialog.showModal();
}

itemForm.addEventListener('change', e => { if (e.target.name === 'kind' || e.target.name === 'category') syncKind(); });
$('#item-cancel').addEventListener('click', () => itemDialog.close());

itemForm.addEventListener('submit', async e => {
  e.preventDefault();
  const f = itemForm.elements;
  const title = f.title.value.trim();
  if (!title) { f.title.value = ''; return f.title.reportValidity(); }
  let start, end;
  if (f.kind.value === 'day') {
    start = end = f.date.value;
  } else if (f.kind.value === 'days') {
    [start, end] = [f.dfrom.value, f.dto.value].sort(); // 종료가 시작보다 앞이면 바꿔 넣음
  } else {
    const sy = +f.startY.value, sm = +f.startM.value;
    let ey = +f.endY.value, em = +f.endM.value;
    if (ey * 12 + em < sy * 12 + sm) { ey = sy; em = sm; } // 종료가 시작보다 앞이면 시작에 맞춤
    start = monthBounds(sy, sm).start;
    end = monthBounds(ey, em).end;
  }
  try {
    const item = {
      id: editingItemId ?? crypto.randomUUID(),
      category: f.category.value,
      title,
      start,
      end,
      done: f.done.checked,
      memo: f.memo.value.trim(),
      ...(f.location.value.trim() && { location: f.location.value.trim() }),
      ...(f.kind.value === 'range' && f.weekly.value ? { weekly: +f.weekly.value } : {}),
      ...(f.category.value === 'activity' && { place: f.place.value }),
      ...(SUB_THEMES[f.category.value] && f.theme.value && { theme: f.theme.value }),
      updatedAt: new Date().toISOString(),
    };
    await store.saveItem(item);
  } catch (err) { console.error(err); return alert('저장 실패'); }
  itemDialog.close();
  await load();
  render();
});

$('#item-delete').addEventListener('click', async () => {
  if (!confirm('이 항목을 삭제할까요?')) return;
  try { await store.deleteItem(editingItemId); } catch (err) { console.error(err); return alert('저장 실패'); }
  itemDialog.close();
  await load();
  render();
});

$('#add-btn').addEventListener('click', () => {
  if (state.tab === 'notes') openNoteDialog(null);
  else openItemDialog(null);
});
$('#main').addEventListener('click', e => {
  if (e.target.closest('.gck')) return; // 어린이집 부모 일정 줄의 참여 체크는 편집창을 열지 않는다
  const bar = e.target.closest('.bar[data-id], .mev[data-id], .aed, .dcrow[data-id], .tdi[data-id]');
  if (bar) return openItemDialog(state.items.find(i => i.id === bar.dataset.id));
  const note = e.target.closest('.note');
  if (note) openNoteDialog(state.notes.find(n => n.id === note.dataset.id));
});

// ---- 월간, 주간 달력 ----
// 연간 표의 달 이름: 그 달을 골라 두면 링크(#plan/month)가 월간으로 간다
$('#main').addEventListener('click', e => {
  const m = e.target.closest('.mh[data-month]');
  if (m) state.month = +m.dataset.month;
});
// ‹ ›는 달을 넘긴다. 날짜 칸의 빈 곳을 누르면 그날 항목을 추가한다. 폰에서 일정이 있는 날은 아래 목록의 그날로 간다.
$('#main').addEventListener('click', e => {
  const step = e.target.closest('[data-mstep]');
  if (step) {
    const d = new Date(state.year, state.month + +step.dataset.mstep, 1);
    state.year = d.getFullYear();
    state.month = d.getMonth();
    return render();
  }
  const ws = e.target.closest('[data-wstep]');
  if (ws) { state.week = +ws.dataset.wstep ? shiftDay(state.week, +ws.dataset.wstep) : weekStart(todayStr); return render(); } // 0은 이번 주로
  const cell = e.target.closest('.md[data-date], .wkd[data-date]');
  if (!cell || e.target.closest('.mev')) return; // 폰의 칩(점)은 pointer-events가 없어 여기 안 걸린다
  const date = cell.dataset.date, row = document.getElementById(`d-${date}`);
  if (row && !matchMedia('(min-width: 768px)').matches) return row.scrollIntoView({ block: 'center', behavior: 'smooth' });
  openItemDialog(null);
  itemForm.elements.kind.value = 'day';
  itemForm.elements.date.value = date;
  syncKind();
});

// ---- 메모 편집창 ----
const noteDialog = $('#note-dialog');
const noteForm = $('#note-form');
let editingNoteId = null;

function openNoteDialog(note) {
  editingNoteId = note?.id ?? null;
  const f = noteForm.elements;
  fillCategorySeg(noteForm, note?.category);
  noteForm.reset();
  $('#note-dialog-title').textContent = note ? '메모 수정' : '메모 추가';
  $('#note-delete').hidden = !note;
  f.title.value = note?.title ?? '';
  f.category.value = note?.category ?? activeCategories()[0].key;
  f.body.value = note?.body ?? '';
  noteDialog.showModal();
}

$('#note-cancel').addEventListener('click', () => noteDialog.close());

noteForm.addEventListener('submit', async e => {
  e.preventDefault();
  const f = noteForm.elements;
  const title = f.title.value.trim();
  if (!title) { f.title.value = ''; return f.title.reportValidity(); }
  try {
    const note = {
      id: editingNoteId ?? crypto.randomUUID(),
      category: f.category.value,
      title,
      body: f.body.value,
      updatedAt: new Date().toISOString(),
    };
    await store.saveNote(note);
  } catch (err) { console.error(err); return alert('저장 실패'); }
  noteDialog.close();
  await load();
  render();
});

$('#note-delete').addEventListener('click', async () => {
  if (!confirm('이 메모를 삭제할까요?')) return;
  try { await store.deleteNote(editingNoteId); } catch (err) { console.error(err); return alert('저장 실패'); }
  noteDialog.close();
  await load();
  render();
});

// ---- 설정 창 ----
const settingsDialog = $('#settings-dialog');
const settingsForm = $('#settings-form');

const ownerSeg = (key, name) => `
    <div class="seg-row" role="group" aria-label="${name} 주 담당">
      <label><input type="radio" name="owner-${key}" value="" checked><span>없음</span></label>
      <label><input type="radio" name="owner-${key}" value="mom"><span>엄마</span></label>
      <label><input type="radio" name="owner-${key}" value="dad"><span>아빠</span></label>
    </div>`;
// 과목마다 한 줄. 교육 아래에는 세부 과목(영어, 수학, 한글) 선생님 줄이 붙는다. 세부 과목은 켜고 끄지 않고 주 담당만 정한다.
$('#subject-rows').innerHTML = CATEGORIES.map(c => `
  <div class="subject-row ${c.key}">
    <label class="check"><input type="checkbox" name="cat" value="${c.key}"> <i></i>${TEACHERS[c.key].name}</label>${ownerSeg(c.key, TEACHERS[c.key].name)}
  </div>` + (c.key === 'edu' ? SUBJECTS.map(s => `
  <div class="subject-row sub-row ${s.cls}">
    <span class="check"><i></i>${s.label} 선생님</span>${ownerSeg(s.key, `${s.label} 선생님`)}
  </div>`).join('') : '')).join('');

// 마지막 남은 과목은 못 끈다
function syncSubjectChecks() {
  const boxes = [...settingsForm.elements.cat];
  const checked = boxes.filter(b => b.checked);
  for (const b of boxes) b.disabled = checked.length === 1 && b.checked;
}
function syncRecButton() {
  $('#rec-open').disabled = !settingsForm.elements.birth.value;
}

function openSettingsDialog() {
  const s = state.settings, f = settingsForm.elements;
  settingsForm.reset();
  f.name.value = s.child.name;
  f.gender.value = s.child.gender;
  f.birth.value = s.child.birth;
  f.planView.value = s.planView ?? '';
  for (const b of f.cat) b.checked = s.categories.includes(b.value);
  if (![...f.cat].some(b => b.checked)) f.cat[0].checked = true; // 저장값이 전부 모르는 키여도 최소 1개
  for (const c of [...CATEGORIES, ...SUBJECTS]) f[`owner-${c.key}`].value = s.owners[c.key] || '';
  syncSubjectChecks();
  syncRecButton();
  renderAccount();
  if (!settingsDialog.open) settingsDialog.showModal();
}

// 구글 계정: 로그인 전에는 구글 단추, 뒤에는 이름과 로그아웃. ?demo에서는 숨긴다(실제 계정을 기억하지 않는다).
function renderAccount() {
  $('#account').hidden = demo;
  if (demo) return;
  renderUserBtn();
  const body = $('#account-body'), user = getUser();
  renderDrive();
  renderShare();
  if (user) drive?.prepare(); // 켜기를 누른 순간 구글 창이 바로 열리게 미리 받는다
  if (user) {
    body.innerHTML = `<div class="account"><span class="av" aria-hidden="true">${esc([...user.name][0])}</span><span class="who"><b>${esc(user.name)}</b><small>${esc(user.email)}</small></span><button type="button" data-logout>로그아웃</button></div>`;
  } else if (!CLIENT_ID) {
    body.innerHTML = '<p class="empty">구글 로그인 준비 중</p>';
  } else {
    body.innerHTML = '';
    showLoginButton(body, renderAccount).catch(err => { console.error(err); body.innerHTML = '<p class="empty">구글에 연결하지 못했어요. 인터넷을 확인하고 설정 창을 다시 열어 주세요.</p>'; });
  }
}
$('#account').addEventListener('click', e => { if (e.target.closest('[data-logout]')) { logout(); drive?.off(); share?.off(); renderAccount(); } });

function readSettingsForm() {
  const f = settingsForm.elements;
  const checked = new Set([...f.cat].filter(b => b.checked).map(b => b.value));
  return {
    child: { name: f.name.value.trim(), gender: f.gender.value, birth: f.birth.value },
    categories: CATEGORIES.map(c => c.key).filter(k => checked.has(k)),
    owners: Object.fromEntries([...CATEGORIES, ...SUBJECTS].map(c => [c.key, f[`owner-${c.key}`].value])),
    planView: f.planView.value,
    updatedAt: new Date().toISOString(),
  };
}

async function saveSettingsFromForm() {
  try { await store.saveSettings(readSettingsForm()); } catch (err) { console.error(err); alert('저장 실패'); return false; }
  await load();
  render();
  return true;
}

settingsForm.addEventListener('change', e => {
  if (e.target.name === 'cat') syncSubjectChecks();
  if (e.target.name === 'birth') syncRecButton();
});
settingsForm.addEventListener('input', e => { if (e.target.name === 'birth') syncRecButton(); });
settingsForm.addEventListener('submit', async e => {
  e.preventDefault();
  if (await saveSettingsFromForm()) settingsDialog.close();
});
$('#settings-cancel').addEventListener('click', () => settingsDialog.close());
$('#child-btn').addEventListener('click', openSettingsDialog);
$('#user-btn').addEventListener('click', openSettingsDialog);
$('#connect button').addEventListener('click', openSettingsDialog);
$('#subbar').addEventListener('click', e => { if (e.target.closest('[data-settings]')) openSettingsDialog(); });
$('#rec-open').addEventListener('click', async () => {
  if (!(await saveSettingsFromForm())) return;
  settingsDialog.close();
  openRecDialog();
});

// ---- 추천 창 ----
const recDialog = $('#rec-dialog');
const recForm = $('#rec-form');
const srcById = Object.fromEntries(SOURCES.map(s => [s.id, s]));
let recPicked = [];
const ym = d => d.slice(0, 7);

function openRecDialog() {
  const active = activeCategories().map(c => c.key);
  recPicked = pickRecs({
    recs: RECS,
    birth: state.settings.child.birth,
    today: todayStr,
    activeCategories: active,
    existingTitles: new Set(state.items.filter(i => i.end >= todayStr).map(i => i.title)), // 끝난 항목은 다시 추천 가능(매년 목표)
  });
  let html = '';
  for (const key of active) {
    const list = recPicked.map((p, i) => ({ p, i })).filter(x => x.p.rec.category === key);
    if (!list.length) continue;
    const t = TEACHERS[key];
    html += `<section class="rec-group ${key}"><h3><i>${t.name[0]}</i>${t.name}</h3><p class="intro">${t.intro}</p>`;
    for (const { p, i } of list) {
      const src = srcById[p.rec.source];
      html += `<label class="rec${p.exists ? ' exists' : ''}">`
        + `<input type="checkbox" name="rec" value="${i}"${p.exists ? ' disabled' : ' checked'}>`
        + `<span class="rec-title">${esc(p.rec.title)}</span>`
        + `<small>${p.exists ? '이미 있음' : `${ym(p.start)} ~ ${ym(p.end)}`}</small>`
        + `<a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.name)}</a></label>`;
    }
    html += '</section>';
  }
  if (!html) html = '<p class="empty">지금 추천할 항목이 없어요. 생년월일을 확인해 주세요. (추천은 만 7세 미만 기준)</p>';
  const used = new Set(recPicked.map(p => p.rec.source));
  html += `<details class="sources"><summary>출처 목록</summary><ul>${SOURCES.filter(s => used.has(s.id)).map(s =>
    `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a> · ${esc(s.org)} · ${s.year}</li>`).join('')}</ul></details>`;
  $('#rec-body').innerHTML = html;
  syncRecCount();
  recDialog.showModal();
}

function syncRecCount() {
  const n = recForm.querySelectorAll('input[name="rec"]:checked').length;
  const btn = $('#rec-add');
  btn.textContent = `선택 추가 (${n})`;
  btn.disabled = n === 0;
}

recForm.addEventListener('change', e => { if (e.target.name === 'rec') syncRecCount(); });
$('#rec-cancel').addEventListener('click', () => recDialog.close());
recForm.addEventListener('submit', async e => {
  e.preventDefault();
  const chosen = [...recForm.querySelectorAll('input[name="rec"]:checked')].map(el => recPicked[+el.value]);
  try {
    for (const p of chosen) {
      const src = srcById[p.rec.source];
      await store.saveItem({
        id: crypto.randomUUID(),
        category: p.rec.category,
        title: p.rec.title,
        start: p.start,
        end: p.end,
        done: false,
        memo: `${TEACHERS[p.rec.category].name} 추천 · 출처: ${src.name} (${src.year})\n${src.url}`,
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (err) { console.error(err); alert('저장 실패'); } // 넣은 것까지는 남는다
  recDialog.close();
  await load();
  render();
});

// ---- 창 바깥을 누르면 닫기 ----
// 누른 곳과 뗀 곳이 모두 바깥일 때만. 글자를 끌어 고르다 바깥에서 떼도 닫히지 않는다.
for (const d of document.querySelectorAll('dialog')) {
  const outside = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let down = false;
  d.addEventListener('pointerdown', e => { down = outside(e); });
  d.addEventListener('click', e => { if (down && outside(e)) d.close(); });
}

// ---- 출력용 화면: 위 막대·바닥글·배경을 빼고 A4로 인쇄 ----
const printView = on => { document.body.classList.toggle('printing', on); $('#print-bar').hidden = !on; };
$('#print-btn').addEventListener('click', () => printView(true));
$('#print-close').addEventListener('click', () => printView(false));
$('#print-go').addEventListener('click', () => window.print());
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('printing')) printView(false); });

// ---- JSON 내보내기 ----
$('#export-link').addEventListener('click', e => {
  e.preventDefault();
  const json = JSON.stringify({ items: state.items, notes: state.notes, settings: state.settings, progress: state.progress }, null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `hi-backup-${todayStr}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// ---- 드라이브 자동 백업 ---- ?demo에는 없다. 상태는 설정 창의 계정 아래와 맨 아래 줄에 보인다
const snapshot = async () => ({ items: await store.listItems(), notes: await store.listNotes(), settings: await store.getSettings(), progress: await store.getProgress() });
const drive = demo || !CLIENT_ID ? null : initDrive({
  snapshot,
  // 앱 기록의 표 + 자료의 표(보유자료, 구매내역 등. tools/backup-data.py가 만든 data/tables.json)
  tables: async d => [...recordTables(d, { books: data.books, programs, health: data.health }), ...await fetch('data/tables.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : [])],
  onChange: s => renderDrive(s),
});
function renderDrive(s = drive?.status()) {
  const user = !demo && getUser(), link = $('#drive-link'), row = $('#drive-row');
  row.hidden = !user || !s;
  link.parentElement.hidden = row.hidden || !s.on && !s.error;
  if (row.hidden) return;
  link.textContent = driveLabel(s);
  row.innerHTML = `<span>${esc(driveLabel(s))}<small>앱 기록(일정, 진도, 구매, 성장, 아픈 기록)을 내 구글 드라이브의 "하이스쿨 백업" 폴더에 저장한다. 이 앱이 만든 파일만 본다</small>${s.on ? `<small class="use">앱 기록 <b>${s.size ? sizeLabel(s.size) : '-'}</b><br>책 목록과 커리큘럼 원본 ${s.src ? `<b>${s.srcSize ? sizeLabel(s.srcSize) : '-'}</b> (${localDay(new Date(s.src))}에 만든 묶음)` : '아직 저장 안 함'}<br>구글 시트 백업본 ${s.sheetId ? `<a href="https://docs.google.com/spreadsheets/d/${esc(s.sheetId)}" target="_blank" rel="noopener">시트 열기 ↗</a>` : '아직 없음. "지금 백업"을 누르면 생긴다'}${s.total ? `<br>드라이브에 쌓인 전체 <b>${sizeLabel(s.total)}</b> (파일 ${s.files}개)` : ''}</small>` : ''}</span>${s.on ? '<button type="button" data-drive="now">지금 백업</button><button type="button" data-drive="off">끄기</button>' : '<button type="button" data-drive="now">켜기</button>'}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-drive]');
  if (!b || !drive) return;
  e.preventDefault();
  if (b.dataset.drive === 'off') drive.off(); else drive.backup();
});

// ---- 함께 쓰기 ---- 두 기기의 기록을 맞춘다(share.js). ?demo에는 없다
const writing = () => !!document.querySelector('dialog[open]') || document.activeElement?.matches('textarea, select, input:not([type=checkbox], [type=radio])');
async function reload() {
  await load();
  render();
  if (settingsDialog.open) openSettingsDialog(); // 열린 설정 창의 옛 값이 나중에 저장되지 않게 다시 채운다
}
const share = demo || !CLIENT_ID ? null : initShare({
  snapshot, blocked: writing,
  // 자료는 앱을 열 때 읽는다. 새로 받았으면 다시 연다(쓰는 중이면 다음에 열 때 보인다)
  source: isSource ? { make: makeBundle } : { keep: async text => { await keepBundle(text); return () => { if (!writing() || settingsDialog.open) location.reload(); }; } },
  apply: async data => { await restore(store, data); await reload(); },
  onChange: s => renderShare(s),
});
if (!demo) window.addEventListener('storage', e => { if (['hi.items', 'hi.notes', 'hi.settings', 'hi.progress'].includes(e.key) && !writing()) reload(); }); // 다른 창이 받아 온 기록
function renderShare(s = share?.status()) {
  const user = !demo && getUser(), link = $('#share-link'), row = $('#share-row');
  row.hidden = !user || !s;
  link.parentElement.hidden = row.hidden || !s.on && !s.error;
  $('#connect').hidden = demo || isSource || !CLIENT_ID || !!s?.on; // 자료가 없는 기기의 첫 화면
  if (row.hidden) return;
  link.textContent = shareLabel(s);
  const lost = s.lost.map(l => `<li><b>${esc(l.title)}</b> ${esc(l.value)}${l.at ? ` <em>${localDay(new Date(l.at))}</em>` : ''}</li>`).join('');
  const off = s.busy ? ' disabled' : '';
  row.innerHTML = `<span role="status">${esc(shareLabel(s))}<small>두 사람의 기기에서 같은 기록을 본다. 1분마다, 그리고 앱을 열 때 맞춘다${s.folder && !s.picked ? `<br>다른 계정과 쓰려면 <a href="https://drive.google.com/drive/folders/${esc(s.folder)}" target="_blank" rel="noopener">이 폴더 ↗</a>를 그 계정에 편집자로 공유한다` : ''}</small>${lost ? `<details class="use"><summary>겹쳐서 밀린 값 ${s.lost.length}개</summary><small>둘이 같은 칸을 고쳐서 나중 것만 보인다. 밀린 값은 여기 남는다</small><ul>${lost}</ul><button type="button" data-share="clear">확인했음</button></details>` : ''}</span>${s.on ? `<button type="button" data-share="now"${off}>지금 맞추기</button><button type="button" data-share="off"${off}>끄기</button>` : `${s.canPick && !isSource ? `<button type="button" data-share="pick"${off}>공유받은 파일 고르기</button>` : ''}<button type="button" data-share="now"${off}>켜기</button>`}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-share]');
  if (!b || !share) return;
  e.preventDefault();
  if (b.dataset.share === 'off') share.off(); else if (b.dataset.share === 'clear') share.clearLost(); else if (b.dataset.share === 'pick') share.pick(); else share.sync();
});

// ---- JSON 불러오기 ---- 지금 기록을 파일의 내용으로 모두 바꾼다. 실패하면 바꾸기 전으로 되돌린다.
$('#import-link').addEventListener('click', e => { e.preventDefault(); $('#import-file').click(); });
$('#import-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = ''; // 같은 파일을 다시 고를 수 있게
  if (!file) return;
  const { data, error } = parseBackup(await file.text());
  if (error) return alert(`불러오지 못했다: ${error}`);
  if (!confirm(`${file.name}\n${backupSummary(data)}\n\n지금 기록을 이 파일의 내용으로 모두 바꾼다. 파일에 없는 기록은 지워진다.${share?.status().on ? ' 함께 쓰는 기기의 기록도 바뀐다.' : ''} 계속할까?`)) return;
  const before = { items: state.items, notes: state.notes, settings: state.settings, progress: state.progress };
  try { await restore(store, data); }
  catch (err) {
    console.error(err);
    try { await restore(store, before); alert('불러오기 실패. 바꾸기 전으로 되돌렸다'); }
    catch (err2) { console.error(err2); alert('불러오기 실패. 되돌리지도 못했다. 새로고침해서 기록을 확인할 것'); }
  }
  await load();
  render();
});

if (math) initMath({ store, state, render, math, today: todayStr, user: () => demo ? null : getUser() });
if (hangul) initKo({ store, state, render, today: todayStr });
initHealth({ store, state, render, load, source: data.health, today: todayStr, user: () => demo ? null : getUser() });

// ---- 시작 ----
try { await load(); } catch (err) { console.error(err); }
fitYear();
render();
jump();
if (!matchMedia('(min-width: 768px)').matches) $('.mh.cur')?.scrollIntoView({ block: 'center' });
