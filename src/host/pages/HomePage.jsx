import { useEffect, useMemo, useState } from "react";
import { api } from "../../services/apiClient.js";
import { VaaniProvider } from "../../vaani/index.js";
import Header from "../components/Header.jsx";
import VoiceHero from "../components/VoiceHero.jsx";
import SearchBar from "../components/SearchBar.jsx";
import CategoryTiles from "../components/CategoryTiles.jsx";
import ProductCard from "../components/ProductCard.jsx";
import CartBar from "../components/CartBar.jsx";
import CartDrawer from "../components/CartDrawer.jsx";
import RegularMedicines from "../components/RegularMedicines.jsx";
import SampleRequests from "../components/SampleRequests.jsx";
import AppFooter from "../components/AppFooter.jsx";
import RefillNudge from "../components/RefillNudge.jsx";
import LabTests from "../components/LabTests.jsx";
import InstallApp from "../components/InstallApp.jsx";
import { useHomeText } from "../homeTexts.js";
import { CATEGORY_ORDER } from "../config.js";
import { loadTexts } from "../../vaani/i18n.js";
import "../components/host.css";

const PAGE = 24; // 120+ products: show them a page at a time

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);
  useEffect(() => setShown(PAGE), [category, query]);

  useEffect(() => {
    api("/catalog").then((d) => setProducts(d.products)).catch((e) => setError(e.message));
  }, []);

  const categories = useMemo(() => {
    const present = new Set(products.map((p) => p.category));
    return [...CATEGORY_ORDER.filter((c) => present.has(c)), ...[...present].filter((c) => !CATEGORY_ORDER.includes(c))];
  }, [products]);
  const visible = products.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      (!query || `${p.name} ${p.generic} ${p.category} ${(p.aliases ?? []).join(" ")}`.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    // Integration: wrap the app once, then drop the Vaani buttons anywhere.
    <VaaniProvider>
      <Header onCartClick={() => setCartOpen(true)} />
      <VoiceHero />
      <main className="container page">
        <InstallApp />
        <RefillNudge />
        <RegularMedicines />
        <LabTests />
        <SampleRequests />
        <ShopSections {...{ query, setQuery, categories, category, setCategory, error, products, visible, shown, setShown }} />
      </main>
      <AppFooter />
      <CartBar onCartClick={() => setCartOpen(true)} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </VaaniProvider>
  );
}

/** Inside VaaniProvider, so its labels can follow the demo customer's language. */
function ShopSections({ query, setQuery, categories, category, setCategory, error, products, visible, shown, setShown }) {
  const h = useHomeText();
  // Product names and "used for" lines in the app's language (translated once, then cached).
  useEffect(() => { if (h.lang !== "en" && products.length) loadTexts(h.lang, products.map((p) => p.id)); }, [h.lang, products]);
  return (
    <>
      <section className="sec">
        <h2 lang={h.lang}>{h("shop")}</h2>
        <SearchBar value={query} onChange={setQuery} />
      </section>
      <section className="sec">
        <h2 lang={h.lang}>{h("byNeed")}</h2>
        <CategoryTiles categories={categories} active={category} onSelect={setCategory} />
      </section>
      <section className="sec">
        <h2 lang={h.lang}>{category === "All" ? h("common") : h.category(category)}</h2>
        {error && <p className="muted">{h("loadError")} ({error})</p>}
        {!error && products.length > 0 && visible.length === 0 && <p className="muted" lang={h.lang}>{h("noResults")}</p>}
        <div className="grid">
          {visible.slice(0, shown).map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        {visible.length > shown && (
          <button className="btn btn-outline btn-lg show-more" onClick={() => setShown((n) => n + PAGE)} lang={h.lang}>
            {h("showMore", { n: visible.length - shown })}
          </button>
        )}
      </section>
    </>
  );
}
