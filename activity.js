// activity.js — 체험 화면. 활동 안내(GUIDE)와 HTML. 항목을 받아 문자열을 돌려준다. 상태와 저장소를 모른다.
import { THEMES, monthSpan, isDayItem, isMonthRange, parseDate } from './roadmap.js';
import { esc } from './edu-view.js';

// 안내: 항목 제목에 이름이 들어 있으면 그 안내를 보인다("양평 딸기 따기"도 "딸기 따기"의 안내).
// ponytail: 제목으로 찾는다. 이름을 아주 다르게 바꾸면 안내가 안 보인다. 그때는 항목에 안내 키를 저장한다.
// place 하는 곳('home' 집에서, 'in' 밖에서 실내, 'both' 집·밖. 없으면 'out' 밖에서 실외), sum 한 줄, before 가기 전, go 가서 할 것, after 다녀와서, prep 챙길 것, tip 미리 알 것(없어도 됨), en 영어 한마디 [영어, 뜻].
export const GUIDE = {
  '눈썰매': { sum: '눈 위를 미끄러지며 빠르기와 균형을 느낀다.', before: '눈송이를 그리고, 추울 때 입는 옷을 하나씩 골라 본다.', go: ['완만한 유아 코스에서 어른과 함께 타기', '눈을 뭉치고 굴려 작은 눈사람 만들기', '눈 위에 발자국 찍고 크기 비교하기'], after: '내가 탄 썰매를 그리고 “무서웠어? 신났어?” 이야기 나누기.', prep: '방수 장갑과 부츠, 여벌 양말과 바지, 따뜻한 물', tip: '유아 코스가 있는지, 키나 나이 제한이 있는지 확인', en: [["It's cold!", '추워!'], ['One more time!', '한 번 더!']] },
  '떡국 만들기': { place: 'home', sum: '새해 음식을 만들고 한 살 더 먹는 뜻을 안다.', before: '새해에 하고 싶은 것 한 가지를 정한다.', go: ['떡과 달걀지단을 만지고 모양 말하기', '고명을 그릇에 올리기', '한복을 입고 세배하기'], after: '새해 약속을 그림으로 그려 냉장고에 붙이기.', prep: '떡국 떡, 달걀, 김, 한복', tip: '불을 쓰는 일은 어른이 한다. 떡은 작게 잘라 준다', en: [['Happy New Year!', '새해 복 많이 받아!'], ["It's yummy.", '맛있어.']] },
  '과학관': { place: 'in', sum: '만지고 눌러 보며 “왜 그럴까?”를 떠올린다.', before: '궁금한 것 한 가지를 정한다. 예: 공룡은 얼마나 커?', go: ['유아 체험관부터 가기', '직접 만지는 전시 3개만 골라 오래 하기', '제일 신기한 것 사진 찍기'], after: '찍은 사진을 보며 가족에게 설명하기.', prep: '간식, 물, 편한 신발', tip: '유아 체험관은 시간제 예약이 많다', en: [['What is this?', '이게 뭐야?'], ['Wow, look!', '와, 봐!']] },
  '빵 만들기': { place: 'home', sum: '가루가 반죽이 되고 빵이 되는 변화를 본다.', before: '제과점에 가서 좋아하는 빵을 골라 본다.', go: ['밀가루를 만져 보고 물 넣어 섞기', '반죽을 주무르고 모양 찍기', '구우며 부푸는 모습 보기'], after: '가족에게 “어서 오세요” 하며 빵집 놀이.', prep: '앞치마, 모양틀, 반죽 재료', tip: '알레르기가 있는 재료를 확인', en: [['Mix, mix, mix!', '섞자, 섞자!'], ['It smells good.', '냄새 좋다.']] },
  '딸기 따기': { place: 'in', sum: '딸기가 자라는 모습을 보고 직접 따서 먹는다.', before: '딸기를 반으로 잘라 속과 씨를 살펴본다.', go: ['꽃, 초록 딸기, 빨간 딸기 찾기', '다섯 개까지 세며 따기', '딴 딸기 맛보기'], after: '남은 딸기로 잼이나 우유 만들기.', prep: '여벌 옷, 물티슈, 담을 통', tip: '주말 예약이 빨리 찬다. 2월에 예약', en: [["It's red.", '빨개.'], ['I like strawberries.', '딸기 좋아.']] },
  '도서관 카드 만들기': { place: 'in', sum: '내 이름으로 책을 빌리고 돌려주는 약속을 배운다.', before: '도서관에서 지킬 약속 두 가지를 정한다.', go: ['내 카드 만들기', '읽고 싶은 책 3권 직접 고르기', '사서 선생님께 내밀고 빌리기'], after: '집에 책 자리를 만들고 돌려줄 날을 달력에 표시.', prep: '가족 확인 서류, 책가방', tip: '필요한 서류를 도서관에 확인. 유아 책 읽기 모임도 함께 알아본다', en: [['I want this book.', '이 책 볼래.'], ['Read it to me, please.', '읽어 주세요.']] },
  '봄 숲 산책': { sum: '봄 숲에서 새싹과 꽃, 작은 벌레를 찾는다.', before: '찾을 것 다섯 가지를 그림 카드로 만든다.', go: ['새싹, 꽃, 개미, 돌, 나뭇가지 찾기', '눈 감고 1분 동안 소리 듣기', '주운 꽃잎과 나뭇가지로 얼굴 꾸미기'], after: '가져온 나뭇잎을 종이에 붙여 봄 그림 만들기.', prep: '돋보기, 작은 봉투, 긴 바지, 물', tip: '유아숲체험원은 무료인 곳이 많다. 꺾지 않고 떨어진 것만 줍는다', en: [['I see a flower.', '꽃이 보여.'], ["It's so small.", '정말 작다.']] },
  '씨앗 심기': { place: 'home', sum: '씨앗을 심고 날마다 돌보며 자라는 것을 기다린다.', before: '꽃가게에서 씨앗을 직접 고르고 값을 낸다.', go: ['화분에 흙 담기', '손가락으로 구멍 내고 씨앗 넣기', '이름표를 붙이고 물 주기'], after: '일주일에 한 번 키를 재고 사진 찍기.', prep: '화분, 흙, 씨앗(강낭콩이나 방울토마토), 물뿌리개', tip: '싹이 빨리 나는 강낭콩이 좋다', en: [['Grow, grow!', '쑥쑥 자라라!'], ['Water, please.', '물 주세요.']] },
  '목장': { sum: '동물을 가까이서 보고 먹이를 준다.', before: '소, 양, 토끼의 울음과 먹이를 알아본다.', go: ['먹이 주기', '동물 걸음과 소리 흉내 내기', '우유로 치즈나 아이스크림 만들기'], after: '오늘 만난 동물을 점토로 만들기.', prep: '여벌 옷, 손 소독제, 모자', tip: '동물을 만진 뒤에는 꼭 비누로 손을 씻는다', en: [['The cow says moo.', '소는 음매 해.'], ['Can I feed it?', '먹이 줘도 돼요?']] },
  '가족 소풍': { sum: '도시락을 함께 싸고 바깥에서 하루를 보낸다.', before: '도시락 메뉴를 고르고 주먹밥을 함께 만든다.', go: ['돗자리 펴고 도시락 먹기', '공놀이, 비눗방울, 보물찾기', '가족사진 찍기'], after: '가족사진으로 “우리 가족” 책 한 장 만들기.', prep: '돗자리, 도시락, 공, 비눗방울, 모자', tip: '비가 오면 거실에 돗자리를 펴고 실내 소풍', en: [["Let's go on a picnic!", '소풍 가자!'], ['I love my family.', '우리 가족 사랑해.']] },
  '감자 캐기': { sum: '흙 속에서 자라는 먹을거리를 찾아낸다.', before: '“감자는 어디에서 자랄까?” 그려 본다.', go: ['줄기를 잡고 당겨 보기', '손과 호미로 흙 파기', '큰 감자와 작은 감자 줄 세우기'], after: '캔 감자를 쪄 먹고, 잘라서 감자 도장 찍기.', prep: '장화, 장갑, 여벌 옷, 모자', tip: '농장마다 시기가 다르다. 5월에 예약', en: [['Dig, dig, dig!', '파자, 파자!'], ['Big potato, small potato.', '큰 감자, 작은 감자.']] },
  '시장 장보기': { sum: '살 것을 정하고 값을 내고 인사한다.', before: '살 것 세 가지를 그림으로 그려 쪽지를 만든다.', go: ['쪽지를 보고 직접 찾기', '“얼마예요?” 묻고 돈 내기', '과일과 생선 이름 말하기'], after: '산 재료로 간식을 만들고 가게 놀이 하기.', prep: '그림 쪽지, 장바구니, 천 원짜리 몇 장', tip: '붐비지 않는 오전이 좋다', en: [['How much is it?', '얼마예요?'], ['Thank you. Bye!', '고맙습니다. 안녕히 계세요!']] },
  '물놀이': { sum: '물에서 첨벙이며 몸을 쓰고 물놀이 약속을 익힌다.', before: '준비 운동과 “어른과 함께” 약속을 연습한다.', go: ['얕은 물에서 첨벙첨벙 걷기', '뜨는 것과 가라앉는 것 찾기', '물총으로 과녁 맞히기'], after: '욕조에서 뜨고 가라앉는 실험 한 번 더.', prep: '구명조끼, 래시가드, 모자, 선크림, 큰 수건', tip: '늘 손이 닿는 거리에 어른이 있는다. 30분마다 쉬기', en: [['Splash, splash!', '첨벙첨벙!'], ['Does it float?', '이거 물에 떠?']] },
  '수목원': { sum: '나무와 잎의 모양을 비교하고 그늘의 시원함을 느낀다.', before: '집 앞 나뭇잎 두 장을 비교해 본다.', go: ['동그란 잎, 길쭉한 잎, 뾰족한 잎 찾기', '나무를 안아 보고 껍질 만지기', '매미 소리 듣고 찾아보기'], after: '주운 잎에 종이를 대고 색연필로 문지르기.', prep: '모자, 물, 벌레 기피제, 종이와 색연필', tip: '여름에는 오전이 시원하다. 예약제인 곳이 있다', en: [['This leaf is round.', '이 잎은 동그래.'], ['Hug the tree!', '나무를 안아 줘!']] },
  '수족관': { place: 'in', sum: '바다 동물의 모양과 움직임을 살핀다.', before: '꼭 만나고 싶은 바다 동물 세 가지를 고른다.', go: ['고른 동물 찾아 표시하기', '물고기처럼 헤엄치는 흉내 내기', '제일 큰 것과 제일 작은 것 찾기'], after: '종이 접시로 물고기를 만들어 방 안 수족관 꾸미기.', prep: '찾기 카드, 얇은 겉옷', tip: '더운 날이나 비 오는 날에 좋다. 평일이나 개장 시간이 한산하다', en: [['The fish is swimming.', '물고기가 헤엄쳐.'], ["It's a big shark!", '큰 상어다!']] },
  '교통공원': { sum: '신호등과 건널목에서 안전하게 걷는 법을 익힌다.', before: '빨간불과 초록불 놀이(멈춰, 걸어)를 한다.', go: ['건널목에서 멈추고, 살피고, 건너기', '교통 표지판 찾기', '꼬마 자동차나 자전거 타기'], after: '집에 테이프로 길을 만들어 자동차 놀이.', prep: '헬멧, 편한 신발, 물', tip: '안전 교육은 미리 예약해야 하는 곳이 많다', en: [['Red means stop.', '빨간불은 멈춰.'], ['Green means go.', '초록불은 가.']] },
  '한옥 마을': { sum: '옛날 집과 옷, 놀이를 몸으로 만난다.', before: '우리 집과 옛날 집의 다른 점을 그림책에서 찾는다.', go: ['기와, 마루, 온돌, 장독 찾기', '투호, 제기차기, 널뛰기 해 보기', '한복 입고 사진 찍기'], after: '상자로 기와집을 만들고 공기나 딱지로 놀기.', prep: '한복, 편한 신발, 물', tip: '추석 무렵에는 무료 전통놀이 행사가 많다', en: [['This is an old house.', '이건 옛날 집이야.'], ["Let's play!", '놀자!']] },
  '송편 만들기': { place: 'home', sum: '추석 음식을 빚으며 명절의 뜻을 안다.', before: '보름달을 보고 소원을 하나 빈다.', go: ['색색 반죽 주무르기', '깨와 콩 넣고 반달 모양 빚기', '쪄서 가족과 나누기'], after: '남은 색 점토로 내 송편 가게 열기.', prep: '쌀가루 반죽, 소(깨, 콩), 앞치마', tip: '떡은 작게 잘라 천천히 먹는다', en: [['Happy Chuseok!', '즐거운 추석!'], ['I made it.', '내가 만들었어.']] },
  '고구마 캐기': { sum: '덩굴을 따라가며 고구마를 캐고 수확의 기쁨을 안다.', before: '봄에 캔 감자와 무엇이 다를지 이야기한다.', go: ['덩굴 당겨 보기', '흙을 살살 파서 고구마 꺼내기', '세어 보고 무거운 것 들어 보기'], after: '군고구마를 굽고 덩굴로 왕관이나 줄넘기 만들기.', prep: '장화, 장갑, 여벌 옷, 담을 상자', tip: '9월에 예약. 비 온 다음 날은 피한다', en: [['Pull, pull!', '당겨, 당겨!'], ["It's heavy.", '무거워.']] },
  '가을 숲': { sum: '단풍과 열매를 모으며 색의 변화를 본다.', before: '봄 숲 사진을 다시 보고 무엇이 달라졌을지 맞혀 본다.', go: ['빨강, 노랑, 갈색 잎 모으기', '낙엽 밟고 던지기', '도토리와 솔방울 세기'], after: '낙엽으로 동물 얼굴 만들기.', prep: '작은 봉투, 긴 바지, 겉옷', tip: '봄과 같은 숲에 가면 계절이 바뀐 것을 알기 쉽다. 도토리는 놀고 나서 다람쥐에게 돌려준다', en: [['Yellow leaf, red leaf.', '노란 잎, 빨간 잎.'], ['Crunch, crunch!', '바스락바스락!']] },
  '어린이박물관': { place: 'in', sum: '직접 만지고 만들며 옛이야기와 문화를 만난다.', before: '누리집 사진을 보고 하고 싶은 것 두 가지를 고른다.', go: ['고른 전시 두 곳을 천천히 하기', '역할 놀이와 만들기 하기', '나오기 전에 한 번 더 하고 싶은 곳 가기'], after: '상자에 내 보물을 담아 “내 박물관” 열기.', prep: '간식, 물, 여벌 양말', tip: '회차별 예약이 많다. 추운 날에 좋다', en: [['Can I touch it?', '만져도 돼요?'], ['This is my favorite.', '이게 제일 좋아.']] },
  '여름방학': { place: 'both', sum: '집에서 쉬며 물, 얼음, 여행으로 여름을 즐긴다.', before: '방학 달력을 만들고 하고 싶은 것 다섯 가지에 스티커를 붙인다.', go: ['하루는 멀리: 물놀이나 1박 여행', '하루는 실내: 수족관이나 도서관', '하루는 집: 얼음 녹이기, 물감 놀이, 거실 캠핑', '하루는 만남: 할머니, 할아버지나 친구와 놀기'], after: '조개껍데기, 표, 사진을 모아 “나의 여름” 상자 만들기.', prep: '방학 달력과 스티커, 물놀이 용품, 모자, 선크림', tip: '방학 날짜가 나오면 먼저 쉬는 날을 맞춘다. 숙소는 5~6월에 예약. 자고 일어나는 시간은 평소와 같게', en: [["It's hot!", '더워!'], ["Let's go to the beach!", '바다에 가자!']] },
  '겨울방학': { place: 'both', sum: '따뜻한 집과 눈밭을 오가며 쉬고 새 학기를 준비한다.', before: '방학 달력을 만들고 하고 싶은 것 다섯 가지에 스티커를 붙인다.', go: ['하루는 눈밭: 눈썰매나 눈사람 만들기', '하루는 실내: 박물관이나 어린이 공연', '하루는 집: 이불 동굴에서 책 열 권 읽기, 호떡 굽기', '하루는 정리: 작아진 옷과 장난감 나누기'], after: '겨울 사진 열 장으로 “나의 겨울” 책 만들기.', prep: '방학 달력과 스티커, 장갑, 여벌 양말, 읽을 책', tip: '방학 날짜가 나오면 먼저 쉬는 날을 맞춘다. 공연은 1월에 예약. 3월 새 학기 준비물도 이때 확인', en: [["It's snowing!", '눈이 와!'], ['I love winter.', '겨울이 좋아.']] },
  '크리스마스': { place: 'both', sum: '트리를 꾸미고 마음을 담은 선물을 나눈다.', before: '고마운 사람 한 명을 정한다.', go: ['트리 장식 만들어 걸기', '불빛 구경 다녀오기', '캐럴에 맞춰 종 흔들기'], after: '한 해 체험 사진을 보며 제일 좋았던 것 뽑기.', prep: '색종이, 방울, 따뜻한 겉옷', tip: '불빛 축제는 저녁에 춥다. 일찍 다녀온다', en: [['Merry Christmas!', '메리 크리스마스!'], ['This is for you.', '이거 네 선물이야.']] },
  '카드 부치기': { place: 'in', sum: '카드를 써서 우체국에서 부치고 닿기를 기다린다.', before: '누구에게 보낼지 정하고 그림과 이름을 쓴다.', go: ['봉투에 주소 쓰는 것 보기', '창구에서 우표를 사서 붙이기', '우체통에 직접 넣기'], after: '카드가 닿으면 전화해서 “받았어요?” 묻기.', prep: '카드, 봉투, 스티커, 받을 사람 주소', tip: '크리스마스 일주일 전에는 부친다', en: [['To Grandma.', '할머니께.'], ['I miss you.', '보고 싶어요.']] },
};

