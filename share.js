// share.js — 두 기기의 기록을 합친다. DOM과 네트워크 없음(드라이브와 맞추는 일은 drive.js의 initShare).
// 기록 { items, notes, settings, progress }를 칸으로 펴고, 칸마다 나중에 고친 값을 고른다.
// log = { '<경로 JSON>': [시각, 기기, 값, 앞 시각] }. 값이 null이면 지운 칸. 앞 시각 = 고친 사람이 보고 있던 값의 시각.
// 목록의 기록은 '#<id>' 칸(있음, 값은 순서)과 속성 칸으로 나눈다. '#' 칸을 지울 때의 앞 시각 = 지운 기기가 공유 파일에서 본 그 기록의 가장 늦은 시각.

const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
const recId = x => isObject(x) ? x.id ?? x.key : undefined;
const isRecords = x => Array.isArray(x) && x.length > 0 && x.every(r => typeof recId(r) === 'string');
const isWhole = (path, x) => !isObject(x) || ['words', 'know', 'buy'].includes(path.at(-2)); // 단어 이해도, 글자 이해도, 구매 정보는 한 칸으로 둔다
const SPAN = '~span'; // 시작과 끝은 한 칸. 따로 합치면 끝이 시작보다 앞설 수 있다
const isMark = path => path.at(-1).startsWith('#');

// 기록 → Map(경로 JSON → 값). 빈 목록과 빈 묶음은 칸이 없다.
export function flatten(data) {
  const out = new Map(), put = (path, v) => { if (v != null) out.set(JSON.stringify(path), v); };
  const walk = (path, x) => {
    if (isRecords(x)) return x.forEach((r, i) => {
      const at = [...path, `#${recId(r)}`], { start, end, ...rest } = r;
      put(at, i);
      if (start != null || end != null) put([...at, SPAN], [start ?? null, end ?? null]);
      for (const [k, v] of Object.entries(rest)) if (!Array.isArray(v) || v.length) put([...at, k], v);
    });
    if (isWhole(path, x)) return Array.isArray(x) && !x.length ? undefined : put(path, x);
    for (const [k, v] of Object.entries(x)) walk([...path, k], v);
  };
  walk([], { items: data.items, notes: data.notes, settings: data.settings, progress: data.progress });
  return out;
}

// 칸이 든 기록의 '#' 경로. 목록에 든 칸이 아니면 null
const markOf = path => { const i = path.findIndex(p => p.startsWith('#')); return i < 0 ? null : JSON.stringify(path.slice(0, i + 1)); };

// 지금 보이는 칸만. 지운 기록이라도 지운 사람이 못 본 수정이 있으면 남는다.
function visible(log) {
  const out = new Map(), alive = new Map();
  const cells = Object.entries(log).map(([key, e]) => { const path = JSON.parse(key); return { key, path, e, mark: markOf(path) }; }).filter(c => c.path[0] !== 'lost');
  for (const { key, path, e } of cells) if (isMark(path)) alive.set(key, e[2] != null);
  for (const { path, e, mark } of cells) {
    if (!mark || isMark(path) || e[2] == null || alive.get(mark) !== false) continue;
    const [at, dev, , saw] = log[mark];
    if (e[0] > saw && !(e[1] === dev && e[0] < at)) alive.set(mark, true); // 지운 기기가 스스로 고친 것은 본 것이다
  }
  for (const { key, path, e, mark } of cells) {
    if (isMark(path)) { if (alive.get(key)) out.set(key, e[2] ?? 0); }
    else if (e[2] != null && (!mark || alive.get(mark))) out.set(key, e[2]);
  }
  return out;
}

