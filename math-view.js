// math-view.js — 수학 화면의 HTML. 자료와 기록을 받아 문자열을 돌려준다. 상태와 저장소를 모른다.
// 화면: #math 오늘, #math/plan 계획, #math/plan/<달> 달 상세, #math/skills 개념, #math/skills/<개념 ID> 개념 상세, #math/kit 자료, #math/books 전집, #math/clips 영상 목록.
import { LEVELS, HOWS, DAYS, KIT, allObs, skillState, current, weekAt, doneKey, startMonday, gateCheck, todayPlays, nextPlay, atKey, dueSkills, review, volSrc } from './math.js';
import { esc } from './edu-view.js';

const crumb = (href, up, title, desc) => `<a class="back" href="${href}">‹ ${up}</a><h1>${esc(title)}</h1>${desc ? `<span class="desc">${esc(desc)}</span>` : ''}`;
const DAY_KO = { mon: '월', tue: '화', wed: '수', thu: '목', fri: '금', sat: '토', sun: '일' };
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // 월요일부터 보인다
const TABS = [['', '계획'], ['skills', '개념'], ['kit', '자료']]; // 계획 = 한 화면(달, 주, 요일 카드)
const nav = (tab, math) => `<nav class="mnav">${[...TABS, ...(math.series ? [['books', math.series.name]] : []), ...(math.clips ? [['clips', math.clips.name]] : [])].map(([k, l]) => `<a href="#math${k && `/${k}`}"${k === tab ? ' class="on" aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
const dot = d => esc(d).replaceAll('-', '.');
const span = r => !r ? '' : r[0] === r[1] ? `${r[0]}` : `${r[0]}~${r[1]}`;

// Level 표시: 점 4개가 차오른다. 독립 수행이 한 번 관찰이면 글로 알린다(확정 전).
const lv = s => `<span class="mlv l${s.level}"><span aria-hidden="true">${[1, 2, 3, 4].map(i => `<i${i <= s.level ? ' class="on"' : ''}></i>`).join('')}</span>${LEVELS[s.level]}</span>`;
// Level 범례(개념 화면). 뜻은 math.js의 skillState와 같다.
const LEGEND = ['아직 본 적 없음', '해 보기만 함', '도움을 받아 함', '혼자 함', '혼자 함을 다른 날 두 번 이상, 재료도 두 가지 이상'];
const legend = `<div class="mlegend"><b>Level</b>${LEGEND.map((t, i) => `<span>${lv({ level: i })}<small>${t}</small></span>`).join('')}</div>`;
// 개념의 구분 번호: 영역의 순서가 글자(A~), 그 영역 안의 순서가 번호(A-01). 자료(math.areas, math.skills)의 순서에서 나온다. renderMath가 채운다.
// 묶음: 수와 연산(영역 n, r, 그리고 숫자 쓰기 w. 놀이와 틈틈이 쓰기) / 사고력(그 밖의 영역: 도형, 규칙, 측정, 자료). 번호의 색이 묶음마다 다르다.
const NUM = ['n', 'r', 'w'], think = key => !NUM.includes(key); // ponytail: 영역 키를 여기 적어 둠. 영역이 늘면 자료(areas[].group)로 옮긴다
const CODE = new WeakMap(), code = sk => CODE.has(sk) ? `<i class="mcode${think(sk.area) ? ' think' : ''}">${CODE.get(sk)}</i>` : '';
const skillLink = (sk, s) => `<a class="mskill" href="#math/skills/${esc(sk.id)}">${code(sk)}<b>${esc(sk.name)}</b>${lv(s)}</a>`;
// 머리 카드: 영어 프로그램 상세(edu-view.js의 detailHead)와 같은 구성. 큰 이름, 오른쪽에 n/m, 그 아래 막대, 한 줄.
const head = (big, text, count, total, nx) => `<header class="sech p-math"><b class="big">${esc(big)}</b><div class="prog"><span>${text}</span><div class="pbar"><i style="width:${total ? Math.round(count / total * 100) : 0}%"></i></div></div>${nx ? `<div class="nx">${nx}</div>` : ''}</header>`;
const CLOCK = '<svg class="mclock" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'; // 걸리는 시간 앞(주간 보기 카드와 같은 그림)
const rows = pairs => `<dl>${pairs.filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
const asks = list => list?.length ? `<ul>${list.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : '';
// 준비물 줄. 보유·대여로 표시한 교구는 대체물을 보이지 않는다. own = progress.math.kit
// 영상 제목의 링크: 자료에 확인한 주소(videoLinks)가 있으면 그 영상, 없으면 유튜브에서 찾기.
// 한국어판(videoKo)이 있으면 영어 링크 뒤에 한국어 제목 링크를 붙인다.
// 영상 길이(videoSecs, 초)를 분으로. 모르면 빈 글자
const vmin = (math, url) => { const s = math.videoSecs?.[url?.split('v=')[1]]; return s ? ` <small>${Math.max(1, Math.round(s / 60))}분</small>` : ''; };
// 한 편은 5:05처럼, 여러 편의 합은 1시간 41분처럼. 모르는 길이는 0
const secs = (math, url) => math.videoSecs?.[url.split('v=')[1]] ?? 0;
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const hours = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return [h && `${h}시간`, (m % 60 || !h) && `${m % 60}분`].filter(Boolean).join(' '); };
const videoLink = (math, v, from = 'Numberblocks') => { const url = math.videoLinks?.[v]; const ko = math.videoKo?.[v]; return `<a href="${esc(url ?? `https://www.youtube.com/results?search_query=${encodeURIComponent(`${from} ${v}`)}`)}" target="_blank" rel="noopener">${esc(v)}${url ? ' ↗' : ' <small>유튜브에서 찾기 ↗</small>'}</a>${vmin(math, url)}${ko ? ` <a class="vko" href="${esc(ko[1])}" target="_blank" rel="noopener"><small>한국어</small> ${esc(ko[0])} ↗</a>${vmin(math, ko[1])}` : ''}`; };
// 전집의 권과 주제가 맞는 한국어 영상(series.videos[권]의 하나하나)의 링크
const volVideo = (math, [t, url, what, near]) => `<a class="vko" href="${esc(url)}" target="_blank" rel="noopener">${esc(t)} ↗</a>${vmin(math, url)} <small>· ${esc(what)}${near ? ' · 가까운 주제' : ''}</small>`;
// 영상 한 줄: 봤는지 체크, 이름, 링크. 체크는 자료 화면과 같은 기록(progress.math.seen)이고 영상마다 하나라 같은 영상은 어디서나 함께 켜진다
const vidLine = (key, link, seen = {}) => `<div class="vline"><label><input type="checkbox" data-mseen="${esc(key)}" aria-label="${esc(key)} 봤음"${seen[key] ? ' checked' : ''}>Numberblocks</label> · ${link}</div>`;
// 영상의 기록 이름: 한국어판(videoKo)에 있으면 그 영어 제목, 없으면 한국어 제목
const seenKey = (math, t, url) => Object.entries(math.videoKo ?? {}).find(([, k]) => k[1] === url)?.[0] ?? t;
// 권의 영상 줄들. skip = 같은 카드에 이미 있는 영상의 주소
const volLines = (math, n, seen, skip = []) => (math.series?.videos?.[n] ?? []).filter(v => !skip.includes(v[1])).map(v => vidLine(seenKey(math, v[0], v[1]), volVideo(math, v), seen)).join('');
// 영상 목록(math.clips)을 단계마다 [{ n, sub, list: [{ no, t, en, id, url, what, key }] }]로
const clipLevels = math => math.clips.levels.map(l => ({ ...l, list: l.list.map(([t, en, id, what], i) => { const url = `https://www.youtube.com/watch?v=${id}`; return { no: i + 1, t, en, id, url, what, key: seenKey(math, t, url) }; }) }));
const has = st => st === 'have' || st === 'rent';
// 교구 상태: 자료의 기본값 위에 앱에서 고른 값(progress.math.kit)
// 그 달의 보드게임: months[].games([이름, 익히는 것, 교육자료의 키]). 키가 있으면 교육자료의 게임 화면으로 잇는다
const gameList = m => m.games?.length ? `<ul class="mgames">${m.games.map(([n, why, key]) => `<li><b>${key ? `<a href="#library/${esc(key)}">${esc(n)}</a>` : esc(n)}</b>${why ? ` <small>${esc(why)}</small>` : ''}</li>`).join('')}</ul>` : '';
const kitOwn = (math, mp) => ({ ...Object.fromEntries((math.kit ?? []).filter(k => k.own).map(k => [k.key, k.own])), ...mp.kit });
const kitLine = (math, keys, own = {}) => (keys ?? []).map(k => math.kit.find(x => x.key === k)).filter(Boolean).map(k => `<span class="mkit${has(own[k.key]) ? ' have' : ''}"><b>${esc(k.name)}</b>${has(own[k.key]) ? ' <small>있음</small>' : k.alt ? ` <small>없으면 ${esc(k.alt)}</small>` : ''}</span>`).join('');
// 전집의 권을 읽은 권 체크와 함께. nums = 권 번호들, read = progress.math.read
// 권의 표지. 표지 폴더가 없으면 그리지 않는다
const volCover = (sr, n) => sr.covers ? `<img class="cv" src="${esc(volSrc(sr, n))}" alt="" loading="lazy">` : '';
// 한 줄에 한 권: 체크, 표지, 번호와 제목, 주제
const volChecks = (math, nums, read = {}) => { const rows = volRows(math, nums, read); return rows && `<div class="mvols">${rows}</div>`; };
const volRows = (math, nums, read = {}) => (nums ?? []).map(n => math.series?.vols.find(v => v[0] === n)).filter(Boolean).map(([n, t, , topic]) => `<label class="mvol${math.series.covers ? ' pic' : ''}${read[n] ? ' on' : ''}"><input type="checkbox" data-mread="${n}"${read[n] ? ' checked' : ''}>${volCover(math.series, n)}<b><i>${n}</i>${esc(t)}</b>${topic ? `<small>${esc(topic)}</small>` : ''}</label>`).join('');
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a.length === 7 ? `${a}-01` : a)) / 86400000);

