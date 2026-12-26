// Wrapper Node per il manager AI: file privato e variabili d'ambiente restano solo sul server.
// La demo importa `ai-settings-core.ts`, che non contiene questi dettagli Node.
import fs from "node:fs";
import path from "node:path";
import {
  createAiManager as createCoreAiManager,
  type AiConfigStore,
  type AiManager,
  type AiManagerOptions,
  type AiProviderId,
} from "./ai-settings-core";

export {
  AI_PRESETS,
  AI_PRIVACY_NOTICE,
  DEFAULT_AI_PROVIDER,
  FREE_CANDIDATES,
  AiPrivacyError,
  assertSafeAiUrl,
  getPreset,
  redactSecret,
} from "./ai-settings-core";
export type {
  AiConfigStore,
  AiManagerOptions,
  AiPresetPublic,
  AiPrivacyRequest,
  AiProviderId,
  AiManager,
  ChatMessageWire,
  EngineUsageInfo,
  OnlineCallOptions,
  OnlineCallResult,
  StoredAiConfig,
} from "./ai-settings-core";

/** File con permessi 0600, scritto in modo atomico. */
function fileStore(storageDir: string): AiConfigStore {
  const filePath = path.join(storageDir, "ai-settings.json");
  fs.mkdirSync(storageDir, { recursive: true });
  return {
    read: () => (fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : null),
    write(text) {
      const tmpPath = path.join(storageDir, `.ai-settings-${process.pid}-${Date.now()}.tmp`);
      fs.writeFileSync(tmpPath, text, { encoding: "utf8", mode: 0o600 });
      try { fs.chmodSync(tmpPath, 0o600); } catch { /* su sistemi senza chmod non bloccare */ }
      fs.renameSync(tmpPath, filePath);
      try { fs.chmodSync(filePath, 0o600); } catch { /* idem */ }
    },
  };
}

function serverEnvKey(provider: AiProviderId, env: Record<string, string | undefined>): string {
  if (provider === "free") return "";
  if (provider === "gemini") return (env.GEMINI_API_KEY || env.NINA_API_KEY || env.OPENAI_API_KEY || "").trim();
  if (provider === "groq") return (env.GROQ_API_KEY || env.NINA_API_KEY || env.OPENAI_API_KEY || "").trim();
  return (env.NINA_API_KEY || env.OPENAI_API_KEY || "").trim();
}

/** Il server conserva la configurazione su disco e può leggere le chiavi enterprise dall'ambiente. */
export function createAiManager(options: AiManagerOptions): AiManager {
  const env = options.env ?? process.env;
  return createCoreAiManager({
    ...options,
    store: options.store ?? fileStore(options.storageDir ?? path.join(process.cwd(), "local-data")),
    env,
    envKeyFallback: options.envKeyFallback ?? ((provider) => serverEnvKey(provider, env)),
    freeEndpointOverrides: options.freeEndpointOverrides ?? {
      ovh: env.NINA_FREE_OVH_URL,
      kilo: env.NINA_FREE_KILO_URL,
    },
  });
}
