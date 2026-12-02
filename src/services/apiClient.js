import { storage } from "./storage.js";
import { getDemoUser } from "../host/demoUser.js";

const TOKEN_KEY = "vaani.token";

export const authToken = {
  get: () => storage.get(TOKEN_KEY),
  set: (token) => storage.set(TOKEN_KEY, token || null),
};

export class ApiError extends Error {
  constructor(message, { code, status } = {}) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function api(path, { method = "GET", json, body } = {}) {
  const token = authToken.get();
  const headers = {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "X-Demo-User": getDemoUser(), // which fake customer (see "Switch demo user")
  };
  const res = await fetch(`/api${path}`, { method, headers, body: json ? JSON.stringify(json) : body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Vercel refuses bodies over 4.5 MB before our server sees them (plain-text 413, no JSON).
    const code = data.error ?? (res.status === 413 ? "PAYLOAD_TOO_LARGE" : undefined);
    throw new ApiError(data.message || `Request failed (${res.status})`, { code, status: res.status });
  }
  return data;
}