// 계획 탭 "이번 주" 카드에 붙는 수학 한 장: 오늘 요일의 첫 놀이. 놀이가 없는 날(금요일 등)에는 [].
export function mathWeekCard(math, progress, today, owner) {
  if (!math || today < startMonday(math)) return []; // 시작하는 주 전에는 없다
  const cur = current(math, progress.math, today), p = cur && todayPlays(math, progress.math, new Date(`${today}T00:00`).getDay(), cur).plays[0];
  return p ? [{ prog: '', cls: 's-math', tag: ['수학', owner].filter(Boolean).join(' · '), title: p.title, sub: `${cur.month.m}월 ${cur.week.n}주 · ${math.skills.find(s => s.id === p.skill)?.name ?? ''}` }] : [];
}

// 그 주의 노래: 그 달의 노래(months[].songs)를 주마다 한 곡씩 돌린다. 수학 화면에서 그 주에 수학이 있는 첫 요일(월요일부터)의 카드에 붙인다. 주간 보기 카드에는 없다.
const weekSong = (math, month, week) => {
  const title = month.songs?.length ? month.songs[(week.n - 1) % month.songs.length] : '';
  return { title, day: title ? WEEK.map(d => DAYS[d]).find(day => week.plays.some(p => p.day === day) || math.routine?.[day]) : '' };
};
// 주간 보기에 더하는 일정: 달력의 주마다 그 주에 하는 수학의 주(current())를 요일에 놓는다. 시작(startMonday) 전의 주와 지난 주에는 없다. 다음 주들은 "예정".
export function mathWeekEvents(math, progress, today) {
  const out = {};
  if (!math) return out;
  const t = new Date(`${today}T00:00Z`), start = startMonday(math);
  const base = Math.max(t.getTime() - (t.getUTCDay() + 6) % 7 * 86400000, start ? Date.parse(start) : 0), end = Date.UTC((math.year ?? t.getUTCFullYear()) + 1, 0, 1);
  for (let n = 0, mon = base; mon < end || !n; n++, mon += 7 * 86400000) {
    const { at, month, week } = current(math, progress.math, new Date(mon).toISOString().slice(0, 10));
    // 요일마다: 놀이가 있으면 놀이, 없으면 그 요일의 루틴(주말 선택). 수학 오늘 화면의 요일과 같다.
    DAYS.forEach((day, d) => {
      const date = new Date(mon + (d + 6) % 7 * 86400000).toISOString().slice(0, 10), when = `${month.m}월 ${week.n}주${n ? ' 예정' : ''}`;
      const ev = { key: 'math', href: `math/day/${at}/${day}`, tag: progress.math?.done?.[doneKey(at, day)] ? '수학 ✓' : '수학' }; // 누르면 수학 화면의 그 요일 카드
      const plays = week.plays.filter(p => p.day === day), [name, ...rest] = (math.routine?.[day] ?? '').split(' · ');
      const time = rest.find(r => /^\d+분$/.test(r)); // 걸리는 시간(15분). 카드가 시계 아이콘과 함께 보인다
      for (const p of plays) (out[date] ??= []).push({ ...ev, title: p.title, sub: `${when} · ${math.skills.find(s => s.id === p.skill)?.name ?? ''}${(p.vols ?? []).map(n => math.series?.vols.find(v => v[0] === n)).filter(Boolean).map(v => ` · 책 ${v[1]}`).join('')}`, ...(time && { time }) }); // 놀이와 함께 읽을 권
      if (!plays.length && name) (out[date] ??= []).push({ ...ev, title: name, sub: [when, ...rest.filter(r => r !== time), ...(day === 'sat' ? (month.games ?? []).map(g => g[0]) : [])].join(' · '), ...(time && { time }) });
    });
  }
  return out;
}

