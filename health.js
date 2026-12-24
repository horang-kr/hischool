// health.js — 건강(성장 기록) 계산. DOM 없음. node --test로 검증.
//
// 기록 하나: { id, date: 'YYYY-MM-DD', height(cm), weight(kg), head(cm), where: 'home'|'clinic'|'checkup', memo, by: { sub, name } }
//   없는 값은 키를 두지 않는다. 저장은 progress.health.growth, 지난 기록은 data/health.js의 growth(원본, id 없음).
// 검진·접종의 받은 날: progress.health.checks = { '<RECS의 제목>': 'YYYY-MM-DD' | '' }. ''는 받은 날 없이 받음. 원본은 data/health.js의 checks.
// 아픈 기록: progress.health.sick = [{ id, start, end, title, temp, clinic, dx, meds, memo, by }]
// 시력·치아: progress.health.care = [{ id, kind: 'eye' | 'tooth', date, left, right, what: [한 일], clinic, memo, by }]
// 기준표: standard[지표][성별('M'|'F')] = [[월령, L, M, S], ...]. growth-standard.js
import { ageMonths, windowDates } from './recommend.js';

export const WHERE = [['home', '집'], ['clinic', '병원'], ['checkup', '검진']];
export const KINDS = [['height', '키', 'cm'], ['weight', '몸무게', 'kg'], ['bmi', 'BMI', '']]; // 카드와 곡선에 보이는 지표
// 곡선의 백분위 선과 그 z점수
export const LINES = [[3, -1.8808], [10, -1.2816], [25, -0.6745], [50, 0], [75, 0.6745], [90, 1.2816], [97, 1.8808]];
const LIMIT = [['height', '키', 30, 200], ['weight', '몸무게', 1, 150], ['head', '머리둘레', 20, 70]]; // 자리 잘못 누름을 막는 범위

const round1 = n => Math.round(n * 10) / 10;
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
// 31일 → "1개월", 400일 → "1년 1개월"
export function spanLabel(days) {
  if (days < 31) return `${days}일`;
  const m = Math.round(days / 30.44);
  return m < 12 ? `${m}개월` : `${Math.floor(m / 12)}년${m % 12 ? ` ${m % 12}개월` : ''}`;
}

export const bmi = (height, weight) => height && weight ? round1(weight / (height / 100) ** 2) : null;

// LMS 방법. lms = [L, M, S]
export const zscore = (v, [L, M, S]) => L ? ((v / M) ** L - 1) / (L * S) : Math.log(v / M) / S;
export const valueAt = (z, [L, M, S]) => L ? M * (1 + L * S * z) ** (1 / L) : M * Math.exp(S * z);
// 표준정규 누적분포(0~100). erf 근사(Abramowitz–Stegun 7.1.26, 오차 1.5e-7)
export function percentile(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
  return 50 * (1 + Math.sign(z) * erf);
}
export const pctLabel = p => p == null ? '' : p < 1 ? '1 미만' : p > 99 ? '99 초과' : String(Math.round(p));

// 기준표에서 [L, M, S]. 만 개월 수로 찾고 달 사이를 보간하지 않는다(공식 계산기와 같은 방식). 없으면 null
export function lookup(standard, kind, gender, months) {
  const row = standard?.[kind]?.[gender]?.find(r => r[0] === months);
  return row ? row.slice(1) : null;
}

// 원본 자료(source = data의 health)와 저장된 기록(hp = progress.health)을 합친다. 원본에는 src: true
export const allGrowth = (source, hp) => [...(source?.growth ?? []).map(r => ({ ...r, src: true })), ...(hp?.growth ?? [])];

// 날짜순 줄. { rec, months, val, pct, diff } — 모양은 파일 머리와 계획 문서.
export function growthRows(records, child = {}, standard = {}) {
  const last = {}; // 지표마다 바로 앞 기록
  return [...records].sort((a, b) => a.date.localeCompare(b.date)).map(rec => {
    const months = child.birth && child.birth <= rec.date ? ageMonths(child.birth, rec.date) : null;
    const val = { height: rec.height ?? null, weight: rec.weight ?? null, bmi: bmi(rec.height, rec.weight), head: rec.head ?? null };
    const pct = {}, diff = {};
    for (const k of Object.keys(val)) {
      const lms = val[k] != null && months != null ? lookup(standard, k, child.gender, months) : null;
      pct[k] = lms ? percentile(zscore(val[k], lms)) : null;
      if (val[k] == null) continue;
      if (last[k]) diff[k] = { d: round1(val[k] - last[k].v), days: daysBetween(last[k].date, rec.date) };
      last[k] = { v: val[k], date: rec.date };
    }
    return { rec, months, val, pct, diff };
  });
}

