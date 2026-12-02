/**
 * localStorage that never throws. Some webviews, embedded frames and private modes block
 * storage; the app must still work there (just without remembering things).
 */
export const storage = {
  get(key) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try {
      if (value == null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch { /* storage unavailable: ignore */ }
  },
};
