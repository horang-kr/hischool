// month.js — 월간·주간 달력. 계산(eventsIn)과 그리기(renderMonth, renderWeekView). 저장소와 이벤트는 모른다.
import { esc } from './edu-view.js';
import { THEMES, DAYCARE_THEMES, SUBJECTS, isDayItem, isMonthRange as whole, monthBounds, parseDate, ymd } from './roadmap.js';
import { termWeeks, kakaoDate, CLASSES } from './edu.js';
import { shortPlace } from './activity.js';

const DAY = 86400000;
const short = i => !whole(i) && (Date.parse(i.end) - Date.parse(i.start)) / DAY <= 31;

// 기간(start~end)의 일정. days: { 날짜: [일정] } 하루 항목, 한 달 이하의 짧은 기간(날마다), 매주 그 요일(item.weekly: 0 일 ~ 6 토), 날짜가 정해진 수업.
// spans: 여러 달 이어지거나 달 단위인 항목. 달력 위에 모은다.
export function eventsIn(items, programs, start, end) {
  const days = {}, spans = [];
  const put = (date, ev) => { if (date >= start && date <= end) (days[date] ??= []).push(ev); };
  for (const item of items) {
    if (item.start > end || item.end < start) continue;
    const weekly = Number.isInteger(item.weekly) && !isDayItem(item); // 매주 하는 수업: 기간 안의 그 요일마다
    if (!weekly && !isDayItem(item) && !short(item)) { spans.push(item); continue; }
    for (let t = Date.parse(item.start); t <= Date.parse(item.end); t += DAY) if (!weekly || new Date(t).getUTCDay() === item.weekly) put(new Date(t).toISOString().slice(0, 10), { item });
  }
  const egg = programs.egg;
  const kakao = programs.kakao;
  for (const u of kakao?.units ?? []) if (u.month && u.days) u.days.forEach((tasks, i) => put(kakaoDate(u.month, i + 1), { key: 'kakao', title: `Unit ${u.n} · Day ${i + 1}`, name: kakao.name, sub: tasks.map(([m, tx]) => [kakao.mats?.[m], tx].filter(Boolean).join(' ')).join(' / ') }));
  for (const w of (egg?.terms ?? []).flatMap(termWeeks)) if (w.date) put(w.date, { key: 'egg', title: w.story, name: egg.name, sub: w.sub, place: egg.place, time: egg.time });
  for (const k of CLASSES) { // 회차 수업. 영어가 아닌 과목(subj)은 이름표가 '체육 › 이름'
    const c = programs[k], subj = c?.subj && SUBJECTS.find(s => s.key === c.subj);
    for (const w of c?.weeks ?? []) if (w.date) put(w.date, { key: k, title: `${c.name} ${w.n}회`, name: c.name, sub: w.title, place: c.place, time: c.time, ...(subj && { tag: `${subj.label} › ${c.name}`, href: k }) });
  }
  return { days, spans };
}

const clsOf = item => [item.category, (item.category === 'daycare' ? DAYCARE_THEMES : THEMES).some(t => t.key === item.theme) && `t-${item.theme}`, item.done && 'done'].filter(Boolean).join(' ');
const chip = (ev, cls = '', style = '') => ev.item
  ? `<button type="button" class="mev ${esc(clsOf(ev.item))}${cls}"${style && ` style="${style}"`} data-id="${esc(ev.item.id)}" title="${esc(ev.item.title)}"><span>${esc(ev.item.title)}</span></button>`
  : `<a class="mev p-${ev.key}" href="#${ev.key}" title="${esc(ev.name)}"><span>${esc(ev.title)}</span></a>`;

const bandAt = b => `--a:${b.from + 1};--b:${b.to + 2};--l:${b.lane + 2}`; // 띠의 자리: 시작 칸, 끝 칸, 줄(1은 날짜)