export const guideOf = title => GUIDE[Object.keys(GUIDE).find(k => title.includes(k))];

// 하는 곳. 항목에 고른 값(item.place)이 먼저, 없으면 안내의 값, 그것도 없으면 밖에서 실외(out).
// 아이콘은 Lucide(https://lucide.dev)의 house, building, tree-deciduous 모양이다. ISC License, Copyright (c) Lucide Contributors.
const PLACE = {
  home: ['집에서', '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
  in: ['밖에서 · 실내', '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8.5 7h.01M15.5 7h.01M8.5 12h.01M15.5 12h.01"/>'],
  out: ['밖에서 · 실외', '<path d="M8 19a4 4 0 0 1-2.24-7.32A3.5 3.5 0 0 1 9 6.03V6a3 3 0 1 1 6 0v.04a3.5 3.5 0 0 1 3.24 5.65A4 4 0 0 1 16 19Z"/><path d="M12 19v3"/>'],
};
export const placeOf = item => item.place ?? guideOf(item.title)?.place ?? 'out';
const placesOf = item => placeOf(item) === 'both' ? ['home', 'in', 'out'] : [placeOf(item)];
export const placeIcons = item => placesOf(item).map(k => `<svg class="pl" viewBox="0 0 24 24" role="img" aria-label="${PLACE[k][0]}">${PLACE[k][1]}</svg>`).join('');
const placeLabel = item => placeOf(item) === 'both' ? '집·밖' : PLACE[placeOf(item)][0];

// 위치를 시·군·구까지만: '파라다이스시티, 인천 중구 영종해안남로…' → '파라다이스시티, 인천 중구'. 끝의 (장소 이름)은 남긴다. 전체 주소는 지도 링크가 쓴다.
export const shortPlace = s => s.replace(/((?:^|[\s,])(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|충청|전북|전남|전라|경북|경남|경상|제주)\S*(?:\s+\S+[시군구](?=\s|$))+)\s.*?(\s*\([^)]*\))?$/, '$1$2');

