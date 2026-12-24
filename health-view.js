// health-view.js — 건강 화면(#health)의 HTML. 자료와 기록을 받아 문자열을 돌려준다. 상태와 저장소를 모른다.
// 주소: #health(성장), #health/checks(검진·접종), #health/sick(아픈 기록), #health/care(시력·치아), #health/summary(병원용 요약).
// 클릭은 health-ui.js가 받는다: data-hadd(새 기록), data-hedit(고치기), data-hkind(곡선의 지표), data-hrange(곡선의 범위),
//   data-hcheck(받은 날 적기), data-hpast(묶음의 지난 것 모두 받음으로), data-hplan(계획에 넣기), data-hsick(새 아픈 기록), data-hsickedit(고치기),
//   data-hcare(새 시력·치아 기록, 값은 종류), data-hcareedit(고치기), data-hprint(인쇄).
//   건강 메모(.note)는 app.js의 메모 창이 연다.
import { KINDS, WHERE, LINES, CHECK_GROUPS, STATUS, allGrowth, growthRows, velocity, lookup, valueAt, pctLabel, spanLabel, daysBetween, checkRows, sickList, sickSummary, healthCard, careList } from './health.js';
import { RECS, ageMonths, ageLabel } from './recommend.js';
import { esc } from './edu-view.js';

