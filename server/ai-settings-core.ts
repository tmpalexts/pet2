// Gestione sicura dei motori AI online/offline per l'app locale (v17).
// - Motore predefinito "free": AI aperte online SENZA CHIAVE per l'utente inesperto.
//   Prova i modelli open-weight anonimi di OVHcloud (server UE, quote per-modello)
//   e poi Kilo Gateway (modelli :free con reasoning disattivato), ruotando subito
//   su un altro modello quando uno risponde 429 (limite gratuito momentaneo).
//   Se Internet non c'e' o tutti i canali gratuiti sono occupati, local-inference
//   passa onestamente al cervello offline integrato e lo segnala.

// - Le chiavi enterprise sono gestite SOLO dal wrapper Node (file privato o environment server);
//   il core shared non le conosce e la demo le disabilita esplicitamente.
// - Preset gratuiti con endpoint OpenAI-compatible ufficiali:
//     Google Gemini AI Studio -> https://generativelanguage.googleapis.com/v1beta/openai
//     Groq                    -> https://api.groq.com/openai/v1
//     Ollama sul proprio PC   -> http://127.0.0.1:11434/v1 (gratis, nessuna chiave)
//     Personalizzato          -> qualsiasi URL OpenAI-compatible
//   (duck.ai non ha un'API pubblica ufficiale: per duck.ai l'app usa l'handoff reale
//    nella scheda del browser, non chiamate finte.)

import type { IncomingMessage, ServerResponse } from "node:http";
import {
  AI_PRIVACY_INFORMATIVE_VERSION,
  evaluateAiPrivacy,
  normalizeAiPrivacy,
  privacyBlockMessage,
  type AiConsentRecord,
  type AiPrivacyDecision,
  type AiPrivacySettings,
} from "../shared/aiPrivacy";

export type AiProviderId = "offline" | "free" | "gemini" | "groq" | "ollama" | "custom";

export interface AiPresetPublic {
  id: AiProviderId;
  label: string;
  shortLabel: string;
  baseUrl: string;
  defaultModel: string;
  modelSuggestions: string[];
  needsKey: boolean;       // il servizio richiede una API key valida
  keyHint: string;         // come procurarsi la chiave (onesto e chiaro)
  keyUrl?: string;         // link ufficiale per creare la chiave gratuita
  hint: string;            // descrizione breve mostrata nell'UI
}

export const AI_PRESETS: AiPresetPublic[] = [
  {
    id: "offline",
    label: "Motore offline integrato (senza Internet)",
    shortLabel: "Motore offline",
    baseUrl: "",
    defaultModel: "Motore Nina/Buddy/Cookie integrato",
    modelSuggestions: [],
    needsKey: false,
    keyHint: "Nessuna chiave, nessun account e nessuna connessione Internet: funziona subito qui sul computer.",
    hint: "Risponde subito sul tuo computer con la personalità del peluche, i ricordi salvati e tante attività. I messaggi restano sul tuo dispositivo e non vengono inviati su Internet. È anche il ripiego automatico quando l'AI gratuita online non risponde.",
  },
  {
    id: "ollama",
    label: "Ollama sul tuo PC (AI più avanzata, in locale)",
    shortLabel: "Ollama (PC)",
    baseUrl: "http://127.0.0.1:11434/v1",
    defaultModel: "llama3.2",
    modelSuggestions: ["llama3.2", "llama3.2:3b", "qwen2.5:3b", "phi3.5"],
    needsKey: false,
    keyHint: "Nessuna API key necessaria. Installa Ollama da ollama.com, poi nel Terminale esegui: ollama pull llama3.2 (una volta sola, scarica il modello sul PC).",
    keyUrl: "https://ollama.com",
    hint: "AI più avanzata sul tuo computer (Ollama, non invia messaggi su internet): chatti con un modello che gira sulla CPU/GPU del tuo PC, senza inviare niente a server esterni. Se Ollama non è avviato, il peluche continua comunque a rispondere col motore offline integrato.",
  },
  {
    id: "free",
    label: "AI online gratis (predefinita, usa Internet)",
    shortLabel: "AI gratis online",
    baseUrl: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
    defaultModel: "Rotazione automatica gratuita",
    modelSuggestions: [],
    needsKey: false,
    keyHint: "Nessuna chiave, nessun account, nessuna carta: ma richiede Internet e i messaggi della chat vengono inviati su Internet.",
    hint: "La scelta predefinita per le nuove installazioni: nessuna chiave e nessun account. Con il consenso di un adulto, il messaggio corrente minimizzato e il contesto minimo di gioco vanno ai servizi gratuiti online: prima OVHcloud (Europa), poi Kilo Gateway. Nome, ID, ricordi e storico restano sul dispositivo. Se non c'è Internet o i servizi sono occupati risponde il cervello offline sul PC.",
  },
  {
    id: "gemini",
    label: "Google Gemini (usa Internet)",
    shortLabel: "Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-3.5-flash-lite",
    modelSuggestions: ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.1-flash-lite"],
    needsKey: true,
    keyHint: "Chiave gratuita su Google AI Studio (basta un account Google, senza carta di credito sul piano gratuito). Invia i messaggi ai server di Google.",
    keyUrl: "https://aistudio.google.com/app/apikey",
    hint: "Usa i server di Google su Internet: i messaggi scritti nella chat vengono inviati a Google. Se non risponde, risponde il cervello offline integrato sul PC.",
  },
  {
    id: "groq",
    label: "Groq (usa Internet)",
    shortLabel: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "openai/gpt-oss-20b",
    modelSuggestions: ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"],
    needsKey: true,
    keyHint: "Chiave gratuita da console.groq.com (piano Free). Invia i messaggi ai server di Groq su Internet.",
    keyUrl: "https://console.groq.com/keys",
    hint: "Risposte molto veloci dai server di Groq su Internet: i messaggi della chat vengono inviati su Internet. Se non risponde, risponde il cervello offline integrato.",
  },
  {
    id: "custom",
    label: "Endpoint personalizzato (avanzato)",
    shortLabel: "Personalizzato",
    baseUrl: "http://127.0.0.1:11434/v1",
    defaultModel: "llama3.2",
    modelSuggestions: [],
    needsKey: false,
    keyHint: "Base URL del servizio (protocollo OpenAI /chat/completions): se punti a un indirizzo Internet i messaggi andranno su Internet.",
    hint: "Per adulti smanettoni: qualsiasi servizio compatibile con OpenAI Chat Completions. Può puntare al computer di casa (es. 127.0.0.1) oppure a un server remoto — controlla sempre dove mandi i messaggi.",
  },
];

export function getPreset(id: AiProviderId): AiPresetPublic {
  return AI_PRESETS.find((p) => p.id === id) || AI_PRESETS.find((p) => p.id === "offline")!;
}

/** Motore usato quando non è mai stata salvata una scelta. */
export const DEFAULT_AI_PROVIDER: AiProviderId = "free";

export interface StoredAiConfig {
  provider: AiProviderId;
  model: string;
  baseUrl: string;
  apiKey: string;
  updatedAt: number;
  /** Assente nelle configurazioni legacy: il gate le tratta come non autorizzate. */
  privacy?: AiPrivacySettings;
}

export interface AiPrivacyRequest {
  action: "grant" | "revoke";
  provider?: AiProviderId;
  baseUrl?: string;
  informativeVersion?: string;
  parentalConfirmation?: boolean;
}