// 처음 보일 해: 계획 탭에서 보던 해. 그 해에 체험이 없으면 그 뒤 가장 가까운 해.
export function activityYear(items, year) {
  if (items.some(i => monthSpan(i, year))) return year;
  const ys = items.map(i => parseDate(i.start).y).sort((a, b) => a - b);
  return ys.find(y => y > year) ?? year;
}

// 그 해의 체험을 달 순서로. [{ item, from, to }]
export const activityList = (items, year) => items.map(item => ({ item, ...monthSpan(item, year) })).filter(a => a.from != null)
  .sort((a, b) => a.from - b.from || a.item.start.localeCompare(b.item.start));

// 체험 카드 하나. next = '다음 체험' 표시를 붙일 항목 id.
const row = (label, html) => html ? `<dt>${label}</dt><dd>${html}</dd>` : '';
// 날짜로 정한 항목(하루·며칠)의 짧은 날짜. 1박 여행은 들어가는 날만, 2박 이상은 10/8~10/10.
export const dayLabel = item => {
  const d = parseDate(item.start), e = parseDate(item.end);
  const oneNight = item.theme === 'trip' && Date.parse(item.end) - Date.parse(item.start) === 864e5;
  return isDayItem(item) || oneNight ? `${d.m + 1}/${d.d}` : `${d.m + 1}/${d.d}~${e.m + 1}/${e.d}`;
};
const when = ({ item, from, to }) => isDayItem(item) || !isMonthRange(item) ? dayLabel(item) : from === to ? `${from + 1}월` : `${from + 1}~${to + 1}월`;
const card = (a, next) => {
  const { item } = a, t = THEMES.find(t => t.key === item.theme), g = guideOf(item.title);
  return `<article class="act ${t ? `t-${t.key}` : 'activity'}${item.done ? ' done' : ''}${item.id === next ? ' next' : ''}"><header><b class="am">${when(a)}</b><span class="chip pg">${t?.label ?? '체험'}</span><span class="apl">${placeIcons(item)}${placeLabel(item)}</span>${item.id === next ? '<span class="anx">다음 체험</span>' : ''}<label class="gck wkn"><input type="checkbox" data-act="${esc(item.id)}" aria-label="${esc(item.title)} 다녀옴"${item.done ? ' checked' : ''}></label></header>`
    + `<h3>${esc(item.title)}</h3>${g ? `<p class="as">${g.sum}</p><ul class="ago">${g.go.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}`
    + `<dl>${row('위치', item.location && `<a href="https://map.naver.com/p/search/${encodeURIComponent(item.location)}" target="_blank" rel="noreferrer" title="${esc(item.location)}">${esc(shortPlace(item.location))}</a>`)}${g ? row('가기 전', g.before) + row('다녀와서', g.after) + row('챙길 것', g.prep) + row('미리 알 것', g.tip) + row('영어 한마디', g.en.map(([en, ko]) => `<p><q>${en}</q> ${ko}</p>`).join('')) : ''}${row('메모', esc(item.memo))}</dl>`
    + `<button type="button" class="aed" data-id="${esc(item.id)}">기록·수정</button></article>`;
};

// 체험 화면. items = 체험 항목, theme = 분류 고르기('' 전체), seasonOf(달) = [클래스, 이름, 아이콘].
export function renderActivities(items, year, theme, seasonOf, today) {
  const all = activityList(items, year), done = all.filter(a => a.item.done).length;
  const todo = all.filter(a => !a.item.done && a.item.end >= today);
  const next = (todo.find(a => a.item.start >= today) ?? todo[0])?.item.id; // 안 한 것 가운데 가장 가까운 체험. 여러 달 이어지는 것(문화센터)보다 앞으로 갈 곳이 먼저다
  const groups = []; // 이어지는 같은 계절끼리. 12월은 1~2월과 따로 맨 끝에 온다
  for (const a of all.filter(a => !theme || a.item.theme === theme)) {
    const s = seasonOf(a.from), g = groups.at(-1);
    if (g?.s === s && !(a.from === 11 && g.list[0].from < 2)) g.list.push(a); else groups.push({ s, list: [a] });
  }
  const span = l => { const ms = l.map(a => a.from + 1), lo = Math.min(...ms), hi = Math.max(...ms); return lo === hi ? `${lo}월` : `${lo}~${hi}월`; };
  const btn = (k, l, n) => `<button type="button" class="t-${k}${k === theme ? ' on' : ''}" data-theme="${k}">${l}<small>${n}</small></button>`;
  const nav = `<nav class="units">${btn('', '전체', all.length)}${THEMES.map(t => [t, all.filter(a => a.item.theme === t.key).length]).filter(([, n]) => n).map(([t, n]) => t.key === 'trip' ? `<a class="t-trip" href="#trip">여행 ›<small>${n}</small></a>` : btn(t.key, t.label, n)).join('')}<button type="button" class="aadd">+ 체험 추가</button></nav>`;
  const body = groups.map(({ s: [key, name, icon], list }) => `<h2 class="asn ${key}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${name}<small>${span(list)}</small></h2><div class="acts">${list.map(a => card(a, next)).join('')}</div>`).join('');
  return {
    bar: `<a class="back" href="#more">‹ 더보기</a><h1>체험</h1><div class="prog activity"><span>다녀온 곳 ${done}/${all.length}</span><div class="pbar"><i style="width:${all.length ? Math.round(done / all.length * 100) : 0}%"></i></div></div>`,
    // 연도: PC는 위 막대의 것을 쓰고, 위 막대가 없는 폰은 여기 것을 쓴다
    html: `<div class="year-nav ynav"><button type="button" data-ystep="-1" aria-label="이전 해">‹</button><span>${year}</span><button type="button" data-ystep="1" aria-label="다음 해">›</button></div>` + nav + (body || `<p class="empty">${year}년 체험 없음</p>`),
  };
}

// 여행 화면(#trip). 체험 > 여행. 여행(theme 'trip') 항목을 해마다 묶어 날짜 순서로. 해는 최근 해가 위.
export function renderTrips(items, today) {
  const trips = items.filter(i => i.theme === 'trip'), done = trips.filter(i => i.done).length;
  const years = [...new Set(trips.map(i => parseDate(i.start).y))].sort((a, b) => b - a);
  const body = years.map(y => { const list = activityList(trips, y).filter(a => parseDate(a.item.start).y === y); return `<h2 class="asn">${y}년<small>${list.length}곳</small></h2><div class="acts">${list.map(a => card(a, '')).join('')}</div>`; }).join('');
  return {
    bar: `<a class="back" href="#activity">‹ 체험</a><h1>여행</h1><div class="prog activity"><span>다녀온 곳 ${done}/${trips.length}</span><div class="pbar"><i style="width:${trips.length ? Math.round(done / trips.length * 100) : 0}%"></i></div></div>`,
    html: `<nav class="units"><button type="button" class="aadd">+ 여행 추가</button></nav>` + (body || '<p class="empty">여행 없음</p>'),
  };
}
