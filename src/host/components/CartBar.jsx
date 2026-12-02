import { useCart } from "../../cart/CartContext.jsx";
import { VaaniMicButton, VaaniUploadButton } from "../../vaani/index.js";
import { ArrowRightIcon } from "../../ui/icons.jsx";
import { useHomeText } from "../homeTexts.js";

/** Always on screen: speak, upload prescription and, once there is something in it, the cart. */
export default function CartBar({ onCartClick }) {
  const { count, total } = useCart();
  const h = useHomeText();
  return (
    <div className="cartbar">
      <div className="container cartbar-row">
        <div className="cartbar-order">
          <VaaniMicButton variant="pill" label={h("speak")} />
          <VaaniUploadButton variant="pill" scan label={h("showStripShort")} />
        </div>
        {count > 0 && (
          <button className="btn btn-primary cartbar-cart" onClick={onCartClick}>
            <span>{count === 1 ? h("item") : h("items", { n: count })} · ₹{total.toFixed(0)}</span>
            <span className="cartbar-go">{h("seeCart")} <ArrowRightIcon /></span>
          </button>
        )}
      </div>
    </div>
  );
}