export const AI_PRIVACY_NOTICE = Object.freeze({
  version: AI_PRIVACY_INFORMATIVE_VERSION,
  title: "Servizi AI online e dati della chat",
  summary: "Con il consenso di un adulto, i messaggi e il contesto minimo necessario possono essere inviati al provider scelto. Senza consenso valido usa il motore locale. La revoca vale subito.",
});

export interface EngineUsageInfo {
  provider: AiProviderId;
  label: string;
  online: boolean;
  fallback: boolean;
  reason?: string;
  at: number;
}

function isAiProvider(value: unknown): value is AiProviderId {
  return value === "offline" || value === "free" || value === "gemini" || value === "groq" || value === "ollama" || value === "custom";
}

function parseIpv4Parts(host: string): number[] | null {
  const parts = host.split(".");
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums;
}

/**
 * Protezione SSRF chiamata nel momento della chiamata HTTP (non solo al salvataggio del testo!):
 * - Sempre vietato metadata cloud link-local `169.254.0.0/16` (es. 169.254.169.254) e host `metadata.*` per QUALUNQUE provider.
 * - Per provider cloud online (`free`, `gemini`, `groq`): solo `https:` pubblici, MAI loopback (`127.*`, `localhost`, `::1`), IP privati LAN (`10.*`, `192.168.*`, `172.16–31.*`) o `0.0.0.0`.
 * - Per `ollama` e `custom` locale: consente loopback (`127.0.0.1`, `localhost`, `::1`) e LAN privata, perché Ollama gira proprio sul PC!
 * - La risoluzione di reindirizzamenti (`3xx`) è vietata con `redirect: "error"` nella fetch.
 */
export function assertSafeAiUrl(rawUrl: string, provider: AiProviderId): void {
  if (!rawUrl || !rawUrl.trim()) {
    if (provider === "offline") return;
  }
  let u: URL;
  try {
    u = new URL(rawUrl);
  } catch {
    throw new Error("L'indirizzo del modello non è un URL valido.");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error("L'indirizzo del modello deve usare http:// o https://.");
  }
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "metadata.google.internal" || host === "metadata.goog" || host === "metadata" || host.startsWith("metadata.")) {
    throw new Error("Indirizzo non consentito: endpoint di metadati del cloud riservato.");
  }
  const ip = parseIpv4Parts(host);
  // Metadata cloud link-local 169.254.0.0/16 SEMPRE vietato anche per Ollama/custom.
  if (ip && ip[0] === 169 && ip[1] === 254) {
    throw new Error("Indirizzo non consentito: rete link-local riservata (169.254.x.x).");
  }
  if (/^fe[89ab]/i.test(host) || host === "::" || host.includes("169.254.")) {
    throw new Error("Indirizzo non consentito: rete link-local riservata.");
  }

  const isLocalProvider = provider === "ollama" || provider === "custom";
  if (isLocalProvider) {
    // Per Ollama e custom consentiamo loopback e reti locali di casa, vietando solo 0.0.0.0 come destinazione remota ambigua.
    if (ip && ip[0] === 0) {
      throw new Error("Indirizzo 0.0.0.0 non consentito come indirizzo del modello.");
    }
    return;
  }

  // Provider online cloud (free, gemini, groq): niente loopback o reti private locali, solo HTTPS pubblico.
  if (u.protocol !== "https:") {
    throw new Error(`Per il servizio online ${provider} è richiesto un indirizzo HTTPS pubblico (non http:// locale).`);
  }
  const isIpv6 = host.includes(":");
  const isIpv6Ula = isIpv6 && (host.startsWith("fc") || host.startsWith("fd"));
  const isIpv6LinkLocal = /^fe[89ab]/.test(host);
  const mappedV4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(host);
  const hexV4 = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(host);
  let mappedIp: number[] | null = mappedV4 ? parseIpv4Parts(mappedV4[1]) : null;
  if (!mappedIp && hexV4) {
    const hi = parseInt(hexV4[1], 16), lo = parseInt(hexV4[2], 16);
    mappedIp = [(hi >>> 8) & 255, hi & 255, (lo >>> 8) & 255, lo & 255];
  }
  const isMappedPrivate = !!mappedIp && (
    mappedIp[0] === 127 || mappedIp[0] === 10 || mappedIp[0] === 0 ||
    (mappedIp[0] === 192 && mappedIp[1] === 168) ||
    (mappedIp[0] === 172 && mappedIp[1] >= 16 && mappedIp[1] <= 31) ||
    (mappedIp[0] === 169 && mappedIp[1] === 254)
  );
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host === "::1" || host === "::" || isIpv6Ula || isIpv6LinkLocal || isMappedPrivate) {
    throw new Error("Indirizzo locale/privato non consentito per un provider online su Internet.");
  }
  if (ip) {
    if (ip[0] === 127 || ip[0] === 10 || ip[0] === 0) {
      throw new Error("Indirizzo privato o loopback non consentito per un provider online su Internet.");
    }
    if (ip[0] === 192 && ip[1] === 168) {
      throw new Error("Indirizzo di rete domestica non consentito per un provider online su Internet.");
    }
    if (ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31) {
      throw new Error("Indirizzo di rete privata non consentito per un provider online su Internet.");
    }
  }
}

function sanitizeBaseUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  const u = raw.trim().replace(/\/+$/, "");
  if (u.length > 240 || /\s/.test(u)) throw new Error("Il Base URL non è valido (controlla di non aver lasciato spazi).");
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Il Base URL deve iniziare con http:// oppure https://");
    }
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Il Base URL")) throw e;
    throw new Error("Il Base URL non è un indirizzo valido (es. https://api.groq.com/openai/v1).");
  }
  return u;
}

function sanitizeModel(raw: unknown, fallback: string): string {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  const m = raw.trim().replace(/\s+/g, " ");
  if (m.length > 140) throw new Error("Il nome del modello è troppo lungo.");
  return m;
}

/** Rimuove dal testo eventuali occorrenze accidentali della chiave. */
export function redactSecret(text: string, secret?: string): string {
  let out = text || "";
  if (secret && secret.length >= 4) {
    out = out.split(secret).join("•••");
  }
  return out.slice(0, 360);
}

class AiStatusError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class AiPrivacyError extends Error {
  reason: string;
  constructor(reason: string, message: string) {
    super(message);
    this.name = "AiPrivacyError";
    this.reason = reason;
  }
}

/** Il servizio non ha proprio risposto: rete assente, indirizzo irraggiungibile o richiesta fermata dal browser (CORS). */
class AiUnreachableError extends Error {}

export interface OnlineCallOptions {
  timeoutMs?: number;
  jsonMode?: boolean;
  maxTokens?: number;
  temperature?: number;
  extraBody?: Record<string, unknown>;
}

/* Pool curato di modelli open-weight verificati che rispondono con testo finale in
   message.content (non soltanto "reasoning" che consuma i token) anche SENZA chiave.
   OVH: max ~2 richieste/minuto per IP per CIASCUN modello (quote separate!).
   Per OVH non passare mai chat_template_kwargs (da' 400); sui gpt-oss va reasoning_effort.
   Kilo: modelli ":free" (200 req/ora per IP); reasoning.enabled:false disattiva il
   pensiero interno che altrimenti restituisce content vuoto/null. */
