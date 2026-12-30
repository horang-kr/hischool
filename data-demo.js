// data-demo.js — `?demo` 전용 더미 자료. 모양은 data/index.js와 같다. 원본 자료(data/)와 섞지 않는다.
// 책: group 'en' 영어 | 'set' 전집 | 'wb' 워크북 | 'game' 보드게임. program이 있으면 계획표에 있는 책이고 plan은 그 범위. cat = 전집 분류 [대분류, 소분류].
export const books = [
  { key: 'demo-kakao', group: 'en', brand: '데모 잉글리시', name: '1단계', program: 'kakao', plan: 'Unit 1~12 · 1~12월' },
  { key: 'demo-egg', group: 'en', brand: '데모 스토리', name: '그림책 세트', tags: ['Yellow', 'Green', 'Blue'], program: 'egg', plan: 'Yellow 1~2월 · Green 3~8월' },
  { key: 'demo-phonics', group: 'en', brand: '데모 출판', name: '파닉스 리더스', tags: ['1상자', '2상자'] },
  { key: 'demo-songs', group: 'en', brand: '', name: '영어 동요 그림책' },
  { key: 'demo-tales', group: 'set', brand: '데모 출판', name: '창작동화', cat: ['창작동화', '국내창작'] },
  { key: 'demo-life', group: 'set', brand: '', name: '생활동화', tags: ['한글', '영어'] },
  { key: 'demo-hangul', group: 'set', brand: '데모 출판', name: '처음 한글' },
  { key: 'demo-workbook', group: 'wb', brand: '데모 출판', name: '놀이 워크북 만 3세', tags: ['그리기', '수학'] },
  { key: 'demo-game', group: 'game', brand: '데모 게임즈', name: '데모 과일 모으기' },
];

// 책 상세(#library/<책 키>)의 내용. 모양은 data/books-info.js와 같다.
export const bookInfo = {
  'demo-tales': { about: '잠자리에서 읽는 짧은 이야기 모음.', spec: [['구성', '본책 12권'], ['대상', '3~6세']], parts: [{ label: '1단계', items: ['구름 가게', '파란 장화', '달님의 모자', '느린 거북이'] }, { label: '2단계', start: 5, items: ['바람 우체부', '숲속 빵집', '작은 문', '별 줍는 아이'] }], note: '더미 자료다.', link: ['예시 출판사', 'https://example.com/', true], sources: [['예시 서점', 'https://example.com/']] },
};

