import { useVaani } from "../../vaani/index.js";
import { useTexts } from "../../vaani/i18n.js";
import { useHomeText } from "../homeTexts.js";

/**
 * Lab tests usually done to keep an eye on each long-term condition, with demo price ranges (₹).
 * `top`: the one test doctors rely on most for that condition. General information only, never advice:
 * the screen always says her doctor decides which tests she needs.
 */
const TESTS = {
  hba1c: { price: [350, 600] },
  sugar: { price: [80, 150] },
  kidney: { price: [450, 900] },
  lipid: { price: [400, 800] },
  ecg: { price: [250, 500] },
  tsh: { price: [250, 450] },
  thyroid: { price: [450, 800] },
};
const BY_CONDITION = {
  Diabetes: [{ id: "hba1c", top: true }, { id: "sugar" }, { id: "kidney" }],
  "Blood Pressure": [{ id: "lipid" }, { id: "kidney" }, { id: "ecg" }],
  Thyroid: [{ id: "tsh", top: true }, { id: "thyroid" }],
};

/** v2 preview: compare the lab tests for the conditions her regular medicines treat. Nothing can be booked yet. */
export default function LabTests() {
  const { profile } = useVaani();
  useTexts();
  const h = useHomeText();
  if (!profile) return null;
  const conditions = [...new Set(profile.history.map((x) => x.product?.category))].filter((c) => BY_CONDITION[c]);
  if (!conditions.length) return null;

  return (
    <section className="sec labs" aria-label="Lab tests, preview">
      <span className="refill-tag" lang={h.lang}>{h("preview")}</span>
      <h2 lang={h.lang}>{h("lab.title")}</h2>
      <p className="muted sec-sub" lang={h.lang}>{h("lab.sub")}</p>
      <div className="labs-grid">
        {conditions.map((c) => (
          <article key={c} className="card labs-card">
            <h3 lang={h.lang}>{h("lab.for", { condition: h.category(c) })}</h3>
            <ul className="labs-list">
              {BY_CONDITION[c].map(({ id, top }) => (
                <li key={id} className={`labs-test${top ? " top" : ""}`}>
                  <div className="labs-name" lang={h.lang}>
                    <b>{h(`lab.t.${id}`)}</b>
                    {top && <span className="labs-top">{h("lab.top")}</span>}
                  </div>
                  <p className="labs-what" lang={h.lang}>{h(`lab.c.${id}`)}</p>
                  <dl className="labs-facts">
                    <div><dt lang={h.lang}>{h("lab.often")}</dt><dd lang={h.lang}>{h(`lab.f.${id}`)}</dd></div>
                    <div><dt lang={h.lang}>{h("lab.price")}</dt><dd>₹{TESTS[id].price[0]}–{TESTS[id].price[1]}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
            <button className="btn btn-outline btn-lg btn-block" disabled lang={h.lang}>{h("lab.book")}</button>
          </article>
        ))}
      </div>
      <p className="muted labs-note" lang={h.lang}>{h("lab.note")}</p>
    </section>
  );
}
