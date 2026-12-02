import { createContext, useContext, useMemo, useReducer } from "react";

const CartContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case "add": {
      const next = { ...state };
      for (const { product, quantity = 1, source = "manual" } of action.lines) {
        const prev = next[product.id];
        next[product.id] = { product, quantity: (prev?.quantity ?? 0) + quantity, source: prev?.source ?? source };
      }
      return next;
    }
    case "setQty": {
      const next = { ...state };
      if (action.quantity <= 0) delete next[action.id];
      else next[action.id] = { ...next[action.id], quantity: action.quantity };
      return next;
    }
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [lines, dispatch] = useReducer(reducer, {});

  const value = useMemo(() => {
    const list = Object.values(lines);
    return {
      lines: list,
      count: list.reduce((n, l) => n + l.quantity, 0),
      total: list.reduce((s, l) => s + l.quantity * l.product.price, 0),
      add: (product, quantity = 1) => dispatch({ type: "add", lines: [{ product, quantity }] }),
      // Add several lines in one go (e.g. from a saved list).
      addMany: (items) => dispatch({ type: "add", lines: items }),
      setQty: (id, quantity) => dispatch({ type: "setQty", id, quantity }),
    };
  }, [lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
