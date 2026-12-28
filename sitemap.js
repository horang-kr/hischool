// 사이트맵 (#sitemap): 앱의 모든 화면을 영역마다 카드 하나로. 자료가 없는 화면(프로그램, 수학, 한글, 영어 루틴)은 빠진다.
import { esc } from './edu-view.js';
import { isGame } from './edu.js';

// 카드 = [제목, 주소, 설명, 아래 링크 [이름, 주소]]
const card = ([title, href, desc, links = [], wide]) => `<div class="smcard${wide ? ' wide' : ''}"><a class="smh" href="${href}">${esc(title)} ›</a><small>${esc(desc)}</small>${links.filter(Boolean).length ? `<ul>${links.filter(Boolean).map(([n, h]) => `<li><a href="${h}">${esc(n)}</a></li>`).join('')}</ul>` : ''}</div>`;

export function renderSitemap({ programs = {}, math, goals, hangul, art, books = [] }) {
  const prog = k => programs[k] && [programs[k].name, `#${k}`];
  const games = books.filter(isGame), link = b => [[b.brand, b.name].filter(Boolean).join(' '), `#library/${b.key}`];
  const cards = [
    ['오늘', '#today', '과목마다 다음 할 것'],
    ['계획', '#plan', '한 해의 계획표', [['연간', '#plan/year'], ['월간', '#plan/month'], ['주간', '#plan/week']]],
    ['건강', '#health', '성장 기록과 곡선', [['검진·접종', '#health/checks'], ['아픈 기록', '#health/sick'], ['시력·치아', '#health/care'], ['병원용 요약', '#health/summary']]],
    ['교육', '#edu', '과목 카드와 주 담당', [['영어', '#en'], math && ['수학', '#math'], hangul && ['한글', '#ko'], art && ['미술', '#art'], Object.values(programs).some(p => p.subj === 'pe') && ['체육', '#pe']]],
    ['영어', '#en', '프로그램 진도표', [prog('kakao'), prog('egg'), prog('littlebee'), prog('glendoman'), prog('sight'), prog('laugh'), ['단어장', '#words'], ['사이트워드 단어장', '#words/sight'], goals && ['영어 루틴', '#goals']]],
    math && ['수학', '#math', '달마다 놀이와 루틴', [['계획', '#math/plan'], ['개념', '#math/skills'], ['수학특공대', '#math/books'], math.clips && [math.clips.name, '#math/clips'], ['자료', '#math/kit']]],
    hangul && ['한글', '#ko', '글자 진도표'],
    art && ['미술', '#art', '가진 교구로 하는 놀이'],
    Object.values(programs).some(p => p.subj === 'pe') && ['체육', '#pe', '체육 수업', Object.values(programs).filter(p => p.subj === 'pe').map(p => prog(p.key))],
    ['어린이집', '#daycare', '행사, 부모 일정, 반 친구 생일', [['행사', '#daycare/events'], ['부모 일정', '#daycare/parent'], ['생일', '#daycare/bday']]],
    ['체험', '#activity', '계절마다 다녀올 곳', [['여행', '#trip']]],
    ['메모', '#notes', '과목별 메모'],
    ['교육자료', '#library', `보유 도서 ${books.length - games.length}권`, books.filter(b => !isGame(b)).map(link), true],
    ['보드게임', '#library/game', `보유 ${games.length}개`, games.map(link), true],
  ];
  return { bar: `<a class="back" href="#more">‹ 더보기</a><h1>사이트맵</h1>`, html: `<section class="psec sitemap">${cards.filter(Boolean).map(card).join('')}</section>` };
}