// 교육 화면의 수학 카드에 보이는 줄: 지금 하는 주와 혼자 하는 개념 수(심화 제외), 전집의 읽은 권 수.
export function mathSummary(math, progress, today) {
  const cur = math && current(math, progress.math, today);
  if (!cur) return [];
  const obs = allObs(math, progress.math), basic = math.skills.filter(s => !s.stretch);
  return [{ key: 'math', name: `${cur.month.m}월 ${cur.week.n}주 · ${cur.month.num}`, status: `혼자 ${basic.filter(s => skillState(s.id, obs).level >= 3).length}/${basic.length}` },
    ...(math.series ? [{ key: 'math', name: math.series.name, status: `읽은 권 ${math.series.vols.filter(v => progress.math?.read?.[v[0]]).length}/${math.series.vols.length}` }] : []),
    ...(math.clips ? [clipLevels(math).flatMap(l => l.list)].map(all => ({ key: 'math', name: math.clips.name, status: `본 영상 ${all.filter(c => progress.math?.seen?.[c.key]).length}/${all.length}` })) : [])]; // 전집(수학특공대)도 한 줄
}

// 연간 표 교육 줄의 수학 막대(영어 프로그램 막대와 같은 모양): 분기마다 한 칸. 자료의 해(math.year)에만 나온다.
export function mathPlanBar(math, progress, year) {
  const [sum] = mathSummary(math, progress);
  if (!sum || math.year !== year || !math.quarters?.length) return [];
  return [{ key: 'math', href: 'math/plan', name: '수학', status: sum.status, more: false, segs: math.quarters.map(q => ({ label: q.num, from: (q.n - 1) * 3, to: q.n * 3 - 1 })) }];
}

