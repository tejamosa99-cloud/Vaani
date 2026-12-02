import { ApiError } from "../services/apiClient.js";

/** Pharmacist desk API. The PIN is kept for this browser tab only. */
const PIN_KEY = "desk.pin";
const session = {
  get: () => { try { return sessionStorage.getItem(PIN_KEY); } catch { return null; } },
  set: (v) => { try { v ? sessionStorage.setItem(PIN_KEY, v) : sessionStorage.removeItem(PIN_KEY); } catch { /* private mode */ } },
};
let pin = session.get();

export const deskPin = { get: () => pin, set: (v) => { pin = v || null; session.set(pin); } };

async function call(path, { method = "GET", json } = {}) {
  const res = await fetch(`/api/pharmacist${path}`, {
    method,
    headers: { "X-Pharmacist-Pin": pin ?? "", ...(json ? { "Content-Type": "application/json" } : {}) },
    body: json ? JSON.stringify(json) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.message || `Request failed (${res.status})`, { code: data.error, status: res.status });
  }
  return res;
}
const json = async (path, opts) => (await call(path, opts)).json();

export const desk = {
  me: () => json("/me"),
  queue: () => json("/queue"),
  detail: (id) => json(`/requests/${encodeURIComponent(id)}`),
  claim: (id) => json(`/requests/${encodeURIComponent(id)}/claim`, { method: "POST" }),
  approve: (id, body) => json(`/requests/${encodeURIComponent(id)}/approve`, { method: "POST", json: body }),
  reject: (id, body) => json(`/requests/${encodeURIComponent(id)}/reject`, { method: "POST", json: body }),
  reset: () => json("/demo-reset", { method: "POST" }),
  /** The uploaded prescription as an object URL (needs the PIN header, so it can't be a plain <img src>). */
  file: async (id) => URL.createObjectURL(await (await call(`/requests/${encodeURIComponent(id)}/file`)).blob()),
};

export const health = () => fetch("/api/health").then((r) => r.json()).catch(() => ({}));
