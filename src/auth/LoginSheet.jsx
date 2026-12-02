import { useEffect, useState } from "react";
import { useAuth, prettyPhone } from "./AuthContext.jsx";
import { CloseIcon, PhoneIcon, UserIcon } from "../ui/icons.jsx";
import { useUi } from "../vaani/i18n.js";
import "./auth.css";

/** Three short steps: mobile number -> 4-digit code -> name (first time only). */
export default function LoginSheet({ onClose }) {
  const { requestCode, verifyCode, saveName } = useAuth();
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const u = useUi();

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const attempt = async (fn) => {
    setBusy(true);
    setError("");
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const sendCode = () => attempt(async () => {
    const d = await requestCode(phone);
    setPhone(d.phone);
    setDemoCode(d.demoCode ?? "");
    setCode("");
    setStep("code");
  });

  const checkCode = () => attempt(async () => {
    const d = await verifyCode(phone, code);
    if (d.isNewUser) setStep("name");
    else onClose();
  });

  const submitName = () => attempt(async () => { await saveName(name); onClose(); });

  return (
    <div className="login-backdrop" onClick={onClose}>
      <div className="login-sheet" role="dialog" aria-modal="true" aria-label={u("home.login")} onClick={(e) => e.stopPropagation()} lang={u.lang}>
        <div className="login-head">
          <h2>{step === "name" ? u("ui.welcome") : u("home.login")}</h2>
          <button className="btn btn-outline" onClick={onClose}><CloseIcon /> {u("ui.close")}</button>
        </div>

        {step === "phone" && (
          <form className="login-body" onSubmit={(e) => { e.preventDefault(); sendCode(); }}>
            <span className="login-icon"><PhoneIcon size={40} /></span>
            <label className="login-label" htmlFor="login-phone">{u("ui.mobileNumber")}</label>
            <div className="login-phone">
              <span>+91</span>
              <input id="login-phone" inputMode="numeric" autoComplete="tel-national" autoFocus maxLength={14}
                value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, ""))} placeholder="98765 43210" />
            </div>
            <p className="muted">{u("ui.codeInfo")}</p>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-lg btn-block" disabled={busy || phone.replace(/\D/g, "").length < 10}>
              {busy ? u("ui.sending") : u("ui.sendCode")}
            </button>
          </form>
        )}

        {step === "code" && (
          <form className="login-body" onSubmit={(e) => { e.preventDefault(); checkCode(); }}>
            <label className="login-label" htmlFor="login-code">{u("ui.enterCode", { phone: prettyPhone(phone) })}</label>
            {demoCode && (
              <p className="login-demo">{u("ui.demoCode", { code: demoCode })}</p>
            )}
            <input id="login-code" className="login-code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={4}
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="• • • •" />
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-lg btn-block" disabled={busy || code.length !== 4}>
              {busy ? u("ui.checking") : u("home.login")}
            </button>
            <div className="login-links">
              <button type="button" className="btn btn-link" onClick={() => { setStep("phone"); setError(""); }}>{u("ui.changeNumber")}</button>
              <button type="button" className="btn btn-link" onClick={sendCode} disabled={busy}>{u("ui.sendAgain")}</button>
            </div>
          </form>
        )}

        {step === "name" && (
          <form className="login-body" onSubmit={(e) => { e.preventDefault(); submitName(); }}>
            <span className="login-icon"><UserIcon size={40} /></span>
            <label className="login-label" htmlFor="login-name">{u("ui.whatName")}</label>
            <input id="login-name" className="login-input" autoFocus autoComplete="name" maxLength={40}
              value={name} onChange={(e) => setName(e.target.value)} placeholder={u("ui.yourName")} />
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-lg btn-block" disabled={busy || !name.trim()}>{u("ui.save")}</button>
            <button type="button" className="btn btn-link" onClick={onClose}>{u("ui.skip")}</button>
          </form>
        )}
      </div>
    </div>
  );
}