// 1년당 키 변화(cm). 마지막 키 기록과, 그보다 6개월(183일) 이상 앞선 가장 가까운 기록으로 잰다.
// 짧은 간격은 재는 오차가 커서 null.
export function velocity(rows) {
  const hs = rows.filter(r => r.val.height != null), cur = hs.at(-1);
  const prev = cur && hs.findLast(r => daysBetween(r.rec.date, cur.rec.date) >= 183);
  return prev ? round1((cur.val.height - prev.val.height) / daysBetween(prev.rec.date, cur.rec.date) * 365) : null;
}

// 저장할 수 없는 까닭. 없으면 ''
export function checkGrowth(rec) {
  if (!rec.date) return '날짜를 넣어 주세요';
  if (rec.height == null && rec.weight == null) return '키나 몸무게를 넣어 주세요';
  for (const [k, label, lo, hi] of LIMIT) if (rec[k] != null && !(rec[k] >= lo && rec[k] <= hi)) return `${label}는 ${lo}~${hi} 사이로 넣어 주세요`;
  return '';
}

// rec의 키가 그 전 기록의 키보다 작으면 그 전 키. 아니면 null. 잘못 넣은 값인지 묻는 데 쓴다.
export function tallerBefore(rows, rec) {
  if (rec.height == null) return null;
  const prev = rows.findLast(r => r.val.height != null && r.rec.id !== rec.id && r.rec.date < rec.date);
  return prev && prev.val.height > rec.height ? prev.val.height : null;
}

// 기록을 바꾼 새 progress. health 말고 다른 키(영어 진도, 수학, 책)는 그대로 둔다.
const withHealth = (progress, change) => ({ ...progress, health: { ...progress.health, ...change(progress.health ?? {}) } });
export function saveGrowth(progress, rec) {
  return withHealth(progress, hp => {
    const growth = hp.growth ?? [], i = growth.findIndex(r => r.id === rec.id);
    return { growth: i === -1 ? [...growth, rec] : growth.map(r => r.id === rec.id ? rec : r) };
  });
}
export const removeGrowth = (progress, id) => withHealth(progress, hp => ({ growth: (hp.growth ?? []).filter(r => r.id !== id) }));

// ---- 검진·접종 ----
// 목록은 추천 항목(RECS) 가운데 건강이고 월령 창(from, to)이 있는 것이다. 제목이 키다.
// ponytail: 제목이 키라서 RECS의 제목을 고치면 받은 날이 끊긴다. 제목을 고칠 일이 생기면 RECS에 id를 넣는다.
export const CHECK_GROUPS = [['checkup', '영유아 건강검진'], ['dental', '구강검진'], ['vax', '예방접종']];
export const STATUS = { done: '받음', now: '지금 받을 때', soon: '곧', later: '예정', unknown: '미확인' };
export const checkGroup = title => title.includes('건강검진') ? 'checkup' : /구강검진|치과/.test(title) ? 'dental' : 'vax';
export const allChecks = (source, hp) => ({ ...source?.checks, ...hp?.checks });

// 줄: { rec, group, start, end, status, date, src }. 생년월일이 없으면 [](기간을 계산할 수 없다).
// 상태: 기록이 있으면 done. 없으면 기간 안이면 now, 92일 안에 시작하면 soon, 그 뒤면 later, 기간이 지났으면 unknown(받았는지 모른다).
export function checkRows(recs, birth, today, source, hp) {
  if (!birth || birth > today) return [];
  const checks = allChecks(source, hp);
  return recs.filter(r => r.category === 'health' && r.from != null).map(rec => {
    const { start, end } = windowDates(birth, rec.from, rec.to), date = checks[rec.title];
    const status = date != null ? 'done' : end < today ? 'unknown' : start <= today ? 'now' : daysBetween(today, start) <= 92 ? 'soon' : 'later';
    return { rec, group: checkGroup(rec.title), start, end, status, date: date ?? null, src: date != null && hp?.checks?.[rec.title] == null };
  });
}

