import { useCart } from "../../cart/CartContext.jsx";
import { sceneFor } from "../config.js";
import HealthIllustration from "../../ui/illustrations.jsx";
import { DocIcon, PlusIcon } from "../../ui/icons.jsx";
import QtyStepper from "../../ui/QtyStepper.jsx";
import { useHomeText } from "../homeTexts.js";
import { packLabel, productName } from "../../vaani/i18n.js";

const rupees = (n) => `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;

export default function ProductCard({ product }) {
  const { lines, add, setQty } = useCart();
  const qty = lines.find((l) => l.product.id === product.id)?.quantity ?? 0;
  const saving = product.mrp - product.price;
  const h = useHomeText();

  return (
    <article className="prod card">
      <div className="prod-pic"><HealthIllustration scene={sceneFor(product.category)} size={104} /></div>
      <h3 className="prod-name" lang={h.lang}>{h.lang === "en" ? product.name : productName(product, h.lang)}</h3>
      <p className="muted prod-pack" lang={h.lang}>{h.lang === "en" ? product.packSize : packLabel(product, h.lang)}</p>
      {product.rx && <p className="prod-rx"><DocIcon size={20} /> <span lang={h.lang}>{h("needsRx")}</span></p>}
      <div className="prod-price">
        <span className="prod-now">{rupees(product.price)}</span>
        {saving > 0.5 && <span className="prod-save" lang={h.lang}>{h("youSave", { amt: rupees(Math.round(saving)) })}</span>}
      </div>
      {qty === 0 ? (
        <button className="btn btn-primary btn-block" onClick={() => add(product)}>
          <PlusIcon /> <span lang={h.lang}>{h("addToCart")}</span>
        </button>
      ) : (
        <div className="prod-inCart">
          <QtyStepper value={qty} onChange={(q) => setQty(product.id, q)} label={`${product.name} quantity`} />
          <span className="prod-inCart-label" lang={h.lang}>{h("inCart")}</span>
        </div>
      )}
    </article>
  );
}
