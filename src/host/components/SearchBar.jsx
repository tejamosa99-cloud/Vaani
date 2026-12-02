import { MicIcon, SearchIcon } from "../../ui/icons.jsx";
import { useVaani } from "../../vaani/index.js";
import { useHomeText } from "../homeTexts.js";

/** Typing filters the shop; the small mic opens the same speak flow as the big yellow button. */
export default function SearchBar({ value, onChange }) {
  const { open } = useVaani();
  const h = useHomeText();
  return (
    <div className="search">
      <SearchIcon size={26} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={h("searchPh")}
        aria-label={h("searchPh")}
        lang={h.lang}
      />
      <button type="button" className="search-mic" onClick={() => open({ autoStart: true })} aria-label={h("searchMic")} title={h("searchMic")}>
        <MicIcon size={24} />
      </button>
    </div>
  );
}
