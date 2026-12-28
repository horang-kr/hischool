// math.js — 수학 영역의 순수 계산. 화면과 저장소를 모른다. node --test로 검증.
// 자료(math)는 data/math.js, 기록(mp)은 progress.math = { at: 지금 하는 주, obs: 관찰 기록 [] }.
// 관찰 한 건 = { id, skill: 개념 ID, at: 날짜, how: 'try'|'help'|'solo', range: [lo, hi], ctx: 재료·상황, fresh, say, note, by }.

export const LEVELS = ['미확인', '경험', '도움 필요', '독립 수행', '응용'];
export const HOWS = [['try', '해 보기만 함'], ['help', '도움 받아 함'], ['solo', '혼자 함']];
export const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']; // Date#getDay() 순서
export const atKey = (m, w) => `m${m}-w${w}`;

// 초기 관찰(자료의 baseline, base: true)과 앱에서 적은 기록을 잇는다.
export const allObs = (math, mp) => [...(math.baseline ?? []).map(o => ({ ...o, base: true })), ...(mp?.obs ?? [])];

const dateOf = o => o.at.length === 7 ? `${o.at}-01` : o.at; // 달까지만 있으면 1일

// 개념의 상태. Level은 저장하지 않고 기록에서 계산한다(못 했을 때도 지난 기록이 남는다).
// 0 기록 없음, 1 해 보기만, 2 가장 최근이 도움, 3 가장 최근이 혼자(firm = 서로 다른 날 2번), 4 firm이고 혼자 한 재료·상황이 2가지 이상.
// range = 혼자 한 수 범위를 합친 것, last = 마지막 관찰 날짜.
export function skillState(skillId, obs) {
  const mine = obs.filter(o => o.skill === skillId).map((o, i) => [dateOf(o), i, o]).sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
  const acts = mine.filter(([, , o]) => o.how !== 'try'), solos = mine.filter(([, , o]) => o.how === 'solo');
  const ctxs = [...new Set(solos.map(([, , o]) => o.ctx).filter(Boolean))];
  const firm = new Set(solos.map(([d]) => d)).size >= 2;
  const ranges = solos.map(([, , o]) => o.range).filter(Boolean);
  const solo = acts.at(-1)?.[2].how === 'solo';
  return {
    level: !mine.length ? 0 : !acts.length ? 1 : !solo ? 2 : firm && ctxs.length >= 2 ? 4 : 3,
    firm: solo && firm,
    last: mine.at(-1)?.[2].at ?? '', // 적은 그대로(달까지만 있으면 달까지)
    range: ranges.length ? [Math.min(...ranges.map(r => r[0])), Math.max(...ranges.map(r => r[1]))] : null,
    ctxs, n: mine.length,
  };
}

// 시작하는 날: 자료의 해(math.year) 1월의 첫 월요일. 그 전에는 주간 보기와 "이번 주" 카드에 수학이 없다.
export function startMonday(math) {
  if (!math?.year) return '';
  const jan1 = new Date(Date.UTC(math.year, 0, 1));
  return new Date(Date.UTC(math.year, 0, 1 + (8 - jan1.getUTCDay()) % 7)).toISOString().slice(0, 10);
}
export const weeksOf = math => (math.months ?? []).flatMap(month => (month.weeks ?? []).map(week => ({ at: atKey(month.m, week.n), month, week })));
const mondayOf = date => { const t = new Date(`${date}T00:00Z`); return new Date(t.getTime() - (t.getUTCDay() + 6) % 7 * 86400000); };
// 지금 하는 주. 달력을 따라 저절로 넘어간다.
// 그 주 월요일이 든 달의 n번째 월요일 = 그 달 n주(카카오 잉글리시와 같다). 다섯째 월요일의 주는 그 달 마지막 주를 한 번 더, 시작 전은 첫 주, 해가 지나면 마지막 주.
// "이 주부터 하기"를 누르면(mp.at, mp.since = 누른 주의 월요일) 그 주부터 한 주에 한 주씩 간다. since가 없는 값은 "다음 주로"를 누르던 때의 것이라 쓰지 않는다.
// today가 없으면 날짜를 모르는 것이라 mp.at(없으면 첫 주).
export function current(math, mp, today) {
  const all = weeksOf(math), pin = all.findIndex(w => w.at === mp?.at);
  if (!all.length) return null;
  if (!today || !math.year) return all[Math.max(0, pin)];
  const mon = mondayOf(today), start = startMonday(math);
  if (pin >= 0 && mp.since) return all[Math.min(all.length - 1, pin + Math.max(0, Math.round((mon - mondayOf(mp.since > start ? mp.since : start)) / (7 * 86400000))))];
  if (mon.toISOString().slice(0, 10) < start) return all[0];
  if (mon.getUTCFullYear() > math.year) return all.at(-1);
  const m = mon.getUTCMonth() + 1, mine = all.filter(w => w.month.m === m);
  return mine[Math.min(Math.ceil(mon.getUTCDate() / 7), mine.length) - 1] ?? all.findLast(w => w.month.m < m) ?? all[0];
}
// 놀이를 달, 주, 요일(월요일부터) 순서로 한 줄로: [{ p: 놀이, m: 달, w: 주, key: '<주>/<요일>' }]
export const playList = math => math.months.flatMap(m => (m.weeks ?? []).flatMap(w => [...(w.plays ?? [])].sort((a, b) => (DAYS.indexOf(a.day) + 6) % 7 - (DAYS.indexOf(b.day) + 6) % 7).map(p => ({ p, m, w, key: doneKey(`m${m.m}-w${w.n}`, p.day) }))));
// 다음 할 놀이: 날짜와 상관없이 체크하지 않은 첫 놀이. "이 주부터 하기"로 고른 주가 있으면 그 주부터 찾고, 없으면 앞에 남은 것. 다 했으면 undefined. 오늘 화면과 수학 화면이 같이 쓴다.
export function nextPlay(math, mp) {
  const left = playList(math).filter(x => !mp?.done?.[x.key]), at = a => weeksOf(math).findIndex(w => w.at === a), from = mp?.since ? at(mp.at) : 0;
  return left.find(x => at(x.key.split('/')[0]) >= from) ?? left[0];
}
// 전집 권의 표지 주소: series.covers 폴더의 01.jpg. 폴더가 없으면 빈 값
export const volSrc = (series, n) => series?.covers ? `${series.covers}/${String(n).padStart(2, '0')}.jpg` : '';
export const weekAt = (math, at) => weeksOf(math).find(w => w.at === at) ?? null;

