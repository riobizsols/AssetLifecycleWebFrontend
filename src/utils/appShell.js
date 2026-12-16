const SHELL_KEY = 'alm-app-shell';

/** Mark that this browser tab is running inside the normal app chrome (sidebar/header). */
export function markAppShellActive() {
  try {
    sessionStorage.setItem(SHELL_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function isAppShellActive() {
  try {
    return sessionStorage.getItem(SHELL_KEY) === '1';
  } catch {
    return false;
  }
}