const crumb = (href, up, title, desc) => `${href ? `<a class="back" href="${href}">‹ ${up}</a>` : '<span class="back"></span>'}<h1>${esc(title)}</h1>${desc ? `<span class="desc">${esc(desc)}</span>` : ''}`;
const dot = d => esc(d).replaceAll('-', '.');
const signed = d => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toFixed(1)}`;
const ago = (date, today) => { const d = daysBetween(date, today); return d === 0 ? '오늘' : d > 0 ? `${spanLabel(d)} 전` : ''; };
const PCT_HELP = '성별과 월령이 같은 아이 100명을 작은 순서로 세웠을 때의 자리. 50이 가운데';

// 지금 카드: 그 지표의 마지막 값, 백분위, 바로 앞 기록과의 차이. 키 카드에는 1년당 속도.
function card([kind, label, unit], rows, today) {
  const r = rows.findLast(x => x.val[kind] != null);
  if (!r) return `<article class="hcard"><h3>${label}</h3><p class="empty">기록 없음</p></article>`;
  const df = r.diff[kind], v = kind === 'height' ? velocity(rows) : null, u = unit && ` ${unit}`;
  return `<article class="hcard"><h3>${label}</h3><p class="hval"><b>${r.val[kind].toFixed(1)}</b>${u}</p>`
    + (r.pct[kind] != null ? `<p class="hpct" title="${PCT_HELP}">백분위 <b>${pctLabel(r.pct[kind])}</b></p>` : '')
    + (df ? `<p class="hdiff">${signed(df.d)}${u} · ${spanLabel(df.days)} 전보다</p>` : '')
    + (v != null ? `<p class="hdiff">1년에 ${v.toFixed(1)} cm 속도</p>` : '')
    + `<small>${dot(r.rec.date)}에 잼${ago(r.rec.date, today) && ` · ${ago(r.rec.date, today)}`}</small></article>`;
}

// 성장 곡선(SVG). 가로는 나이(개월), 세로는 값. 배경에 백분위 선, 그 위에 아이의 기록.
// ponytail: 점의 값은 <title>(마우스를 올리면 보인다)뿐이다. 폰에서는 아래 목록에서 본다. 눌러서 보이게 하려면 고른 점을 상태에 둔다.
const W = 720, H = 320, L = 40, R = 30, T = 12, B = 26;
function chart(rows, child, standard, kind, range, today) {
  const [, label, unit] = KINDS.find(k => k[0] === kind);
  const now = ageMonths(child.birth, today);
  const all = rows.filter(r => r.val[kind] != null && r.months != null).map(r => ({ x: daysBetween(child.birth, r.rec.date) / 30.4375, y: r.val[kind], r }));
  const x1 = now + (range === '2y' ? 6 : 12);
  const x0 = Math.max(0, range === '2y' ? now - 24 : Math.floor(Math.min(all[0]?.x ?? now, now - 12)));
  const pts = all.filter(p => p.x >= x0 && p.x <= x1);
  const months = Array.from({ length: Math.floor(x1) - Math.ceil(x0) + 1 }, (_, i) => Math.ceil(x0) + i);
  const lines = LINES.map(([p, z]) => ({ p, at: months.map(m => [m, lookup(standard, kind, child.gender, m)]).filter(([, lms]) => lms).map(([m, lms]) => [m, valueAt(z, lms)]) })).filter(l => l.at.length > 1);
  const ys = [...lines.flatMap(l => l.at.map(a => a[1])), ...pts.map(p => p.y)];
  if (!ys.length) return '<p class="empty">이 지표의 기록이 아직 없습니다.</p>';
  const step = [0.5, 1, 2, 5, 10, 20].find(s => (Math.max(...ys) - Math.min(...ys)) / s <= 7) ?? 50;
  let lo = Math.floor(Math.min(...ys) / step) * step, hi = Math.ceil(Math.max(...ys) / step) * step;
  if (hi === lo) { lo -= step; hi += step; }
  const sx = m => (L + (m - x0) / (x1 - x0) * (W - L - R)).toFixed(1), sy = v => (H - B - (v - lo) / (hi - lo) * (H - T - B)).toFixed(1);
  const xstep = x1 - x0 > 48 ? 12 : 6;
  let svg = '';
  for (let v = lo; v <= hi + 1e-9; v += step) svg += `<line class="ggrid" x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}"/><text class="gtick" x="${L - 6}" y="${+sy(v) + 4}" text-anchor="end">${+v.toFixed(1)}</text>`;
  for (let m = Math.ceil(x0 / xstep) * xstep; m <= x1; m += xstep) svg += `<line class="ggrid" x1="${sx(m)}" x2="${sx(m)}" y1="${T}" y2="${H - B}"/><text class="gtick" x="${sx(m)}" y="${H - 8}" text-anchor="middle">${m / 12}세</text>`;
  for (const l of lines) svg += `<polyline class="gline${l.p === 50 ? ' mid' : ''}" points="${l.at.map(([m, v]) => `${sx(m)},${sy(v)}`).join(' ')}"/><text class="gtick" x="${+sx(l.at.at(-1)[0]) + 4}" y="${+sy(l.at.at(-1)[1]) + 4}">${l.p}</text>`;
  if (pts.length > 1) svg += `<polyline class="gchild" points="${pts.map(p => `${sx(p.x)},${sy(p.y)}`).join(' ')}"/>`;
  for (const p of pts) svg += `<circle class="gpt" cx="${sx(p.x)}" cy="${sy(p.y)}" r="4.5"><title>${dot(p.r.rec.date)} · ${p.y.toFixed(1)}${unit}${p.r.pct[kind] != null ? ` · 백분위 ${pctLabel(p.r.pct[kind])}` : ''}</title></circle>`;
  return `<svg class="hsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label} 성장 곡선">${svg}</svg>${lines.length ? '<p class="empty">가는 선은 또래의 백분위(3, 10, 25, 50, 75, 90, 97). 굵은 선이 가운데(50)</p>' : ''}`;
}

