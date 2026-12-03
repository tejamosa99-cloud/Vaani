import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// /pharmacist (no slash) opens the pharmacist view, as vercel.json does in production.
const pharmacistRoute = () => {
  const rewrite = (req, _res, next) => {
    if (/^\/pharmacist(\?|$)/.test(req.url)) req.url = req.url.replace("/pharmacist", "/pharmacist/");
    next();
  };
  return {
    name: "pharmacist-route",
    configureServer: (server) => { server.middlewares.use(rewrite); },
    configurePreviewServer: (server) => { server.middlewares.use(rewrite); },
  };
};

export default defineConfig({
  plugins: [react(), pharmacistRoute()],
  server: {
    proxy: {
      "/api": { target: "http://localhost:8788", changeOrigin: true },
    },
  },
  build: {
    outDir: "dist",
    // Three pages: the customer app, the live pharmacist desk (human in the loop) and the pharmacist view (demo).
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        desk: resolve(__dirname, "pharmacist-desk.html"),
        pharmacistView: resolve(__dirname, "pharmacist/index.html"),
      },
    },
  },
});