interface FreeCandidate {
  lane: "ovh" | "kilo";
  laneLabel: string;
  baseUrl: string;
  model: string;
  modelLabel: string;
  extraBody?: Record<string, unknown>;
}

const FREE_OVH_BASE = "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1";
const FREE_KILO_BASE = "https://ai-gateway.kilo.ai/api/v1";

export const FREE_CANDIDATES: FreeCandidate[] = [
  { lane: "ovh", laneLabel: "OVHcloud", baseUrl: FREE_OVH_BASE, model: "Mistral-Small-3.2-24B-Instruct-2506", modelLabel: "Mistral Small 24B" },
  { lane: "ovh", laneLabel: "OVHcloud", baseUrl: FREE_OVH_BASE, model: "gpt-oss-120b", modelLabel: "GPT-OSS 120B", extraBody: { reasoning_effort: "low" } },
  { lane: "ovh", laneLabel: "OVHcloud", baseUrl: FREE_OVH_BASE, model: "Qwen2.5-VL-72B-Instruct", modelLabel: "Qwen 2.5 72B" },
  { lane: "ovh", laneLabel: "OVHcloud", baseUrl: FREE_OVH_BASE, model: "gpt-oss-20b", modelLabel: "GPT-OSS 20B", extraBody: { reasoning_effort: "low" } },
  { lane: "ovh", laneLabel: "OVHcloud", baseUrl: FREE_OVH_BASE, model: "DeepSeek-V4.1-Flash-1017", modelLabel: "DeepSeek Flash" },
  { lane: "kilo", laneLabel: "Kilo", baseUrl: FREE_KILO_BASE, model: "upstage/solar-mini-4-5-free", modelLabel: "Solar Mini", extraBody: { reasoning: { enabled: false } } },
  { lane: "kilo", laneLabel: "Kilo", baseUrl: FREE_KILO_BASE, model: "nvidia/nemotron-3.5-super-vl:free", modelLabel: "Nemotron Super", extraBody: { reasoning: { enabled: false } } },
  /* sceglie Kilo fra i modelli gratuiti del momento: resta valido quando i due qui sopra cambiano */
  { lane: "kilo", laneLabel: "Kilo", baseUrl: FREE_KILO_BASE, model: "kilo-auto/free", modelLabel: "scelta automatica", extraBody: { reasoning: { enabled: false } } },
];

export interface OnlineCallResult {
  content: string;
  model: string;
  latencyMs: number;
}

/** Dove si conserva la scelta del motore: un file privato sul PC, il browser nella demo online. */
export interface AiConfigStore {
  /** null = nessuno ha mai scelto */
  read(): string | null;
  write(text: string): void;
}

export interface AiManagerOptions {
  /** Usato dal wrapper Node per il file sul PC; il core shared non lo legge direttamente. */
  storageDir?: string;
  store?: AiConfigStore;
  /** Variabili d'ambiente generiche; i nomi delle chiavi enterprise sono nel wrapper Node. */
  env?: Record<string, string | undefined>;
  /** Fallback chiavi iniettato dal wrapper: il core browser non conosce nomi di variabili server. */
  envKeyFallback?: (provider: AiProviderId, env: Record<string, string | undefined>) => string;
  /** Override degli endpoint gratuiti forniti dal server, mai da una richiesta del client. */
  freeEndpointOverrides?: { ovh?: string; kilo?: string };
  /** testi dei motori mostrati nelle Impostazioni */
  presets?: AiPresetPublic[];
  /** indirizzo del sito, quando le chiamate partono dal browser: lì valgono le regole CORS dei servizi */
  webOrigin?: string;
  /** Default sicuro: la conferma di un adulto è richiesta per ogni trasferimento esterno. */
  requireParentalConsent?: boolean;
  /** Le chiavi enterprise non devono mai essere persistite o lette dal client. */
  allowApiKeys?: boolean;
  log?: (msg: string) => void;
}

export interface ChatMessageWire {
  role: "system" | "user" | "assistant";
  content: string;
}

