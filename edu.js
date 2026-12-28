// edu.js — 교육자료의 순수 계산. 화면과 저장소를 모른다.

// 보유 도서 묶음. cls는 색을 잡는 CSS 클래스(style.css).
export const BOOK_GROUPS = [
  { key: 'en', label: '영어', cls: 's-en' },
  { key: 'set', label: '전집', cls: 'edu' },
  { key: 'wb', label: '워크북', cls: '' },
];

// 보드게임도 책과 같은 자료, 진도(added, wish, buy, books)를 쓰고 group만 'game'이다. 보유 도서 수와 묶음에는 들어가지 않는다.
export const isGame = b => b.group === 'game';

// 책을 묶음별로 나눈다. 책이 없는 묶음은 빼고, 모르는 묶음의 책은 '기타'로 모은다(자료가 조용히 사라지지 않게).
export function shelves(books) {
  const known = BOOK_GROUPS.map(g => g.key);
  const out = BOOK_GROUPS.map(g => ({ ...g, books: books.filter(b => b.group === g.key) }));
  out.push({ key: 'etc', label: '기타', cls: '', books: books.filter(b => !known.includes(b.group)) });
  return out.filter(s => s.books.length);
}

// 워크북은 처분 대신 권(tags)마다 다 푼 날을 적는다. solved = { '<책 키>/<권>': 날짜 }. 모든 권을 다 풀었으면 마지막 날, 아니면 ''.
export const solvedKey = (b, t) => `${b.key}/${t}`;
export function wbDone(b, solved = {}) {
  const ds = (b.tags ?? []).map(t => solved[solvedKey(b, t)]);
  return b.group === 'wb' && ds.length && ds.every(Boolean) ? ds.sort().at(-1) : '';
}

// 사고 싶은 책을 산 책으로 옮긴다. 진도의 added에 책을 더하고(data/ 책과 같이 보인다), 이번 달을 구매시기로 적는다. 메모는 책에 남긴다.
export function ownWish(progress, id, group, today) {
  const w = (progress.wish ?? []).find(x => x.id === id);
  if (!w) return progress;
  const key = `my-${id}`, book = { key, group, name: w.name, ...(w.brand && { brand: w.brand }), ...(w.memo && { memo: w.memo }) };
  return { ...progress, wish: progress.wish.filter(x => x !== w), added: [...(progress.added ?? []), book], buy: { ...progress.buy, [key]: { at: today.slice(0, 7), from: '', price: '' } } };
}

// 산 보드게임을 바로 넣는다. 사고 싶은 목록을 거친 것과 같은 모양으로 남는다.
export const addGame = (progress, w, today) => ownWish({ ...progress, wish: [...(progress.wish ?? []), w] }, w.id, 'game', today);

// 앱에서 넣은 것(added)을 구매, 처분 기록과 함께 지운다. 잘못 적었을 때 쓴다.
export function dropAdded(progress, key) {
  const { [key]: _b, ...buy } = progress.buy ?? {}, { [key]: _g, ...books } = progress.books ?? {};
  return { ...progress, added: (progress.added ?? []).filter(b => b.key !== key), buy, books };
}

// 계획표에 있는 책 수. program = 그 책으로 하는 프로그램의 키.
export const plannedCount = books => books.filter(b => b.program).length;

// ---- 진도 ----
// progress = { <프로그램 키>: { <진도 키>: 체크한 날짜(YYYY-MM-DD) } }. 단어장(words)만 값이 { lv, at }이다(wordLevel). 진도 키: 카카오 u<Unit>-d<Day>, 에그 <단계>-w<주>, 회차 수업 w<주>, 사이트워드·래프어랏 <단계>-b<권>. books는 처분한 책 { <책 키>: 처분한 날짜 }, wish는 사고 싶은 책 [{ id, name, brand, memo, at }](보드게임은 group: 'game'), solved는 워크북의 다 푼 권 { <책 키>/<권>: 날짜 }, added는 사고 싶은 책에서 옮긴 책 [{ key, group, name, brand, memo }], buy는 구입 기록 { <책 키>: { at: 구매시기(YYYY-MM), from: 구입처, price: 원 } }.
export const kakaoKey = (unit, day) => `u${unit}-d${day}`;
export const eggKey = (term, week) => `${term}-w${week}`;
export const beeKey = week => `w${week}`;
export const sightKey = (level, n) => `${level}-b${n}`; // 사이트워드: <단계>-b<권>

