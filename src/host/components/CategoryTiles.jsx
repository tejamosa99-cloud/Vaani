import HealthIllustration from "../../ui/illustrations.jsx";
import { sceneFor } from "../config.js";
import { useHomeText } from "../homeTexts.js";

export default function CategoryTiles({ categories, active, onSelect }) {
  const h = useHomeText();
  return (
    <div className="cats">
      {["All", ...categories].map((c) => (
        <button key={c} className={`cat ${active === c ? "active" : ""}`} onClick={() => onSelect(c)} aria-pressed={active === c}>
          <HealthIllustration scene={c === "All" ? "welcome" : sceneFor(c)} size={88} animate />
          <span lang={h.lang}>{c === "All" ? h("everything") : h.category(c)}</span>
        </button>
      ))}
    </div>
  );
}
