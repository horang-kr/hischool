// store-demo.js — `?demo` 전용 더미 저장소. 메모리에만 있고 새로고침하면 초기화된다. 실제 localStorage는 건드리지 않는다.
// 함수 8개는 store.js와 같다. app.js가 주소에 ?demo 가 있으면 store.js 대신 이 파일을 import한다.
import { ymd, monthBounds } from './roadmap.js';
import { DEFAULT_SETTINGS } from './store.js';
export { DEFAULT_SETTINGS };

const Y = new Date().getFullYear(); // 더미 날짜는 올해 기준. 내년에 열어도 비지 않는다.
const span = (m1, m2, dy2 = 0) => ({ start: monthBounds(Y, m1 - 1).start, end: monthBounds(Y + dy2, m2 - 1).end }); // 월 1~12, dy2: 끝 연도 오프셋
const day = (m, d) => { const s = ymd(Y, m - 1, d); return { start: s, end: s }; };
const at = new Date().toISOString();

// [과목, 제목, 날짜, 완료, 메모, 분류(체험, 어린이집), 매주 요일(0 일 ~ 6 토)]
const ITEMS = [
  ['health', '영유아 건강검진 5차', span(9, 3, 1), false, '소아과 전화 예약. 문진표 미리 작성'],
  ['health', '인플루엔자 접종', day(10, 14), true, ''],
  ['health', '구강검진 2차', span(4, 6), true, ''],
  ['meal', '비타민D 영양제 매일', span(1, 12), false, ''],
  ['meal', '간식은 과일로', span(3, 6), true, ''],
  ['meal', '우유 하루 2컵', span(7, 12), false, ''],
  ['meal', '새 채소 주 1가지 도전', span(9, 11), false, ''],
  ['edu', '그림책 매일 함께 읽기', span(1, 12), false, ''],
  ['activity', '문화센터 체육 (토요일)', span(9, 12), false, '매주 토요일 10:00', 'class', 6],
  ['daycare', '어린이집 입학', day(3, 2), true, '', 'adapt'],
  ['daycare', '어린이집 적응', span(3, 4), true, '', 'adapt'],
  ['daycare', '공원 현장학습', day(5, 14), false, '', 'field'],
  ['daycare', '체격검사', day(4, 20), false, '', 'check'],
  ['daycare', '버블쇼', day(8, 4), false, '', 'show'],
  ['daycare', '추석 행사', span(9, 9), false, '', 'holiday'],
  ['daycare', '학부모 면담', day(12, 9), true, '', 'parent'],
  ['daycare', '부모참여수업', day(9, 12), false, '토요일 오전', 'parent'],
  ['edu', '한글 놀이 (자음 카드)', span(9, 11), false, ''],
  ['edu', '[영어] 데모 스토리 매일 20분', span(12, 12, 1), false, '영상 10분 + 노래·그림책 10분'],
  ['activity', '주말 놀이터', span(4, 10), false, '', 'play'],
  ['activity', '가족 캠핑', span(5, 6), true, '', 'nature'],
  ['activity', '바다 여행', day(8, 8), true, '', 'trip'],
  ['activity', '한옥 마을', span(9, 9), false, '', 'culture'],
  ['activity', '고구마 캐기', span(11, 11), false, '', 'nature'],
  ['activity', '어린이박물관', span(12, 12), false, '', 'culture'],
  ['activity', '우체국 카드 부치기', span(12, 12), false, '', 'class'],
  ['activity', '동물원', day(10, 3), true, ''],
  ['activity', '첫 눈썰매', day(12, 20), false, ''],
];
// [과목, 제목, 본문]
const NOTES = [
  ['health', '소아과 정보', '하늘소아과 02-000-0000\n진료 09:00~18:00, 토 13:00까지\n접종은 전날 전화 예약'],
  ['meal', '영양제 목록', '비타민D 400IU 아침 1알\n유산균 저녁 1포'],
  ['daycare', '어린이집 정보', '하원 16:30\n담임 010-0000-0000\n준비물: 여벌 옷, 물통'],
  ['edu', '집에서 할 놀이', '자음 카드 놀이\n그림책 읽고 한 문장 말하기'],
  ['activity', '가고 싶은 곳', '어린이대공원 동물원\n국립과천과학관\n양평 캠핑장'],
];