// 체크를 뒤집은 새 progress. 없으면 오늘 날짜로 넣고, 있으면 지운다.
export function toggleDone(progress, prog, key, today) {
  const { [key]: was, ...rest } = progress[prog] ?? {};
  return { ...progress, [prog]: was ? rest : { ...rest, [key]: today } };
}

// 카카오 Day의 계획 날짜: 그달 첫 월요일부터 한 주에 4번(월~목). Day 1~4는 첫 주, 5~8은 둘째 주. 체크는 날짜와 상관없이 순서대로 한다.
export function kakaoDate(month, d) {
  const first = new Date(`${month}-01T00:00:00Z`), mon = (8 - first.getUTCDay()) % 7; // 첫 월요일까지 며칠
  return new Date(first.getTime() + (mon + Math.floor((d - 1) / 4) * 7 + (d - 1) % 4) * 86400000).toISOString().slice(0, 10);
}

// 카카오 Unit 하나: Day 수, 한 수, 다음 할 Day(체크 안 한 첫 Day, 다 했으면 0).
export function kakaoStat(unit, done) {
  const flags = (unit.days ?? []).map((_, i) => !!done[kakaoKey(unit.n, i + 1)]);
  return { total: flags.length, count: flags.filter(Boolean).length, next: flags.indexOf(false) + 1 };
}

const shift = (ymd, days) => new Date(Date.parse(ymd) + days * 86400000).toISOString().slice(0, 10);
export const classDay = d => `${+d.slice(5, 7)}.${+d.slice(8, 10)} (${'일월화수목금토'[new Date(Date.parse(d)).getUTCDay()]})`; // 2027-01-01 → 1.1 (금)

// 계획 탭 맨 위 '이번 주' 공지 카드(체크 없음). 카카오 = 다음 할 Day, 에그·회차 수업 = 이번 주(월~일)에 수업일이 있는 주.
// 카드 = { prog, tag: 프로그램 이름, title, sub, next }. next = 다음 할 일(폰에서 테두리 강조). 하루 항목 카드는 app.js가 붙인다.
export function weekCards(programs, progress, today) {
  const out = [], mon = shift(today, -((new Date(Date.parse(today)).getUTCDay() + 6) % 7)), sun = shift(mon, 6);
  const inWeek = w => w.date && w.date >= mon && w.date <= sun;
  const k = programs.kakao, kd = progress.kakao ?? {};
  const unit = k?.units.find(u => u.days && kakaoStat(u, kd).next);
  if (unit) {
    const n = kakaoStat(unit, kd).next, tasks = unit.days[n - 1], cd = tasks.find(t => t[2] === 'cd');
    out.push({ prog: 'kakao', tag: k.name, title: `Day ${n}${tasks.length ? ` · ${tasks.at(-1)[1]}` : ''}`, sub: `다음 할 일${cd ? ` · CD${cd[3] ? ` ${cd[3]}` : ''}` : ''}`, next: true });
  }
  const egg = programs.egg, term = egg?.terms.find(t => t.groups), ew = term && termWeeks(term).find(inWeek);
  if (ew) out.push({ prog: 'egg', tag: egg.name, title: `${ew.n}주 · ${ew.story}`, sub: `금요일 · ${classDay(ew.date)}` });
  for (const k of CLASSES) { // 회차 수업: 이번 주 수업
    const c = programs[k], cw = c?.weeks.find(inWeek);
    if (cw) out.push({ prog: k, tag: c.name, title: `${cw.n}회 수업`, sub: `${c.day ?? '토요일'} · ${classDay(cw.date)}` });
  }
  for (const k of BOOK_SERIES) { // 한 주에 한 권인 책 묶음: 이번 주 책. 읽었으면 뺀다
    const sl = programs[k]?.levels.find(l => sightBooks(l).some(inWeek)), sb = sl && sightBooks(sl).find(inWeek);
    if (sb && !progress[k]?.[sightKey(sl.key, sb.n)]) out.push({ prog: k, tag: programs[k].name, title: [sb.word, sb.title].filter(Boolean).join(' · '), sub: `${sl.label} ${sb.no}권 · 이번 주 책` });
  }
  return out;
}