// 달의 다음 단계 진행 기준: gate의 개념마다 Level 3 이상인가. 넘어갈지는 부모가 정한다(막지 않는다).
export function gateCheck(math, month, obs) {
  return (month.gate ?? []).map(id => {
    const state = skillState(id, obs);
    return { skill: math.skills.find(s => s.id === id), state, ok: state.level >= 3 };
  });
}

// 그 요일(dow = Date#getDay())에 할 것. plays = 지금 하는 주의 그 요일 놀이, read = 화요일의 수학동화 주제, life = 토·일의 생활 수학.
// cur = 볼 주(current()).
export function todayPlays(math, mp, dow, cur = current(math, mp)) {
  const day = DAYS[dow];
  return {
    day, routine: math.routine?.[day] ?? '',
    plays: (cur?.week.plays ?? []).filter(p => p.day === day),
    read: day === 'tue' ? cur?.month.read ?? [] : [],
    life: day === 'sat' || day === 'sun' ? cur?.month.life ?? [] : [],
  };
}

// 기록을 바꾼 새 progress. math 말고 다른 키(영어 진도, 책)는 그대로 둔다.
const withMath = (progress, change) => ({ ...progress, math: { ...progress.math, ...change(progress.math ?? {}) } });
export function saveObs(progress, ob) {
  return withMath(progress, mp => {
    const obs = mp.obs ?? [], i = obs.findIndex(o => o.id === ob.id);
    return { obs: i === -1 ? [...obs, ob] : obs.map(o => o.id === ob.id ? ob : o) };
  });
}
export const removeObs = (progress, id) => withMath(progress, mp => ({ obs: (mp.obs ?? []).filter(o => o.id !== id) }));
// "이 주부터 하기": 그 주를 이번 주로 삼는다. since = 누른 날이 든 주의 월요일.
export const setAt = (progress, at, today) => withMath(progress, () => ({ at, ...(today && { since: mondayOf(today).toISOString().slice(0, 10) }) }));

// 자료의 어긋난 곳을 글로 돌려준다. 자료 파일을 고친 뒤에 돌려 본다. 없으면 [].
export function checkMath(math) {
  const out = [], ids = new Set((math.skills ?? []).map(s => s.id)), areas = new Set((math.areas ?? []).map(a => a.key)), kit = new Set((math.kit ?? []).map(k => k.key));
  const need = (ok, msg) => { if (!ok) out.push(msg); };
  for (const s of math.skills ?? []) {
    need(areas.has(s.area), `개념 ${s.id}: 없는 영역 ${s.area}`);
    for (const p of s.pre ?? []) need(ids.has(p), `개념 ${s.id}: 없는 선행 개념 ${p}`);
  }
  for (const o of math.baseline ?? []) need(ids.has(o.skill), `초기 관찰: 없는 개념 ${o.skill}`);
  for (const m of math.months ?? []) {
    for (const g of m.gate ?? []) need(ids.has(g), `${m.m}월 진행 기준: 없는 개념 ${g}`);
    for (const k of m.kit ?? []) need(kit.has(k), `${m.m}월 준비물: 없는 교구 ${k}`);
    for (const v of m.vols ?? []) need((math.series?.vols ?? []).some(x => x[0] === v), `${m.m}월 수학동화: 없는 권 ${v}`);
    for (const w of m.weeks ?? []) for (const p of w.plays ?? []) {
      need(DAYS.includes(p.day), `${m.m}월 ${w.n}주 ${p.title}: 없는 요일 ${p.day}`);
      need(ids.has(p.skill), `${m.m}월 ${w.n}주 ${p.title}: 없는 개념 ${p.skill}`);
      for (const v of p.vols ?? []) need((math.series?.vols ?? []).some(x => x[0] === v), `${m.m}월 ${w.n}주 ${p.title}: 없는 권 ${v}`);
    }
  }
  return out;
}

