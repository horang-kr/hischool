// store.js — 이 기기의 저장소(localStorage). 다른 기기와 맞추는 일은 drive.js의 함께 쓰기가 한다.
// 모든 함수는 async. 호출부는 저장소 종류를 모른다.

const KEYS = { items: 'hi.items', notes: 'hi.notes', settings: 'hi.settings', progress: 'hi.progress' };

export const DEFAULT_SETTINGS = {
  child: { name: '', gender: '', birth: '' },
  categories: ['health', 'meal', 'edu', 'activity', 'daycare'],
  planView: '', // 계획 탭의 첫 화면: '' 연간, 'month' 월간, 'week' 주간
  owners: { health: '', meal: '', edu: '', daycare: '', activity: '', en: '', math: '', ko: '', art: '', pe: '' }, // 과목 5개 + 교육 세부 과목(영어, 수학, 한글, 미술, 체육)
};

const isList = Array.isArray;
const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);

// 저장된 값이 없거나 깨졌으면 fallback(). 깨진 데이터는 덮어쓰지 않고 옮겨 둔다.
// 옮기기가 실패하면 원본을 그대로 두고 fallback()으로 시작한다.
function read(key, isValid, fallback) {
  const raw = localStorage.getItem(key);
  if (raw == null) return fallback();
  let parsed;
  try { parsed = JSON.parse(raw); } catch {}
  if (isValid(parsed)) return parsed;
  try {
    localStorage.setItem(`${key}.corrupt.${Date.now()}`, raw);
    localStorage.removeItem(key);
  } catch {}
  return fallback();
}

function readList(key) { return read(key, isList, () => []); }

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value)); // 용량 초과 등이면 throw → 호출부가 alert
}

function upsert(key, obj) {
  const list = readList(key);
  const i = list.findIndex(x => x.id === obj.id);
  if (i === -1) list.push(obj);
  else list[i] = obj;
  write(key, list);
}

function remove(key, id) {
  write(key, readList(key).filter(x => x.id !== id));
}

export async function listItems() { return readList(KEYS.items); }
export async function saveItem(item) { upsert(KEYS.items, item); }
export async function deleteItem(id) { remove(KEYS.items, id); }
export async function listNotes() { return readList(KEYS.notes); }
export async function saveNote(note) { upsert(KEYS.notes, note); }
export async function deleteNote(id) { remove(KEYS.notes, id); }

// 빠진 필드는 기본값으로 채운다 (v1.5 이전 후에도 안전)
export async function getSettings() {
  const s = read(KEYS.settings, isObject, () => ({}));
  return {
    ...s, // updatedAt 등 저장된 다른 필드는 그대로 보존
    child: { ...DEFAULT_SETTINGS.child, ...(isObject(s.child) ? s.child : {}) },
    // 어린이집 줄이 생기기 전에 저장한 설정(owners에 daycare가 없다)이면 어린이집 줄을 켠다
    categories: isList(s.categories) && s.categories.length ? (isObject(s.owners) && !('daycare' in s.owners) ? [...s.categories, 'daycare'] : s.categories) : [...DEFAULT_SETTINGS.categories],
    owners: { ...DEFAULT_SETTINGS.owners, ...(isObject(s.owners) ? s.owners : {}) },
  };
}
export async function saveSettings(settings) { write(KEYS.settings, settings); }

// 프로그램 진도. 모양은 edu.js의 progress 설명.
export async function getProgress() { return read(KEYS.progress, isObject, () => ({})); }
export async function saveProgress(progress) { write(KEYS.progress, progress); }
