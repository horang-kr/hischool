// sheet.js — 앱 기록을 표(시트)로 바꾸고 엑셀 파일로 만든다. DOM 없음. 드라이브가 이 엑셀을 구글 시트로 바꾼다(drive.js).
import { CATEGORIES, THEMES, DAYCARE_THEMES } from './roadmap.js';
import { WHERE } from './health.js';

const label = (list, key) => list.find(x => x.key === key)?.label ?? key ?? '';
const LEVELS = ['미확인', '이해', '따라 말하기', '자발적 사용'];
const byDate = i => (a, b) => String(a[i]).localeCompare(String(b[i]));

// 값 하나를 한 줄로. 어떤 기록도 빠지지 않게 "기록 전체" 시트에 쓴다
function* flat(v, path) {
  if (v && typeof v === 'object' && Object.keys(v).length) for (const [k, x] of Object.entries(v)) yield* flat(x, path ? `${path}.${k}` : k);
  else yield [path, v && typeof v === 'object' ? JSON.stringify(v) : v];
}

// 진도 키 → 사람이 읽는 자리. 모르는 모양은 그대로 둔다. 'u1-d2' Unit 1 Day 2 | '2026봄-w3' 2026봄 3회 | 'w3' 3회
export const placeName = k => k.replace(/^u(\d+)-d(\d+)$/, 'Unit $1 Day $2').replace(/^m(\d+)-w(\d+)\/(.+)$/, (_, m, w, d) => `${m}월 ${w}주 ${{ mon: '월', tue: '화', wed: '수', thu: '목', fri: '금', sat: '토', sun: '일' }[d] ?? d}`).replace(/^(?:(.+)-)?w(\d+)$/, (_, t, n) => `${t ? `${t} ` : ''}${n}회`);

// data = { items, notes, settings, progress }, src = { books, programs, health }. 시트마다 { name, rows: [머리, ...줄] }
export function recordTables(data, { books = [], programs = {}, health = {} } = {}) {
  const p = data.progress, h = p.health ?? {}, out = [];
  const add = (name, head, rows) => rows.length && out.push({ name, rows: [head, ...rows] });
  add('일정', ['영역', '분류', '제목', '시작', '끝', '완료', '장소', '메모'], data.items.map(i => [label(CATEGORIES, i.category), i.theme ? label(i.category === 'daycare' ? DAYCARE_THEMES : THEMES, i.theme) : '', i.title, i.start, i.end, i.done ? '완료' : '', i.location ?? '', i.memo ?? '']).sort(byDate(3)));
  const keys = new Set([...Object.keys(p.books ?? {}), ...Object.keys(p.buy ?? {}), ...(p.added ?? []).map(b => b.key)]), all = [...books, ...(p.added ?? [])];
  add('책 구매와 처분', ['이름', '브랜드', '구매 시기', '금액', '구매처', '처분한 날', '메모'], [
    ...[...keys].map(k => { const b = all.find(x => x.key === k), y = p.buy?.[k] ?? {}; return [b?.name ?? k, b?.brand ?? '', y.at ?? '', y.price ?? '', y.from ?? '', p.books?.[k] ?? '', b?.memo ?? '']; }),
    ...(p.wish ?? []).map(w => [w.name, w.brand ?? '', '사고 싶음', '', '', '', w.memo ?? ''])]);
  const lists = [...Object.entries(p).filter(([k, v]) => programs[k] && v && typeof v === 'object').map(([k, v]) => [programs[k].name, v]), ['수학', p.math?.done], ['한글', p.ko?.done], ['워크북', p.solved]];
  add('수업과 진도', ['이름', '자리', '체크한 날'], lists.flatMap(([name, v]) => Object.entries(v ?? {}).map(([k, d]) => [name, placeName(k), typeof d === 'string' ? d : JSON.stringify(d)])));
  add('성장', ['날짜', '키(cm)', '몸무게(kg)', '머리둘레(cm)', '잰 곳', '메모'], [...(health.growth ?? []), ...(h.growth ?? [])].map(g => [g.date, g.height ?? '', g.weight ?? '', g.head ?? '', WHERE.find(w => w[0] === g.where)?.[1] ?? '', g.memo ?? '']).sort(byDate(0)));
  add('검진과 접종', ['이름', '받은 날'], Object.entries({ ...health.checks, ...h.checks }).map(([k, d]) => [k, d || '날짜 모름']));
  add('아픈 기록', ['시작', '끝', '제목', '체온', '병원', '진단', '약', '메모'], (h.sick ?? []).map(s => [s.start, s.end ?? '', s.title, s.temp ?? '', s.clinic ?? '', s.dx ?? '', s.meds ?? '', s.memo ?? '']).sort(byDate(0)));
  add('시력과 치아', ['날짜', '종류', '왼쪽', '오른쪽', '한 일', '병원', '메모'], (h.care ?? []).map(c => [c.date, c.kind === 'eye' ? '시력' : '치아', c.left ?? '', c.right ?? '', (c.what ?? []).join(', '), c.clinic ?? '', c.memo ?? '']).sort(byDate(0)));
  add('영어 단어', ['단어', '이해도', '적은 날'], Object.entries(p.words ?? {}).map(([w, v]) => typeof v === 'string' ? [w, LEVELS[1], v] : [w, LEVELS[v.lv] ?? v.lv, v.at ?? '']));
  add('메모', ['영역', '제목', '내용'], data.notes.map(n => [label(CATEGORIES, n.category), n.title ?? '', n.body ?? '']));
  add('기록 전체', ['자리', '값'], [...flat(data, '')]);
  return out;
}