let items = ITEMS.map(([category, title, dates, done, memo, theme, weekly], i) => ({ id: `demo-item-${i}`, category, title, ...dates, done, memo, ...(theme && { theme }), ...(weekly != null && { weekly }), updatedAt: at }));
let notes = NOTES.map(([category, title, body], i) => ({ id: `demo-note-${i}`, category, title, body, updatedAt: at }));
let settings = {
  child: { name: '하준', gender: 'M', birth: ymd(Y - 2, 2, 15) }, // 약 32개월
  categories: [...DEFAULT_SETTINGS.categories],
  owners: { health: 'mom', meal: 'dad', edu: 'mom', daycare: 'mom', activity: 'dad', en: 'mom', math: 'dad', ko: 'mom', art: 'mom', pe: 'dad' },
  updatedAt: at,
};

const copy = x => structuredClone(x); // 호출부가 반환값을 바꿔도 저장소는 그대로
const upsert = (list, obj) => {
  const i = list.findIndex(x => x.id === obj.id);
  if (i === -1) list.push(obj);
  else list[i] = obj;
};

export async function listItems() { return copy(items); }
export async function saveItem(item) { upsert(items, copy(item)); }
export async function deleteItem(id) { items = items.filter(x => x.id !== id); }
export async function listNotes() { return copy(notes); }
export async function saveNote(note) { upsert(notes, copy(note)); }
export async function deleteNote(id) { notes = notes.filter(x => x.id !== id); }
export async function getSettings() { return copy(settings); }
export async function saveSettings(s) { settings = copy(s); }

// 더미 진도: 카카오 Day 3까지, 에그 첫 주. 키 모양은 edu.js.
const ago = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
// 더미 성장 기록: 약 32개월 아이의 지난 1년 반. 실제 아이의 값이 아니다.
const GROWTH = [[540, 80.5, 10.9, 'checkup', '영유아 검진 4차'], [365, 86.0, 12.1, 'clinic', ''], [190, 89.8, 13.0, 'home', ''], [95, 91.6, 13.4, 'home', '아침에 잼'], [12, 93.0, 13.9, 'home', '']];
// 더미 받은 날과 아픈 기록. 제목은 recommend-data.js의 RECS와 같아야 한다.
const CHECKS = { '영유아 건강검진 3차 (9~12개월)': '', '영유아 건강검진 4차 (18~24개월)': ago(365), '영유아 구강검진 1차 (18~29개월)': ago(300), '12~15개월 접종 (MMR·수두·Hib·폐렴구균 4차)': '' };
const SICK = [
  { id: 'demo-sick-0', title: '중이염', start: ago(40), end: ago(36), temp: 38.9, clinic: '하늘소아과', dx: '급성 중이염', meds: '아목시실린 5일', memo: '밤에 열이 올랐다' },
  { id: 'demo-sick-1', title: '감기', start: ago(150), end: ago(147), clinic: '하늘소아과', meds: '콧물약 3일' },
  { id: 'demo-sick-2', title: '장염', start: ago(420), end: ago(418), temp: 38.2 },
];
const CARE = [
  { id: 'demo-care-0', kind: 'eye', date: ago(200), left: 0.5, right: 0.6, clinic: '밝은안과' },
  { id: 'demo-care-1', kind: 'eye', date: ago(20), left: 0.6, right: 0.6, clinic: '밝은안과', memo: '6개월 뒤 다시' },
  { id: 'demo-care-2', kind: 'tooth', date: ago(300), what: ['검진'], clinic: '튼튼치과' },
  { id: 'demo-care-3', kind: 'tooth', date: ago(60), what: ['검진', '불소 도포'], clinic: '튼튼치과', memo: '충치 없음' },
];
let progress = { kakao: { 'u1-d1': ago(9), 'u1-d2': ago(7), 'u1-d3': ago(2) }, egg: { 'yellow-w1': ago(7) }, health: { checks: CHECKS, sick: SICK, care: CARE, growth: GROWTH.map(([n, height, weight, where, memo], i) => ({ id: `demo-growth-${i}`, date: ago(n), height, weight, where, ...(memo && { memo }) })) } };
export async function getProgress() { return copy(progress); }
export async function saveProgress(p) { progress = copy(p); }
