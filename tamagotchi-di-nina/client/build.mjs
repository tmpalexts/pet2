// Build di produzione dell'app Tamagotchi di Nina (Lotto 4D: nessuno shim di build esterno).
// Uso: `node client/build.mjs` (equivalente a `npm run build`, usabile anche da script).

import { build } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.env.NINA_PROJECT_ROOT = projectRoot;

await build({
  configFile: path.join(projectRoot, "vite.config.ts"),
  root: path.join(projectRoot, "client"),
  outDir: path.join(projectRoot, "client", "dist"),
});
