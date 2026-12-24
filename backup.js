// backup.js — JSON 내보내기로 받은 파일을 다시 불러온다. 저장은 store.js의 함수만 쓴다.

const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
const hasIds = list => Array.isArray(list) && list.every(x => isObject(x) && typeof x.id === 'string' && x.id);

// 파일 글자를 읽어 { data } 또는 { error }. 저장을 바꾸기 전에 모양을 모두 확인한다.
export function parseBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { return { error: 'JSON 파일이 아니다' }; }
  if (!isObject(d)) return { error: '하이스쿨 백업 파일이 아니다' };
  if (!hasIds(d.items)) return { error: '항목(items)이 없거나 깨졌다' };
  if (!hasIds(d.notes)) return { error: '메모(notes)가 없거나 깨졌다' };
  if (!isObject(d.settings)) return { error: '설정(settings)이 없다' };
  if (!isObject(d.progress)) return { error: '진도(progress)가 없다' };
  return { data: { items: d.items, notes: d.notes, settings: d.settings, progress: d.progress } };
}

// 확인 창에 보일 한 줄
export const backupSummary = d => `항목 ${d.items.length}개, 메모 ${d.notes.length}개, 진도 ${Object.keys(d.progress).length}묶음`;

// 저장 내용을 data로 바꾼다. 백업에 없는 항목과 메모는 지운다.
// ponytail: 항목마다 저장 함수를 부른다(localStorage에서는 목록을 매번 다시 쓴다). 항목이 수천 개가 되면 store에 한꺼번에 쓰는 함수를 둔다.
export async function restore(store, data) {
  const swap = async (now, next, save, del) => {
    const keep = new Set(next.map(x => x.id));
    for (const x of next) await save(x);
    for (const x of now) if (!keep.has(x.id)) await del(x.id);
  };
  await swap(await store.listItems(), data.items, store.saveItem, store.deleteItem);
  await swap(await store.listNotes(), data.notes, store.saveNote, store.deleteNote);
  await store.saveSettings(data.settings);
  await store.saveProgress(data.progress);
}