export const setCheck = (progress, title, date) => withHealth(progress, hp => ({ checks: { ...hp.checks, [title]: date } }));
export const setChecks = (progress, titles) => withHealth(progress, hp => ({ checks: { ...Object.fromEntries(titles.map(t => [t, ''])), ...hp.checks } })); // 이미 적은 날짜는 그대로
export const clearCheck = (progress, title) => withHealth(progress, hp => ({ checks: Object.fromEntries(Object.entries(hp.checks ?? {}).filter(([k]) => k !== title)) }));

// ---- 아픈 기록 ----
export const sickList = hp => [...(hp?.sick ?? [])].sort((a, b) => b.start.localeCompare(a.start)); // 최근 것이 위
export function checkSick(rec) {
  if (!rec.title) return '무엇으로 아팠는지 적어 주세요';
  if (!rec.start) return '시작한 날을 넣어 주세요';
  if (rec.end && rec.end < rec.start) return '끝난 날이 시작한 날보다 앞입니다';
  if (rec.temp != null && !(rec.temp >= 34 && rec.temp <= 43)) return '체온은 34~43 사이로 넣어 주세요';
  return '';
}
export function saveSick(progress, rec) {
  return withHealth(progress, hp => {
    const sick = hp.sick ?? [], i = sick.findIndex(r => r.id === rec.id);
    return { sick: i === -1 ? [...sick, rec] : sick.map(r => r.id === rec.id ? rec : r) };
  });
}
export const removeSick = (progress, id) => withHealth(progress, hp => ({ sick: (hp.sick ?? []).filter(r => r.id !== id) }));
// 올해 몇 번, 마지막 기록. 기록이 없으면 null
export function sickSummary(hp, today) {
  const list = sickList(hp);
  return list.length ? { year: list.filter(r => r.start.slice(0, 4) === today.slice(0, 4)).length, last: list[0] } : null;
}

// ---- 시력·치아 ----
export const CARE = [['eye', '시력'], ['tooth', '치아']];
export const TOOTH = ['검진', '불소 도포', '충치 치료', '실란트']; // 치과에서 한 일. 그 밖의 것은 메모에 적는다
export const careList = (hp, kind) => (hp?.care ?? []).filter(r => r.kind === kind).sort((a, b) => b.date.localeCompare(a.date)); // 최근 것이 위
export function checkCare(rec) {
  if (!CARE.some(c => c[0] === rec.kind)) return '시력인지 치아인지 골라 주세요';
  if (!rec.date) return '날짜를 넣어 주세요';
  if (rec.kind === 'eye') {
    if (rec.left == null && rec.right == null) return '왼쪽이나 오른쪽 시력을 넣어 주세요';
    for (const k of ['left', 'right']) if (rec[k] != null && !(rec[k] > 0 && rec[k] <= 2.5)) return '시력은 0.1~2.5 사이로 넣어 주세요';
  } else if (!rec.what?.length && !rec.memo) return '치과에서 한 일을 고르거나 메모를 적어 주세요';
  return '';
}
export function saveCare(progress, rec) {
  return withHealth(progress, hp => {
    const care = hp.care ?? [], i = care.findIndex(r => r.id === rec.id);
    return { care: i === -1 ? [...care, rec] : care.map(r => r.id === rec.id ? rec : r) };
  });
}
export const removeCare = (progress, id) => withHealth(progress, hp => ({ care: (hp.care ?? []).filter(r => r.id !== id) }));

// ---- 이번 주 카드 ----
// 건강 알림 한 장: { title, sub, href(누르면 갈 화면) }. 없으면 null.
// 1) 지금 받을 때인 영유아 건강검진·구강검진(끝이 가까운 것). 접종은 기간이 몇 해씩이라 싣지 않는다.
// 2) 마지막 성장 기록이 90일을 넘었을 때. 기록이 하나도 없으면 싣지 않는다(쓰지 않는 사람을 조르지 않는다).
export function healthCard(recs, source, hp, child, today) {
  const due = checkRows(recs, child?.birth, today, source, hp).filter(r => r.status === 'now' && r.group !== 'vax').sort((a, b) => a.end.localeCompare(b.end))[0];
  if (due) return { title: due.rec.title, sub: `${due.end.replaceAll('-', '.')}까지`, href: '#health/checks' };
  const last = allGrowth(source, hp).map(r => r.date).sort().at(-1);
  return last && daysBetween(last, today) > 90 ? { title: '키·몸무게 잴 때', href: '#health', sub: `마지막 ${last.replaceAll('-', '.')} · ${spanLabel(daysBetween(last, today))} 전` } : null;
}