// season: [클래스, 이름, 아이콘]
export function renderMonth(items, programs, progress, year, month, today, season) {
  const { days } = eventsIn(items, programs, ...Object.values(monthBounds(year, month))); // 여러 달 이어지는 항목(spans)은 연간 표에서만 본다
  const first = (new Date(year, month, 1).getDay() + 6) % 7, last = parseDate(monthBounds(year, month).end).d;
  const wd = n => '월화수목금토일'[(first + n - 1) % 7], wcls = n => ['', '', '', '', '', 'sat', 'sun'][(first + n - 1) % 7]; // 주는 월요일부터. first = 1일의 칸(월 0 ~ 일 6)
  let weeks = '', list = '';
  for (let w = 0; w < Math.ceil((first + last) / 7); w++) { // 한 주가 한 줄. 이어지는 항목은 주마다 띠 하나(넓은 화면), 폰은 날마다 점(inband)
    const nums = Array.from({ length: 7 }, (_, n) => w * 7 + n - first + 1), dates = nums.map(d => d >= 1 && d <= last ? ymd(year, month, d) : null);
    const { bands, below, lanes } = weekBands(days, dates);
    const cells = dates.map((date, n) => {
      if (!date) return `<div class="md off" style="--n:${n + 1}"></div>`;
      const d = nums[n], evs = days[date] ?? [];
      if (evs.length) list += `<div class="ml${date === today ? ' cur' : ''}" id="d-${date}"><b>${d}일 <small>${wd(d)}</small></b><div>${evs.map(ev => chip(ev)).join('')}</div></div>`;
      return `<div class="md ${wcls(d)}${date === today ? ' cur' : ''}" data-date="${date}" style="--n:${n + 1}"><button type="button" class="mdn" aria-label="${month + 1}월 ${d}일에 추가"><span>${d}</span></button><div class="mds" style="--l:${below[n] + 2}">${evs.map(ev => chip(ev, bands.some(b => b.ev.item.id === ev.item?.id) ? ' inband' : '')).join('')}</div></div>`;
    }).join('');
    weeks += `<div class="mdwk" style="--lanes:${lanes}">${cells}${bands.map(b => chip(b.ev, ' band', bandAt(b))).join('')}</div>`;
  }
  return `<div class="mhead ${season[0]}"><button type="button" data-mstep="-1" aria-label="이전 달">‹</button><h2><svg viewBox="0 0 24 24" aria-hidden="true">${season[2]}</svg>${year}년 ${month + 1}월</h2><button type="button" data-mstep="1" aria-label="다음 달">›</button></div>`
    + `<div class="month"><div class="mw">월</div><div class="mw">화</div><div class="mw">수</div><div class="mw">목</div><div class="mw">금</div><div class="mw sat">토</div><div class="mw sun">일</div>${weeks}</div>`
    + `<div class="mlist">${list || '<p class="empty">이달에 정해진 날짜 일정이 없어요. 날짜를 누르면 추가할 수 있어요.</p>'}</div>`;
}

// ---- 주간 ----
export const shiftDay = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
export const weekStart = date => shiftDay(date, -((new Date(date).getUTCDay() + 6) % 7)); // 그 주 월요일(주는 월요일부터 일요일까지)

// 주간의 일정 카드: 제목 아래에 메모 첫 줄과 위치
function card(ev, cls = '', style = '') {
  const i = ev.item, subs = i ? [(i.memo ?? '').split('\n')[0], i.location && shortPlace(i.location)] : [ev.sub, ev.place];
  const clock = ev.time ? `<small class="wtime"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${esc(ev.time)}</small>` : ''; // 걸리는 시간
  const th = i && ({ activity: THEMES, daycare: DAYCARE_THEMES }[i.category] ?? []).find(t => t.key === i.theme);
  const tag = i ? th && `${i.category === 'daycare' ? '어린이집' : '체험'} › ${th.label}` : ev.tag ?? (ev.name && `영어 › ${ev.name}`); // 이름표(분류 깊이): 수학, 영어 › 프로그램, 체육 › 프로그램, 체험 › 분류(놀이, 자연, 전시·문화, 클래스, 여행), 어린이집 › 분류(현장학습 … 부모)
  const inner = `${tag ? `<em>${esc(tag)}</em>` : ''}<b>${esc(ev.title ?? i.title)}</b>${subs.filter(Boolean).map(s => `<small>${esc(s)}</small>`).join('')}${clock}`;
  return i ? `<button type="button" class="mev wev ${esc(clsOf(i))}${cls}"${style && ` style="${style}"`} data-id="${esc(i.id)}">${inner}</button>` : `<a class="mev wev p-${ev.key}" href="#${ev.href ?? ev.key}">${inner}</a>`;
}

