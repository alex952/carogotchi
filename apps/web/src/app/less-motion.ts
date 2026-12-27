/** «Menos movimiento»: a preference of this device, which never leaves it (E01-REQ-61). */
const KEY = 'less-motion';

export function prefersLessMotion(): boolean {
  try {
    return localStorage.getItem(KEY) === 'true';
  } catch {
    // The browser may refuse its storage: the preference then lasts as long as the page.
    return isLessMotion();
  }
}

/** The style sheet reads the class. */
export function applyLessMotion(on = prefersLessMotion()): void {
  document.documentElement.classList.toggle(KEY, on);
}

export function setLessMotion(on: boolean): void {
  applyLessMotion(on);
  try {
    if (on) localStorage.setItem(KEY, 'true');
    else localStorage.removeItem(KEY);
  } catch {
    // See `prefersLessMotion`.
  }
}

const isLessMotion = () => document.documentElement.classList.contains(KEY);