// 에그: 강조할 주. 오늘이 수업일이 든 주(일~토) 안이면 그 주, 아니면 다가오는 첫 수업 주. weeks는 날짜 순서.
export function eggFocus(weeks, today) {
  const cur = weeks.find(w => {
    const dow = new Date(Date.parse(w.date)).getUTCDay();
    return shift(w.date, -dow) <= today && today <= shift(w.date, 6 - dow);
  });
  if (cur) return { n: cur.n, label: '이번 주' };
  const up = weeks.find(w => w.date > today);
  return up ? { n: up.n, label: '다음 수업' } : { n: 0, label: '' };
}

// 에그 단계의 주 목록. 단계는 달 묶음(groups)마다 weeks를 가진다. 시간표가 없는 단계는 빈 배열.
export const termWeeks = term => (term.groups ?? []).flatMap(g => g.weeks);

// 에그 단계 하나: 수업 주 수와 다녀온 주 수.
export function eggStat(term, done) {
  const weeks = termWeeks(term);
  return { total: weeks.length, count: weeks.filter(w => done[eggKey(term.key, w.n)]).length };
}

// 회차 수업: 자료 모양이 같아 함수를 같이 쓴다. 과목은 자료의 subj(없으면 영어).
export const CLASSES = ['littlebee', 'glendoman', 'ballet', 'tnt', 'kingkong', 'yugong', 'ttolmangi']; // 끝난 수업도 기록으로 둔다
// 끝난 회차 수업: 마지막 수업일이 오늘 전. 과목 화면에서는 구역 대신 '지난 수업' 줄에 이름만 보인다
export const classOver = (p, today) => !!p.weeks.at(-1)?.date && p.weeks.at(-1).date < today;
// 회차 수업: 수업 주 수와 다녀온 주 수.
export function beeStat(p, done) {
  return { total: p.weeks.length, count: p.weeks.filter(w => done[beeKey(w.n)]).length };
}

// 한 주에 한 권 읽는 책 묶음(사이트워드 스토리북, 래프어랏 파닉스). 자료 모양이 같아 함수를 같이 쓴다.
export const BOOK_SERIES = ['sight', 'laugh'];
// 사이트워드 스토리북: 단계의 권 목록. n = 단계 안의 순서(진도 키), no = 책에 적힌 번호(Level B는 26번부터). 한 주에 한 권, 권 n의 주(월요일) = 단계 시작 + (n-1)주.
export const sightBooks = level => level.books.map(([word, title, pic], i) => ({ n: i + 1, no: (level.first ?? 1) + i, word, title, date: shift(level.start, i * 7), cover: pic ?? (level.covers && word ? `${level.covers}/${word.toLowerCase()}.jpg` : undefined) }));
export function sightStat(level, done) {
  const books = sightBooks(level);
  return { total: books.length, count: books.filter(b => done[sightKey(level.key, b.n)]).length };
}

