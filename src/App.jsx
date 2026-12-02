import { AuthProvider } from "./auth/AuthContext.jsx";
import { CartProvider } from "./cart/CartContext.jsx";
import HomePage from "./host/pages/HomePage.jsx";
import FirstLaunch from "./onboarding/FirstLaunch.jsx";
import { useLangChoice } from "./vaani/i18n.js";

/** First launch (no language saved yet): the language screen comes before everything else. */
function Screens() {
  const { chosen } = useLangChoice();
  return chosen ? <HomePage /> : <FirstLaunch />;
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Screens />
      </CartProvider>
    </AuthProvider>
  );
}
