#!/usr/bin/env node
/**
 * Genera un SBOM CycloneDX 1.5 dal package-lock.json e dai metadati installati.
 * Non aggiunge dipendenze e non classifica licenze sconosciute come libere.
 * Uso: node scripts/generate-sbom.mjs [output.json]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.resolve(process.argv[2] || path.join(root, "sbom", "pet2.cdx.json"));
const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
const packages = lock.packages || {};
const rootPackage = packages[""] || {};
const components = [];
const dependencies = [];

function licenseEntries(value) {
  if (!value) return [{ name: "Licenza non dichiarata: verifica necessaria" }];
  if (typeof value === "string") return [{ license: { id: value } }];
  if (Array.isArray(value)) return value.flatMap(licenseEntries);
  if (typeof value === "object") {
    if (typeof value.id === "string") return [{ license: { id: value.id } }];
    if (typeof value.name === "string") return [{ license: { name: value.name } }];
  }
  return [{ name: "Licenza non classificata: verifica necessaria" }];
}

function packageJson(packagePath) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, packagePath, "package.json"), "utf8"));
  } catch {
    return {};
  }
}

for (const [packagePath, meta] of Object.entries(packages)) {
  if (!packagePath) continue;
  const installed = packageJson(packagePath);
  const name = meta.name || installed.name || packagePath.replace(/^node_modules\//, "").replace(/^.*node_modules\//, "");
  const version = meta.version || installed.version || "unknown";
  const license = meta.license || installed.license || (Array.isArray(installed.licenses) ? installed.licenses : undefined);
  const bomRef = packagePath;
  components.push({
    "bom-ref": bomRef,
    type: "library",
    name,
    version,
    ...(license ? { licenses: licenseEntries(license) } : { licenses: licenseEntries(undefined) }),
    ...(meta.resolved ? { externalReferences: [{ type: "distribution", url: meta.resolved }] } : {}),
    ...(meta.deprecated ? { description: "Pacchetto deprecato; verificare la migrazione" } : {}),
  });
  dependencies.push({ ref: bomRef, dependsOn: Object.keys(meta.dependencies || {}).map((dep) => `node_modules/${dep}`) });
}

components.unshift({
  "bom-ref": "pet2-root",
  type: "application",
  name: rootPackage.name || "tamagotchi-di-nina",
  version: rootPackage.version || "unknown",
  licenses: licenseEntries(rootPackage.license),
  description: "Progetto pet2; il SBOM descrive le dipendenze npm, non titolarità di asset o diritti commerciali.",
});
dependencies.unshift({
  ref: "pet2-root",
  dependsOn: Object.keys({ ...(rootPackage.dependencies || {}), ...(rootPackage.devDependencies || {}) })
    .map((dep) => `node_modules/${dep}`),
});

const sbom = {
  $schema: "https://cyclonedx.org/schema/bom-1.5.schema.json",
  bomFormat: "CycloneDX",
  specVersion: "1.5",
  serialNumber: `urn:uuid:${randomUUID()}`,
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    tools: [{ vendor: "pet2", name: "scripts/generate-sbom.mjs" }],
    component: components[0],
  },
  components,
  dependencies,
};
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(sbom, null, 2) + "\n");
console.log(`SBOM scritto in ${path.relative(root, output)}: ${components.length - 1} componenti, ${dependencies.length} nodi.`);
