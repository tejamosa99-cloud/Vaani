import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();
if (!env.aiReady) {
  console.log("✗ AI: GEMINI_API_KEY is missing. Add it to .env (free key: aistudio.google.com) and restart.");
} else {
  console.log(`✓ AI: Gemini (${env.geminiModel}) listens, translates and understands · speech: ${env.sttProvider}`);
}
app.listen(env.port, () => {
  console.log(`Backend listening on :${env.port}`);
  console.log(`Pharmacist desk: http://localhost:5173/pharmacist-desk.html${env.pharmacistPin === "2468" ? " (demo PIN 2468)" : ""}`);
});
