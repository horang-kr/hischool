// drive.js — 앱 기록을 구글 드라이브에 저절로 백업한다. 파일은 "JSON 내보내기"와 같은 모양이라 "불러오기"로 되돌린다.
// 권한은 drive.file: 이 앱이 만든 파일만 본다. 폴더 "하이스쿨 백업"에 날짜와 기기마다 파일 하나(hi-backup-날짜-기기.json).
// 책 목록과 커리큘럼 원본은 tools/backup-data.py가 만든 data/backup.zip을 hi-data-날짜.zip으로 올린다(다시 만든 때만).
// 같은 내용을 사람이 보는 구글 시트 하나로도 둔다. 늘 같은 시트를 새 내용으로 바꾼다(시트에서 고친 것은 덮인다. 지난 모습은 시트의 버전 기록에 있다).
// 기기 이름(id)이 다르면 파일도 다르다: 다른 브라우저나 기록을 지운 브라우저가 좋은 백업을 덮지 못한다.
import { CLIENT_ID, getUser, loadScript } from './auth.js';
import { xlsx } from './sheet.js';
import { build, clearLost, lastAt, lostList, merge, parseShare, record, sameData, sameLog, shareText } from './share.js';

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER = '하이스쿨 백업', SOURCE = 'data/backup.zip', KEY = 'hi.drive', TOKEN = 'hi.drive.token';

const readJson = (box, key) => { try { return JSON.parse(box.getItem(key)); } catch { return null; } };
// { on, id: 기기 이름, at: 마지막 백업 시각, hash: 그때 기록의 지문, src: 올린 원본 묶음이 만들어진 시각, size와 srcSize: 그 크기(바이트), files와 total: 폴더의 파일 수와 크기, sheet: 시트에 넣은 내용의 표시, sheetId: 구글 시트 }
export const driveState = () => readJson(localStorage, KEY) ?? {};
const setState = patch => localStorage.setItem(KEY, JSON.stringify({ ...driveState(), ...patch }));

export const localDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fileName = (day, id) => `hi-backup-${day}-${id}.json`;
const SHEET = 'application/vnd.google-apps.spreadsheet', XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const sheetName = id => `하이스쿨 자료와 기록 (자동 백업 ${id})`;
const sha = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');

// ---- 드라이브 ----
async function send(token, url, opt = {}) {
  const res = await fetch(url, { ...opt, headers: { Authorization: `Bearer ${token}`, ...opt.headers } });
  if (res.ok) return res;
  const body = await res.text();
  const err = new Error(/accessNotConfigured|SERVICE_DISABLED/.test(body) ? '구글 클라우드에서 Google Drive API를 켜야 한다' : `드라이브 응답 ${res.status}`);
  err.status = res.status;
  console.error(body);
  throw err;
}
const call = async (...a) => (await send(...a)).json();
const find = async (token, q) => (await call(token, `${API}?${new URLSearchParams({ q: `${q} and trashed = false`, fields: 'files(id)', orderBy: 'createdTime' })}`)).files[0]?.id;
const post = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// 그날 파일이 있으면 내용을 바꾸고 없으면 만든다. 올라간 크기가 다르면 실패로 본다.
// 5MB가 넘으면 한 번에 올리는 길을 못 쓴다(구글 문서). 올릴 주소를 먼저 받아 거기에 보낸다.
// as = 드라이브에 둘 모양. 구글 시트면 드라이브가 엑셀을 시트로 바꾸므로 크기를 견주지 않는다.
export async function upload(token, name, body, type = 'application/json', as = type) {
  const { size } = new Blob([body]);
  const folder = await find(token, `name = '${FOLDER}' and mimeType = 'application/vnd.google-apps.folder'`)
    ?? (await call(token, `${API}?fields=id`, post({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }))).id;
  const id = await find(token, `name = '${name}' and '${folder}' in parents`)
    ?? (await call(token, `${API}?fields=id`, post({ name, parents: [folder], mimeType: as }))).id;
  let url = `${UP}/${id}?uploadType=media&fields=id,size,md5Checksum`, method = 'PATCH';
  if (size > 5e6) {
    const res = await send(token, `${UP}/${id}?uploadType=resumable&fields=id,size,md5Checksum`, { method, headers: { 'Content-Type': 'application/json', 'X-Upload-Content-Type': type }, body: '{}' });
    const to = res.headers.get('Location');
    if (to) { url = to; method = 'PUT'; } // 브라우저가 주소를 못 읽으면 한 번에 올려 본다. 덜 올라가면 아래 크기 검사가 잡는다
  }
  const done = await call(token, url, { method, headers: { 'Content-Type': type }, body });
  if (as === type && Number(done.size) !== size) throw new Error('올라간 크기가 다르다');
  return { size, folder, id, md5: done.md5Checksum };
}

