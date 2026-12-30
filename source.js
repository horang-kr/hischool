// source.js — 자료의 입구. ?demo는 data-demo.js, 원본(data/)이 있는 컴퓨터는 그것, 없는 기기는 드라이브에서 받아 둔 묶음(drive.js의 함께 쓰기)을 쓴다.
// 묶음 = { v: 1, data, words, covers: { '<data/covers/…>': 'data:…' } }. 이 기기의 캐시에 둔다.
export const demo = new URLSearchParams(globalThis.location?.search ?? '').has('demo');
const CACHE = 'hi.data', KEY = 'app-data.json';

export function parseBundle(text) {
  let b;
  try { b = JSON.parse(text); } catch { throw new Error('자료 파일이 깨졌다'); }
  if (b?.v !== 1 || !b.data?.programs || !b.covers) throw new Error('자료 파일의 모양이 다르다');
  return b;
}
export async function keepBundle(text) {
  parseBundle(text);
  await (await caches.open(CACHE)).put(KEY, new Response(text));
}
async function readBundle() {
  const hit = await (await caches.open(CACHE)).match(KEY);
  if (!hit) return {};
  const b = parseBundle(await hit.text()), url = {};
  for (const [path, d] of Object.entries(b.covers)) url[path] = URL.createObjectURL(await (await fetch(d)).blob());
  return JSON.parse(JSON.stringify({ data: b.data, words: b.words }), (k, v) => typeof v === 'string' && Object.hasOwn(url, v) ? url[v] : v); // 표지의 자리를 받아 둔 그림으로 바꾼다
}

const own = await import('./data/index.js').catch(err => { console.warn('자료 파일이 없다', err.message); return null; });
export const isSource = !demo && !!own;
const kept = demo || own ? {} : await readBundle().catch(err => { console.error(err); return {}; });
export const data = demo ? await import('./data-demo.js') : own ?? kept.data ?? {};
export const words = own || demo ? await import('./data/word-categories.js').catch(() => ({})) : kept.words ?? {};

// 다른 기기에 줄 묶음. 반 친구 생일(birthdays)은 뺀다
export async function makeBundle() {
  const { birthdays, ...rest } = data, body = JSON.stringify({ data: rest, words });
  const covers = {};
  for (const path of new Set(body.match(/data\/covers\/[^"\\]+/g))) {
    const res = await fetch(path);
    if (!res.ok) continue; // 없는 그림은 원본에서도 안 보인다
    const blob = await res.blob();
    covers[path] = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  }
  return `{"v":1,"covers":${JSON.stringify(covers)},${body.slice(1)}`;
}
