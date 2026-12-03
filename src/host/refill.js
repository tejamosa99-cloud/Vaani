const DAY = 86_400_000;

/**
 * How many days of tablets are left from her last order: last order date + (packs × tablets per pack ÷ tablets per day).
 * null when it cannot be worked out (taken only when needed, or not sold in tablets).
 */
export function daysLeft(h) {
  if (!h?.tabletsPerDay || !h.product?.tabletsPerPack) return null;
  const days = (h.usualQtyStrips * h.product.tabletsPerPack) / h.tabletsPerDay;
  const runsOut = Date.parse(`${h.lastOrdered}T12:00:00`) + days * DAY;
  return Math.max(0, Math.round((runsOut - Date.now()) / DAY));
}

/** Colour of the "days left" badge: red within 3 days, amber within a week, green otherwise. */
export const daysLeftLevel = (n) => (n <= 3 ? "low" : n <= 7 ? "soon" : "ok");
