import { allProducts, getProduct } from "./catalog.service.js";
import { prescriptionFor } from "./rx-records.service.js";
import { currentUser, demoUserIds } from "./demo-user.service.js";
import { DEMO_USERS } from "../data/customer.js";

const daysAgoIso = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

/** The current demo customer's order history, with dates and each medicine's prescription status. */
const orderHistory = () =>
  currentUser().history.map(({ lastOrderedDaysAgo, ...h }) => ({ ...h, lastOrdered: daysAgoIso(lastOrderedDaysAgo) }));

/** History with each medicine's current prescription status (it changes when a pharmacist verifies). */
const historyWithRx = () =>
  orderHistory().map((h) => {
    const product = getProduct(h.productId);
    return { ...h, product, prescription: prescriptionFor(product) };
  });

export function getCustomerProfile() {
  return {
    customer: currentUser().customer,
    history: historyWithRx(),
    // For "Switch demo user": who else can be shown.
    demoUsers: demoUserIds().map((id) => ({ id, name: DEMO_USERS[id].customer.name, city: DEMO_USERS[id].customer.city, language: DEMO_USERS[id].customer.preferredLanguage })),
  };
}

export function historyEntry(productId) {
  const h = orderHistory().find((x) => x.productId === productId);
  return h ? { ...h, prescription: prescriptionFor(getProduct(productId)) } : undefined;
}

/** Everything the AI (and the code-side rules) need to know about this customer. */
export function customerContext() {
  const history = historyWithRx();
  const historyIds = new Set(history.map((h) => h.productId));
  return {
    customer: currentUser().customer,
    history,
    others: allProducts().filter((p) => !historyIds.has(p.id)),
    catalogIds: allProducts().map((p) => p.id),
  };
}