export function createAiManager(options: AiManagerOptions) {
  // Il core è condiviso: senza store usa solo RAM; il wrapper Node fornisce file ed environment.
  const store = options.store ?? { read: () => null, write: () => {} };
  const env = options.env ?? {};
  const { webOrigin } = options;
  const requireParentalConsent = options.requireParentalConsent ?? true;
  const allowApiKeys = options.allowApiKeys ?? true;
  const activeRequests = new Set<AbortController>();

  /* finché nessuno ha scritto in chat non c'è un «ultimo motore» usato davvero (at: 0) */
  let lastEngine: EngineUsageInfo = {
    provider: "offline",
    label: "Motore offline",
    online: false,
    fallback: false,
    at: 0,
  };

  // Rate limit semplice in memoria (max 30 richieste/minuto per indirizzo IP) sulle rotte che fanno chiamate di rete.
  const aiRateBuckets = new Map<string, number[]>();
  function allowSensitiveCall(req: IncomingMessage): boolean {
    const ip = req.socket.remoteAddress || "local";
    const nowMs = Date.now();
    const prev = (aiRateBuckets.get(ip) || []).filter((t) => nowMs - t < 60_000);
    if (prev.length >= 30) return false;
    prev.push(nowMs);
    aiRateBuckets.set(ip, prev);
    return true;
  }

  function defaultsFor(provider: AiProviderId): StoredAiConfig {
    const preset = getPreset(provider);
    return {
      provider,
      model: preset.defaultModel,
      baseUrl: preset.baseUrl,
      apiKey: "",
      updatedAt: Date.now(),
      privacy: { externalEnabled: false, consent: null },
    };
  }

  function envFallbackKey(provider: AiProviderId): string {
    if (!allowApiKeys || provider === "free") return "";
    // Il pool gratuito non prende mai chiavi; le altre arrivano solo dal wrapper server.
    return options.envKeyFallback?.(provider, env).trim() ?? "";
  }

  function loadStored(): StoredAiConfig {
    // Nuove installazioni (nessun file salvato): AI gratuita online, con ripiego automatico offline.
    // Se invece il file esiste ma è illeggibile restiamo offline: chi aveva scelto di non usare
    // Internet non deve ritrovarsi online per colpa di un file rovinato.
    const fallback = defaultsFor("offline");
    try {
      const text = store.read();
      if (text === null) return { ...defaultsFor(DEFAULT_AI_PROVIDER), updatedAt: 0 };
      const raw = JSON.parse(text) as Partial<StoredAiConfig>;
      const provider: AiProviderId = isAiProvider(raw.provider) ? raw.provider : "offline";
      const def = defaultsFor(provider);
      let cfg: StoredAiConfig = {
        provider,
        model: sanitizeModel(raw.model, def.model),
        baseUrl: sanitizeBaseUrl(raw.baseUrl, def.baseUrl),
        apiKey: allowApiKeys && typeof raw.apiKey === "string" ? raw.apiKey.trim() : "",
        updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
        privacy: normalizeAiPrivacy(raw.privacy),
      };
      // Non cambiare il baseUrl salvato se appartiene a un provider diverso
      if (provider !== "custom" && provider !== "ollama" && typeof raw.baseUrl !== "string") {
        cfg.baseUrl = def.baseUrl;
      }
      if (provider === "free") cfg.apiKey = "";
      if (!cfg.apiKey && allowApiKeys) {
        const envKey = envFallbackKey(provider);
        if (envKey) cfg = { ...cfg, apiKey: envKey };
      }
      return cfg;
    } catch (err) {
      options.log?.(`Impossibile leggere la scelta del motore AI, uso configurazione sicura predefinita: ${(err as Error).message}`);
      return fallback;
    }
  }

  function writeStored(cfg: StoredAiConfig): void {
    const clean: StoredAiConfig = {
      provider: cfg.provider,
      model: cfg.model,
      baseUrl: cfg.baseUrl,
      apiKey: allowApiKeys ? cfg.apiKey : "",
      updatedAt: Date.now(),
      privacy: normalizeAiPrivacy(cfg.privacy),
    };
    store.write(JSON.stringify(clean, null, 2) + "\n");
  }

  function allowedBaseUrlsFor(provider: AiProviderId, configuredBaseUrl: string): string[] {
    // Il pool gratuito ha una lista di endpoint fissi: un baseUrl salvato o un override
    // della richiesta non possono estendere il consenso ad altri domini.
    const values = provider === "free" ? [getPreset(provider).baseUrl] : [configuredBaseUrl, getPreset(provider).baseUrl];
    if (provider === "free") {
      for (const candidate of FREE_CANDIDATES) {
        values.push(candidate.baseUrl);
        const override = options.freeEndpointOverrides?.[candidate.lane];
        if (override?.trim()) values.push(override.trim().replace(/\/+$/, ""));
      }
    }
    return Array.from(new Set(values.filter((value) => Boolean(value && value.trim()))));
  }

  function privacyDecision(provider: AiProviderId, url: string): AiPrivacyDecision {
    const cfg = loadStored();
    return evaluateAiPrivacy({
      privacy: cfg.privacy,
      provider,
      url,
      allowedBaseUrls: allowedBaseUrlsFor(provider, cfg.baseUrl),
      requireParentalConsent,
    });
  }

  function assertPrivacyAllowed(provider: AiProviderId, url: string): void {
    const decision = privacyDecision(provider, url);
    if (!decision.allowed) throw new AiPrivacyError(decision.reason, decision.message || privacyBlockMessage(decision.reason));
  }

  function revokeActiveRequests(): void {
    for (const controller of activeRequests) controller.abort(new Error("Consenso AI revocato."));
    activeRequests.clear();
  }

  function publicPayload() {
    const cfg = loadStored();
    const preset = getPreset(cfg.provider);
    const privacy = normalizeAiPrivacy(cfg.privacy);
    const privacyCheck = cfg.provider === "offline"
      ? { allowed: true, external: false, reason: "local" as const, message: "" }
      : privacyDecision(cfg.provider, cfg.baseUrl || preset.baseUrl);
    const hasRequiredKey = !preset.needsKey || Boolean(cfg.apiKey);
    const externalAuthorized = cfg.provider !== "offline" && privacyCheck.allowed && hasRequiredKey;
    return {
      ok: true,
      provider: cfg.provider,
      mode: cfg.provider,
      effectiveProvider: externalAuthorized ? cfg.provider : "offline",
      model: preset.id === "offline" ? preset.defaultModel : cfg.model,
      baseUrl: cfg.baseUrl,
      hasKey: Boolean(cfg.apiKey),
      keyPreview: cfg.apiKey ? "••••••••" : "",
      needsKey: preset.needsKey,
      onlineConfigured: cfg.provider !== "offline" && hasRequiredKey,
      externalAuthorized,
      privacy,
      privacyNotice: AI_PRIVACY_NOTICE,
      privacyBlockReason: privacyCheck.allowed ? undefined : privacyCheck.reason,
      updatedAt: cfg.updatedAt,
      lastEngine,
      providers: options.presets ?? AI_PRESETS,
    };
  }

  /** Effettua una singola chiamata HTTP a un endpoint OpenAI-compatible. */
  async function callChatCompletions(
    cfg: { provider: AiProviderId; baseUrl: string; model: string; apiKey: string },
    messages: ChatMessageWire[],
    opts: OnlineCallOptions = {},
  ): Promise<OnlineCallResult> {
    const preset = getPreset(cfg.provider);
    const baseUrl = sanitizeBaseUrl(cfg.baseUrl, preset.baseUrl);
    const url = baseUrl.endsWith("/chat/completions") ? baseUrl : `${baseUrl}/chat/completions`;
    assertSafeAiUrl(url, cfg.provider);
    // Il gate è l'ultima barriera prima di ogni chiamata, non solo una spunta UI.
    assertPrivacyAllowed(cfg.provider, url);
    const timeoutMs = Math.max(1500, Math.min(60_000, opts.timeoutMs ?? 22_000));

    // Limiti espliciti anche per i provider non gratuiti: niente payload o risposta illimité.
    const boundedMessages = messages.slice(0, 16).map((message) => ({
      ...message,
      content: message.content.slice(0, message.role === "system" ? 12_000 : 2_500),
    }));
    const maxTokens = Math.min(2_000, Math.max(1, Math.round(opts.maxTokens ?? 700)));
    const body: Record<string, unknown> = {
      model: cfg.model,
      messages: boundedMessages,
      temperature: opts.temperature ?? 0.8,
      stream: false,
      max_tokens: maxTokens,
    };
    if (opts.jsonMode) body.response_format = { type: "json_object" };
    if (opts.extraBody) {
      for (const [k, v] of Object.entries(opts.extraBody)) {
        if (k !== "model" && k !== "messages" && k !== "stream" && k !== "max_tokens" && v !== undefined) body[k] = v;
      }
    }

    /* dal browser solo intestazioni che i servizi accettano da un sito: uno User-Agent nostro farebbe fallire il controllo CORS */
    const headers: Record<string, string> = webOrigin ? { "Content-Type": "application/json" } : { "Content-Type": "application/json", "User-Agent": "nina-tamagotchi/1.0" };
    // Chiave SOLO nell'header Authorization, mai nell'URL. Per Ollama/server senza chiave la omettiamo se assente.
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;

    const started = Date.now();
    let response: Response;
    const controller = new AbortController();
    activeRequests.add(controller);
    const timeout = setTimeout(() => controller.abort(new Error("Timeout richiesta AI")), timeoutMs);
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        redirect: "error",
        signal: controller.signal,
      });
    } catch (err) {
      const e = err as Error & { name?: string; cause?: { code?: string } };
      if (controller.signal.aborted && /Consenso AI revocato/i.test(String(controller.signal.reason))) {
        throw new AiPrivacyError("consent_revoked", "Il consenso è stato revocato durante la richiesta: uso il motore locale.");
      }
      const code = e.cause?.code;
      if (e.name === "TimeoutError" || /timed out|timeout/i.test(e.message)) {
        throw new Error(`Il modello non ha risposto entro ${Math.round(timeoutMs / 1000)} secondi (timeout).`);
      }
      if (cfg.provider === "ollama" || /127\.0\.0\.1|localhost/.test(baseUrl)) {
        if (webOrigin) throw new Error(`Non riesco a contattare Ollama/servizio locale su ${baseUrl}. Avvialo permettendo questo sito (OLLAMA_ORIGINS=${webOrigin}) e, se il browser chiede di accedere ai dispositivi locali, accetta.`);
        throw new Error(
          `Non riesco a contattare Ollama/servizio locale su ${baseUrl}${code ? ` (${code})` : ""}. Verifica che sia avviato e che il modello "${cfg.model}" sia scaricato (es. ollama run ${cfg.model}).`,
        );
      }
      throw new AiUnreachableError(`Nessuna connessione con il server del modello (${code || (webOrigin ? "rete assente, oppure il servizio non accetta richieste da un sito web" : "rete non raggiungibile")}).`);
    } finally {
      clearTimeout(timeout);
      activeRequests.delete(controller);
    }

    const latencyMs = Date.now() - started;
    if (!response.ok) {
      const rawText = redactSecret(await response.text(), cfg.apiKey);
      let detail = rawText;
      try {
        const parsed = JSON.parse(rawText) as { error?: { message?: string } | string; message?: string };
        const msg = typeof parsed.error === "string" ? parsed.error : parsed.error?.message || parsed.message;
        if (typeof msg === "string" && msg) detail = redactSecret(msg, cfg.apiKey);
      } catch { /* testo non JSON: lascia detail così com'è */ }

      if (response.status === 401 || response.status === 403) {
        throw new AiStatusError(response.status, `Chiave API non valida o non autorizzata (HTTP ${response.status}). Controlla di averla incollata per intero dalla console ufficiale.`);
      }
      if (response.status === 404) {
        throw new AiStatusError(404, `Modello "${cfg.model}" non trovato o non disponibile per la tua chiave (HTTP 404). Puoi cambiarlo o premere "Mostra i modelli della mia chiave".`);
      }
      if (response.status === 429) {
        throw new AiStatusError(429, `Limite gratuito momentaneo raggiunto sul provider (troppe richieste o quota giornaliera esaurita). Aspetta un minuto oppure usa un altro modello.`);
      }
      if (response.status >= 500) {
        throw new AiStatusError(response.status, `Il server del modello ha avuto un problema momentaneo (HTTP ${response.status}). Riprova fra poco.`);
      }
      throw new AiStatusError(response.status, `Il servizio ha risposto HTTP ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`);
    }

    const data = (await response.json().catch(() => null)) as {
      choices?: { message?: { content?: string | { type?: string; text?: string }[] | null } }[];
    } | null;
    const rawContent = data?.choices?.[0]?.message?.content;
    const text = typeof rawContent === "string"
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent.map((p) => (typeof p === "object" && p?.text ? p.text : "")).join("")
        : "";
    if (!text || !text.trim()) {
      throw new Error("Il modello ha restituito una risposta vuota.");
    }
    return { content: text.trim(), model: cfg.model, latencyMs };
  }

  /* Stato solo in RAM (niente file): cooldown e ultima chiamata per modello del pool free,
     cosi' non martelliamo modelli gia' in 429 e ruotiamo sui modelli OVH con quota separata. */
  const freeCooldownUntil = new Map<string, number>();
  const freeLastCallAt = new Map<string, number>();
  const freeKeyOf = (c: FreeCandidate) => `${c.lane}:${c.model}`;

  async function completeFreeChat(
    messages: ChatMessageWire[],
    freeOpts: { maxTokens?: number; timeoutBudgetMs?: number } = {},
  ): Promise<{ content: string; asJson: boolean; model: string; latencyMs: number; laneLabel: string; modelLabel: string }> {
    const current = loadStored();
    assertPrivacyAllowed("free", current.baseUrl || FREE_OVH_BASE);
    const startedAll = Date.now();
    const deadline = startedAll + (freeOpts.timeoutBudgetMs ?? 24_000);
    const laneBase = (c: FreeCandidate): string => {
      const envUrl = options.freeEndpointOverrides?.[c.lane];
      return (envUrl && envUrl.trim() ? envUrl : c.baseUrl).trim().replace(/\/+$/, "");
    };
    const now0 = Date.now();
    const isAvailableNow = (c: FreeCandidate): boolean => {
      const k = freeKeyOf(c);
      if ((freeCooldownUntil.get(k) || 0) > now0) return false;
      const last = freeLastCallAt.get(k) || 0;
      const minGap = c.lane === "ovh" ? 22_000 : 1_200;
      if (now0 - last < minGap) return false;
      return true;
    };
    const fresh = FREE_CANDIDATES.filter(isAvailableNow);
    /* Se abbiamo appena fatto tante chat e tutti risultano "in pausa" per qualche secondo,
       proviamo comunque i modelli Kilo (che non hanno un limite di 2 al minuto ma orario)
       che non siano in cooldown attivo per errori di quota. */
    let queue = fresh.length > 0
      ? fresh
      : FREE_CANDIDATES.filter((c) => c.lane === "kilo" && (freeCooldownUntil.get(freeKeyOf(c)) || 0) <= now0);
    if (queue.length === 0) queue = [...FREE_CANDIDATES];

    /* Alterniamo le due reti (OVHcloud e Kilo) invece di provare 5 modelli OVH uno dietro l'altro:
       cosi' anche se un IP ha OVH lento o in timeout passiamo subito al secondo modello gratuito su Kilo
       e viceversa. Rispetto per la disponibilita' e per i cooldown in RAM. */
    const interleaved: FreeCandidate[] = [];
    const ovhQ = queue.filter((c) => c.lane === "ovh");
    const kiloQ = queue.filter((c) => c.lane === "kilo");
    const maxQ = Math.max(ovhQ.length, kiloQ.length);
    for (let i = 0; i < maxQ; i++) {
      if (ovhQ[i]) interleaved.push(ovhQ[i]);
      if (kiloQ[i]) interleaved.push(kiloQ[i]);
    }

    let saw429 = false;
    let sawHttpError = false;
    /* dal browser: reti che non hanno proprio risposto. Se l'altra risponde, Internet c'è e per un po' non le riproviamo */
    const unreachable = new Set<FreeCandidate["lane"]>();

    for (const cand of interleaved) {
      if (unreachable.has(cand.lane)) continue;
      const leftMs = deadline - Date.now();
      if (leftMs < 1400) break;
      const k = freeKeyOf(cand);
      const perTryMs = Math.min(cand.lane === "ovh" ? 4800 : 7800, leftMs);
      freeLastCallAt.set(k, Date.now());
      try {
        const r = await callChatCompletions(
          { provider: "free", baseUrl: laneBase(cand), model: cand.model, apiKey: "" },
          messages,
          {
            timeoutMs: perTryMs,
            jsonMode: false, // il JSON lo chiede il system prompt: piu' compatibile fra modelli open-weight
            maxTokens: freeOpts.maxTokens ?? 650,
            temperature: 0.75,
            ...(cand.extraBody ? { extraBody: cand.extraBody } : {}),
          },
        );
        if (r.content && r.content.trim().length >= 2) {
          for (const c of FREE_CANDIDATES) if (unreachable.has(c.lane)) freeCooldownUntil.set(freeKeyOf(c), Date.now() + 10 * 60_000);
          return {
            content: r.content.trim(),
            asJson: false,
            model: r.model,
            latencyMs: r.latencyMs,
            laneLabel: cand.laneLabel,
            modelLabel: cand.modelLabel,
          };
        }
        freeCooldownUntil.set(k, Date.now() + 45_000);
      } catch (err) {
        if (err instanceof AiPrivacyError) throw err;
        const st = err instanceof AiStatusError ? err.status : 0;
        const msg = String((err as Error)?.message || err);
        const looksTimeout = /timeout|entro .*secondi|abort/i.test(msg);
        if (st === 429) {
          saw429 = true;
          freeCooldownUntil.set(k, Date.now() + (cand.lane === "kilo" ? 90_000 : 50_000));
        } else if (st === 401 || st === 403 || st === 404 || st === 400 || st === 422) {
          sawHttpError = true;
          freeCooldownUntil.set(k, Date.now() + 12 * 60_000);
        } else if (st >= 500) {
          sawHttpError = true;
          freeCooldownUntil.set(k, Date.now() + 40_000);
        } else {
          if (webOrigin && err instanceof AiUnreachableError) unreachable.add(cand.lane);
          freeCooldownUntil.set(k, Date.now() + (looksTimeout ? 35_000 : 25_000));
        }
        // Passa subito al candidato successivo senza bloccare l'utente.
        continue;
      }
    }

    if (saw429) {
      throw new AiStatusError(
        429,
        "I canali AI gratuiti online sono tutti momentaneamente occupati (limite gratuito raggiunto). Riprova tra poco o continua con il motore offline integrato.",
      );
    }
    if (sawHttpError) {
      throw new Error(
        "I canali AI gratuiti online non sono riusciti a completare la risposta in questo momento: prova ancora fra poco.",
      );
    }
    throw new Error(
      "Nessun canale AI gratuito raggiungibile via Internet in questo momento (rete assente o troppo lenta).",
    );
  }

  /** Prova JSON mode; se il provider non lo accetta ritenta senza response_format e poi in testo semplice. */
  async function completeStructuredChat(
    messages: ChatMessageWire[],
  ): Promise<{ content: string; asJson: boolean; model: string; latencyMs: number; laneLabel?: string; modelLabel?: string }> {
    const cfg = loadStored();
    if (cfg.provider === "offline") throw new AiPrivacyError("local", "Il motore locale non usa il provider HTTP.");
    assertPrivacyAllowed(cfg.provider, cfg.baseUrl || getPreset(cfg.provider).baseUrl);
    if (cfg.provider === "free") {
      return await completeFreeChat(messages);
    }
    const timeoutMs = 22_000;

    // Tentativo 1: JSON mode
    try {
      const r = await callChatCompletions(cfg, messages, { timeoutMs, jsonMode: true });
      return { ...r, asJson: true };
    } catch (err) {
      if (err instanceof AiPrivacyError) throw err;
      const status = err instanceof AiStatusError ? err.status : 0;
      // Non ritentare lo stesso payload identico per errori di chiave/quota o server muto
      if (status === 401 || status === 403 || status === 429 || status === 0 || status >= 500) {
        throw err;
      }
      // status 400/404/422 o Timeout parziale o contenuto non JSON: proseguiamo sotto
      if (status === 404) {
        // 404 può essere modello inesistente: rifare senza response_format non cambia il modello.
        // Proviamo comunque una volta perché alcuni gateway rispondono 404 sulla rotta con response_format non supportata.
      }
    }

    // Tentativo 2: stesso system prompt, senza response_format
    try {
      const r = await callChatCompletions(cfg, messages, { timeoutMs: 18_000, jsonMode: false });
      return { ...r, asJson: false };
    } catch (err2) {
      if (err2 instanceof AiPrivacyError) throw err2;
      const status2 = err2 instanceof AiStatusError ? err2.status : 0;
      if (status2 === 401 || status2 === 403 || status2 === 429 || status2 === 404 || status2 === 0 || status2 >= 500) {
        throw err2;
      }
      // Tentativo 3: formato libero, solo la battuta in italiano (pensiamo noi ai metadati locali)
      const freeMessages: ChatMessageWire[] = [
        {
          role: "system",
          content:
            "Sei un personaggio di un gioco di peluche virtuale. Rispondi SOLO con il messaggio da scrivere in chat all'umano, in italiano naturale e breve, senza asterischi, senza JSON e senza didascalie.",
        },
        ...messages.filter((m) => m.role !== "system"),
      ];
      const r = await callChatCompletions(cfg, freeMessages, { timeoutMs: 18_000, jsonMode: false });
      return { ...r, asJson: false };
    }
  }

  async function listModels(input: { provider?: unknown; baseUrl?: unknown; apiKey?: unknown }): Promise<{ ok: boolean; models: string[]; message?: string }> {
    const stored = loadStored();
    const provider: AiProviderId = isAiProvider(input.provider) ? input.provider : stored.provider;
    const preset = getPreset(provider);
    if (!allowApiKeys && typeof input.apiKey === "string" && input.apiKey.trim()) {
      return { ok: false, models: [], message: "Nella demo le chiavi API non sono accettate: usa il provider gratuito o configura il servizio lato server." };
    }
    if (provider === "offline") return { ok: false, models: [], message: "Il motore locale integrato non ha bisogno di un elenco modelli esterno." };
    if (provider === "free") {
      return {
        ok: true,
        models: FREE_CANDIDATES.map((c) => c.model),
        message: "Pool gratuito senza chiave: il modello giusto viene scelto automaticamente a ogni messaggio.",
      };
    }
    const baseUrl = sanitizeBaseUrl(input.baseUrl, stored.baseUrl || preset.baseUrl);
    const apiKey =
      typeof input.apiKey === "string" && input.apiKey.trim()
        ? input.apiKey.trim()
        : stored.apiKey || envFallbackKey(provider);

    const modelsUrl = baseUrl.endsWith("/models") ? baseUrl : `${baseUrl}/models`;
    const privacyCheck = privacyDecision(provider, modelsUrl);
    if (!privacyCheck.allowed) {
      return { ok: false, models: [], message: `${privacyCheck.message} Salva prima il consenso nelle impostazioni AI.` };
    }
    const headers: Record<string, string> = {};
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const controller = new AbortController();
    activeRequests.add(controller);
    const timeout = setTimeout(() => controller.abort(new Error("Timeout elenco modelli AI")), 15_000);
    try {
      assertSafeAiUrl(modelsUrl, provider);
      const res = await fetch(modelsUrl, { method: "GET", headers, redirect: "error", signal: controller.signal });
      if (!res.ok) {
        return { ok: false, models: [], message: `Il provider non ha restituito l'elenco dei modelli (HTTP ${res.status}). Puoi comunque scrivere il nome del modello a mano.` };
      }
      const data = (await res.json().catch(() => null)) as { data?: { id?: string }[]; models?: { name?: string }[] } | null;
      let ids: string[] = [];
      if (Array.isArray(data?.data)) ids = data!.data!.map((m) => String(m.id || "")).filter(Boolean);
      else if (Array.isArray(data?.models)) ids = data!.models!.map((m) => String(m.name || "")).filter(Boolean);
      ids = ids.map((id) => id.replace(/^models\//, "").replace(/^models\//, ""));
      ids = Array.from(new Set(ids)).sort();
      if (!ids.length) return { ok: false, models: [], message: "Il provider non ha elencato modelli per questa chiave: puoi comunque scrivere il modello a mano." };
      return { ok: true, models: ids.slice(0, 200) };
    } catch (err) {
      const revoked = controller.signal.aborted && /Consenso AI revocato/i.test(String(controller.signal.reason));
      return {
        ok: false,
        models: [],
        message: revoked
          ? "Il consenso è stato revocato durante la richiesta: nessun elenco modelli è stato richiesto."
          : `Elenco dei modelli non disponibile (${redactSecret((err as Error).message, apiKey)}). Puoi comunque scrivere il modello a mano.`,
      };
    } finally {
      clearTimeout(timeout);
      activeRequests.delete(controller);
    }
  }

  async function testConnection(input: { provider?: unknown; model?: unknown; baseUrl?: unknown; apiKey?: unknown }) {
    const stored = loadStored();
    const provider: AiProviderId = isAiProvider(input.provider) ? input.provider : stored.provider;
    const preset = getPreset(provider);
    if (!allowApiKeys && typeof input.apiKey === "string" && input.apiKey.trim()) {
      return { ok: false, provider, model: preset.defaultModel, latencyMs: 0, message: "Nella demo le chiavi API non sono accettate: usa il provider gratuito o configura il servizio lato server." };
    }

    if (provider === "offline") {
      return { ok: true, provider, model: preset.defaultModel, latencyMs: 1, message: "Il motore locale integrato è pronto: non usa internet e non richiede chiavi." };
    }

    if (provider === "free") {
      try {
        const r = await completeFreeChat(
          [
            { role: "system", content: "Sei un personaggio di peluche simpatico. Rispondi in italiano, in UNA sola frase breve (max 10 parole), senza aggettivi al maschile o al femminile su di te (per esempio: Che bello chattare con te!), senza asterischi e senza JSON." },
            { role: "user", content: "Salutami: iniziamo a chattare!" },
          ],
          { maxTokens: 120, timeoutBudgetMs: 22_000 },
        );
        const cleanProbeSample = (raw: string): string => {
          let txt = String(raw || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
          try {
            const obj = JSON.parse(txt.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim());
            if (obj && typeof obj.reply === "string") txt = obj.reply;
          } catch {
            const m = txt.match(/"reply"\s*:\s*"((?:\\.|[^"\\])*)"/);
            if (m) { try { txt = JSON.parse(`"${m[1]}"`) as string; } catch { txt = m[1]; } }
          }
          return txt
            .replace(/```(?:json)?/gi, "")
            .replace(/(\d)\s*\*\s*(?=[\d(])/g, "$1×")
            .replace(/\*+/g, "")
            .replace(/[{}"]+/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 110);
        };
        const sample = cleanProbeSample(r.content) || "Ciao, eccomi qui!";
        return {
          ok: true,
          provider,
          model: r.model,
          latencyMs: r.latencyMs,
          sample,
          message: `Funziona davvero e senza nessuna chiave! Ti ha risposto ${r.laneLabel} (${r.modelLabel}) in ${(r.latencyMs / 1000).toFixed(1)} s: «${sample}»`,
        };
      } catch (err) {
        return {
          ok: false,
          provider,
          model: preset.defaultModel,
          latencyMs: 0,
          message: redactSecret((err as Error).message || "Prova non riuscita: controlla la connessione Internet.", ""),
        };
      }
    }

    // Se stai provando un provider diverso da quello salvato senza aver ancora salvato,
    // usa i default di QUEL provider per baseUrl e modello, non quelli dell'altro!
    const baseUrl = sanitizeBaseUrl(
      input.baseUrl ?? (provider !== stored.provider ? preset.baseUrl : stored.baseUrl),
      preset.baseUrl,
    );
    const model = sanitizeModel(
      input.model ?? (provider !== stored.provider ? preset.defaultModel : stored.model),
      preset.defaultModel,
    );
    const apiKey =
      typeof input.apiKey === "string" && input.apiKey.trim()
        ? input.apiKey.trim()
        : (provider === stored.provider ? stored.apiKey : "") || envFallbackKey(provider);

    if (preset.needsKey && !apiKey) {
      return {
        ok: false,
        provider,
        model,
        latencyMs: 0,
        message: `Per usare ${preset.shortLabel} serve prima incollare la tua chiave API gratuita (${preset.keyUrl || "console del provider"}).`,
      };
    }

    try {
      const r = await callChatCompletions(
        { provider, baseUrl, model, apiKey },
        [
          { role: "system", content: "Rispondi in italiano in massimo 8 parole, senza asterischi." },
          { role: "user", content: `Salutami in un messaggio breve e carino, senza aggettivi al maschile o al femminile su di te (solo testo, niente JSON).` },
        ],
        { timeoutMs: 22_000, jsonMode: false, maxTokens: 160, temperature: 0.5 },
      );
      return {
        ok: true,
        provider,
        model,
        latencyMs: r.latencyMs,
        sample: r.content.slice(0, 160),
        message: `Connessione riuscita con ${preset.shortLabel} (modello ${model}) in ${(r.latencyMs / 1000).toFixed(1)} s!`,
      };
    } catch (err) {
      return {
        ok: false,
        provider,
        model,
        latencyMs: 0,
        message: redactSecret((err as Error).message || "Test non riuscito.", apiKey),
      };
    }
  }

  async function readRequestBody(req: IncomingMessage, maxBytes = 128_000): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let size = 0;
      req.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > maxBytes) {
          reject(new Error("Richiesta troppo grande."));
          req.destroy();
          return;
        }
        chunks.push(Buffer.from(chunk));
      });
      req.on("end", () => {
        if (!chunks.length) return resolve({});
        try {
          const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
          resolve(parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {});
        } catch {
          reject(new Error("Il corpo della richiesta non è JSON valido."));
        }
      });
      req.on("error", reject);
    });
  }

  function sendJson(res: ServerResponse, status: number, body: unknown) {
    const payload = JSON.stringify(body);
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Length": Buffer.byteLength(payload),
    });
    res.end(payload);
  }

  type AiHttpReply = { status: number; body: unknown };

  function readPrivacyRequest(body: Record<string, unknown>): AiPrivacyRequest | null {
    if (body.privacy === undefined) return null;
    if (!body.privacy || typeof body.privacy !== "object") throw new Error("Richiesta privacy non valida.");
    const raw = body.privacy as Record<string, unknown>;
    if (raw.action !== "grant" && raw.action !== "revoke") throw new Error("Azione privacy non valida.");
    const provider = raw.provider === undefined ? undefined : isAiProvider(raw.provider) ? raw.provider : null;
    if (provider === null) throw new Error("Provider privacy non valido.");
    if (raw.action === "grant") {
      if (!provider || provider === "offline") throw new Error("Per il consenso serve un provider online.");
      if (raw.informativeVersion !== AI_PRIVACY_INFORMATIVE_VERSION) throw new Error("Rileggi l'informativa aggiornata prima di dare il consenso.");
      if (raw.parentalConfirmation !== true) throw new Error("Serve la conferma esplicita di un adulto.");
      if (typeof raw.baseUrl !== "string" || !raw.baseUrl.trim()) throw new Error("Endpoint del provider non valido.");
    }
    return {
      action: raw.action,
      ...(provider ? { provider } : {}),
      ...(typeof raw.baseUrl === "string" ? { baseUrl: raw.baseUrl } : {}),
      ...(typeof raw.informativeVersion === "string" ? { informativeVersion: raw.informativeVersion } : {}),
      ...(typeof raw.parentalConfirmation === "boolean" ? { parentalConfirmation: raw.parentalConfirmation } : {}),
    };
  }

  function disabledPrivacy(previous: AiPrivacySettings | undefined, now: number): AiPrivacySettings {
    const old = normalizeAiPrivacy(previous);
    return {
      externalEnabled: false,
      consent: old.consent ? { ...old.consent, revokedAt: now } : null,
    };
  }

  /** Le rotte /api/ai-* senza niente di Node: sul PC le chiama `handleHttp`, nella demo il browser. */
  async function handleJson(method: string, pathname: string, body: Record<string, unknown>): Promise<AiHttpReply> {
    try {
      if (method === "GET" && (pathname === "/api/ai-status" || pathname === "/api/ai-settings")) return { status: 200, body: publicPayload() };

      if (method === "POST" && pathname === "/api/ai-settings") {
        const cur = loadStored();
        const privacyRequest = readPrivacyRequest(body);
        const requestedProvider = isAiProvider(body.provider) ? body.provider : privacyRequest?.provider;
        const nextProvider: AiProviderId = requestedProvider ?? cur.provider;
        if (privacyRequest?.provider && body.provider !== undefined && !isAiProvider(body.provider)) {
          throw new Error("Provider della richiesta non valido.");
        }
        if (privacyRequest?.provider && body.provider !== undefined && body.provider !== privacyRequest.provider) {
          throw new Error("Il provider del consenso non coincide con la configurazione.");
        }
        const preset = getPreset(nextProvider);
        const switched = nextProvider !== cur.provider;
        const requestedBaseUrl = privacyRequest?.action === "grant" ? privacyRequest.baseUrl : body.baseUrl;
        const baseUrl = nextProvider === "free"
          ? preset.baseUrl
          : sanitizeBaseUrl(
              requestedBaseUrl !== undefined
                ? requestedBaseUrl
                : switched ? preset.baseUrl : cur.baseUrl,
              preset.baseUrl,
            );
        const model = sanitizeModel(
          body.model !== undefined
            ? body.model
            : switched ? preset.defaultModel : cur.model,
          preset.defaultModel,
        );
        if (!allowApiKeys && typeof body.apiKey === "string" && body.apiKey.trim()) {
          throw new Error("Le chiavi API non sono ammesse nella demo: configurale solo lato server.");
        }
        let apiKey = switched ? "" : cur.apiKey;
        if (body.clearKey === true) apiKey = "";
        else if (typeof body.apiKey === "string" && body.apiKey.trim()) apiKey = body.apiKey.trim();
        if (nextProvider === "free") apiKey = "";
        if (nextProvider !== "offline") assertSafeAiUrl(baseUrl.endsWith("/chat/completions") ? baseUrl : `${baseUrl}/chat/completions`, nextProvider);

        const now = Date.now();
        let privacy = normalizeAiPrivacy(cur.privacy);
        if (privacyRequest?.action === "revoke") {
          privacy = disabledPrivacy(cur.privacy, now);
          revokeActiveRequests();
        } else if (nextProvider === "offline") {
          privacy = disabledPrivacy(cur.privacy, now);
          revokeActiveRequests();
        } else if (privacyRequest?.action === "grant") {
          if (privacyRequest.parentalConfirmation !== true || privacyRequest.informativeVersion !== AI_PRIVACY_INFORMATIVE_VERSION) {
            throw new Error("Consenso non valido: serve l'attestazione di un adulto e l'informativa corrente.");
          }
          if (!privacyRequest.baseUrl || baseUrl !== privacyRequest.baseUrl.replace(/\/+$/, "")) {
            throw new Error("L'endpoint del consenso non coincide con la configurazione salvata.");
          }
          const consent: AiConsentRecord = {
            provider: nextProvider,
            baseUrl,
            informativeVersion: AI_PRIVACY_INFORMATIVE_VERSION,
            grantedAt: now,
            parentalConfirmation: true,
          };
          privacy = { externalEnabled: true, consent };
        } else if (switched || baseUrl !== cur.baseUrl || !privacy.externalEnabled) {
          // Una preference legacy non è un consenso. Cambare provider o endpoint richiede
          // una nuova informativa e una nuova attestazione.
          privacy = disabledPrivacy(cur.privacy, now);
        }
        writeStored({ provider: nextProvider, model, baseUrl, apiKey, updatedAt: now, privacy });
        const payload = publicPayload();
        const missingKey = preset.needsKey && !apiKey;
        const warn = missingKey
          ? `Configurazione salvata per ${preset.shortLabel}, ma manca la chiave API: finché non la inserisci risponderò col motore locale offline.`
          : !payload.externalAuthorized && nextProvider !== "offline"
            ? "Il motore locale risponde finché non salvi il consenso di un adulto per questo provider."
            : undefined;
        return { status: 200, body: warn ? { ...payload, warning: warn } : payload };
      }

      if (method === "POST" && pathname === "/api/ai-test") return { status: 200, body: await testConnection(body) };
      if (method === "POST" && pathname === "/api/ai-models") return { status: 200, body: await listModels(body) };
      return { status: 405, body: { ok: false, message: "Metodo HTTP non consentito per questa rotta." } };
    } catch (err) {
      return { status: 400, body: { ok: false, message: redactSecret((err as Error).message || "Richiesta non valida.") } };
    }
  }

  /** Middleware HTTP dedicato alle rotte /api/ai-*. Ritorna true se la rotta è stata gestita. */
  async function handleHttp(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<boolean> {
    if (pathname !== "/api/ai-status" && pathname !== "/api/ai-settings" && pathname !== "/api/ai-test" && pathname !== "/api/ai-models") {
      return false;
    }
    const post = req.method === "POST";
    if (post && (pathname === "/api/ai-test" || pathname === "/api/ai-models") && !allowSensitiveCall(req)) {
      sendJson(res, 429, { ok: false, message: "Troppe prove o richieste modelli in poco tempo: aspetta un minuto e riprova con calma." });
      return true;
    }
    let body: Record<string, unknown> = {};
    try {
      if (post && pathname !== "/api/ai-status") body = await readRequestBody(req);
    } catch (err) {
      sendJson(res, 400, { ok: false, message: redactSecret((err as Error).message || "Richiesta non valida.") });
      return true;
    }
    const reply = await handleJson(req.method ?? "GET", pathname, body);
    sendJson(res, reply.status, reply.body);
    return true;
  }

  function useFreeDefault(): StoredAiConfig {
    // Scelta esplicita possibile SOLO su richiesta esplicita di un adulto nelle Impostazioni (mai chiamata dai reset profilo!).
    const cfg = defaultsFor("free");
    writeStored(cfg);
    lastEngine = { provider: "free", label: "AI gratis online", online: false, fallback: false, at: Date.now() };
    return cfg;
  }

  return {
    handleHttp,
    handleJson,
    loadStored,
    useFreeDefault,
    completeStructuredChat,
    privacyDecision,
    revokeConsent() {
      const current = loadStored();
      const privacy = disabledPrivacy(current.privacy, Date.now());
      writeStored({ ...current, privacy, updatedAt: Date.now() });
      revokeActiveRequests();
      lastEngine = {
        provider: "offline",
        label: getPreset("offline").shortLabel,
        online: false,
        fallback: true,
        reason: "Consenso ai servizi esterni revocato: il motore locale risponde dalle richieste successive.",
        at: Date.now(),
      };
      return publicPayload();
    },
    recordEngine(info: EngineUsageInfo) {
      lastEngine = { ...info, at: Date.now() };
    },
    get lastEngine() {
      return lastEngine;
    },
  };
}

export type AiManager = ReturnType<typeof createAiManager>;