// 프로그램 목록: 이름, 지금 진도, 계획 칸(달은 'YYYY-MM'). 영어 화면과 연간 표가 쓴다.
// ponytail: 프로그램을 직접 읽는다. 프로그램이 늘면 데이터 파일이 칸 목록을 주는 쪽으로 바꾼다.
export function programList(programs, progress, today) { // today를 주면 끝난 회차 수업에 over: true(교육 화면이 흐리게 그린다)
  const { kakao, egg, phonics } = programs, out = [];
  if (kakao) {
    const done = progress.kakao ?? {}, ready = kakao.units.filter(u => u.days);
    const unit = ready.find(u => kakaoStat(u, done).next) ?? ready[0];
    const st = unit && kakaoStat(unit, done);
    out.push({
      key: 'kakao', name: kakao.name, status: unit ? `Unit ${unit.n} · ${st.count}/${st.total}` : '',
      plan: kakao.units.filter(u => u.month).map(u => ({ label: `Unit ${u.n}`, from: u.month, to: u.month })),
    });
  }
  if (egg) {
    const term = egg.terms.find(t => t.groups), st = term && eggStat(term, progress.egg ?? {});
    out.push({
      key: 'egg', name: egg.name, status: term ? `${term.label} · ${st.count}/${st.total}주` : '',
      plan: Object.values(Object.groupBy(egg.terms.filter(t => t.span), t => t.span.join())).map(ts => ({ label: ts.map(t => t.label).join(' 또는 '), from: ts[0].span[0], to: ts[0].span[1] })), // 같은 기간의 단계(27 SS Green, Blue)는 한 칸
    });
  }
  for (const k of CLASSES.filter(k => programs[k])) {
    const bee = programs[k], st = beeStat(bee, progress[k] ?? {});
    out.push({
      key: k, name: bee.name, status: `${st.count}/${st.total}회`, ...(bee.subj && { subj: bee.subj }), ...(today && classOver(bee, today) && { over: true }),
      plan: Object.values(Object.groupBy([...(bee.past ?? []).filter(t => t.span).map(t => ({ label: [`${t.term} 학기`, t.story ?? t.level ?? bee.level].filter(Boolean).join(' · '), from: t.span[0], to: t.span[1] })), ...(bee.span ? [{ label: [bee.term && `${bee.term} 학기`, bee.story ?? bee.level].filter(Boolean).join(' · ') || `${bee.day ?? '토요일'} ${st.total}회`, from: bee.span[0], to: bee.span[1] }] : [])], s => s.from + s.to)).map(g => ({ ...g[0], label: g.map(s => s.label).join(' + ') })),
    });
  }
  for (const k of BOOK_SERIES.filter(k => programs[k])) {
    const p = programs[k], done = progress[k] ?? {}, lv = p.levels.find(l => sightStat(l, done).count < l.books.length) ?? p.levels.at(-1), st = sightStat(lv, done);
    out.push({
      key: k, name: p.name, status: `${lv.label} · ${st.count}/${st.total}권`,
      plan: p.levels.map(l => ({ label: l.label, from: l.start.slice(0, 7), to: sightBooks(l).at(-1).date.slice(0, 7) })),
    });
  }
  // 진도표가 아직 없는 프로그램(파닉스): 기간 막대만. 막대를 누르면 영어 화면
  if (phonics) out.push({ key: 'phonics', href: 'en', name: phonics.name, status: phonics.plan, plan: [{ label: phonics.plan, from: phonics.span[0], to: phonics.span[1] }] });
  return out;
}

// 연간 표의 프로그램 막대: 그 해에 걸친 계획 칸(달은 0부터). 해를 넘는 칸(12~2월)은 해마다 그 해 몫만 그린다. 그 해에 칸이 없는 프로그램은 뺀다.
export function planBars(programs, progress, year) {
  const mo = s => Number(s.slice(5, 7)) - 1, first = `${year}-01`, last = `${year}-12`;
  return programList(programs, progress)
    .map(({ plan, ...p }) => ({ ...p, more: plan.some(s => s.to > last), segs: plan.filter(s => s.from <= last && s.to >= first).map(s => ({ label: s.label, from: s.from < first ? 0 : mo(s.from), to: s.to > last ? 11 : mo(s.to) })) }))
    .filter(p => p.segs.length);
}