// 이틀 이상 이어지는 항목을 하나의 띠로. days: eventsIn의 날짜별 일정, dates: 그 주 7일(월간에서 다른 달의 칸은 null).
// bands: [{ ev, from, to: 요일 칸(0~6), lane: 줄(0부터) }], below: 요일마다 하루 일정이 시작할 줄(그날 띠의 맨 아랫줄 다음)
export function weekBands(days, dates) {
  const runs = new Map();
  dates.forEach((date, n) => { for (const ev of days[date] ?? []) if (ev.item && !Number.isInteger(ev.item.weekly)) { const r = runs.get(ev.item.id); r ? r.to = n : runs.set(ev.item.id, { ev, from: n, to: n }); } });
  const ends = [], below = Array(7).fill(0);
  const bands = [...runs.values()].filter(r => r.to > r.from).sort((a, b) => a.from - b.from || b.to - a.to).map(r => {
    let lane = ends.findIndex(to => to < r.from);
    if (lane < 0) lane = ends.length;
    ends[lane] = r.to;
    for (let n = r.from; n <= r.to; n++) below[n] = Math.max(below[n], lane + 1);
    return { ...r, lane };
  });
  return { bands, below, lanes: ends.length };
}

// mon: 그 주 월요일. seasonOf(월 0~11) → [클래스, 이름, 아이콘]
// extra: { 날짜: [일정] } 다른 영역이 더하는 일정(수학의 이번 주 놀이). 일정은 { key, href, tag, title, sub, time: 걸리는 시간 }.
export function renderWeekView(items, programs, progress, mon, today, seasonOf, extra = {}) {
  const dates = Array.from({ length: 7 }, (_, n) => shiftDay(mon, n)), end = dates[6];
  const { days } = eventsIn(items, programs, mon, end), { bands, below, lanes } = weekBands(days, dates);
  const a = parseDate(mon), b = parseDate(end), mid = parseDate(dates[3]), season = seasonOf(mid.m); // 달이 바뀌는 주는 목요일의 달을 따른다
  const range = `${a.y}년 ${a.m + 1}월 ${a.d}일 ~ ${a.y === b.y ? '' : `${b.y}년 `}${a.m === b.m ? '' : `${b.m + 1}월 `}${b.d}일`;
  return `<div class="mhead ${season[0]}"><button type="button" data-wstep="-7" aria-label="이전 주">‹</button><h2><svg viewBox="0 0 24 24" aria-hidden="true">${season[2]}</svg>${range}</h2><button type="button" data-wstep="7" aria-label="다음 주">›</button>${mon === weekStart(today) ? '' : '<button type="button" class="wnow" data-wstep="0">이번 주로</button>'}</div>`
    // 띠(band)는 넓은 화면에서만, 날마다의 같은 카드(inband)는 하루 한 줄인 폰에서만 보인다
    + `<div class="wk" style="--lanes:${lanes}">${bands.map(b => card(b.ev, ' band', bandAt(b))).join('')}${dates.map((date, n) => {
      const d = parseDate(date), evs = [...(days[date] ?? []), ...(extra[date] ?? [])].map(ev => card(ev, bands.some(b => b.ev.item.id === ev.item?.id) ? ' inband' : '')).join('');
      return `<div class="wkd ${['', '', '', '', '', 'sat', 'sun'][n]}${date === today ? ' cur' : ''}" data-date="${date}" style="--n:${n + 1}"><button type="button" class="mdn" aria-label="${d.m + 1}월 ${d.d}일에 추가"><small>${'월화수목금토일'[n]}</small><span>${d.d}</span></button><div style="--l:${below[n] + 2}">${evs || '<i aria-hidden="true">+</i>'}</div></div>`;
    }).join('')}</div>`;
}
