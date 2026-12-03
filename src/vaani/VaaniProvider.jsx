import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import VaaniSheet from "./components/VaaniSheet.jsx";
import { getCustomer } from "./services/vaaniApi.js";
import { loadTexts } from "./i18n.js";
import "./vaani.css";

const VaaniContext = createContext(null);

/**
 * open() starts the flow in one of these ways:
 *   open({ autoStart: true })                       start listening straight away
 *   open({ file })                                  read a prescription photo / PDF
 *   open({ sample: { id, text, lang } })            a typed sample (no microphone needed)
 *   open({ reorder: [{ productId, qtyStrips }] })   "Order again" from a medicine card
 *   open({ reorder: [...], toConfirm: true })      refill nudge: straight to Confirm if no pharmacist check is needed
 *   open({ scanFile })                              "Show the strip": a camera photo (preview first)
 *   open({ scanSample: { id, src } })              "Show the strip" with a sample drawing (no camera needed)
 *   open()                                          just show the choices
 */
export function VaaniProvider({ children, onOrderPlaced }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);

  const loadProfile = useCallback(() => getCustomer().then((p) => {
    setProfile(p);
    // Her language's fixed texts and her medicines' names (Telugu/Hindi are built in; others come from Gemini once).
    loadTexts(p.customer.preferredLanguage, p.history.map((h) => h.productId));
  }).catch(() => {}), []);
  useEffect(() => { loadProfile(); }, [loadProfile]);

  const open = useCallback((start = {}) => setSession({ start, id: Date.now() }), []);
  // Refresh on close: a pharmacist may have verified a prescription during this session.
  const close = useCallback(() => { setSession(null); loadProfile(); }, [loadProfile]);
  const value = useMemo(() => ({ open, close, isOpen: Boolean(session), profile }), [open, close, session, profile]);

  return (
    <VaaniContext.Provider value={value}>
      {children}
      {session && <VaaniSheet key={session.id} start={session.start} profile={profile} onClose={close} onOrderPlaced={onOrderPlaced} />}
    </VaaniContext.Provider>
  );
}

export function useVaani() {
  const ctx = useContext(VaaniContext);
  if (!ctx) throw new Error("useVaani must be used inside <VaaniProvider>");
  return ctx;
}