// ---- 엑셀(xlsx) ---- 압축하지 않은 zip 안의 XML 몇 개. 라이브러리 없이 만든다
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc32 = bytes => { let c = -1; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = [];
  let at = 0;
  const le = (...f) => { const b = new Uint8Array(f.reduce((n, [s]) => n + s, 0)), v = new DataView(b.buffer); let o = 0; for (const [s, x] of f) { if (s === 2) v.setUint16(o, x, true); else v.setUint32(o, x, true); o += s; } return b; };
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text), same = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 33], [4, crc32(d)], [4, d.length], [4, d.length], [2, n.length], [2, 0]]; // 33 = 1980-01-01
    dir.push(le([4, 0x02014b50], [2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), n);
    parts.push(le([4, 0x04034b50], ...same), n, d);
    at += 30 + n.length + d.length;
  }
  const size = dir.reduce((n, b) => n + b.length, 0);
  return new Blob([...parts, ...dir, le([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0])]);
}
const xml = s => String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const colName = i => (i > 25 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
const wide = s => [...String(s)].reduce((n, c) => n + (c > '\u00ff' ? 2 : 1), 0);
// 글은 모두 글로 넣는다(inlineStr). "="로 시작해도 수식이 되지 않는다
const cell = (v, r, c, head) => v === '' || v == null ? '' : typeof v === 'number' && Number.isFinite(v) ? `<c r="${colName(c)}${r}"${head}><v>${v}</v></c>` : `<c r="${colName(c)}${r}" t="inlineStr"${head}><is><t xml:space="preserve">${xml(String(v).slice(0, 32000))}</t></is></c>`;
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', MAIN = `${NS}spreadsheetml/2006/main`, REL = `${NS}officeDocument/2006/relationships`;
export function xlsx(tables) {
  const sheet = ({ rows }) => `${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${rows[0].map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="${Math.min(50, 3 + Math.max(...rows.slice(0, 300).map(r => wide(r[c] ?? ''))))}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => cell(v, i + 1, c, i ? '' : ' s="1"')).join('')}</row>`).join('')}</sheetData></worksheet>`;
  return zip([
    ['[Content_Types].xml', `${HEAD}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tables.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${HEAD}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${tables.map((t, i) => `<sheet name="${xml(t.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${HEAD}<Relationships xmlns="${NS}package/2006/relationships">${tables.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${tables.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...tables.map((t, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(t)]),
  ]);
}
