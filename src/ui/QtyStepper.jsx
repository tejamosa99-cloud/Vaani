import { MinusIcon, PlusIcon } from "./icons.jsx";

export default function QtyStepper({ value, onChange, min = 0, label = "quantity" }) {
  return (
    <div className="qty" role="group" aria-label={label}>
      <button onClick={() => onChange(Math.max(min, value - 1))} aria-label="One less"><MinusIcon /></button>
      <output aria-live="polite">{value}</output>
      <button onClick={() => onChange(value + 1)} aria-label="One more"><PlusIcon /></button>
    </div>
  );
}