// 더미 프로그램. 모양은 data/kakao.js, data/egg.js, data/littlebee.js와 같다. 에그 수업일은 이번 주 금요일을 기준으로 잡아 언제 열어도 "이번 주"가 있다.
import { ymd } from './roadmap.js';
const fri = n => { const d = new Date(); d.setDate(d.getDate() + 5 - d.getDay() + 7 * n); return ymd(d.getFullYear(), d.getMonth(), d.getDate()); };
const sat = n => { const d = new Date(); d.setDate(d.getDate() + 6 - d.getDay() + 7 * n); return ymd(d.getFullYear(), d.getMonth(), d.getDate()); };
const sun = n => { const d = new Date(); d.setDate(d.getDate() + (7 - d.getDay()) % 7 + 7 * n); return ymd(d.getFullYear(), d.getMonth(), d.getDate()); }; // 이번 주(월~일)의 일요일 + n주
const Y = new Date().getFullYear();
export const programs = {
  kakao: {
    key: 'kakao', name: '데모 잉글리시', plan: '한 달에 Unit 하나',
    mats: { story: '스토리북', friends: '활동북', abc: '알파벳북' },
    units: [
      {
        n: 1, month: `${Y}-01`,
        story: { title: 'Hello, Friends', cover: '', lines: [['Can you {jump}?', '뛸 수 있니?'], ['Yes, I can {jump}.', '응, 뛸 수 있어.']], swaps: [['jump', 'run · hop']] },
        abc: [['Aa', ['ant', 'apple']], ['Bb', ['ball', 'bear']]],
        sight: { words: ['i', 'can'], lines: ['I can run.'] },
        days: [
          [['story', '읽기', 'cd', '1']], [['story', '따라 읽기', 'cd'], ['friends', '4~7쪽']], [['abc', 'Aa 단어', 'cd', '2']],
          [['abc', 'Bb 단어', 'pen']], [['story', '읽기', 'pen'], ['', '역할놀이']], [['', '복습']],
        ],
      },
      { n: 2, month: `${Y}-02` }, { n: 3, month: `${Y}-03` },
    ],
  },
  egg: {
    key: 'egg', name: '데모 스토리',
    terms: [
      { key: 'yellow', label: 'Yellow', lv: 'Y', months: '이번 달', span: [ymd(Y, new Date().getMonth(), 1).slice(0, 7), ymd(Y, new Date().getMonth(), 1).slice(0, 7)], groups: [
        { label: '이번 달', theme: 'Be Kind!', note: '', weeks: [
          { n: 1, date: fri(-1), story: 'Good Morning', sub: '아침 인사를 해요', words: ['sun', 'bed'], expr: ['Good morning!', 'Wake up, [mom / dad].'], plus: ['Y', 'Rise and shine'] },
          { n: 2, date: fri(0), story: 'Thank You', sub: '고맙다고 말해요', words: ['gift', 'happy'], expr: ['Thank you!'], plus: ['G', 'A gift for you'] },
          { n: 3, date: fri(1), story: 'My Turn', plus: ['B', 'Take turns', true] },
          { n: 4, date: fri(2), story: 'Bedtime', plus: ['Y', 'Good night'] },
        ] },
      ] },
      { key: 'green', label: 'Green', lv: 'G', months: '다음 학기' },
    ],
  },
  littlebee: {
    key: 'littlebee', name: '데모 원어민 교실', plan: '토요일 원어민 수업 4주',
    span: [ymd(Y, new Date().getMonth(), 1).slice(0, 7), ymd(Y, new Date().getMonth(), 1).slice(0, 7)],
    weeks: [{ n: 1, date: sat(-1) }, { n: 2, date: sat(0) }, { n: 3, date: sat(1) }, { n: 4, date: sat(2) }],
  },
  ballet: { // 교육 > 체육. 모양은 data/ballet.js
    key: 'ballet', subj: 'pe', name: '데모 발레', place: '데모 문화센터', day: '일요일', time: '40분', term: '겨울', plan: '일요일 16:40 · 40분 수업',
    span: [ymd(Y, new Date().getMonth(), 1).slice(0, 7), ymd(Y, new Date().getMonth(), 1).slice(0, 7)],
    weeks: [{ n: 1, date: sun(-1) }, { n: 2, date: sun(0) }, { n: 3, date: sun(1) }, { n: 4, date: sun(2) }],
    past: [{ year: Y, term: '가을', span: [`${Y}-09`, `${Y}-11`], months: '9~11월', story: '데모 동화', weeks: [{ n: 1, date: `${Y}-09-06`, title: '지난 학기 1회' }, { n: 2, date: `${Y}-09-13`, title: '지난 학기 2회' }] }],
  },
};

// 더미 영어 목표. 모양은 data/goals.js와 같다.
export const goals = {
  title: '데모 루틴', basis: '데모 기준',
  areas: ['Listening', 'Speaking', 'Phonics', 'Reading', 'Writing', 'Vocabulary'].map((name, i) => ({
    key: name.toLowerCase(), name, goal: `데모 ${name} 목표`, stretch: '데모 도전 목표', day: '데모 일간 목표', week: '데모 주간 목표', month: '데모 월간 목표', freq: '매일 10분', how: ['데모로 하는 방법'], check: '데모 확인 방법', books: i === 4 ? [] : ['demo-kakao', 'demo-phonics'], none: '데모 교재 없음',
  })),
};