// 기록 목록. 최근 것이 위. 저장된 기록의 줄은 누르면 고친다. 원본 자료의 줄은 고칠 수 없다.
function list(rows) {
  const head = rows.some(r => r.val.head != null);
  const cell = (r, k) => r.val[k] == null ? '' : `${r.val[k].toFixed(1)}${r.pct[k] != null ? `<small title="${PCT_HELP}">${pctLabel(r.pct[k])}</small>` : ''}`;
  const tr = r => `<tr${r.rec.src ? ' class="src"' : ` data-hedit="${esc(r.rec.id)}"`}><th scope="row">${r.rec.src ? `${dot(r.rec.date)} <span class="chip">원본</span>` : `<button type="button">${dot(r.rec.date)}</button>`}</th>`
    + `<td class="hx">${r.months != null ? ageLabel(r.months) : ''}</td><td>${cell(r, 'height')}</td><td>${cell(r, 'weight')}</td><td class="hx">${cell(r, 'bmi')}</td>${head ? `<td class="hx">${cell(r, 'head')}</td>` : ''}`
    + `<td class="hx">${WHERE.find(w => w[0] === r.rec.where)?.[1] ?? ''}</td><td class="hx hmemo">${esc(r.rec.memo ?? '')}</td></tr>`;
  return `<section class="hlist"><h2>기록 <small>${rows.length}번</small></h2><table><thead><tr><th scope="col">날짜</th><th scope="col" class="hx">나이</th><th scope="col">키 cm</th><th scope="col">몸무게 kg</th><th scope="col" class="hx">BMI</th>${head ? '<th scope="col" class="hx">머리둘레 cm</th>' : ''}<th scope="col" class="hx">잰 곳</th><th scope="col" class="hx">메모</th></tr></thead><tbody>${[...rows].reverse().map(tr).join('')}</tbody></table>`
    + `${rows.some(r => Object.values(r.pct).some(p => p != null)) ? '<p class="empty">값 옆의 작은 숫자는 백분위</p>' : ''}</section>`;
}