// ---- 다시 볼 개념, 교구 상태, 본 영상 (P1) ----
// 교구 상태. progress.math.kit = { 교구 키: 상태 }. 없으면 미확인.
export const KIT = [['', '미확인'], ['have', '보유'], ['buy', '구매 후보'], ['rent', '대여'], ['no', '필요 없음']];
const addDays = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
// 마지막 관찰 뒤 며칠 만에 다시 보나. 도움 필요 3일, 독립 수행 한 번 관찰 7일, 확정 30일. 미확인·경험·응용은 없음.
const gap = s => s.level === 2 ? 3 : s.level === 3 ? (s.firm ? 30 : 7) : 0;

// 다시 볼 날이 지난 개념을 늦은 순서로. [{ skill, state, due }]. 화면은 앞의 2개만 보인다.
// 뺀다: 심화, 아직 다루지 않은 개념(초기 관찰·기록·지금 주까지의 놀이에 없는 것), 이번 주 놀이의 개념(어차피 본다), 미룬 개념(progress.math.later[개념] = 그 날까지).
export function dueSkills(math, mp, today) {
  const cur = current(math, mp, today);
  if (!cur) return [];
  const obs = allObs(math, mp), all = weeksOf(math), upto = all.slice(0, all.findIndex(w => w.at === cur.at) + 1);
  const met = new Set([...obs.map(o => o.skill), ...upto.flatMap(w => (w.week.plays ?? []).map(p => p.skill))]);
  const now = new Set((cur.week.plays ?? []).map(p => p.skill));
  return math.skills.filter(s => !s.stretch && met.has(s.id) && !now.has(s.id) && !((mp?.later?.[s.id] ?? '') > today))
    .map(skill => { const state = skillState(skill.id, obs), n = gap(state); return n ? { skill, state, due: addDays(dateOf({ at: state.last }), n) } : null; })
    .filter(d => d && d.due <= today).sort((a, b) => a.due.localeCompare(b.due));
}
export const snooze = (progress, id, today) => withMath(progress, mp => ({ later: { ...mp.later, [id]: addDays(today, 7) } }));
export const setKit = (progress, key, status) => withMath(progress, mp => ({ kit: { ...mp.kit, [key]: status } }));
// 읽은 권. progress.math.read = { 권 번호: 읽은 날 }. 다시 누르면 지운다. 읽은 기록은 개념의 Level을 바꾸지 않는다.
export const toggleRead = (progress, n, today) => withMath(progress, mp => { const { [n]: was, ...rest } = mp.read ?? {}; return { read: was ? rest : { ...rest, [n]: today } }; });
// 그날 한 것 체크. key = '<주>/<요일>'(m1-w1/mon), 값은 체크한 날짜. 관찰 기록과 따로다(했다는 것과 개념을 익혔다는 것은 따로 본다).
export const doneKey = (at, day) => `${at}/${day}`;
export const toggleDone = (progress, key, today) => withMath(progress, mp => { const { [key]: was, ...rest } = mp.done ?? {}; return { done: was ? rest : { ...rest, [key]: today } }; });
// 본 영상. progress.math.seen = { 영상 이름: 본 날 }. 날짜를 적기 전의 기록은 true다.
export const toggleSeen = (progress, title, today = true) => withMath(progress, mp => ({ seen: { ...mp.seen, [title]: mp.seen?.[title] ? false : today } }));

// ---- 돌아보기 (P2) ----
// 기간(from~to, 'YYYY-MM-DD', 양 끝 포함)에 바뀐 것. 합친 점수는 만들지 않는다.
// n = 그 기간의 관찰 수, up·down = Level이 오르거나 내린 개념 [{ skill, before, after }], fresh = 처음 본 개념, help = 기간 끝에 도움 필요인 개념, notes = 메모가 있는 기록.
export function review(math, obs, from, to) {
  const d = o => dateOf(o), inside = obs.filter(o => d(o) >= from && d(o) <= to), before = obs.filter(o => d(o) < from), upto = obs.filter(o => d(o) <= to);
  const touched = new Set(inside.map(o => o.skill));
  const rows = math.skills.filter(s => touched.has(s.id)).map(skill => ({ skill, before: skillState(skill.id, before), after: skillState(skill.id, upto) }));
  return {
    n: inside.length,
    up: rows.filter(r => r.before.n && r.after.level > r.before.level),
    down: rows.filter(r => r.after.level < r.before.level),
    fresh: rows.filter(r => !r.before.n),
    help: rows.filter(r => r.after.level === 2),
    notes: inside.filter(o => o.note).sort((a, b) => d(a).localeCompare(d(b))),
  };
}