// 더미 수학. 모양은 data/math.js와 같다. 실제 관찰 기록은 넣지 않는다.
const demoPlay = (day, skill, title, range) => ({ day, skill, title, ...(range && { range }), how: `데모 ${title} 진행 방법`, ask: [`데모 ${title} 질문 하나`, '어떻게 알았어?'], see: `데모 ${title} 관찰 기준`, easy: '데모 쉽게', hard: '데모 어렵게' });
export const math = {
  year: 2027,
  areas: [{ key: 'n', name: '수와 수량' }, { key: 'r', name: '수 관계와 기초 연산' }, { key: 'g', name: '도형과 공간' }, { key: 'p', name: '규칙과 분류' }, { key: 'm', name: '측정과 비교' }, { key: 'd', name: '자료와 논리적 사고' }],
  skills: [
    { id: 'n.count', area: 'n', name: '데모 세기', range: [1, 10], ok: '데모 성공 기준' },
    { id: 'n.zero', area: 'n', name: '데모 0', range: [0, 0], pre: ['n.count'], ok: '데모 성공 기준' },
    { id: 'r.onemore', area: 'r', name: '데모 하나 더', range: [1, 10], pre: ['n.count'], ok: '데모 성공 기준' },
    { id: 'r.part5', area: 'r', name: '데모 가르기', range: [2, 5], pre: ['r.onemore'], ok: '데모 성공 기준' },
    { id: 'r.part10', area: 'r', name: '데모 가르기', range: [6, 10], pre: ['r.part5'], stretch: true, ok: '데모 성공 기준' },
    { id: 'g.plane', area: 'g', name: '데모 평면도형', ok: '데모 성공 기준' },
    { id: 'p.aab', area: 'p', name: '데모 규칙', ok: '데모 성공 기준' },
    { id: 'm.length', area: 'm', name: '데모 길이', ok: '데모 성공 기준' },
  ],
  baseline: [
    { skill: 'n.count', at: '2026-12', how: 'solo', range: [1, 7], ctx: '데모 블록', note: '데모 초기 관찰' },
    { skill: 'r.onemore', at: '2026-12', how: 'help', range: [3, 4], ctx: '데모 블록', note: '데모 초기 관찰' },
    { skill: 'g.plane', at: '2026-12', how: 'solo', ctx: '데모 도형', note: '데모 초기 관찰' },
  ],
  goals: [['데모 영역', '데모 항목', '데모 기본 목표', '데모 심화 목표']],
  quarters: [{ n: 1, num: '데모 1분기 수와 연산', think: '데모 1분기 사고력', check: '데모 분기 점검' }],
  routine: { mon: '데모 교구 놀이', tue: '', wed: '데모 사고력 놀이', thu: '', fri: '', sat: '데모 보드게임', sun: '데모 생활 수학' },
  series: { name: '데모 전집', brand: '데모 출판', note: '데모 구성', kit: ['데모 교구 세트: 데모 블록'], vols: [[1, '데모 첫째 권', '수 연산', '데모 숫자 0'], [2, '데모 둘째 권', '규칙·분류', '데모 규칙'], [3, '데모 셋째 권', '수 연산', '데모 더하기']], videos: { 1: [['데모 영상', 'https://example.com/v1', '데모 내용', true]] } },
  clips: { name: '데모 영상 목록', brand: '데모판', note: '데모 안내', levels: [{ n: 1, sub: '데모 5까지', list: [['데모 하나', 'Demo One', 'demo0000001', '데모 1 알기'], ['데모 둘', 'Demo Two', 'demo0000002', '데모 2 알기']] }, { n: 2, sub: '데모 10까지', list: [['데모 여섯', 'Demo Six', 'demo0000003', '데모 6 알기']] }] },
  books: [{ name: '데모 워크북', kind: '워크북', own: 'demo-workbook', note: '데모 메모' }],
  kit: [{ key: 'cube', name: '데모 큐브', tier: 'must', alt: '데모 대체물' }, { key: 'pattern', name: '데모 패턴 블록', tier: 'must', own: 'have', alt: '데모 색종이' }],
  months: [
    { m: 1, songs: ['Demo Song'], write: ['n.count', '데모 숫자 쓰기'], games: [['데모 보드게임', '데모 이유', 'demo-game'], ['데모 둘째 게임', '데모 둘째 이유']], num: '데모 0과 하나 더', think: '데모 규칙', pre: ['n.count'], kit: ['cube'], review: '데모 복습', stretch: '데모 심화', gate: ['n.zero', 'r.onemore'], gateNote: '데모 기준 설명', fallback: '데모 닿지 못하면', read: ['데모 0 알기'], vols: [1, 2], videos: ['Demo Zero'], life: ['데모 계단 세기', '데모 간식 나누기'],
      weeks: [
        { n: 1, plays: [{ ...demoPlay('mon', 'n.zero', '빈 접시', [0, 3]), need: '데모 접시', vols: [1] }, { ...demoPlay('wed', 'p.aab', '기차 따라 하기'), vols: [2] }] },
        { n: 2, plays: [demoPlay('mon', 'r.onemore', '하나 더', [1, 5]), demoPlay('wed', 'p.aab', '기차 잇기')] },
      ] },
    { m: 2, num: '데모 가르기', think: '데모 도형', pre: ['r.onemore'], kit: ['cube', 'pattern'], review: '데모 복습', stretch: '데모 심화', gate: ['r.part5'], fallback: '데모 닿지 못하면', read: ['데모 5 만들기'], life: ['데모 간식 나누기'],
      weeks: [
        { n: 1, plays: [demoPlay('mon', 'r.part5', '접시에 나누기', [3, 4]), demoPlay('wed', 'g.plane', '자유 구성')] },
        { n: 2, plays: [demoPlay('mon', 'r.part5', '숨긴 수', [4, 5]), demoPlay('wed', 'm.length', '대어 보기')] },
      ] },
  ],
};

