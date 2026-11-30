const KEY = 'crossover.swipeHint.v1';

/** True once the visitor has made their first swipe on this device. False when storage is missing or blocked. */
export function hintSeen(): boolean {
  try {
    return globalThis.localStorage.getItem(KEY) === '1';
  } catch { return false; }
}

/** Remembers that the first-swipe hint has done its job. No-ops when storage is missing or blocked. */
export function markHintSeen(): void {
  try {
    globalThis.localStorage.setItem(KEY, '1');
  } catch { /* storage unavailable: the hint simply shows again next time */ }
}