// path = 주소의 #math/ 뒤. ui = { filter: 개념 골라 보기 }. today = 'YYYY-MM-DD'.
export function renderMath(math, progress, path = '', ui = {}, today = '') {
  const mp = progress.math ?? {}, obs = allObs(math, mp), st = id => skillState(id, obs), cur = current(math, mp, today);
  if (!cur) return { bar: crumb('#edu', '교육', '수학'), html: '<p class="empty">자료 없음</p>' };
  const skill = id => math.skills.find(s => s.id === id);
  math.areas.forEach((a, i) => math.skills.filter(sk => sk.area === a.key).forEach((sk, n) => CODE.set(sk, `${String.fromCharCode(65 + i)}-${String(n + 1).padStart(2, '0')}`)));
  const [tab, key, dkey] = path.split('/');
  const now = `${cur.month.m}월 ${cur.week.n}주`;

  const gateList = month => gateCheck(math, month, obs).map(g => `<li class="${g.ok ? 'ok' : ''}">${skillLink(g.skill, g.state)}</li>`).join('');

  if (tab === 'kit') {
    const own = kitOwn(math, mp), usedIn = k => math.months.filter(m => m.kit?.includes(k)).map(m => m.m), nowKit = new Set(cur.month.kit ?? []);
    const row = k => `<div class="mkrow${nowKit.has(k.key) ? ' now' : ''}"><b>${esc(k.name)}${nowKit.has(k.key) ? '<span class="chip pg">이번 달</span>' : ''}</b><small>${usedIn(k.key).length ? `${usedIn(k.key).join(', ')}월` : ''}</small><span>${k.alt ? `없으면 ${esc(k.alt)}` : ''}${k.warn ? ` <em>${esc(k.warn)}</em>` : ''}</span><select data-mkit="${esc(k.key)}" aria-label="${esc(k.name)} 상태"${own[k.key] ? ` class="s-${esc(own[k.key])}"` : ''}>${KIT.map(([v, l]) => `<option value="${v}"${(own[k.key] ?? '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`;
    const tiers = [['must', '필수'], ['opt', '선택'], ['low', '낮은 우선']].map(([t, l]) => [l, math.kit.filter(k => k.tier === t).sort((a, b) => nowKit.has(b.key) - nowKit.has(a.key))]).filter(([, list]) => list.length)
      .map(([l, list]) => `<section class="marea"><h2>${l} <span>${list.filter(k => has(own[k.key])).length}/${list.length} 있음</span></h2>${list.map(row).join('')}</section>`).join('');
    const sr = math.series, rd = mp.read ?? {};
    const series = !sr ? '' : `<h2 class="mh2">${esc(sr.name)} <small>${esc(sr.brand ?? '')} · 본책 ${sr.vols.length}권 · 읽은 권 ${sr.vols.filter(v => rd[v[0]]).length}</small>${sr.own ? ' <span class="chip ver">보유</span>' : ''}</h2><p class="mnote">권 목록과 읽은 기록은 <a href="#math/books">${esc(sr.name)} 화면 ›</a></p>`;
    const books = (math.books ?? []).map(b => `<div class="mkrow"><b>${b.own ? `<a href="#library/${esc(b.own)}">${esc(b.name)} ›</a>` : esc(b.name)}</b><small>${esc(b.kind)}</small><span>${esc(b.note)}</span><span class="chip ver">${b.own ? '보유' : '후보'}</span></div>`).join('');
    const vids = math.months.flatMap(m => (m.videos ?? []).map(v => `<label class="mkrow"><b>${videoLink(math, v)}</b><small>${m.m}월</small><span>제목만 확인. 내용은 먼저 보고 정한다</span><span class="check"><input type="checkbox" data-mseen="${esc(v)}"${mp.seen?.[v] ? ' checked' : ''}> 봄</span></label>`)).join('');
    // 노래(months[].songs): 수 세기 노래. 영상과 같은 주소 표(videoLinks)와 본 것 체크(seen)를 쓴다
    const songs = math.months.flatMap(m => (m.songs ?? []).map(v => `<label class="mkrow"><b>${videoLink(math, v, 'Super Simple Songs')}</b><small>${m.m}월</small><span>2~4분 노래. 내용은 먼저 보고 정한다</span><span class="check"><input type="checkbox" data-mseen="${esc(v)}"${mp.seen?.[v] ? ' checked' : ''}> 봄</span></label>`)).join('');
    return { bar: crumb('#edu', '교육', '수학', now), html: nav('kit', math) + `<h2 class="mh2">교구</h2><p class="mnote">처음에는 모두 미확인이다. 보유나 대여로 표시하면 놀이의 준비물에서 대체물이 사라진다.</p>${tiers}`
      + series + (books ? `<h2 class="mh2">워크북과 다른 전집</h2><section class="marea">${books}</section>` : '') + (vids ? `<h2 class="mh2">영상 <small>Numberblocks</small></h2>${math.clips ? `<p class="mnote">단계별 전체 목록은 <a href="#math/clips">${esc(math.clips.name)} 화면 ›</a></p>` : ''}<section class="marea">${vids}</section>` : '') + (songs ? `<h2 class="mh2">노래 <small>Super Simple Songs</small></h2><section class="marea">${songs}</section>` : '') };
  }

  // 돌아보기: #math/skills/review/<m달 | q분기>. 기간을 고르지 않으면 마지막으로 기록한 달(없으면 지금 하는 달).
  if (tab === 'skills' && key === 'review') {
    const lastOb = (mp.obs ?? []).map(o => o.at).filter(a => a.startsWith(String(math.year))).sort().at(-1);
    const per = path.split('/')[2] ?? `m${lastOb ? Number(lastOb.slice(5, 7)) : cur.month.m}`, q = per[0] === 'q', num = Number(per.slice(1));
    const [m1, m2] = q ? [num * 3 - 2, num * 3] : [num, num], pad = n => String(n).padStart(2, '0');
    const r = review(math, obs, `${math.year}-${pad(m1)}-01`, `${math.year}-${pad(m2)}-31`), area = sk => math.areas.find(a => a.key === sk.area)?.name ?? '';
    const pick = (list, lab) => `<nav class="units minor"><span>${lab}</span>${list.map(([k, l]) => `<button type="button" data-mgo="#math/skills/review/${k}"${k === per ? ' class="on"' : ''}>${l}</button>`).join('')}</nav>`;
    const row = x => `<a class="mrow" href="#math/skills/${esc(x.skill.id)}"><b>${esc(x.skill.name)}</b>${lv(x.after)}<small>${x.before.n ? `전에는 ${LEVELS[x.before.level]}` : '이 기간에 처음 봄'}</small><em>${esc(area(x.skill))}</em></a>`;
    const sec = (title, list) => list.length ? `<section class="marea"><h2>${title} <span>${list.length}</span></h2>${[...list].sort((a, b) => a.skill.area.localeCompare(b.skill.area)).map(row).join('')}</section>` : '';
    const notes = r.notes.length ? `<section class="marea"><h2>메모 <span>${r.notes.length}</span></h2><ul class="mhist">${r.notes.map(o => `<li class="h-${esc(o.how)}"><b>${dot(o.at)}</b><span>${esc(skill(o.skill)?.name ?? o.skill)}</span><p>${esc(o.note)}</p></li>`).join('')}</ul></section>` : '';
    return {
      bar: crumb('#math/skills', '개념', '돌아보기', `${math.year}년 ${q ? `${num}분기` : `${num}월`}`),
      html: pick([1, 2, 3, 4].map(n => [`q${n}`, `${n}분기`]), '분기') + pick(math.months.map(m => [`m${m.m}`, `${m.m}월`]), '달')
        + (r.n ? `<p class="mnote">관찰 ${r.n}번. 점수로 합치지 않고 바뀐 것만 모았다.</p>` + sec('올라간 개념', r.up) + sec('처음 본 개념', r.fresh) + sec('내려간 개념', r.down) + sec('도움이 필요한 개념', r.help) + notes : '<p class="empty">이 기간에 적은 관찰이 없다</p>'),
    };
  }

  // 개념 화면(#math/skills): 영역마다 개념 카드. 카드에 성공 기준, 선행 개념, 추천 활동, 관찰 기록이 다 있다.
  // #math/skills/<개념>은 다른 화면의 개념 이름표가 오는 주소: 전체를 보이고 그 카드를 돋보이게 한다(app.js가 그 카드로 스크롤).
  if (tab === 'skills') {
    const f = skill(key) ? 'all' : ui.filter ?? 'all', inMonth = new Set([...cur.month.gate ?? [], ...cur.month.weeks.flatMap(w => w.plays.map(p => p.skill))]);
    const keep = { all: () => true, month: sk => inMonth.has(sk.id), help: sk => st(sk.id).level === 2, none: sk => st(sk.id).level === 0 }[f];
    const filters = [['all', '전체'], ['month', '이번 달'], ['help', '도움 필요'], ['none', '미확인']];
    const how = Object.fromEntries(HOWS);
    const row = sk => {
      const s = st(sk.id), mine = obs.filter(o => o.skill === sk.id).reverse();
      const used = math.months.flatMap(m => [...(m.write?.[0] === sk.id ? [`<li><a href="#math/plan/${m.m}">${m.m}월 틈틈이 · ${esc(m.write[1])}</a></li>`] : []), // 그 달의 숫자 쓰기(months[].write)
        ...m.weeks.flatMap(w => w.plays.filter(p => p.skill === sk.id).map(p => `<li><a href="#math/plan/${m.m}">${m.m}월 ${w.n}주 · ${esc(p.title)}</a></li>`))]);
      const hist = mine.map(o => `<li class="h-${esc(o.how)}"><b>${dot(o.at)}</b><span class="chip ver">${how[o.how]}</span>${o.range ? `<span>수 범위 ${span(o.range)}</span>` : ''}${o.ctx ? `<span>${esc(o.ctx)}</span>` : ''}${o.fresh ? '<span>처음 써 본 재료</span>' : ''}${o.note ? `<p>${esc(o.note)}</p>` : ''}${o.base ? '<em>초기 관찰</em>' : `<button type="button" class="mico" data-medit="${esc(o.id)}" aria-label="고치기" title="고치기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg></button><button type="button" class="mico mdel" data-mdel="${esc(o.id)}" aria-label="삭제" title="삭제"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`}</li>`).join('');
      return `<article class="msk l${s.level}${sk.stretch ? ' stretch' : ''}${sk.id === key ? ' focus' : ''}"><header>${code(sk)}<b>${esc(sk.name)}</b>${sk.stretch ? '<span class="chip ver">심화</span>' : ''}<button type="button" class="mlvb" data-mobs="${esc(sk.id)}" title="관찰 기록하기">${lv(s)}</button>${sk.range ? `<span>목표 수 범위 ${span(sk.range)}</span>` : ''}${s.range ? `<span>혼자 한 범위 ${span(s.range)}</span>` : ''}${s.level >= 3 ? `<span class="mstar" title="${s.firm || s.level > 3 ? '혼자 한다(확정)' : '혼자 했다(한 번 관찰). 다른 날 한 번 더 보면 확정'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.600 19.800l1.100-6.100L3.200 9.400l6.100-.800z"/></svg></span>` : ''}</header>` // Level 알약을 누르면 관찰 기록. 별: 혼자 하는 개념
        + rows([['성공 기준', esc(sk.ok)], ['선행 개념', (sk.pre ?? []).map(id => skillLink(skill(id), st(id))).join('')], ['추천 활동', used.length ? `<ul>${used.join('')}</ul>` : '']])
        + (!hist ? '' : s.level >= 3 ? `<details class="mfold" data-fold="${esc(sk.id)}"><summary>관찰 기록 ${mine.length}</summary><ul class="mhist">${hist}</ul></details>` : `<ul class="mhist">${hist}</ul>`) + '</article>'; // 혼자 하는 개념(독립 수행부터)은 기록을 접어 둔다
    };
    const secs0 = math.areas.map(a => [a, math.skills.filter(sk => sk.area === a.key && keep(sk))]).filter(([, list]) => list.length)
      .map(([a, list]) => [think(a.key), `<section class="marea"><h2><i class="mcode${think(a.key) ? ' think' : ''}">${String.fromCharCode(65 + math.areas.indexOf(a))}</i>${esc(a.name)} <span>${list.length}</span></h2><div class="msks">${list.map(row).join('')}</div></section>`]);
    const grp = (t, name, sub) => { const mine = secs0.filter(([x]) => x === t); return mine.length ? `<section class="mgrp${t ? ' think' : ''}"><h2 class="mgh">${name}<small>${sub}</small></h2>${mine.map(([, h]) => h).join('')}</section>` : ''; };
    const secs = grp(false, '수와 연산', '놀이 · 틈틈이 숫자 쓰기') + grp(true, '사고력', '도형, 규칙, 측정, 자료');
    return { bar: crumb('#edu', '교육', '수학', now), html: nav('skills', math) + `<nav class="units minor"><span>골라 보기</span>${filters.map(([k, l]) => `<button type="button" data-mfilter="${k}"${k === f ? ' class="on"' : ''}>${l}</button>`).join('')}<button type="button" data-mgo="#math/skills/review">돌아보기 ›</button></nav>${legend}${secs || '<p class="empty">해당하는 개념이 없다</p>'}` };
  }

  // 전집 화면(#math/books): 달마다 그 달의 권 카드와 읽음 체크. 영어의 잉글리시 에그 상세와 같은 구성(머리 카드, 안내, 달마다 카드).
  if (tab === 'books' && math.series) {
    const sr = math.series, rd = mp.read ?? {}, n = sr.vols.filter(v => rd[v[0]]).length;
    const card = ([no, t, area, topic]) => `<div class="dc${rd[no] ? ' done' : ''}"><label class="dl wkc"><span class="wkn"><input type="checkbox" data-mread="${no}"${rd[no] ? ' checked' : ''}>${no}권</span>${rd[no] ? `<em>${+rd[no].slice(5, 7)}.${+rd[no].slice(8)} 읽음</em>` : ''}</label>${volCover(sr, no)}<b class="mdt">${esc(t)}</b><span class="mvtag"><span class="chip ver">${esc(area)}</span>${esc(topic ?? '')}</span>${sr.videos?.[no] ? `<div class="msong">${volLines(math, no, mp.seen)}</div>` : ''}</div>`;
    const group = (h, sub, nums, on) => { const vs = nums.map(x => sr.vols.find(v => v[0] === x)).filter(Boolean); return vs.length ? `<h3 class="gh">${h}${on ? '<span class="chip pg">지금</span>' : ''}<span>${esc(sub)} · ${vs.filter(v => rd[v[0]]).length}/${vs.length}</span></h3>${vs.map(card).join('')}` : ''; };
    const placed = new Set(math.months.flatMap(m => m.vols ?? []));
    return {
      bar: crumb('#math', '수학', sr.name, `${sr.brand ?? ''} · 본책 ${sr.vols.length}권`),
      html: nav('books', math) + `<div class="dtop">${head(sr.name, `읽은 권 ${n}/${sr.vols.length}`, n, sr.vols.length, `이번 달 <b>${cur.month.m}월 · ${(cur.month.vols ?? []).length}권</b>`)}`
        + `<div class="dpanel"><div class="uinfo"><span>${esc(sr.note ?? '')}</span>${sr.kit?.length ? `<span><b>함께 오는 교구</b> ${esc(sr.kit.join(' / '))}</span>` : ''}<span>달은 권의 주제를 그 달의 개념에 맞춰 고른 것이다. 읽은 기록은 개념의 Level을 바꾸지 않는다.</span></div></div></div>`
        + `<div class="unit mbk">${math.months.map(m => group(`${m.m}월`, m.num, m.vols ?? [], m === cur.month)).join('')}${group('달 미정', '어느 달에도 넣지 않은 권', sr.vols.map(v => v[0]).filter(x => !placed.has(x)))}</div>`,
    };
  }

  // 영상 목록 화면(#math/clips): 단계마다 영상 카드와 봤음 체크. 전집 화면과 같은 구성. 체크는 놀이 카드, 전집, 자료 화면과 같은 기록이다
  if (tab === 'clips' && math.clips) {
    const cl = math.clips, levels = clipLevels(math), all = levels.flatMap(l => l.list), on = c => mp.seen?.[c.key], n = all.filter(on).length, next = all.find(c => !on(c));
    const vols = c => Object.entries(math.series?.videos ?? {}).filter(([, list]) => list.some(v => v[1] === c.url)).map(([no]) => no);
    // 계획에서 보는 때: 그 영상이 붙은 놀이(놀이의 영상이나 그날 읽는 권의 영상)가 있는 주
    const when = c => math.months.flatMap(m => m.weeks.filter(w => w.plays.some(p => (p.videos ?? []).some(v => math.videoKo?.[v]?.[1] === c.url) || (p.vols ?? []).some(no => vols(c).includes(String(no))))).map(w => `<a href="#math/plan/${m.m}">${m.m}월 ${w.n}주</a>`)).join(', ');
    const total = list => list.reduce((a, c) => a + secs(math, c.url), 0), sum = list => total(list) ? ` · 모두 보면 ${hours(total(list))}${cl.skip ? ` (앞 ${cl.skip}초씩 빼면 ${hours(total(list) - cl.skip * list.filter(c => secs(math, c.url)).length)})` : ''}` : ''; // skip = 한 편마다 건너뛰는 앞부분(초)
    const card = c => { const at = on(c), vs = vols(c), wh = when(c), link = `href="${esc(c.url)}" target="_blank" rel="noopener"`;
      return `<div class="dc${at ? ' done' : ''}"><label class="dl wkc"><span class="wkn"><input type="checkbox" data-mseen="${esc(c.key)}" aria-label="${esc(c.t)} 봤음"${at ? ' checked' : ''}>${c.no}</span>${typeof at === 'string' ? `<em>${+at.slice(5, 7)}.${+at.slice(8)} 봄</em>` : ''}</label><span class="mthumb"><a ${link} tabindex="-1" aria-hidden="true"><img class="cv" src="https://i.ytimg.com/vi/${esc(c.id)}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"></a>${secs(math, c.url) ? `<span>${clock(secs(math, c.url))}</span>` : ''}</span><b class="mdt"><a ${link}>${esc(c.t)} ↗</a></b><span class="mvtag">${esc(c.what)}</span><span class="mvtag">${esc(c.en)}${vs.length ? ` · ${esc(math.series.name)} ${vs.join(', ')}권` : ''}</span>${wh ? `<span class="mvtag">계획 ${wh}</span>` : ''}</div>`; };
    return {
      bar: crumb('#math', '수학', cl.name, `${cl.brand ?? ''} · ${all.length}편${sum(all)}`),
      html: nav('clips', math) + `<div class="dtop">${head(cl.name, `본 영상 ${n}/${all.length}`, n, all.length, next ? `다음 <b>Level ${levels.find(l => l.list.includes(next)).n} · ${esc(next.t)}</b>` : '')}<div class="dpanel"><div class="uinfo"><span>${esc(cl.note ?? '')}</span></div></div></div>`
        + `<div class="unit mbk mclip">${levels.map(l => `<h3 class="gh">Level ${l.n}<span>${esc(l.sub)} · ${l.list.filter(on).length}/${l.list.length}${sum(l.list)}</span></h3>${l.list.map(card).join('')}`).join('')}</div>`,
    };
  }

  // 다시 볼 개념(최대 2개)
  const why = d => d.state.level === 2 ? '도움 필요 · 재료를 바꿔서 한 번 더' : d.state.firm ? '확정 · 오랜만에 한 번' : '한 번 관찰 · 다른 날 한 번 더 보면 확정';
  const due = dueSkills(math, mp, today).slice(0, 2).map(d => `<li>${skillLink(d.skill, d.state)}<small>${days(d.state.last, today)}일 전 · ${why(d)}</small><span><button type="button" data-mlater="${esc(d.skill.id)}">미루기</button><button type="button" class="btn-primary" data-mobs="${esc(d.skill.id)}">기록하기</button></span></li>`).join('');
  // 심화: 이 달의 진행 기준에 모두 닿았을 때만 권한다
  const gates = gateCheck(math, cur.month, obs), deeper = gates.length && gates.every(g => g.ok) && cur.month.stretch ? cur.month.stretch : '';
  // 한 화면(#math, #math/plan, #math/plan/<달>): 달 고르기, 그 달의 정보, 주마다 요일 카드와 체크. 영어 프로그램 상세(#kakao)와 같은 구성.
  // 달을 고르지 않으면(#math) 다음 할 놀이가 있는 달을 열고 그 카드를 돋보이게 한다. 다 했으면 지금 하는 달.
  // 주간 보기의 수학 카드는 #math/day/<주>/<요일>로 온다: 그 주의 달을 열고 그 요일 카드를 돋보이게 한다(app.js가 그 카드로 스크롤).
  const from = tab === 'day' ? weekAt(math, key) : null, todo = nextPlay(math, mp), focus = from ? doneKey(from.at, dkey) : tab ? '' : todo?.key;
  const sel = from?.month ?? ((tab === 'plan' && math.months.find(m => String(m.m) === key)) || (!tab && todo?.m) || cur.month), isCur = sel === cur.month;
  const count = m => { const ks = m.weeks.flatMap(w => DAYS.filter(d => math.routine?.[d] || w.plays.some(x => x.day === d)).map(d => doneKey(atKey(m.m, w.n), d))); return [ks.filter(k => mp.done?.[k]).length, ks.length]; };
  const months = math.months.map(m => `<button type="button" data-mgo="#math/plan/${m.m}"${m === sel ? ' class="on"' : ''}>${m.m}월<small>${m === cur.month ? '지금 · ' : ''}${count(m).join('/')}</small></button>`).join('');
  const q = (math.quarters ?? []).find(x => x.n === Math.ceil(sel.m / 3));
  const todayDay = today >= startMonday(math) ? DAYS[new Date(`${today}T00:00`).getDay()] : ''; // 시작 전에는 "오늘" 표시가 없다
  // 그 달의 숫자 쓰기(months[].write = [개념, 할 것]). 그 달 정보에 보인다. 워크북의 답 칸에 숫자를 적어야 해서 넣었다
  const writeRow = sel.write && skill(sel.write[0]) ? `${esc(sel.write[1])}<br>${skillLink(skill(sel.write[0]), st(sel.write[0]))}` : '';
  // 요일 카드: 놀이가 있으면 놀이(개념과 Level 알약, 방법, 물을 말, 볼 것, 쉽게, 어렵게), 없으면 그 요일의 루틴과 할 것. 루틴도 없는 날(금)은 카드가 없다.
  const dayCard = (w, at, day) => {
    const ps = w.plays.filter(x => x.day === day), [name, ...more] = (math.routine?.[day] ?? '').split(' · ');
    if (!ps.length && !name) return '';
    const k = doneKey(at, day), on = mp.done?.[k], now = at === cur.at && day === todayDay;
    const noted = x => obs.some(o => !o.base && o.skill === x.skill && o.at === today) ? '<span class="mdone">오늘 기록함</span>' : '';
    // 놀이의 개념 줄: 이름은 개념 화면으로 가는 연결, Level 알약은 관찰 기록 단추(개념 화면의 알약과 같다. '기록하기' 단추를 따로 두지 않는다)
    const playSkill = x => `<span class="mskill"><a href="#math/skills/${esc(x.skill)}">${code(skill(x.skill))}<b>${esc(skill(x.skill).name)}</b></a><button type="button" class="mlvb" data-mobs="${esc(x.skill)}" data-range="${esc((x.range ?? []).join(','))}" title="관찰 기록하기">${lv(st(x.skill))}</button></span>`;
    const mins = /^\d+분$/.test(more[0] ?? '') ? `${CLOCK}${esc(more[0])}` : ''; // 걸리는 시간(그 요일 루틴의 것)
    const grp = !ps.length ? '' : think(skill(ps[0].skill)?.area) ? ' gthink' : ' gnum'; // 놀이 카드의 색: 수와 연산(청록) / 사고력(보라). 개념 화면의 묶음과 같다
    const song = weekSong(math, sel, w), songRow = ['노래', song.day === day && videoLink(math, song.title, 'Super Simple Songs')];
    // 영상은 주제가 맞는 놀이(plays[].videos)와 책(series.videos)에 붙인다. 한 줄에 하나
    const vidRow = x => { const own = x.videos ?? [], kos = own.map(v => math.videoKo?.[v]?.[1]); return ['영상', [...own.map(v => vidLine(v, videoLink(math, v), mp.seen)), ...(x.vols ?? []).map(n => volLines(math, n, mp.seen, kos))].join('')]; };
    const body = ps.length ? ps.map((x, i) => `<b class="mdt">${esc(x.title)}${mins || x.range ? `<small>${[mins, x.range && `수 범위 ${span(x.range)}`].filter(Boolean).join(' · ')}</small>` : ''}</b>${playSkill(x)}${rows([['읽을 책', volChecks(math, x.vols, mp.read)], ['활동지', x.vols?.length && '책을 읽은 자리에서 그 책의 활동지를 한다(책 뒤쪽 활동, 놀이 활동북의 같은 주제 쪽).'], ['준비물', esc(x.need)], ['방법', esc(x.how)], ['물을 말', asks(x.ask)], ['볼 것', esc(x.see)], ['쉽게', esc(x.easy)], ['어렵게', esc(x.hard)], !i ? songRow : [], vidRow(x)])}${noted(x) && `<footer>${noted(x)}</footer>`}`).join('')
      : `<b class="mdt">${esc(name)}${more.length ? `<small>${/^\d+분$/.test(more[0]) ? CLOCK : ''}${esc(more.join(' · '))}</small>` : ''}</b>` + rows([
        ['보드게임', day === 'sat' && gameList(sel)], ['생활 수학', (day === 'sat' || day === 'sun') && asks(sel.life)],
        songRow,
      ]);
    return `<div class="dc${grp}${on ? ' done' : ''}${now ? ' next' : ''}${k === focus ? ' focus' : ''}"><label class="dl wkc"><span class="wkn"><input type="checkbox" data-mdone="${k}"${on ? ' checked' : ''}>${DAY_KO[day]}요일</span>${on ? `<em>${+on.slice(5, 7)}.${+on.slice(8)} 완료</em>` : ''}${now ? '<b class="badge">오늘</b>' : k === todo?.key ? '<b class="badge">다음</b>' : ''}</label>${body}</div>`;
  };
  const weeks = sel.weeks.map(w => { const at = atKey(sel.m, w.n), on = at === cur.at; return `<section class="mweek${on ? ' now' : ''}"><h2>${w.n}주${on ? todayDay && '<span class="chip pg">지금</span>' : `<button type="button" data-mat="${at}">이 주부터 하기</button>`}</h2><div class="unit mwk">${WEEK.map(d => dayCard(w, at, DAYS[d])).join('')}</div></section>`; }).join('');
  const [dn, total] = count(sel);
  const goals = math.goals?.length ? `<details class="mgoals"><summary>연간 목표 (가정 목표이고 연령별 성취 기준이 아니다)</summary><table><tr><th>영역</th><th>항목</th><th>기본</th><th>심화</th></tr>${math.goals.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></details>` : '';
  return {
    bar: crumb('#edu', '교육', '수학', now),
    html: nav('', math) + `<div class="dtop">${head(`${sel.m}월`, `${dn}/${total}일`, dn, total, `<b>${esc(sel.num)}</b> · ${esc(sel.think)}${!isCur ? '' : todayDay ? `<br>지금 <b>${cur.week.n}주</b>` : `<br><b>${+startMonday(math).slice(5, 7)}월 ${+startMonday(math).slice(8)}일</b> 시작`}`)}`
      + `<div class="dpanel"><nav class="units" aria-label="달">${months}</nav>${q ? `<div class="uinfo"><span><b>${q.n}분기 목표</b> ${esc(q.num)} · ${esc(q.think)}</span><span><b>${q.n}분기 점검</b> ${esc(q.check)}</span></div>` : ''}</div></div>`
      // 그 달의 정보는 카카오 잉글리시 상세처럼 3단(준비, 책·영상·놀이, 생활과 심화)
      + '<article class="mmd"><div class="learn mlearn">' + [
        ['준비', [['선행 개념', (sel.pre ?? []).map(id => skillLink(skill(id), st(id))).join('')], ['준비물', `${kitLine(math, sel.kit, kitOwn(math, mp))}<a href="#math/kit">자료 ›</a>`], ['이전 개념 복습', esc(sel.review)]]],
        ['책, 영상, 놀이', [['수학동화 주제', !sel.vols?.length && esc((sel.read ?? []).join(', '))], [esc(math.series?.name ?? ''), sel.vols?.length && `${sel.vols.map(n => math.series?.vols.find(v => v[0] === n)).filter(Boolean).map(([n, t]) => `<span class="mvt${mp.read?.[n] ? ' on' : ''}"><i>${n}</i>${esc(t)}</span>`).join('')}`], ['영상', sel.videos?.length && `${sel.videos.map(v => videoLink(math, v)).join(', ')} <small>Numberblocks. 내용은 먼저 보고 확인</small>`], ['노래', sel.songs?.length && `${sel.songs.map(v => videoLink(math, v, 'Super Simple Songs')).join(', ')} <small>Super Simple Songs. 2~4분</small>`], ['보드게임', gameList(sel)]]],
        ['틈틈이, 생활과 심화', [['숫자 쓰기', writeRow], ['워크북', '요일을 정하지 않고 틈틈이 1~2쪽. 이미 혼자 하는 개념의 쪽은 풀지 않는다.'], ['생활 수학', asks(sel.life)], ['심화', esc(sel.stretch)], ['참고', esc(sel.note)]]],
      ].filter(([, list]) => list.some(([, v]) => v)).map(([h, list]) => `<section class="keyx"><h3>${h}</h3>${rows(list)}</section>`).join('') + '</div>'
      + weeks + `<section class="mgate"><h2>다음 단계 진행 기준</h2><p>${esc(sel.gateNote)}</p><ul>${gateList(sel)}</ul>${sel.fallback ? `<p><b>닿지 못하면</b> ${esc(sel.fallback)}</p>` : ''}</section></article>`
      + (isCur && due ? `<section class="mdue"><h2>다시 볼 개념</h2><ul>${due}</ul></section>` : '') + (isCur && deeper ? `<p class="mprep"><b>심화</b>${esc(deeper)} <small>이 달의 진행 기준에 닿았다</small></p>` : '')
      + '<p class="mnote">달은 권장 순서다. 진행 기준에 닿지 못했으면 그 달을 다른 재료로 한 번 더 한다.</p>' + goals,
  };
}