// log → 기록. 목록은 만든 순서로 놓는다(어느 기기에서나 같은 순서).
export function build(log) {
  const data = { items: [], notes: [], settings: {}, progress: {} }, seen = visible(log), lists = new Map();
  const order = ([a], [b]) => { const x = log[a], y = log[b]; return x[0] - y[0] || (x[2] ?? 0) - (y[2] ?? 0) || (a < b ? -1 : 1); };
  const dig = path => path.reduce((o, k) => Object.hasOwn(o, k) ? o[k] : o[k] = {}, data);
  const marks = [...seen].filter(([key]) => isMark(JSON.parse(key))).sort(order);
  for (const [key] of marks) {
    const path = JSON.parse(key), box = dig(path.slice(0, -2)), name = path.at(-2), rec = {};
    if (!Array.isArray(box[name])) box[name] = [];
    box[name].push(rec);
    lists.set(key, rec);
  }
  for (const [key, v] of seen) {
    const path = JSON.parse(key), rec = lists.get(markOf(path));
    if (isMark(path)) continue;
    const box = rec ?? dig(path.slice(0, -1)), name = path.at(-1);
    if (name === SPAN) { if (v[0] != null) box.start = v[0]; if (v[1] != null) box.end = v[1]; }
    else box[name] = structuredClone(v);
  }
  return data;
}

const same = (path, a, b) => a !== undefined && b !== undefined && (isMark(path) || JSON.stringify(a) === JSON.stringify(b));
export const sameData = (a, b) => {
  const x = flatten(a), y = flatten(b);
  return x.size === y.size && [...x].every(([k, v]) => same(JSON.parse(k), v, y.get(k)));
};

// 전에 있던 묶음이 통째로 사라졌으면 지운 것이 아니라 브라우저 기록이 날아간 것으로 본다.
// ponytail: 3개 미만이면 정말 지운 것으로 친다. 3개 이상을 모두 지우면 되살아난다. 그럴 일이 생기면 "모두 지우기"를 따로 둔다.
function wiped(was, now) {
  const out = new Set(), count = (m, top) => [...m.keys()].filter(k => { const p = JSON.parse(k); return p[0] === top && (top === 'progress' || isMark(p)); }).length;
  for (const top of ['items', 'notes', 'progress']) if (count(was, top) >= 3 && !count(now, top)) out.add(top);
  const birth = JSON.stringify(['settings', 'child', 'birth']);
  if (was.get(birth) && !now.get(birth)) out.add('settings');
  return out;
}

export const lastAt = log => Object.values(log).reduce((m, e) => Math.max(m, e[0]), 0);

// 지난번 뒤로 이 기기에서 바뀐 칸에 시각을 적은 새 log.
// join = 이미 있는 공유 파일에 처음 붙는다. 이 기기의 값을 가장 오래된 것(1)으로 쳐서 상대의 값을 덮지 않는다.
// synced = 마지막으로 공유 파일과 맞춘 시각. 그 뒤에 이 기기에서 여러 번 고쳐도 '앞 시각'은 맞춘 때의 것으로 둔다(상대의 값을 본 것으로 치지 않게).
export function record(log, data, dev, now, { join = false, synced = Infinity } = {}) {
  const was = visible(log), cur = flatten(data), lost = wiped(was, cur), out = { ...log };
  const at = join ? 1 : Math.max(now, lastAt(log) + 1), before = key => { const e = log[key]; return !e ? 0 : e[0] > synced ? e[3] : e[0]; };
  const last = new Map(); // 기록마다 공유 파일에서 본 가장 늦은 시각
  for (const [key, e] of Object.entries(log)) { const m = markOf(JSON.parse(key)); if (m && e[0] <= synced) last.set(m, Math.max(last.get(m) ?? 0, e[0])); }
  for (const [key, v] of cur) if (!lost.has(JSON.parse(key)[0]) && !same(JSON.parse(key), v, was.get(key))) out[key] = [at, dev, v, before(key)];
  for (const key of was.keys()) {
    const path = JSON.parse(key), mark = markOf(path);
    if (cur.has(key) || lost.has(path[0])) continue;
    if (isMark(path)) out[key] = [at, dev, null, last.get(key) ?? 0];
    else if (!mark || cur.has(mark)) out[key] = [at, dev, null, before(key)]; // 기록째 지웠으면 속성은 그대로 두고 '#' 칸만 지운다
  }
  return out;
}

