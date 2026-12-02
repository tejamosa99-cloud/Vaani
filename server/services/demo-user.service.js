import { AsyncLocalStorage } from "node:async_hooks";
import { DEFAULT_DEMO_USER, DEMO_USERS } from "../data/customer.js";

/**
 * Which demo customer a request is for ("Switch demo user" in the app's footer). The app sends
 * the header `X-Demo-User: lakshmi | kamla`; everything that reads customer data (profile, history,
 * prescriptions, the AI's context, orders) reads it for that customer. Unknown values = the default user.
 */
const als = new AsyncLocalStorage();
const valid = (id) => (Object.hasOwn(DEMO_USERS, id) ? id : DEFAULT_DEMO_USER);

export const currentUserId = () => als.getStore() ?? DEFAULT_DEMO_USER;
export const currentUser = () => DEMO_USERS[currentUserId()];
export const demoUserIds = () => Object.keys(DEMO_USERS);

/** Run `fn` as demo user `id` (used by the pharmacist desk, which acts on another customer's request). */
export const asUser = (id, fn) => als.run(valid(id), fn);

/**
 * Express middleware. Use it once globally AND again after file-upload middleware: upload parsing runs in
 * stream callbacks that can lose the request's context.
 */
export function demoUser(req, res, next) {
  req.demoUser = valid(String(req.get("X-Demo-User") ?? req.demoUser ?? ""));
  asUser(req.demoUser, next);
}
