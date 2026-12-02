import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": { target: "http://localhost:8788", changeOrigin: true },
    },
  },
  build: {
    outDir: "dist",
    // Two pages: the customer app and the pharmacist desk (human in the loop).
    rollupOptions: { input: { main: resolve(__dirname, "index.html"), pharmacist: resolve(__dirname, "pharmacist.html") } },
  },
});
