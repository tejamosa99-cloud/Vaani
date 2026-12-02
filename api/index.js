/**
 * Vercel serverless function: the WHOLE backend (every /api/* route) in one function.
 * vercel.json rewrites /api/* here; Express then routes by the original path, exactly as `npm run dev` does
 * locally (server/server.js runs the same createApp()). Same prompts, guardrails and logic, no copies.
 *
 * One function on purpose: the pharmacist queue, login sessions and rate limits live in memory, so splitting
 * the routes into separate functions would split that memory (the desk would never see the customer's request).
 *
 * Env vars (Vercel → Settings → Environment Variables): GEMINI_API_KEY (required), GEMINI_MODEL, USE_MOCK_AI, …
 */
import { createApp } from "../server/app.js";
import { env } from "../server/config/env.js";

if (!env.aiReady) console.error("[startup] GEMINI_API_KEY is not set: every AI step will answer AI_NOT_CONFIGURED. Add it in Vercel → Settings → Environment Variables, then redeploy.");
else console.log(`[startup] Gemini ready · model ${env.geminiModel}${env.useMockAi ? " · USE_MOCK_AI=true (sample photos use fixed answers)" : ""}`);

const app = createApp();
export default app;