// 두 log를 합친다. 순서를 바꿔도 결과가 같다.
// 서로 모르고 같은 칸을 고쳤으면 진 값을 ['lost', …] 칸에 남긴다. 값 = { path, value, at, name }
export function merge(a, b) {
  const out = { ...a };
  for (const [key, y] of Object.entries(b)) {
    const x = a[key];
    if (!x) { out[key] = y; continue; }
    if (x[0] === y[0] && x[1] === y[1]) continue;
    const xWins = x[0] - y[0] || (x[1] < y[1] ? -1 : 1), [win, lose] = xWins > 0 ? [x, y] : [y, x], path = JSON.parse(key);
    out[key] = win;
    if (path[0] === 'lost' || isMark(path) || path.at(-1) === 'updatedAt' || path[0] === 'settings' && lose[0] === 1) continue; // 1 = 처음 붙은 기기의 값. 그 설정은 기본값이다
    const apart = win[3] < lose[0] || win[0] === lose[0]; // 이긴 쪽이 진 값을 보지 못하고 고쳤다
    if (apart && lose[2] != null && lose[2] !== '' && typeof lose[2] !== 'boolean' && JSON.stringify(lose[2]) !== JSON.stringify(win[2])) {
      const k = JSON.stringify(['lost', `${lose[0]}-${lose[1]}-${key}`]);
      if (!a[k] && !b[k]) out[k] = [lose[0], lose[1], { path, value: lose[2], at: lose[0] }, 0]; // 이미 확인하고 지운 것은 되살리지 않는다
    }
  }
  return out;
}

// 두 log의 내용이 같은가(다시 올릴 것이 있는가)
export const sameLog = (a, b) => {
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every(x => b[x] && a[x][0] === b[x][0] && a[x][1] === b[x][1]);
};

// 겹쳐서 밀린 값. 최근 것이 위. { title: 기록 이름, value: 글자, at }
export function lostList(log) {
  return Object.entries(log).filter(([k, e]) => JSON.parse(k)[0] === 'lost' && e[2] != null).map(([key, [, , { path, value, at }]]) => {
    const mark = markOf(path), field = k => log[JSON.stringify([...JSON.parse(mark), k])]?.[2];
    return { key, title: (mark && (field('title') ?? field('name'))) || path.slice(1).filter(p => !p.startsWith('#')).join(' › '), value: Array.isArray(value) ? value.filter(Boolean).join(' ~ ') : isObject(value) ? Object.values(value).filter(v => v !== '').join(' · ') : String(value), at: at > 1 ? at : null };
  }).sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
}

// 겹쳐서 밀린 값을 모두 확인했다. 두 기기에서 함께 사라진다.
export function clearLost(log, dev, now) {
  const at = Math.max(now, lastAt(log) + 1);
  return Object.fromEntries(Object.entries(log).map(([k, e]) => [k, JSON.parse(k)[0] === 'lost' && e[2] != null ? [at, dev, null, e[0]] : e]));
}

// 공유 파일의 글자 → log. 빈 파일은 {}. 모양이 틀리면 던진다(그 파일을 덮지 않게).
export function parseShare(text) {
  if (!text.trim()) return {};
  let d;
  try { d = JSON.parse(text); } catch { throw new Error('공유 파일이 깨졌다'); }
  if (d?.v > 1) throw new Error('다른 기기의 앱이 더 새것이다. 새로고침한다');
  const isKey = k => { try { const p = JSON.parse(k); return Array.isArray(p) && p.length > 0 && p.every(x => typeof x === 'string' && x !== '__proto__'); } catch { return false; } };
  if (d?.v !== 1 || !isObject(d.log) || !Object.entries(d.log).every(([k, e]) => isKey(k) && Array.isArray(e) && Number.isFinite(e[0]) && typeof e[1] === 'string')) throw new Error('공유 파일의 모양이 다르다');
  return d.log;
}
export const shareText = log => JSON.stringify({ v: 1, log });
