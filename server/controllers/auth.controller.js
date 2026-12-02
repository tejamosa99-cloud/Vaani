import { endSession, getPublicUser, requestOtp, updateName, verifyOtp } from "../services/auth.service.js";

// POST /api/auth/otp      { phone }
export const sendCode = (req, res) => res.json(requestOtp(req.body?.phone));
// POST /api/auth/verify   { phone, code }
export const verifyCode = (req, res) => res.json(verifyOtp(req.body?.phone, req.body?.code));
// GET  /api/auth/me       -> who am I
export const me = (req, res) => res.json({ user: getPublicUser(req.user) });
// PATCH /api/auth/me      { name }
export const saveName = (req, res) => res.json({ user: updateName(req.user, req.body?.name) });
// POST /api/auth/logout
export const logout = (req, res) => {
  if (req.token) endSession(req.token);
  res.status(204).end();
};