// ---- 단어장 ----
// 자료에 있는 단어를 책(카카오 Unit, 에그 주, 사이트워드 단계, 회차 수업 회차)마다 모은다. 손으로 넣는 단어는 없다.
// 묶음 = { prog, name: 프로그램 이름, title, note, sets: [{ label, words }] }. 단어의 이해도는 progress.words에 소문자 단어(wordKey)로 남는다.
export const wordKey = w => w.toLowerCase();
export function wordGroups(programs) {
  const out = [], mats = programs.kakao?.mats ?? {};
  for (const u of programs.kakao?.units ?? []) {
    const sets = [
      { mat: 'story', label: mats.story ?? '스토리북', words: (u.story?.swaps ?? []).flatMap(([verb, list]) => [verb, ...list.split(' · ')]) },
      { mat: 'friends', label: mats.friends ?? '프렌즈북', words: u.friends?.words ?? [] },
      { mat: 'abc', label: mats.abc ?? '알파벳', words: (u.abc ?? []).flatMap(([, words]) => words) },
      { label: '사이트 워드', words: u.sight?.words ?? [] },
    ].filter(s => s.words.length);
    if (sets.length) out.push({ prog: 'kakao', name: programs.kakao.name, title: `Unit ${u.n}${u.story ? ` · ${u.story.title}` : ''}`, note: `${+u.month.slice(5)}월`, sets });
  }
  for (const t of programs.egg?.terms ?? []) {
    for (const w of termWeeks(t)) if (w.words) out.push({ prog: 'egg', name: programs.egg.name, title: w.story, note: `${w.n}주`, sets: [{ label: '', words: w.words }] });
  }
  for (const l of programs.sight?.levels ?? []) { // 사이트워드: 단계마다 한 묶음(25단어)
    const first = l.first ?? 1;
    out.push({ prog: 'sight', name: programs.sight.name, title: l.label, note: `${first}~${first + l.books.length - 1}번`, sets: [{ label: '', words: l.books.map(([w]) => w) }] });
  }
  for (const w of programs.littlebee?.weeks ?? []) {
    if (w.words) out.push({ prog: 'littlebee', name: programs.littlebee.name, title: w.title, note: `${w.n}회`, sets: [{ label: '', words: w.words }] });
  }
  for (const t of programs.littlebee?.past ?? []) {
    for (const w of t.weeks) out.push({ prog: 'littlebee', name: programs.littlebee.name, title: w.title, note: `${t.year ?? ''} ${t.term} ${w.n}주`.trim(), sets: [{ label: '', words: w.words }] });
  }
  return out;
}
// 단어의 이해도 4단계. 저장 값 { lv: 1~3, at: 누른 날짜 }, 없으면 미확인(0). 예전의 "아는 단어"(날짜만 있음)는 이해(1)로 읽는다.
export const WORD_LEVELS = ['미확인', '이해', '따라 말하기', '자발적 사용'];
export const wordLevel = v => !v ? 0 : typeof v === 'string' ? 1 : v.lv;
export function setWord(progress, key, lv, today) {
  const { [key]: _, ...rest } = progress.words ?? {};
  return { ...progress, words: lv ? { ...rest, [key]: { lv, at: today } } : rest };
}
// 단어 수(같은 단어는 한 번), 아는 단어 수(이해 이상), 단계마다의 수.
export function wordStat(groups, known) {
  const all = [...new Set(groups.flatMap(g => g.sets.flatMap(s => s.words.map(wordKey))))];
  const levels = WORD_LEVELS.map((_, lv) => all.filter(w => wordLevel(known[w]) === lv).length);
  return { total: all.length, count: all.length - levels[0], levels };
}
// 전체 단어 보기: ABC순 단어마다 가르치는 곳(sources = 그 단어가 나오는 묶음). 한 단어를 여러 프로그램과 책에서 다룰 수 있다.
export function wordIndex(groups) {
  const map = new Map();
  for (const { sets, ...src } of groups) {
    for (const word of sets.flatMap(s => s.words)) {
      const e = map.get(wordKey(word)) ?? { key: wordKey(word), word, sources: [] };
      if (!e.sources.includes(src)) e.sources.push(src);
      map.set(e.key, e);
    }
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}
// 주제별 보기: 단어 목록(wordIndex)을 카테고리 표(word-categories.js)로 나눈다. 표에 없는 단어는 기타. 빈 카테고리는 뺀다.
export function wordCats(index, cats, etc = '기타') {
  const of = new Map(cats.flatMap(c => c.words.map(w => [w, c.key])));
  return [...cats, { key: 'etc', label: etc }]
    .map(c => ({ key: c.key, label: c.label, words: index.filter(w => (of.get(w.key) ?? 'etc') === c.key) }))
    .filter(c => c.words.length);
}
