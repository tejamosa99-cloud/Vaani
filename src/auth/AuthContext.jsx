import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, authToken } from "../services/apiClient.js";
import LoginSheet from "./LoginSheet.jsx";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  // Who am I? Restore the session saved on this device.
  useEffect(() => {
    if (!authToken.get()) return setReady(true);
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => authToken.set(null))
      .finally(() => setReady(true));
  }, []);

  const requestCode = useCallback((phone) => api("/auth/otp", { method: "POST", json: { phone } }), []);

  const verifyCode = useCallback(async (phone, code) => {
    const d = await api("/auth/verify", { method: "POST", json: { phone, code } });
    authToken.set(d.token);
    setUser(d.user);
    return d;
  }, []);

  const saveName = useCallback(async (name) => {
    const d = await api("/auth/me", { method: "PATCH", json: { name } });
    setUser(d.user);
    return d.user;
  }, []);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    authToken.set(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, ready, openLogin: () => setLoginOpen(true), requestCode, verifyCode, saveName, logout }),
    [user, ready, requestCode, verifyCode, saveName, logout],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {loginOpen && <LoginSheet onClose={() => setLoginOpen(false)} />}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export const firstName = (user) => user?.name?.split(" ")[0] ?? "";
export const prettyPhone = (phone = "") => `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;