// 백업 폴더에 쌓인 파일 수와 크기. ponytail: 1000개까지만 센다(하루 두 개씩 1년 넘게). 넘으면 nextPageToken으로 이어 읽는다
async function folderUse(token, folder) {
  const { files } = await call(token, `${API}?${new URLSearchParams({ q: `'${folder}' in parents and trashed = false`, fields: 'files(size)', pageSize: 1000 })}`);
  return { files: files.length, total: files.reduce((n, f) => n + Number(f.size ?? 0), 0) };
}
export const sizeLabel = n => n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))}KB` : `${(n / 1e6).toFixed(1)}MB`;

// ---- 허용(토큰) ---- 약 1시간 간다. 새로 받을 때 구글 창이 잠깐 열려서 사용자가 누른 순간에만 부른다.
const savedToken = () => { const t = readJson(sessionStorage, TOKEN); return t && t.until > Date.now() ? t.token : null; };
const dropToken = () => sessionStorage.removeItem(TOKEN);
let asking; // 백업과 함께 쓰기가 같은 순간에 불러도 창은 하나만 연다
const askToken = () => asking ??= openToken().finally(() => { asking = null; });
function openToken() {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) return reject(new Error('구글에 연결하지 못했다'));
    google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: SCOPE, prompt: '', login_hint: getUser()?.email,
      callback: r => {
        if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return reject(new Error('드라이브 권한을 허용하지 않았다'));
        sessionStorage.setItem(TOKEN, JSON.stringify({ token: r.access_token, until: Date.now() + (r.expires_in - 60) * 1000 }));
        resolve(r.access_token);
      },
      error_callback: e => reject(new Error(e.type === 'popup_failed_to_open' ? '구글 창이 막혔다. 팝업을 허용한다' : '구글 창이 닫혔다')),
    }).requestAccessToken();
  });
}

// 원본 묶음이 만들어진 시각. 없으면(만든 적 없음, 서버가 답하지 않음) null
const sourceStamp = () => fetch(SOURCE, { method: 'HEAD', cache: 'no-store' }).then(r => r.ok ? r.headers.get('Last-Modified') : null, () => null);

// ---- 백업 ---- snapshot() = 지금 기록 { items, notes, settings, progress }. tables(기록) = 시트에 넣을 표들. onChange(상태) = 화면 갱신.
export function initDrive({ snapshot, tables, onChange }) {
  let busy = false, error = '', dirty = false, asked = false;
  const status = () => ({ ...driveState(), busy, error, dirty });
  const tell = () => onChange(status());

  // ask = 사용자가 누른 순간이라 구글 창을 열어도 된다. force = 바뀐 것이 없어도 올린다.
  async function run({ ask = false, force = false } = {}) {
    if (busy || !driveState().on && !force) return;
    busy = true;
    try {
      let token = savedToken() ?? (ask ? await askToken() : null); // 기다리기 전에 창을 연다(누른 순간을 놓치면 막힌다)
      const data = await snapshot(), text = JSON.stringify(data), hash = await sha(text), src = await sourceStamp();
      const changed = hash !== driveState().hash, newSource = src && src !== driveState().src;
      const mark = `${hash} ${src ?? driveState().src ?? ''}`, newSheet = mark !== driveState().sheet;
      dirty = !!(changed || newSource || newSheet);
      if ((dirty || force) && token) {
        if (!data.items.length) throw new Error('기록이 비어 있어 올리지 않았다');
        const id = driveState().id ?? Math.random().toString(36).slice(2, 6).padEnd(4, '0');
        tell();
        let folder;
        if (changed || force) {
          const up = await upload(token, fileName(localDay(new Date()), id), text);
          setState({ on: true, id, at: new Date().toISOString(), hash, size: up.size });
          folder = up.folder;
        }
        if (newSource) {
          const res = await fetch(SOURCE, { cache: 'no-store' });
          if (!res.ok) throw new Error('원본 묶음을 읽지 못했다');
          const made = res.headers.get('Last-Modified');
          const up = await upload(token, `hi-data-${localDay(new Date(made))}.zip`, await res.blob(), 'application/zip');
          setState({ src: made, at: new Date().toISOString(), srcSize: up.size });
          folder = up.folder;
        }
        if (newSheet || force) {
          const up = await upload(token, sheetName(id), xlsx(await tables(data)), XLSX, SHEET);
          setState({ sheet: mark, sheetId: up.id, at: new Date().toISOString() });
          folder = up.folder;
        }
        setState(await folderUse(token, folder).catch(() => ({}))); // 못 세어도 백업은 된 것이다
        dirty = false; error = '';
      }
    } catch (err) {
      console.error(err);
      if (err.status === 401) dropToken();
      error = err.message;
    } finally { busy = false; tell(); }
  }

  const { on } = driveState();
  if (on) loadScript().catch(() => {}).then(() => run());
  else tell();
  setInterval(run, 60_000); // 저장하는 곳이 여러 군데라 저장마다 부르지 않고 1분마다 지문을 견준다
  document.addEventListener('visibilitychange', () => { if (document.hidden) run(); });
  // 허용이 끝났고 오늘 백업이 없으면, 이 화면에서 처음 누를 때 한 번만 다시 받는다
  document.addEventListener('click', e => {
    const s = driveState();
    if (asked || busy || !dirty || !s.on || savedToken() || s.at && localDay(new Date(s.at)) === localDay(new Date()) || e.target.closest?.('[data-drive]')) return;
    asked = true;
    run({ ask: true });
  }, true);

  return {
    status,
    prepare: () => loadScript().catch(() => {}), // 켜기 단추를 보일 때 미리 받아 둔다
    backup: () => run({ ask: true, force: true }), // 켜기와 "지금 백업"
    off() { setState({ on: false }); dropToken(); error = ''; tell(); },
  };
}

// 상태 한 줄
export function driveLabel({ on, at, busy, error, dirty }) {
  if (busy) return '드라이브 백업 중';
  if (error) return `드라이브 백업 안 됨: ${error}`;
  if (!on) return '드라이브 백업 꺼짐';
  const d = new Date(at), when = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `드라이브 백업 ${when}${dirty ? ' · 새 기록 있음' : ''}`;
}

// ---- 함께 쓰기 ---- 두 기기의 기록을 드라이브의 파일 하나로 맞춘다. 합치는 규칙은 share.js.
// 기기마다 전체 기록(log)을 갖고 있어서, 두 기기가 같은 순간에 올려 하나가 덮여도 덮인 기기가 다음에 다시 올린다.
const SHARE = 'hi.share';
export const SHARE_FILE = '함께 쓰는 기록 (지우지 않는다).json';
// { on, dev: 기기 이름, log, md5: 마지막으로 본 공유 파일의 지문, synced: 그때까지의 시각, at: 맞춘 때 }
const shareState = () => readJson(localStorage, SHARE) ?? {};
const setShare = patch => localStorage.setItem(SHARE, JSON.stringify({ ...shareState(), ...patch }));

// snapshot() = 지금 기록. apply(기록) = 저장하고 다시 그린다. blocked() = 창이 열려 있거나 글을 쓰는 중.
export function initShare({ snapshot, apply, blocked, onChange }) {
  let busy = false, error = '', asked = false;
  const status = () => { const { on, at, log = {}, synced = 0 } = shareState(); return { on, at, busy, error, waiting: !!on && !savedToken(), dirty: lastAt(log) > synced, lost: on ? lostList(log) : [] }; };
  const tell = () => onChange(status());
  // 이 기기에서 바뀐 것을 적는다. 인터넷이 없어도 1분마다 적어야 고친 시각이 맞다. 처음 붙는 기기는 공유 파일을 본 뒤에 적는다
  async function note(join) {
    const { log = {}, dev, synced = 0 } = shareState();
    return record(log, await snapshot(), dev, Date.now(), { join, synced });
  }

  // force = 사용자가 단추를 눌렀다. 창이 열려 있어도 맞춘다.
  async function run({ ask = false, force = false } = {}) {
    if (busy || !shareState().on && !force || !force && blocked()) return;
    busy = true;
    try {
      const token = savedToken() ?? (ask ? await askToken() : null); // 기다리기 전에 창을 연다
      if (!shareState().dev) setShare({ dev: Math.random().toString(36).slice(2, 8).padEnd(6, '0') });
      if (shareState().log) setShare({ log: await note(false) });
      if (!token) return;
      const { files } = await call(token, `${API}?${new URLSearchParams({ q: `name = '${SHARE_FILE}' and trashed = false`, fields: 'files(id,md5Checksum)', orderBy: 'createdTime' })}`);
      const file = files[0], fresh = file && file.md5Checksum !== shareState().md5;
      const remote = fresh ? parseShare(await (await send(token, `${API}/${file.id}?alt=media`)).text()) : null;
      if (!force && blocked()) return; // 받는 사이에 쓰기 시작했다
      // 여기부터 저장까지는 네트워크를 기다리지 않는다. 그 사이에 누른 체크가 끼어들지 않는다
      const data = await snapshot(), join = !shareState().log && !!remote && Object.keys(remote).length > 0;
      const mine = await note(join), log = remote ? merge(mine, remote) : mine, next = build(log);
      if (!sameData(next, data)) await apply(next); // 기록을 먼저, log를 나중에: 중간에 멈춰도 받은 것을 지운 것으로 보지 않는다
      setShare({ on: true, log });
      let md5 = file?.md5Checksum;
      if (!file || (remote ? !sameLog(log, remote) : lastAt(log) > (shareState().synced ?? 0))) ({ md5 } = await upload(token, SHARE_FILE, shareText(log)));
      setShare({ md5, synced: lastAt(log), at: new Date().toISOString() });
      error = ''; asked = false;
    } catch (err) {
      console.error(err);
      if (err.status === 401) dropToken();
      error = err.message;
    } finally { busy = false; tell(); }
  }

  if (shareState().on) loadScript().catch(() => {}).then(() => run());
  else tell();
  setInterval(run, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !savedToken()) asked = false; run(); });
  // 허용(약 1시간)이 끝났으면 화면을 처음 누를 때 다시 받는다
  document.addEventListener('click', e => {
    if (asked || busy || !shareState().on || savedToken() || e.target.closest?.('[data-share], [data-drive]')) return;
    asked = true;
    run({ ask: true });
  }, true);

  return {
    status,
    sync: () => run({ ask: true, force: true }), // 켜기와 "지금 맞추기"
    off() { setShare({ on: false }); error = ''; tell(); },
    clearLost() { const { log = {}, dev } = shareState(); setShare({ log: clearLost(log, dev, Date.now()) }); tell(); run(); },
  };
}

export function shareLabel({ on, at, busy, error, waiting, dirty }) {
  if (busy) return '함께 쓰기 맞추는 중';
  if (error) return `함께 쓰기 안 됨: ${error}`;
  if (!on) return '함께 쓰기 꺼짐';
  const d = new Date(at), when = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `함께 쓰기 ${when}${waiting ? ' · 누르면 다시 연결' : dirty ? ' · 보낼 기록 있음' : ''}`;
}
