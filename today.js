// today.js — 오늘 화면(#today)과 더보기(#more).
// 날짜표가 아니라 실제 진도를 따른다: 과목마다 아직 안 한 첫 것 하나. 내일은 오늘 것을 다 했다고 볼 때의 다음 것이다.
import { toggleDone, kakaoKey, kakaoStat, eggKey, beeKey, sightKey, sightBooks, termWeeks, classDay, CLASSES, BOOK_SERIES } from './edu.js';
import { playList, nextPlay, volSrc, toggleDone as toggleMath, toggleRead } from './math.js';
import { topics, volOf, label, isDone, topicDone, nextTopic, toggleKo } from './hangul.js';
import { isDayItem } from './roadmap.js';
import { esc } from './edu-view.js';

const add = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);

// 할 것 하나 = { cls: 색, subj: 과목, title, sub, pics: [[표지 주소, 교재 이름]], href 또는 id(하루 항목), checks: [{ key: '<종류>|<진도 키>', label, on }], done: 오늘 끝냈다 }
// 돌려주는 것: { todo: 할 것, done: 오늘 한 것, next: 내일 할 것(ahead = 오늘 것을 마쳐 미리 체크해도 되는 과목), soon: 모레부터 7일째까지의 수업과 항목, late: 지난 7일의 체크 안 한 수업 }
// keep = 방금 체크한 지난 수업의 키(Set). 잘못 눌렀을 때 되돌릴 수 있게 화면을 새로 열 때까지 남긴다
export function todayPlan({ programs = {}, math, hangul, progress, items = [], books = [], keep = new Set() }, today) {
  const todo = [], done = [], next = [], soon = [], late = [], tomorrow = add(today, 1);
  // past = 오늘 한 것, find(진도, 날짜) = 그 진도에서 다음 할 것. 오늘 한 것이 없으면 다음 것이 오늘 것이고, 내일 것은 오늘 것을 체크한 진도에서 찾는다
  const put = (past, find) => {
    done.push(...past.map(t => ({ ...t, done: true })));
    const now = past.length ? undefined : find(progress, today);
    if (now) todo.push(now);
    const then = find((now?.checks ?? []).filter(c => !c.on).reduce((p, c) => toggleToday(p, c.key, today), progress), tomorrow);
    if (then) next.push({ ...then, ahead: !now });
  };
  const madeToday = o => Object.keys(o ?? {}).filter(k => o[k] === today);

  const k = programs.kakao;
  if (k) {
    const on = progress.kakao ?? {}, task = (u, n) => ({ cls: 'p-kakao', subj: k.name, title: `Unit ${u.n} · Day ${n}`, sub: u.days[n - 1].map(([m, text]) => [k.mats?.[m], text].filter(Boolean).join(' ')).join(' · '), pics: [...new Set(u.days[n - 1].map(([m]) => m))].filter(m => k.mats?.[m]).map(m => [m === 'story' ? u.story?.cover : '', k.mats[m]]), href: '#kakao', checks: [{ key: `kakao|${kakaoKey(u.n, n)}`, label: '했음', on: !!on[kakaoKey(u.n, n)] }] });
    const units = k.units.filter(u => u.days);
    put(units.flatMap(u => u.days.map((_, i) => [u, i + 1])).filter(([u, n]) => on[kakaoKey(u.n, n)] === today).map(x => task(...x)), p => { const unit = units.find(u => kakaoStat(u, p.kakao ?? {}).next); return unit && task(unit, kakaoStat(unit, p.kakao ?? {}).next); });
  }
  for (const key of BOOK_SERIES.filter(s => programs[s])) { // 한 주에 한 권: 이번 주까지 읽을 책 가운데 안 읽은 첫 권
    const p = programs[key], on = progress[key] ?? {}, all = p.levels.flatMap(l => sightBooks(l).map(b => ({ ...b, l, id: sightKey(l.key, b.n) })));
    const task = b => ({ cls: `p-${key}`, subj: p.name, title: [b.word, b.title].filter(Boolean).join(' · '), sub: `${b.l.label} ${b.no}권`, pics: [[b.cover ?? p.cover, p.name]], href: `#${key}`, checks: [{ key: `${key}|${b.id}`, label: '읽음', on: !!on[b.id] }] });
    put(all.filter(b => on[b.id] === today).map(task), (pr, day) => { const b = all.find(x => x.date <= day && !pr[key]?.[x.id]); return b && task(b); });
  }
  if (math) {
    const mp = progress.math ?? {};
    const task = ({ p, m, w, key }) => ({
      cls: 's-math', subj: '수학', title: p.title, sub: `${m.m}월 ${w.n}주 · ${math.skills.find(s => s.id === p.skill)?.name ?? ''}`, href: `#math/day/${key}`,
      pics: (p.vols ?? []).map(n => [volSrc(math.series, n), math.series?.vols.find(v => v[0] === n)?.[1] ?? '']),
      checks: [{ key: `math|${key}`, label: '놀이', on: !!mp.done?.[key] },
        ...(p.vols ?? []).map(n => ({ key: `mread|${n}`, label: `책 ${math.series?.vols.find(v => v[0] === n)?.[1] ?? n}`, on: !!mp.read?.[n] }))],
    });
    const past = madeToday(mp.done);
    put(playList(math).filter(x => past.includes(x.key)).map(task), p => { const x = nextPlay(math, p.math ?? {}); return x && task(x); });
  }
  if (hangul) { // 보유한 교재를 모두 체크해야 그 글자가 끝난다
    const used = t => hangul.books.filter(b => b.own && volOf(t, b.key) !== undefined);
    const task = t => ({ cls: 's-ko', subj: '한글', title: label(t), sub: t.sound ? `"${t.sound}"` : '', pics: used(t).map(b => [books.find(x => x.key === b.lib)?.cover, b.short ?? b.name]), href: '#ko', checks: used(t).map(b => ({ key: `ko|${b.key}/${t.id}`, label: b.short ?? b.name, on: isDone(progress, b.key, t.id) })) });
    const past = topics(hangul).filter(t => topicDone(hangul, progress, t) && madeToday(progress.ko?.done).some(x => x.endsWith(`/${t.id}`)));
    put(past.map(task), p => { const t = nextTopic(hangul, p); return t && task(t); });
  }
  // 날짜가 있는 수업: 지난 7일 안에 체크하지 않은 것은 지난 수업, 오늘 것은 할 것, 내일 것은 내일, 그 뒤 7일째까지는 앞으로
  const lessons = [...CLASSES.filter(c => programs[c]).flatMap(c => programs[c].weeks.map(w => ({ c, w, id: beeKey(w.n), title: `${w.n}회 수업` }))),
    ...(programs.egg?.terms ?? []).flatMap(t => termWeeks(t).map(w => ({ c: 'egg', w, id: eggKey(t.key, w.n), title: `${w.n}주 · ${w.story}`, pics: [[w.cover, w.story]] })))].filter(x => x.w.date).sort((a, b) => a.w.date.localeCompare(b.w.date));
  for (const { c, w, id, title, pics } of lessons) {
    const at = progress[c]?.[id], t = { cls: `p-${c}`, subj: programs[c].name, title, pics, sub: w.date === today ? '오늘' : classDay(w.date), href: `#${c}`, checks: [{ key: `${c}|${id}`, label: '다녀옴', on: !!at, at: w.date }] }; // 늦게 체크해도 수업한 날로 남긴다
    if (w.date === today) (at ? done : todo).push({ ...t, done: !!at });
    else if (w.date < today && w.date > add(today, -7)) { if (!at || keep.has(`${c}|${id}`)) late.push(t); }
    else if (w.date > today && w.date <= add(today, 7)) (w.date === tomorrow ? next : soon).push({ ...t, date: w.date });
  }
  for (const i of items.filter(isDayItem)) {
    const t = { cls: i.category, subj: '일정', title: i.title, sub: [i.start === today ? '오늘' : classDay(i.start), i.location].filter(Boolean).join(' · '), id: i.id, checks: [{ key: `item|${i.id}`, label: '했음', on: !!i.done }] };
    if (i.start === today) (i.done ? done : todo).push({ ...t, done: !!i.done });
    else if (!i.done && i.start > today && i.start <= add(today, 7)) (i.start === tomorrow ? next : soon).push({ ...t, date: i.start });
  }
  soon.sort((a, b) => a.date.localeCompare(b.date));
  return { todo, done, next, soon, late };
}

