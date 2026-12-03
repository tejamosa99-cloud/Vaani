import { useEffect, useState } from "react";
import { LogoMark } from "../ui/icons.jsx";
import { HOST_BRAND } from "../host/config.js";
import { PHARMACIST } from "./scenarios.js";
import { resetPharmacistDemo, useStore } from "./store.js";
import Queue from "./Queue.jsx";
import OrderScreen from "./OrderScreen.jsx";

/**
 * Pharmacist view (demo, /pharmacist): what the pharmacist sees and does when an order comes in.
 * Screens are chosen by the address hash, so the browser's Back button works:
 *   #/queue/first   #/queue/reorders   #/order/<id>   #/split (customer app and pharmacist view side by side)
 */
function parseHash() {
  const parts = window.location.hash.replace(/^#\/?/, "").split("/");
  if (parts[0] === "order" && parts[1]) return { screen: "order", id: decodeURIComponent(parts[1]) };
  if (parts[0] === "split") return { screen: "split" };
  return { screen: "queue", tab: parts[1] === "reorders" ? "reorders" : "first" };
}

const go = (hash) => { window.location.hash = hash; };
// Inside the split view this page runs in a frame: no second split button there.
const embedded = (() => { try { return window.self !== window.top; } catch { return true; } })();

function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const on = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

/** Re-render every 30 s so "waiting 4 min" stays current. */
function useNow(ms = 30_000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return now;
}

export default function PharmacistView() {
  const route = useRoute();
  const state = useStore();
  const now = useNow();
  const [lastTab, setLastTab] = useState("first");
  useEffect(() => { if (route.screen === "queue") setLastTab(route.tab); }, [route]);

  const reset = () => {
    if (!window.confirm("Reset the demo? The queue, saved prescriptions and activity go back to the seeded state.")) return;
    resetPharmacistDemo();
    if (route.screen !== "split") go(`#/queue/${lastTab}`);
  };

  const order = route.screen === "order" ? state.orders.find((o) => o.id === route.id) : null;
  const split = route.screen === "split";

  return (
    <div className={`pv ${split ? "pv-split-mode" : ""} ${embedded ? "pv-embedded" : ""}`}>
      <header className="pv-top">
        <a className="pv-brand" href="#/queue/first" aria-label="Pharmacist view: queue">
          <LogoMark size={34} />
          <span>
            <b>{HOST_BRAND.name} – Pharmacist view</b>
            <small>Concept for Tata 1mg</small>
          </span>
        </a>
        <div className="pv-top-right">
          <span className="pv-me" title={`Reg. ${PHARMACIST.regNo}`}>{PHARMACIST.name} · {PHARMACIST.role}</span>
          {!embedded && (split
            ? <a className="pv-btn pv-btn-demo" href="#/queue/reorders">Close split view</a>
            : <a className="pv-btn pv-btn-demo" href="#/split" title="Customer app and pharmacist view side by side">Demo: split view</a>)}
          {!embedded && <a className="pv-btn pv-btn-ghost" href="/pharmacist-desk.html" title="The live, PIN-protected desk for the customer's 'Get it checked by a pharmacist' requests">Live desk</a>}
          {!embedded && <a className="pv-btn pv-btn-ghost" href="/">Customer app</a>}
          <button type="button" className="pv-btn pv-btn-ghost" onClick={reset}>Reset demo</button>
        </div>
      </header>
      <p className="pv-demo-band" role="note">Demo data – not real prescriptions</p>

      {split ? <SplitView /> : (
        <main className="pv-main">
          {route.screen === "queue" && <Queue state={state} tab={route.tab} now={now} />}
          {route.screen === "order" && (order
            ? <OrderScreen order={order} state={state} now={now} />
            : <div className="pv-empty"><p>This order is not in the queue any more (the demo may have been reset).</p><a className="pv-btn" href={`#/queue/${lastTab}`}>Back to the queue</a></div>)}
        </main>
      )}
    </div>
  );
}

/**
 * Demo: the customer app (phone width) and the pharmacist view side by side. Both are this same site, so they
 * share the demo store: an order Lakshmi garu places on the left appears at the top of the queue on the right.
 */
function SplitView() {
  return (
    <main className="pv-split">
      <figure className="pv-split-pane pv-split-phone">
        <figcaption>Customer app – Lakshmi garu's phone</figcaption>
        <iframe src="/" title="Customer app" allow="microphone; camera; autoplay; clipboard-write" />
      </figure>
      <figure className="pv-split-pane">
        <figcaption>Pharmacist view – Sunita R.</figcaption>
        <iframe src="/pharmacist#/queue/reorders" title="Pharmacist view" allow="autoplay" />
      </figure>
    </main>
  );
}
