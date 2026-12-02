import { useEffect, useRef, useState } from "react";
import { HOST_BRAND } from "../config.js";
import { useCart } from "../../cart/CartContext.jsx";
import { useAuth, firstName, prettyPhone } from "../../auth/AuthContext.jsx";
import { CartIcon, LogoMark, LogoutIcon, UserIcon } from "../../ui/icons.jsx";
import { useHomeText } from "../homeTexts.js";
import TextSize from "./TextSize.jsx";
import LanguageButton from "./LanguageButton.jsx";

function AccountButton() {
  const { user, ready, openLogin, logout } = useAuth();
  const h = useHomeText();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  if (!ready) return null;
  if (!user) {
    return (
      <button className="hd-btn" onClick={openLogin}>
        <UserIcon size={26} /> <span>{h("login")}</span>
      </button>
    );
  }

  const initial = (user.name || "?").charAt(0).toUpperCase();
  return (
    <div className="hd-account" ref={ref}>
      <button className="hd-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="hd-avatar" aria-hidden>{initial}</span>
        <span className="hd-hello">{user.name ? h.u("ui.hiName", { name: firstName(user) }) : h.u("ui.myAccount")}</span>
      </button>
      {open && (
        <div className="hd-menu" role="menu">
          <div className="hd-menu-who">
            <span className="hd-avatar hd-avatar-lg" aria-hidden>{initial}</span>
            <div>
              <b>{user.name || h.u("ui.noNameYet")}</b>
              <div className="muted">{prettyPhone(user.phone)}</div>
            </div>
          </div>
          <button className="btn btn-outline btn-block" role="menuitem" onClick={() => { setOpen(false); logout(); }}>
            <LogoutIcon /> {h.u("ui.logout")}
          </button>
        </div>
      )}
    </div>
  );
}

export default function Header({ onCartClick }) {
  const { count } = useCart();
  const h = useHomeText();
  return (
    <header className="hd">
      <div className="container hd-row">
        <div className="hd-logo">
          <LogoMark />
          <span>{HOST_BRAND.name}</span>
          <span className="hd-easy" lang={h.lang}>{h("easyMode")}</span>
        </div>
        <div className="hd-actions">
          <TextSize smallerLabel={h("textSmaller")} biggerLabel={h("textBigger")} />
          <LanguageButton />
          <AccountButton />
          <button className="hd-btn" onClick={onCartClick}>
            <CartIcon size={26} />
            <span>{h("cart")}</span>
            {count > 0 && <span className="hd-count" aria-label={`${count} items`}>{count}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}
