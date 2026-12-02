import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import { attachUser } from "./middleware/auth.js";
import { securityHeaders } from "./middleware/rate-limit.js";
import { demoUser } from "./services/demo-user.service.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", env.trustProxy); // real visitor IP behind Render / Vercel (for the rate limits)
  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use(cors({ origin: env.allowedOrigins }));
  app.use(express.json({ limit: "50kb" }));
  app.use(attachUser);
  app.use(demoUser); // "Switch demo user": X-Demo-User header
  app.use("/api", routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
