import { userForToken } from "../services/auth.service.js";
import { AppError } from "../utils/app-error.js";

/** Reads "Authorization: Bearer <token>" and sets req.user when the session is valid. */
export function attachUser(req, res, next) {
  const match = (req.get("authorization") || "").match(/^Bearer (\S+)$/);
  const user = match && userForToken(match[1]);
  if (user) {
    req.user = user;
    req.token = match[1];
  }
  next();
}

export function requireUser(req, res, next) {
  if (!req.user) return next(new AppError("Please log in first.", { code: "UNAUTHENTICATED", status: 401 }));
  next();
}
