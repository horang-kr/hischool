// today.js — 오늘 화면(#today)과 더보기(#more). 지금은 ?demo에서만 열린다.
// 날짜표가 아니라 실제 진도를 따른다: 과목마다 아직 안 한 첫 것 하나. 오늘 한 과목의 다음 것은 "더 한다면"으로 내려간다.
import { toggleDone, kakaoKey, kakaoStat, eggKey, beeKey, sightKey, sightBooks, termWeeks, classDay, CLASSES, BOOK_SERIES } from './edu.js';
import { DAYS, doneKey, toggleDone as toggleMath, toggleRead } from './math.js';
import { topics, volOf, label, isDone, topicDone, nextTopic, toggleKo } from './hangul.js';
import { isDayItem } from './roadmap.js';
import { esc } from './edu-view.js';

const add = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);

// 할 것 하나 = { cls: 색, subj: 과목, title, sub, href 또는 id(하루 항목), checks: [{ key: '<종류>|<진도 키>', label, on }], done: 오늘 끝냈다 }
// 돌려주는 것: { todo: 할 것, done: 오늘 한 것, more: 오늘 한 과목의 다음 것, soon: 앞으로 7일의 수업과 항목 }
export function todayPlan({ programs = {}, math, hangul, progress, items = [] }, today) {
  const todo = [], done = [], more = [], soon = [];
  // 오늘 한 것은 done에, 다음 것은 오늘 한 것이 있으면 more에, 없으면 todo에
  const put = (past, next) => { done.push(...past.map(t => ({ ...t, done: true }))); if (next) (past.length ? more : todo).push(next); };
  const madeToday = o => Object.keys(o ?? {}).filter(k => o[k] === today);

  const k = programs.kakao;
  if (k) {
    const on = progress.kakao ?? {}, task = (u, n) => ({ cls: 'p-kakao', subj: k.name, title: `Unit ${u.n} · Day ${n}`, sub: u.days[n - 1].map(([m, text]) => [k.mats?.[m], text].filter(Boolean).join(' ')).join(' · '), href: '#kakao', checks: [{ key: `kakao|${kakaoKey(u.n, n)}`, label: '했음', on: !!on[kakaoKey(u.n, n)] }] });
    const units = k.units.filter(u => u.days), unit = units.find(u => kakaoStat(u, on).next);
    put(units.flatMap(u => u.days.map((_, i) => [u, i + 1])).filter(([u, n]) => on[kakaoKey(u.n, n)] === today).map(x => task(...x)), unit && task(unit, kakaoStat(unit, on).next));
  }
  for (const key of BOOK_SERIES.filter(s => programs[s])) { // 한 주에 한 권: 이번 주까지 읽을 책 가운데 안 읽은 첫 권
    const p = programs[key], on = progress[key] ?? {}, all = p.levels.flatMap(l => sightBooks(l).map(b => ({ ...b, l, id: sightKey(l.key, b.n) })));
    const task = b => ({ cls: `p-${key}`, subj: p.name, title: [b.word, b.title].filter(Boolean).join(' · '), sub: `${b.l.label} ${b.no}권`, href: `#${key}`, checks: [{ key: `${key}|${b.id}`, label: '읽음', on: !!on[b.id] }] });
    const next = all.find(b => b.date <= today && !on[b.id]);
    put(all.filter(b => on[b.id] === today).map(task), next && task(next));
  }
  if (math) {
    const mp = progress.math ?? {}, all = math.months.flatMap(m => (m.weeks ?? []).flatMap(w => [...(w.plays ?? [])].sort((a, b) => (DAYS.indexOf(a.day) + 6) % 7 - (DAYS.indexOf(b.day) + 6) % 7).map(p => ({ p, m, w, at: `m${m.m}-w${w.n}` }))));
    const task = ({ p, m, w, at }) => ({
      cls: 's-math', subj: '수학', title: p.title, sub: `${m.m}월 ${w.n}주 · ${math.skills.find(s => s.id === p.skill)?.name ?? ''}`, href: `#math/day/${at}/${p.day}`,
      checks: [{ key: `math|${doneKey(at, p.day)}`, label: '놀이', on: !!mp.done?.[doneKey(at, p.day)] },
        ...(p.vols ?? []).map(n => ({ key: `mread|${n}`, label: `책 ${math.series?.vols.find(v => v[0] === n)?.[1] ?? n}`, on: !!mp.read?.[n] }))],
    });
    const past = madeToday(mp.done), next = all.find(x => !mp.done?.[doneKey(x.at, x.p.day)]);
    put(all.filter(x => past.includes(doneKey(x.at, x.p.day))).map(task), next && task(next));
  }
  if (hangul) { // 보유한 교재를 모두 체크해야 그 글자가 끝난다
    const task = t => ({ cls: 's-ko', subj: '한글', title: label(t), sub: t.sound ? `"${t.sound}"` : '', href: '#ko', checks: hangul.books.filter(b => b.own && volOf(t, b.key) !== undefined).map(b => ({ key: `ko|${b.key}/${t.id}`, label: b.short ?? b.name, on: isDone(progress, b.key, t.id) })) });
    const past = topics(hangul).filter(t => topicDone(hangul, progress, t) && madeToday(progress.ko?.done).some(x => x.endsWith(`/${t.id}`))), next = nextTopic(hangul, progress);
    put(past.map(task), next && task(next));
  }
  // 날짜가 있는 수업: 지난 7일 안에 체크하지 않은 것과 오늘 것은 할 것, 뒤 7일은 앞으로
  const lessons = [...CLASSES.filter(c => programs[c]).flatMap(c => programs[c].weeks.map(w => ({ c, w, id: beeKey(w.n), title: `${w.n}회 수업` }))),
    ...(programs.egg?.terms ?? []).flatMap(t => termWeeks(t).map(w => ({ c: 'egg', w, id: eggKey(t.key, w.n), title: `${w.n}주 · ${w.story}` })))].filter(x => x.w.date).sort((a, b) => a.w.date.localeCompare(b.w.date));
  for (const { c, w, id, title } of lessons) {
    const at = progress[c]?.[id], t = { cls: `p-${c}`, subj: programs[c].name, title, sub: `${w.date === today ? '오늘' : classDay(w.date)}${w.date < today ? ' · 체크 안 함' : ''}`, href: `#${c}`, checks: [{ key: `${c}|${id}`, label: '다녀옴', on: !!at }] };
    if (at === today) done.push({ ...t, sub: classDay(w.date), done: true });
    else if (!at && w.date <= today && w.date > add(today, -7)) todo.push(t);
    else if (w.date > today && w.date <= add(today, 7)) soon.push({ ...t, date: w.date });
  }
  for (const i of items.filter(isDayItem)) {
    const t = { cls: i.category, subj: '일정', title: i.title, sub: [i.start === today ? '오늘' : classDay(i.start), i.location].filter(Boolean).join(' · '), id: i.id, checks: [{ key: `item|${i.id}`, label: '했음', on: !!i.done }] };
    if (i.start === today) (i.done ? done : todo).push({ ...t, done: !!i.done });
    else if (!i.done && i.start > today && i.start <= add(today, 7)) soon.push({ ...t, date: i.start });
  }
  soon.sort((a, b) => a.date.localeCompare(b.date));
  return { todo, done, more, soon };
}

