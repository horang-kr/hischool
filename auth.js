// auth.js — 구글 로그인(Google Identity Services). 누구인지 확인해 이름과 이메일만 이 기기에 기억한다.
// 화면을 잠그지 않는다: 자료가 이 기기에만 있어 막을 것이 없다. 드라이브 백업(drive.js)이 같은 CLIENT_ID를 쓴다.

// 구글 웹 클라이언트 ID(….apps.googleusercontent.com)는 data/config.js에 둔다(git 제외). 없으면 로그인 단추가 안 나온다.
// PICKER_KEY = 다른 계정이 공유받은 파일을 고르는 창(Google Picker)의 API 키. 없으면 그 단추가 안 나온다.
export const { CLIENT_ID = '', PICKER_KEY = '' } = await import('./data/config.js').catch(() => ({}));

const KEY = 'hi.user';
const SCRIPT = 'https://accounts.google.com/gsi/client';

// 구글이 준 ID 토큰(JWT)에서 이름과 이메일을 읽는다.
// ponytail: 서명은 확인하지 않는다. 이름 표시에만 쓰므로 충분하다. 서버가 이 값을 믿어야 하면 그때 서버에서 확인한다.
export function userFromToken(token) {
  const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); // atob만 쓰면 한글이 깨진다
  const { sub, name, email } = JSON.parse(new TextDecoder().decode(bytes));
  return { sub, name: name || email, email };
}

export function getUser() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}

let ready; // 스크립트는 로그인 단추를 처음 그릴 때 한 번만 읽는다
export const loadScript = () => ready ??= new Promise((resolve, reject) => {
  if (window.google?.accounts?.id) return resolve();
  const s = Object.assign(document.createElement('script'), { src: SCRIPT, async: true, onload: resolve, onerror: () => { s.remove(); ready = null; reject(new Error('구글 로그인 스크립트를 못 읽음')); } });
  document.head.append(s);
});

// el 안에 구글이 만든 로그인 단추를 넣는다. 로그인하면 onLogin()
export async function showLoginButton(el, onLogin) {
  await loadScript();
  google.accounts.id.initialize({
    client_id: CLIENT_ID,
    callback: ({ credential }) => {
      localStorage.setItem(KEY, JSON.stringify(userFromToken(credential)));
      onLogin();
    },
  });
  google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'ko' });
}

export function logout() {
  localStorage.removeItem(KEY);
  window.google?.accounts?.id.disableAutoSelect();
}
