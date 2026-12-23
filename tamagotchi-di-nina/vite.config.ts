import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createLocalBackend } from "./server/local-backend";

const projectRoot = process.env.NINA_PROJECT_ROOT || process.cwd();

function ninaLocalBackendPlugin(): Plugin {
  return {
    name: "nina-local-backend",
    configureServer(server) {
      const backend = createLocalBackend({ projectRoot });
      server.middlewares.use(backend.middleware);
    },
    configurePreviewServer(server) {
      const backend = createLocalBackend({ projectRoot });
      server.middlewares.use(backend.middleware);
    },
  };
}

export default defineConfig({
  root: path.join(projectRoot, "client"),
  // Asset relativi: funzionano sia nella root sia dietro il proxy dell'anteprima live.
  base: "./",
  plugins: [react(), tailwindcss(), ninaLocalBackendPlugin()],
  assetsInclude: ["**/*.zip"],
  server: {
    // Default `0.0.0.0` per non rompere l'anteprima live Arena; in locale `NINA_HOST=127.0.0.1` o `npm run start:local`.
    host: process.env.NINA_HOST || "0.0.0.0",
    port: 5173,
    strictPort: true,
    // Solo localhost, 127.0.0.1 e i domini proxy di anteprima `.e2b.app` (nessun allowedHosts: true indiscriminato).
    allowedHosts: ["localhost", "127.0.0.1", ".e2b.app"],
    fs: { allow: [projectRoot] },
  },
  preview: {
    host: process.env.NINA_HOST || "0.0.0.0",
    port: 4173,
    strictPort: true,
    allowedHosts: ["localhost", "127.0.0.1", ".e2b.app"],
  },
  resolve: {
    dedupe: ["react", "react-dom"],
  },
  build: {
    outDir: path.join(projectRoot, "client/dist"),
    emptyOutDir: true,
    // Non convertire immagini o lo zip sorgenti in data URI: servili come file.
    assetsInlineLimit: 0,
  },
});
