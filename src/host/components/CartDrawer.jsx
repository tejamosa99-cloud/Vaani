import { useEffect } from "react";
import { useCart } from "../../cart/CartContext.jsx";
import { sceneFor } from "../config.js";
import HealthIllustration from "../../ui/illustrations.jsx";
import { CloseIcon } from "../../ui/icons.jsx";
import QtyStepper from "../../ui/QtyStepper.jsx";
import { productName, useUi } from "../../vaani/i18n.js";

export default function CartDrawer({ open, onClose }) {
  const { lines, total, setQty } = useCart();
  const u = useUi();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" role="dialog" aria-label={u("ui.myCart")} onClick={(e) => e.stopPropagation()} lang={u.lang}>
        <div className="drawer-head">
          <h2>{u("ui.myCart")}</h2>
          <button className="btn btn-outline" onClick={onClose}><CloseIcon /> {u("ui.close")}</button>
        </div>
        {lines.length === 0 && <p className="drawer-empty muted">{u("ui.cartEmpty")}</p>}
        <ul className="drawer-lines">
          {lines.map(({ product, quantity }) => (
            <li key={product.id} className="drawer-line">
              <HealthIllustration scene={sceneFor(product.category)} size={60} />
              <div className="drawer-info">
                <b>{u.lang === "en" ? product.name : productName(product, u.lang)}</b>
                <span className="muted">{u("ui.each", { price: `₹${product.price.toFixed(2)}` })}</span>
              </div>
              <QtyStepper value={quantity} onChange={(q) => setQty(product.id, q)} label={`${product.name} quantity`} />
            </li>
          ))}
        </ul>
        {lines.length > 0 && (
          <div className="drawer-total">
            <span>{u("ui.totalToPay")}</span>
            <b>₹{total.toFixed(2)}</b>
          </div>
        )}
      </aside>
    </div>
  );
}