// 한글(데모): 글자 몇 개. 아하 한글 만들기는 구매 전.
export const art = { plays: [{ name: '데모 모래놀이', tools: ['데모 모래'] }, { name: '데모 색칠', tools: ['데모 크레용', '데모 물감'] }], weeks: [['1주', '데모 모래', '데모 찍기'], ['2주', '데모 크레용', '데모 그리기']], weeksNote: '데모 예시', seasons: [['1~6월', '데모 친해지기', '데모 만지기'], ['7~12월', '데모 섞기', '데모 섞어 쓰기']], how: ['데모 방법'] };
export const hangul = {
  year: 2027,
  books: [{ key: 'sp', name: '데모 파닉스 한글', short: '데모 파닉스', own: true }, { key: 'ab', name: '데모 한글 배우기', short: '데모 배우기', own: true }, { key: 'am', name: '데모 한글 만들기', short: '데모 만들기', own: false }],
  steps: ['데모 교재에서 새 글자', '데모 배우기에서 같은 글자', '합쳐 읽기'],
  stages: [
    { n: 0, name: '준비', topics: [{ key: 'clap', name: '음절 박수', how: '데모 박수 치기', look: '데모 혼자 나눈다' }] },
    { n: 1, name: '모음', span: ['2027-01', '2027-03'], topics: [
      { ch: 'ㅏ', sound: '아', month: 1, in: { sp: 1, ab: 1, am: 1 }, words: ['아'] },
      { ch: 'ㅑ', sound: '야', month: 1, in: { sp: 1, ab: [1, '비교 ㅏ·ㅑ'], am: 1 }, words: ['야', '아야'] },
      { key: 'review', name: '모음 복습', month: 3, in: { sp: 1, ab: 1 }, words: ['아야'] },
    ] },
    { n: 2, name: '자음', span: ['2027-04', '2027-08'], topics: [
      { ch: 'ㄱ', sound: '그', month: 4, in: { sp: 2, ab: 2, am: 1 }, words: ['가', '아가', '야가'], read: '데모 기역 그림책' },
      { ch: 'ㄴ', sound: '느', month: 4, in: { sp: 2, ab: 2, am: 1 }, words: ['나', '가나'] },
    ] },
    { n: 3, name: '받침', span: ['2027-09', '2027-12'], topics: [
      { ch: 'ㄴ', sound: '은', month: 9, in: { sp: 3, ab: 3, am: 2 }, words: ['간', '안'] },
      { ch: 'ㄷ', sound: '읃', month: 11, in: { sp: 3 }, words: ['갇'] },
    ] },
    { n: 4, name: '복잡한 글자', stretch: true, topics: [{ ch: 'ㅟ', sound: '위', in: { ab: 4, am: 5 }, words: ['귀'] }] },
  ],
};