const TABS = [['', '성장'], ['checks', '검진·접종'], ['sick', '아픈 기록'], ['care', '시력·치아'], ['summary', '요약']];
const nav = path => `<nav class="mnav" aria-label="건강 화면">${TABS.map(([k, l]) => `<a href="#health${k && `/${k}`}"${k === path ? ' class="on" aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
const ym = d => d.slice(0, 7).replace('-', '.');

// 검진·접종. 줄을 누르면 받은 날을 적는다. 원본 자료의 줄은 고칠 수 없다. planned = 계획에 있는 항목의 제목들
function checksView(rows, planned) {
  const done = rows.filter(r => r.status === 'done').length, now = rows.filter(r => r.status === 'now').length;
  let html = `<div class="mhd"><div><h2>검진·접종</h2><p>${rows.length ? `받음 ${done} / ${rows.length}${now ? ` · 지금 받을 때 ${now}` : ''}` : '영유아 건강검진, 구강검진, 예방접종의 시기와 받은 날'}</p></div></div>`;
  if (!rows.length) return html + '<p class="empty hempty">설정에서 생년월일을 넣으면 검진과 접종 시기가 보입니다.</p>';
  const li = r => {
    const body = `<b>${esc(r.rec.title)}</b><small>${ym(r.start)} ~ ${ym(r.end)}</small><span class="hst">${r.status === 'done' && r.date ? `${dot(r.date)} 받음` : STATUS[r.status]}</span>`;
    return `<li class="hck ${r.status}">${r.src ? `<div class="hckrow">${body}<span class="chip">원본</span></div>` : `<button type="button" class="hckrow" data-hcheck="${esc(r.rec.title)}">${body}</button>`}`
      + `${(r.status === 'now' || r.status === 'soon' || r.status === 'later') && !planned.has(r.rec.title) ? `<button type="button" class="hckplan" data-hplan="${esc(r.rec.title)}">계획에 넣기</button>` : ''}</li>`;
  };
  for (const [g, label] of CHECK_GROUPS) {
    const list = rows.filter(r => r.group === g), past = list.filter(r => r.status === 'unknown').length;
    if (!list.length) continue;
    html += `<section class="hgroup"><header><h3>${label} <small>${list.filter(r => r.status === 'done').length} / ${list.length}</small></h3>${past ? `<button type="button" data-hpast="${g}">지난 것 모두 받음으로</button>` : ''}</header><ul>${list.map(li).join('')}</ul></section>`;
  }
  return html + '<p class="hnote">미확인은 기간이 지났고 받은 날을 적지 않은 것입니다. 시기는 생년월일로 계산했습니다. 접종 기록은 <a href="https://nip.kdca.go.kr" target="_blank" rel="noopener">예방접종도우미</a>에서 볼 수 있습니다.</p>';
}

// 아픈 기록. 최근 것이 위. 줄을 누르면 고친다.
function sickView(hp, today) {
  const list = sickList(hp), sum = sickSummary(hp, today);
  const li = r => {
    const days = r.end ? daysBetween(r.start, r.end) + 1 : 0;
    const facts = [r.temp != null && `${r.temp.toFixed(1)}℃`, r.clinic, r.dx, r.meds && `약: ${r.meds}`].filter(Boolean);
    return `<li><button type="button" data-hsickedit="${esc(r.id)}"><b>${esc(r.title)}</b><small>${dot(r.start)}${days > 1 ? ` ~ ${dot(r.end.slice(5))}` : ''}${days ? ` · ${days}일` : ''}</small>`
      + `${facts.length ? `<span>${facts.map(esc).join(' · ')}</span>` : ''}${r.memo ? `<span class="hmemo">${esc(r.memo)}</span>` : ''}</button></li>`;
  };
  return `<div class="mhd"><div><h2>아픈 기록</h2><p>${sum ? `올해 ${sum.year}번 · 마지막 ${dot(sum.last.start)} ${esc(sum.last.title)}` : '아플 때마다 증상, 병원, 약을 남깁니다'}</p></div><button type="button" data-hsick>+ 기록</button></div>`
    + (list.length ? `<ul class="hsick">${list.map(li).join('')}</ul>` : '<p class="empty hempty">아직 기록이 없습니다. 약 이름을 남겨 두면 다음에 같은 증상일 때 지난 처방을 볼 수 있습니다.</p>');
}

// 시력·치아. 구역 2개, 최근 것이 위. 줄을 누르면 고친다. 시력 줄에는 바로 앞 기록과의 차이.
const eyeText = (r, prev) => [['left', '왼쪽'], ['right', '오른쪽']].filter(([k]) => r[k] != null).map(([k, l]) => `${l} ${r[k]}${prev?.[k] != null && prev[k] !== r[k] ? ` <i>${r[k] > prev[k] ? '+' : '−'}${+Math.abs(r[k] - prev[k]).toFixed(2)}</i>` : ''}`).join(' · ');
const toothText = r => r.what?.length ? r.what.map(esc).join(' · ') : '치과';
function careView(hp, today) {
  const eye = careList(hp, 'eye'), tooth = careList(hp, 'tooth');
  const li = (r, title) => `<li><button type="button" data-hcareedit="${esc(r.id)}"><b>${title}</b><small>${dot(r.date)}${ago(r.date, today) && ` · ${ago(r.date, today)}`}${r.clinic ? ` · ${esc(r.clinic)}` : ''}</small>${r.memo ? `<span class="hmemo">${esc(r.memo)}</span>` : ''}</button></li>`;
  const part = (kind, label, list, row, empty) => `<section class="hcare"><header><h3>${label} <small>${list.length}번</small></h3><button type="button" data-hcare="${kind}">+ 기록</button></header>${list.length ? `<ul class="hsick">${list.map(row).join('')}</ul>` : `<p class="empty">${empty}</p>`}</section>`;
  return `<div class="mhd"><div><h2>시력·치아</h2><p>안과와 치과에 다녀온 날을 남깁니다</p></div></div>`
    + part('eye', '시력', eye, (r, i) => li(r, eyeText(r, eye[i + 1])), '아직 기록이 없습니다. 안과나 검진에서 잰 시력을 적어 보세요.')
    + part('tooth', '치아', tooth, r => li(r, toothText(r)), '아직 기록이 없습니다. 치과 검진, 불소 도포, 충치 치료를 적어 보세요.');
}

// 병원용 요약: 새 병원이나 응급실에서 보여 줄 한 장. 저장하는 것은 없고 있는 기록을 모은다. 인쇄하면 이 장만 나온다(style.css의 @media print).
function summaryView(source, progress, child, standard, ui, today) {
  const hp = progress.health, born = child.birth && child.birth <= today;
  const rows = growthRows(allGrowth(source, hp), child, standard).slice(-3).reverse();
  const from = new Date(Date.parse(today) - 365 * 86400000).toISOString().slice(0, 10);
  const sick = sickList(hp).filter(r => r.start >= from), checks = checkRows(ui.recs ?? RECS, child.birth, today, source, hp);
  const eye = careList(hp, 'eye')[0], tooth = careList(hp, 'tooth')[0], notes = (ui.notes ?? []).filter(n => n.category === 'health');
  const val = (r, k, u) => r.val[k] == null ? '' : `${r.val[k].toFixed(1)}${u}${r.pct[k] != null ? ` <small>백분위 ${pctLabel(r.pct[k])}</small>` : ''}`;
  const none = '<p class="empty">기록 없음</p>';
  const who = [{ M: '남', F: '여' }[child.gender], born && `${dot(child.birth)}생`, born && ageLabel(ageMonths(child.birth, today))].filter(Boolean).join(' · ');
  const names = list => list.map(r => esc(r.rec.title.split(' (')[0])).join(', ');
  return `<div class="mhd"><div><h2>병원용 요약</h2><p>새 병원이나 응급실에서 보여 줄 한 장</p></div><button type="button" data-hprint>인쇄</button></div>`
    + `<article class="hsum"><header><h2>${esc(child.name || '아이')}</h2><p>${who}</p><small>${dot(today)} 기준</small></header>`
    + `<section><h3>성장</h3>${rows.length ? `<table><tbody>${rows.map(r => `<tr><th scope="row">${dot(r.rec.date)}</th><td>${val(r, 'height', ' cm')}</td><td>${val(r, 'weight', ' kg')}</td><td>${r.val.bmi != null ? `BMI ${r.val.bmi.toFixed(1)}` : ''}</td></tr>`).join('')}</tbody></table>` : none}</section>`
    + `<section><h3>아픈 기록 <small>지난 1년 · ${sick.length}번</small></h3>${sick.length ? `<ul>${sick.map(r => `<li><b>${dot(r.start)}${r.end && r.end !== r.start ? ` ~ ${dot(r.end.slice(5))}` : ''} ${esc(r.title)}</b>${[r.temp != null && `${r.temp.toFixed(1)}℃`, r.dx, r.meds && `약: ${r.meds}`, r.clinic, r.memo].filter(Boolean).map(x => ` · ${esc(x)}`).join('')}</li>`).join('')}</ul>` : none}</section>`
    + `<section><h3>검진·접종</h3>${checks.length ? `<ul>${CHECK_GROUPS.map(([g, label]) => { const l = checks.filter(r => r.group === g), unknown = l.filter(r => r.status === 'unknown'), now = l.filter(r => r.status === 'now'); return `<li><b>${label}</b> 받음 ${l.filter(r => r.status === 'done').length} / ${l.length}${unknown.length ? ` · 미확인: ${names(unknown)}` : ''}${now.length ? ` · 받을 때: ${names(now)}` : ''}</li>`; }).join('')}</ul>` : none}</section>`
    + `<section><h3>시력·치아</h3>${eye || tooth ? `<ul>${eye ? `<li><b>시력</b> ${eyeText(eye)} · ${dot(eye.date)}</li>` : ''}${tooth ? `<li><b>치아</b> ${toothText(tooth)} · ${dot(tooth.date)}${tooth.memo ? ` · ${esc(tooth.memo)}` : ''}</li>` : ''}</ul>` : none}</section>`
    + `<section><h3>건강 메모</h3>${notes.length ? notes.map(n => `<h4>${esc(n.title)}</h4>${n.body ? `<p class="hbody">${esc(n.body)}</p>` : ''}`).join('') : '<p class="empty">메모 탭에 건강 메모(알레르기, 혈액형, 다니는 병원)를 쓰면 여기에 보입니다.</p>'}</section></article>`;
}

// 계획 탭 "이번 주" 카드에 붙는 건강 한 장(없으면 []). 받을 때인 검진이 먼저, 없으면 키·몸무게 잴 때.
export function healthWeekCard(source, progress, child, today, owner, recs = RECS) {
  const c = healthCard(recs, source, progress.health, child, today);
  return c ? [{ prog: '', cls: 'health', tag: ['건강', owner].filter(Boolean).join(' · '), title: c.title, sub: c.sub, href: c.href }] : [];
}

// source = 원본 자료(data의 health), child = 설정의 아이, standard = 기준표, today = 'YYYY-MM-DD'
// ui = { path: '' | 'checks' | 'sick' | 'care' | 'summary', kind: 곡선의 지표, range: 'all' | '2y', notes: 메모 전체, items: 계획 항목 전체, recs: 추천 항목(기본 RECS) }
export function renderHealth(source, progress, child, standard, ui = {}, today = '') {
  const path = TABS.some(t => t[0] === ui.path) ? ui.path : '';
  if (path) {
    const bar = crumb('#health', '건강', TABS.find(t => t[0] === path)[1], child.name);
    const body = path === 'checks' ? checksView(checkRows(ui.recs ?? RECS, child.birth, today, source, progress.health), new Set((ui.items ?? []).map(i => i.title)))
      : path === 'sick' ? sickView(progress.health, today) : path === 'care' ? careView(progress.health, today) : summaryView(source, progress, child, standard, ui, today);
    return { bar, html: nav(path) + body };
  }
  const rows = growthRows(allGrowth(source, progress.health), child, standard);
  const kind = KINDS.some(k => k[0] === ui.kind) ? ui.kind : 'height', range = ui.range === '2y' ? '2y' : 'all';
  const born = child.birth && child.birth <= today, hasStd = Object.keys(standard ?? {}).length > 0, last = rows.at(-1);
  const bar = crumb('', '', '건강', [child.name, born && ageLabel(ageMonths(child.birth, today))].filter(Boolean).join(' · '));
  let html = nav('') + `<div class="mhd"><div><h2>성장 기록</h2><p>${last ? `마지막 ${dot(last.rec.date)}${ago(last.rec.date, today) && ` · ${ago(last.rec.date, today)}`}` : '키와 몸무게를 잴 때마다 한 줄씩 남깁니다'}</p></div><button type="button" data-hadd>+ 기록</button></div>`;
  if (!rows.length) html += '<p class="empty hempty">아직 기록이 없습니다. + 기록으로 오늘 잰 키와 몸무게를 적어 보세요.</p>';
  else html += `<div class="hcards">${KINDS.map(k => card(k, rows, today)).join('')}</div>`;
  if (born) {
    html += `<section class="hchart"><header><nav class="units" aria-label="곡선의 지표">${KINDS.map(([k, l]) => `<button type="button" data-hkind="${k}"${k === kind ? ' class="on" aria-pressed="true"' : ''}>${l}</button>`).join('')}</nav>`
      + `<nav class="units minor" aria-label="곡선의 범위">${[['all', '전체'], ['2y', '최근 2년']].map(([k, l]) => `<button type="button" data-hrange="${k}"${k === range ? ' class="on" aria-pressed="true"' : ''}>${l}</button>`).join('')}</nav></header>${chart(rows, child, standard, kind, range, today)}</section>`;
  }
  if (rows.length) html += list(rows);
  const note = !hasStd ? '기준표를 아직 넣지 않아 백분위가 보이지 않습니다.' : !born || !child.gender ? '설정에서 생년월일과 성별을 넣으면 백분위가 보입니다.' : '<a href="https://knhanes.kdca.go.kr/knhanes/grtcht/main.do" target="_blank" rel="noopener">질병관리청 2017 성장도표</a> 기준. 진단이 아닙니다.';
  html += `<p class="hnote">${note}</p>`;
  const notes = (ui.notes ?? []).filter(n => n.category === 'health');
  if (notes.length) html += `<section class="hnotes"><h2>건강 메모 <small>${notes.length}개</small></h2>${notes.map(n => { const first = (n.body ?? '').split('\n')[0].trim(); return `<button type="button" class="note" data-id="${esc(n.id)}"><b>${esc(n.title)}</b>${first ? `<span>${esc(first)}</span>` : ''}</button>`; }).join('')}</section>`;
  return { bar, html };
}