// 체크 하나를 뒤집은 새 진도. 하루 항목(item)은 진도가 아니라 app.js가 저장한다
export function toggleToday(progress, key, today) {
  const i = key.indexOf('|'), kind = key.slice(0, i), id = key.slice(i + 1);
  if (kind === 'math') return toggleMath(progress, id, today);
  if (kind === 'mread') return toggleRead(progress, Number(id), today);
  if (kind === 'ko') return toggleKo(progress, ...id.split('/'), today);
  return toggleDone(progress, kind, id, today);
}

// 교재 표지. 표지가 없는 교재는 이름을 적은 칸
const pic = ([src, name]) => src ? `<img class="cv" src="${esc(src)}" alt="${esc(name)}">` : `<span class="cv none">${esc(name)}</span>`;
const row = (t, view) => {
  const body = `${t.pics?.length ? `<span class="tdp">${t.pics.map(pic).join('')}</span>` : ''}<span class="tdx"><span class="chip pg">${esc(t.subj)}</span><b>${esc(t.title)}</b>${t.sub ? `<small>${esc(t.sub)}</small>` : ''}</span>`;
  return `<li class="tdr ${t.cls}${t.done ? ' done' : ''}">${t.id ? `<button type="button" class="tdi" data-id="${esc(t.id)}">${body}</button>` : `<a class="tdi" href="${esc(t.href)}">${body}</a>`}${view ? '' : `<div class="tdc">${t.checks.map(c => `<label><input type="checkbox" data-today="${esc(c.key)}"${c.at ? ` data-at="${c.at}"` : ''}${c.on ? ' checked' : ''} aria-label="${esc(`${t.subj} ${t.title} ${c.label}`)}"><span>${esc(c.label)}</span></label>`).join('')}</div>`}</li>`;
};
const list = (items, view) => items.length ? `<ul>${items.map(t => row(t, view ?? !t.ahead)).join('')}</ul>` : '';
const part = (name, items, view) => items.length ? `<h3>${name} <small>${items.length}</small></h3>${list(items, view)}` : '';
const dayName = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${'일월화수목금토'[new Date(Date.parse(d)).getUTCDay()]}요일`;
const col = (name, note, body, cls = '') => `<section class="tds ${cls}"><h2>${name} <small>${note}</small></h2>${body}</section>`;

export function renderToday(plan, today, alerts = []) {
  const { todo, done, next, soon, late } = plan, none = text => `<p class="tde">${text}</p>`;
  return `<div class="tday"><div class="tdg">
    ${col('오늘', dayName(today), (list(todo, false) || none('오늘 할 것을 다 했어요')) + part('오늘 한 것', done, false) + part('지난 수업 확인', late, false))}
    ${col('내일', dayName(add(today, 1)), list(next) || none('내일 할 것이 없어요'), 'nx')}
    ${col('앞으로 7일', `${classDay(add(today, 7))}까지`, (list(soon, true) || none('수업과 일정이 없어요')) + part('건강', alerts.map(a => ({ ...a, subj: a.tag })), true), 'nx')}
  </div></div>`;
}

// links = [[주소, 이름, 설명]]
export const renderMore = links => `<div class="tday"><h1>더보기</h1><ul class="tdm">${links.map(([href, name, note]) => `<li><a href="${href}"><b>${name}</b><small>${esc(note)}</small></a></li>`).join('')}</ul></div>`;
