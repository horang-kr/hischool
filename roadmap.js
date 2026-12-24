// roadmap.js — 순수 계산. DOM 없음. node --test로 검증.

export const CATEGORIES = [
  { key: 'health', label: '건강' },
  { key: 'meal', label: '식사' },
  { key: 'edu', label: '교육' },
  { key: 'activity', label: '체험' },
  { key: 'daycare', label: '어린이집' }, // 기관(어린이집)의 교육계획. 집에서 채울 부분을 보려고 둔다. 계획 표 맨 아래
];

// 교육의 세부 과목. 지금은 설정의 주 담당에만 쓴다(owners의 키). cls는 색을 잡는 CSS 클래스.
export const SUBJECTS = [
  { key: 'en', label: '영어', cls: 's-en' },
  { key: 'math', label: '수학', cls: 's-math' },
  { key: 'ko', label: '한글', cls: 's-ko' },
  { key: 'art', label: '미술', cls: 's-art' }, // 미술, 체육. 프로그램은 자료의 subj로 과목을 고른다
  { key: 'pe', label: '체육', cls: 's-pe' },
];

// 체험의 분류(item.theme). 화면에는 CSS 클래스 t-<key>로 색이 잡힌다.
export const THEMES = [ // 이 순서가 연간 표 체험 줄의 묶음 순서다
  { key: 'play', label: '놀이' }, // 테마파크, 물놀이, 키즈카페, 소풍
  { key: 'nature', label: '자연' }, // 숲, 수목원, 농장
  { key: 'culture', label: '전시·문화' }, // 박물관, 과학관, 수족관, 전통
  { key: 'class', label: '클래스' }, // 만들기, 요리, 생활 배우기
  { key: 'trip', label: '여행' },
];

// 어린이집의 분류(item.theme). 'parent'는 부모가 할 일(설명회, 면담, 워크숍, 보낼 준비물), 나머지는 행사의 성격. 없으면 분류 없는 행사
// 이 순서가 연간 표 어린이집 줄의 묶음 순서다
export const DAYCARE_THEMES = [
  { key: 'field', label: '현장학습' }, // 버스 나들이, 공원·동물원 현장학습
  { key: 'holiday', label: '명절·기념일' }, // 가족의 날, 추석, 크리스마스
  { key: 'show', label: '놀이·공연' }, // 생태행사, 물놀이 캠프, 버블쇼, 놀이극, 영양교육
  { key: 'check', label: '건강·검사' }, // 체격검사, 발달검사, 지문 등록
  { key: 'adapt', label: '적응·방학' }, // 신입원아 적응, 신학기 준비기간
  { key: 'parent', label: '부모' },
];

// 'YYYY-MM-DD' → { y, m: 0~11, d }
export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return { y, m: m - 1, d };
}

// (y, m: 0~11, d) → 'YYYY-MM-DD'
export function ymd(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// 해당 연/월의 1일과 말일
export function monthBounds(year, month) {
  const last = new Date(year, month + 1, 0).getDate();
  return { start: ymd(year, month, 1), end: ymd(year, month, last) };
}

export function isDayItem(item) {
  return item.start === item.end;
}

// 달 단위로 정한 기간(1일 ~ 그 달 마지막 날). 아니면 날짜로 정한 기간(며칠)이나 하루.
export const isMonthRange = i => i.start.endsWith('-01') && monthBounds(parseDate(i.end).y, parseDate(i.end).m).end === i.end;

// 표시 연도 기준 월 범위 { from, to } (0~11). 연도 밖 부분은 잘림. 연도에 안 걸치면 null.
export function monthSpan(item, year) {
  const s = parseDate(item.start), e = parseDate(item.end);
  if (s.y > year || e.y < year) return null;
  return { from: s.y < year ? 0 : s.m, to: e.y > year ? 11 : e.m };
}

// 카테고리 하나의 항목들을 겹치지 않게 줄에 배치.
// 반환: { placed: [{ item, from, to, lane }], laneCount }
export function packLanes(items, year) {
  const placed = [];
  for (const item of items) {
    const span = monthSpan(item, year);
    if (span) placed.push({ item, ...span });
  }
  placed.sort((a, b) => a.from - b.from || b.to - a.to);
  const laneEnds = []; // 줄마다 마지막 항목의 to
  for (const p of placed) {
    let lane = laneEnds.findIndex(end => end < p.from);
    if (lane === -1) lane = laneEnds.push(-1) - 1;
    laneEnds[lane] = p.to;
    p.lane = lane;
  }
  return { placed, laneCount: laneEnds.length };
}
