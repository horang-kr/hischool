// hangul.js — 한글 진도의 순수 계산. DOM 없음. node --test로 검증.
// 자료(data/hangul.js): { books: [{ key, name, short, own, lib }], stages: [{ n, name, span, stretch, topics }], steps }
// 주제 = 글자({ ch, sound }) 또는 이름만 있는 주제({ key, name }: 복습, 0단계). in = { <교재 키>: 권 | [권, 붙는 말] }
// 기록(progress.ko): { done: { '<교재 키>/<주제 키>': 체크한 날 }, know: { '<주제 키>': { lv: 1~3, at } } }

export const KNOW = ['미확인', '도와주면', '혼자', '새 글자에서도']; // 아는 정도. 저장 값 lv 1~3, 없으면 미확인(0)
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const syl = (c, v, j = 0) => String.fromCharCode(0xAC00 + c * 588 + v * 28 + j);

export const topicKey = (stage, t) => `${stage.n}-${t.ch ?? t.key}`; // 같은 글자가 자음(2-ㄱ)과 받침(3-ㄱ)에 있다
// 모든 단계의 주제를 순서대로 한 줄로. id = 주제 키, stage = 단계 번호
export const topics = hangul => hangul.stages.flatMap(s => s.topics.map(t => ({ ...t, id: topicKey(s, t), stage: s.n })));
export const volOf = (t, book) => [t.in?.[book]].flat()[0];  // 그 교재의 권. 없으면 undefined
export const noteOf = (t, book) => [t.in?.[book]].flat()[1]; // 권 뒤에 붙는 말(비교 ㅏ·ㅑ)
export const label = t => t.name ?? (t.stage === 3 ? `받침 ${t.ch}` : t.ch);
// 합친 예: 모음은 ㅇ+ㅏ = 아, 받침은 가+ㅇ = 강, 자음은 ㄱ+ㅏ = 가
export function sample(t) {
  if (!t.ch) return '';
  if (JUNG.includes(t.ch)) return `ㅇ+${t.ch} = ${syl(11, JUNG.indexOf(t.ch))}`;
  return t.stage === 3 ? `가+${t.ch} = ${syl(0, 0, JONG.indexOf(t.ch))}` : `${t.ch}+ㅏ = ${syl(CHO.indexOf(t.ch), 0)}`;
}

const ko = progress => progress.ko ?? {};
export const isDone = (progress, book, id) => !!ko(progress).done?.[`${book}/${id}`];
export const knowLv = (progress, id) => ko(progress).know?.[id]?.lv ?? 0;
// 교재 체크를 켜고 끈다
export function toggleKo(progress, book, id, today) {
  const key = `${book}/${id}`, { [key]: was, ...rest } = ko(progress).done ?? {};
  return { ...progress, ko: { ...ko(progress), done: was ? rest : { ...rest, [key]: today } } };
}
// 아는 정도를 저장한다. lv 0(미확인)이면 지운다
export function setKnow(progress, id, lv, today) {
  const { [id]: _, ...rest } = ko(progress).know ?? {};
  return { ...progress, ko: { ...ko(progress), know: lv ? { ...rest, [id]: { lv, at: today } } : rest } };
}

// 그 주제가 든 보유 교재
const mine = (hangul, t) => hangul.books.filter(b => b.own && volOf(t, b.key) !== undefined);
// 보유한 교재의 체크가 다 됐다. 보유한 교재에 없는 주제는 끝난 것으로 치지 않는다
export function topicDone(hangul, progress, t) {
  const bs = mine(hangul, t);
  return bs.length > 0 && bs.every(b => isDone(progress, b.key, t.id));
}
// 다음 글자: 1단계부터 차례로, 보유한 교재 가운데 체크가 남은 첫 주제. 없으면 undefined
export const nextTopic = (hangul, progress) => topics(hangul).find(t => t.stage > 0 && mine(hangul, t).some(b => !isDone(progress, b.key, t.id)));
// 다시 볼 글자: 교재는 끝났는데 "혼자"에 못 미치는 글자
export const reviewList = (hangul, progress) => topics(hangul).filter(t => t.ch && topicDone(hangul, progress, t) && knowLv(progress, t.id) < 2);

const count = (list, book, progress) => ({ total: list.length, count: list.filter(t => isDone(progress, book, t.id)).length });
// 그 교재의 한 권에서 체크한 글자 수
export const volStat = (hangul, progress, book, vol) => count(topics(hangul).filter(t => t.ch && volOf(t, book) === vol), book, progress);
// 글자 수, 아는 글자 수("혼자" 이상), 교재마다와 단계마다(주교재 = 첫 교재)의 체크한 글자 수. 복습 주제와 0단계는 세지 않는다
export function koStat(hangul, progress) {
  const all = topics(hangul).filter(t => t.ch), main = hangul.books[0].key;
  return {
    letters: all.length, known: all.filter(t => knowLv(progress, t.id) >= 2).length,
    books: hangul.books.map(b => ({ ...b, ...count(all.filter(t => volOf(t, b.key) !== undefined), b.key, progress) })),
    stages: hangul.stages.map(s => ({ n: s.n, name: s.name, stretch: !!s.stretch, ...count(all.filter(t => t.stage === s.n && volOf(t, main) !== undefined), main, progress) })),
  };
}

// 자료 검사. 문제를 글로 돌려준다(없으면 빈 배열). 읽어 볼 낱말은 그 주제까지 배운 글자만으로 읽을 수 있어야 한다.
export function checkHangul(hangul) {
  const out = [], seen = new Set(), books = new Set(hangul.books.map(b => b.key));
  const cho = new Set(['ㅇ']), jung = new Set(), jong = new Set(['']); // 첫소리 ㅇ은 1단계부터 쓴다
  for (const t of topics(hangul)) {
    if (seen.has(t.id)) out.push(`주제 키가 겹친다: ${t.id}`);
    seen.add(t.id);
    for (const b of Object.keys(t.in ?? {})) if (!books.has(b)) out.push(`${t.id}: 모르는 교재 ${b}`);
    if (t.ch) (JUNG.includes(t.ch) ? jung : t.stage === 3 ? jong : cho).add(t.ch);
    for (const w of t.words ?? []) for (const ch of w) {
      const i = ch.charCodeAt(0) - 0xAC00;
      if (i < 0 || i > 11171) continue; // 띄어쓰기 등
      if (!cho.has(CHO[Math.floor(i / 588)]) || !jung.has(JUNG[Math.floor(i % 588 / 28)]) || !jong.has(JONG[i % 28])) out.push(`${t.id}: 아직 배우지 않은 글자가 든 낱말 ${w}`);
    }
  }
  return out;
}
