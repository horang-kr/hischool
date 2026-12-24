// recommend.js — 선생님·추천 계산. DOM 없음. 데이터는 recommend-data.js.
import { parseDate, ymd, monthBounds } from './roadmap.js';
export { SOURCES, RECS } from './recommend-data.js';

export const TEACHERS = {
  health: { name: '건강 선생님', intro: '질병관리청·건강보험공단 일정으로 검진·접종을 챙기고 수면·치아 습관을 봅니다.' },
  meal: { name: '식사 선생님', intro: '월령에 맞는 먹거리 습관을 제안합니다.' },
  edu: { name: '교육 선생님', intro: '읽기·말하기·놀이 학습을 제안합니다.' },
  daycare: { name: '어린이집 선생님', intro: '어린이집 교육계획을 보고 집에서 채울 부분을 챙깁니다.' },
  activity: { name: '체험 선생님', intro: '몸 놀이와 바깥 경험을 제안합니다.' },
};

// 만 개월 수. 생일이 오늘보다 뒤면 0.
export function ageMonths(birth, today) {
  const b = parseDate(birth), t = parseDate(today);
  const m = (t.y * 12 + t.m) - (b.y * 12 + b.m) - (t.d < b.d ? 1 : 0);
  return Math.max(0, m);
}

export function ageLabel(months) {
  if (months < 36) return `${months}개월`;
  return `만 ${Math.floor(months / 12)}세${months <= 48 ? ` ${months}개월` : ''}`; // 48개월까지는 개월도 보인다
}

// 달 계산은 일(day)을 무시하고 월 인덱스(연×12+월)로만 한다
const monthIndex = dateStr => { const d = parseDate(dateStr); return d.y * 12 + d.m; };
const boundsOf = idx => monthBounds(Math.floor(idx / 12), idx % 12);

// 월령 창(from~to 개월, 양끝 포함)을 날짜로. start = 시작 달 1일, end = 끝 달 말일
export function windowDates(birth, from, to) {
  const base = monthIndex(birth);
  return { start: boundsOf(base + from).start, end: boundsOf(base + to).end };
}

// 목표형: 이번 달 1일 ~ 올해 12월 31일
export function goalDates(today) {
  const t = parseDate(today);
  return { start: ymd(t.y, t.m, 1), end: ymd(t.y, 11, 31) };
}

// 반환: [{ rec, start, end, exists }] — 활성 과목 순서 → 시작일 순
export function pickRecs({ recs, birth, today, activeCategories, existingTitles }) {
  if (!birth || birth > today) return []; // 생년월일 없음/미래면 추천 없음
  const age = ageMonths(birth, today);
  const t = parseDate(today);
  const winStart = ymd(t.y, t.m, 1);
  const winEnd = boundsOf(t.y * 12 + t.m + 11).end; // 이번 달 포함 12개월
  const order = new Map(activeCategories.map((c, i) => [c, i]));
  const out = [];
  for (const rec of recs) {
    if (!order.has(rec.category)) continue;
    let dates;
    if (rec.from != null) {
      dates = windowDates(birth, rec.from, rec.to);
      if (dates.end < winStart || dates.start > winEnd) continue;
    } else {
      if (age < rec.minAge || age >= rec.maxAge) continue;
      dates = goalDates(today);
    }
    out.push({ rec, ...dates, exists: existingTitles.has(rec.title) });
  }
  out.sort((a, b) => order.get(a.rec.category) - order.get(b.rec.category) || a.start.localeCompare(b.start));
  return out;
}
