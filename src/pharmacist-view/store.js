import { useSyncExternalStore } from "react";
import { storage } from "../services/storage.js";
import { seedState } from "./scenarios.js";

/**
 * The shared demo store: the pharmacist queue, saved prescription records and each order's activity log.
 * It lives in this browser's localStorage, so the customer app (same browser, any tab or the split view)
 * can add an order and the pharmacist view shows it at once. Demo only: a real build keeps this on the server.
 */
const KEY = "aarogya.pharmacistView.v1";
const CHANGED = "aarogya:pharmacist-store";

let cache = null; // { raw, state }

function read() {
  const raw = storage.get(KEY);
  if (cache && cache.raw === raw) return cache.state;
  let state = null;
  try { state = raw ? JSON.parse(raw) : null; } catch { state = null; }
  if (!state || state.version !== 1) {
    state = seedState();
    storage.set(KEY, JSON.stringify(state));
    // Read back: if storage is blocked this is null again, and the cache still matches next time (no re-seed loop).
    cache = { raw: storage.get(KEY), state };
    return state;
  }
  cache = { raw, state };
  return state;
}

function write(state) {
  storage.set(KEY, JSON.stringify(state));
  cache = { raw: storage.get(KEY), state };
  window.dispatchEvent(new Event(CHANGED)); // same tab ("storage" only fires in OTHER tabs and frames)
}

export const getState = read;

/** Change the state with a function that returns the new state. */
export function update(fn) {
  write(fn(read()));
}

/** Change one order. */
export function updateOrder(id, fn) {
  update((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? fn(o) : o)) }));
}

/** Back to the seeded queue (Restart demo on the customer side, Reset demo here). */
export function resetPharmacistDemo() {
  write(seedState());
}

function subscribe(onChange) {
  const onStorage = (e) => { if (e.key === null || e.key === KEY) onChange(); };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGED, onChange);
  };
}

/** The current state; re-renders whenever any tab changes it. */
export function useStore() {
  return useSyncExternalStore(subscribe, read);
}
