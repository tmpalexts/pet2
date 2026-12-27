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

export default defineConfig(({ mode }) => {
  /* `--mode demo`: versione senza server per GitHub Pages, vedi client/src/demo e scripts/build-demo.mjs */
  const demo = mode === "demo";
  const demoFile = (name: string) => path.join(projectRoot, "client/src/demo", name);
  return {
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
  define: { __NINA_DEMO__: JSON.stringify(demo) },
  resolve: {
    alias: demo ? [
      { find: /^node:(path|fs|crypto)$/, replacement: demoFile("nodeStub.ts") },
      { find: /^.*\/nina-sorgenti\.zip$/, replacement: demoFile("sourcesUrl.ts") },
    ] : [],
    dedupe: ["react", "react-dom"],
  },
  build: {
    outDir: path.join(projectRoot, demo ? "docs" : "client/dist"),
    emptyOutDir: !demo,
    // Non convertire immagini o lo zip sorgenti in data URI: servili come file.
    assetsInlineLimit: 0,
    // Il gioco e l'anteprima delle pose (`pose.html`), che usa le stesse tabelle.
    rollupOptions: {
      input: ["index.html", "pose.html"].map((f) => path.join(projectRoot, "client", f)),
      output: { manualChunks(id) {
        // La piuma originale è incorporata per restare disponibile anche se il file non si carica.
        if (id.includes("/assets/oggetti/piuma.webp?inline")) return "piuma-originale";
        // Le librerie condivise cambiano meno del gioco; il browser può riutilizzarle negli aggiornamenti.
        if (/[\/]node_modules[\/](react|react-dom|scheduler|@tanstack)[\/]/.test(id)) return "vendor-react";
      } },
    },
  },
  };
});