// 체크 하나를 뒤집은 새 진도. 하루 항목(item)은 진도가 아니라 app.js가 저장한다
export function toggleToday(progress, key, today) {
  const i = key.indexOf('|'), kind = key.slice(0, i), id = key.slice(i + 1);
  if (kind === 'math') return toggleMath(progress, id, today);
  if (kind === 'mread') return toggleRead(progress, Number(id), today);
  if (kind === 'ko') return toggleKo(progress, ...id.split('/'), today);
  return toggleDone(progress, kind, id, today);
}

const row = (t, view) => {
  const body = `<span class="chip pg">${esc(t.subj)}</span><b>${esc(t.title)}</b>${t.sub ? `<small>${esc(t.sub)}</small>` : ''}`;
  return `<li class="tdr ${t.cls}${t.done ? ' done' : ''}">${t.id ? `<button type="button" class="tdi" data-id="${esc(t.id)}">${body}</button>` : `<a class="tdi" href="${esc(t.href)}">${body}</a>`}${view ? '' : `<div class="tdc">${t.checks.map(c => `<label><input type="checkbox" data-today="${esc(c.key)}"${c.on ? ' checked' : ''} aria-label="${esc(`${t.subj} ${t.title} ${c.label}`)}"><span>${esc(c.label)}</span></label>`).join('')}</div>`}</li>`;
};
const part = (name, list, cls = '', view = false) => list.length ? `<section class="tds ${cls}"><h2>${name} <small>${list.length}</small></h2><ul>${list.map(t => row(t, view)).join('')}</ul></section>` : '';

export function renderToday(plan, today, alerts = []) {
  const { todo, done, more, soon } = plan;
  return `<div class="tday"><h1>${+today.slice(5, 7)}월 ${+today.slice(8)}일 ${'일월화수목금토'[new Date(Date.parse(today)).getUTCDay()]}요일</h1>
    <div class="tdg"><div>${part('오늘 할 것', todo) || '<p class="tde">오늘 할 것을 다 했어요</p>'}${part('오늘 한 것', done)}${part('더 한다면', more, 'sub')}</div>
    <div>${part('앞으로 7일', soon, 'sub', true)}${part('건강', alerts.map(a => ({ ...a, subj: a.tag })), 'sub', true)}</div></div></div>`;
}

// links = [[주소, 이름, 설명]]
export const renderMore = links => `<div class="tday"><h1>더보기</h1><ul class="tdm">${links.map(([href, name, note]) => `<li><a href="${href}"><b>${name}</b><small>${esc(note)}</small></a></li>`).join('')}</ul></div>`;
