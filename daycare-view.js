// daycare-view.js — 어린이집 화면(#daycare). 그 해의 행사(분류 캡슐), 부모 일정(참여 체크), 반 친구 생일. 항목을 받아 문자열을 돌려준다. 상태와 저장소를 모른다.
import { esc } from './edu-view.js';
import { isDayItem, parseDate, DAYCARE_THEMES } from './roadmap.js';

const md = s => { const d = parseDate(s); return `${d.m + 1}/${d.d}`; };
const when = i => isDayItem(i) ? md(i.start) : `${md(i.start)}~${md(i.end)}`;

// 일정 표. 누르면 편집창(.dcrow[data-id]). 지난 일정은 흐리게.
// 행사는 제목 앞에 분류 캡슐, 부모 일정은 오른쪽에 참여 체크(item.done, 체험의 다녀옴과 같은 data-act 저장).
const table = (title, id, list, today, parent) => `<section class="hlist dcl" id="${id}"><h2>${title} <small>${parent ? `참여 ${list.filter(i => i.done).length}/` : ''}${list.length}개</small><button type="button" class="aadd" data-add="${parent ? 'parent' : ''}" aria-label="${title} 추가">+ 추가</button></h2>`
  + (list.length ? `<table><tbody>${list.map(i => {
    const th = !parent && DAYCARE_THEMES.find(t => t.key === i.theme);
    const ck = parent ? `<td class="dck"><label class="gck wkn"><input type="checkbox" data-act="${esc(i.id)}" aria-label="${esc(i.title)} 참여"${i.done ? ' checked' : ''}></label></td>` : '';
    return `<tr class="dcrow${i.end < today ? ' past' : ''}" data-id="${esc(i.id)}"><th scope="row">${when(i)}</th><td>${th ? `<span class="chip t-${th.key}">${th.label}</span>` : ''}<b>${esc(i.title)}</b>${i.memo ? `<small>${esc(i.memo.split('\n')[0])}</small>` : ''}</td>${ck}</tr>`;
  }).join('')}</tbody></table>` : '<p class="empty">없음</p>')
  + '</section>';

// items = 어린이집 항목 전부, year = 학년도(그 해 3월 ~ 다음 해 2월), name = 그 해 어린이집 이름, birthdays = [['MM-DD', 이름]], child = 우리 아이 이름
export function renderDaycare(items, year, name, birthdays = [], child = '', today) {
  const mine = items.filter(i => i.start <= `${year + 1}-02-29` && i.end >= `${year}-03-01`).sort((a, b) => a.start.localeCompare(b.start)); // 학년도와 겹치는 일정
  const parent = mine.filter(i => i.theme === 'parent'), events = mine.filter(i => i.theme !== 'parent');
  const bday = birthdays.length ? `<section class="hlist dcl" id="dc-bday"><h2>생일 <small>${birthdays.length}명</small></h2><table><tbody>${birthdays.map(([d, n]) => `<tr${child && n.includes(child) ? ' class="me"' : ''}><th scope="row">${+d.slice(0, 2)}/${+d.slice(3)}</th><td>${esc(n)}</td></tr>`).join('')}</tbody></table></section>` : '';
  const period = `${year}.3~${year + 1}.2${name ? ` · ${esc(name)}` : ''}`; // PC는 화면 막대, 폰은 본문의 연도 옮기기에 보인다
  return {
    bar: `<a class="back" href="#more">‹ 더보기</a><h1>어린이집</h1><span class="desc">${period}</span>`,
    html: `<div class="year-nav ynav"><button type="button" data-ystep="-1" aria-label="이전 해">‹</button><span>${period.replace(' · ', '<br>')}</span><button type="button" data-ystep="1" aria-label="다음 해">›</button></div><div class="dccols">${table('행사', 'dc-events', events, today)}${table('부모 일정', 'dc-parent', parent, today, true)}</div>` + bday, // 왼쪽 행사, 오른쪽 부모 일정
  };
}
