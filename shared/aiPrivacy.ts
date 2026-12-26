// Regole privacy condivise fra server e demo. Il record contiene solo provider,
// endpoint, versione dell'informativa e attestazioni: nessun testo della chat.

export const AI_PRIVACY_INFORMATIVE_VERSION = "2026-12-23-v1";

export interface AiConsentRecord {
  provider: string;
  baseUrl: string;
  informativeVersion: string;
  grantedAt: number;
  parentalConfirmation: boolean;
  revokedAt?: number;
}

export interface AiPrivacySettings {
  /** false finché un adulto non ha esplicitamente abilitato i trasferimenti esterni. */
  externalEnabled: boolean;
  consent: AiConsentRecord | null;
}

export type AiPrivacyBlockReason =
  | "local"
  | "allowed"
  | "external_disabled"
  | "consent_missing"
  | "consent_revoked"
  | "informative_stale"
  | "provider_not_authorized"
  | "endpoint_not_authorized"
  | "parental_confirmation_required"
  | "invalid_configuration";

export interface AiPrivacyDecision {
  allowed: boolean;
  external: boolean;
  reason: AiPrivacyBlockReason;
  message: string;
}

export const DEFAULT_AI_PRIVACY: Readonly<AiPrivacySettings> = Object.freeze({
  externalEnabled: false,
  consent: null,
});

function finiteTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/** Normalizza solo campi noti; una configurazione privacy rovinata resta chiusa. */
export function normalizeAiPrivacy(raw: unknown): AiPrivacySettings {
  if (!raw || typeof raw !== "object") return { externalEnabled: false, consent: null };
  const value = raw as Partial<AiPrivacySettings>;
  if (typeof value.externalEnabled !== "boolean") return { externalEnabled: false, consent: null };
  if (value.consent === null || value.consent === undefined) {
    return { externalEnabled: value.externalEnabled, consent: null };
  }
  if (typeof value.consent !== "object") return { externalEnabled: false, consent: null };
  const consent = value.consent as Partial<AiConsentRecord>;
  if (
    typeof consent.provider !== "string" || !consent.provider ||
    typeof consent.baseUrl !== "string" || !consent.baseUrl ||
    typeof consent.informativeVersion !== "string" || !consent.informativeVersion ||
    !finiteTimestamp(consent.grantedAt) ||
    typeof consent.parentalConfirmation !== "boolean" ||
    (consent.revokedAt !== undefined && !finiteTimestamp(consent.revokedAt))
  ) {
    return { externalEnabled: false, consent: null };
  }
  return {
    externalEnabled: value.externalEnabled,
    consent: {
      provider: consent.provider,
      baseUrl: consent.baseUrl,
      informativeVersion: consent.informativeVersion,
      grantedAt: consent.grantedAt,
      parentalConfirmation: consent.parentalConfirmation,
      ...(consent.revokedAt === undefined ? {} : { revokedAt: consent.revokedAt }),
    },
  };
}

function loopbackHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return host === "localhost" || host.endsWith(".localhost") || host === "::1" || host === "::" ||
    host === "127.0.0.1" || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
}

/** True quando la destinazione è sul dispositivo, non su un servizio remoto. */
export function isLocalAiEndpoint(provider: string, rawUrl: string): boolean {
  if (provider === "offline") return true;
  if (provider !== "ollama" && provider !== "custom") return false;
  try {
    return loopbackHostname(new URL(rawUrl).hostname);
  } catch {
    return false;
  }
}

function endpointKey(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    url.hash = "";
    url.search = "";
    url.pathname = url.pathname.replace(/\/+$/, "");
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function sameEndpoint(a: string, b: string): boolean {
  const left = endpointKey(a), right = endpointKey(b);
  return Boolean(left && right && left === right);
}

/** Una base API (`/v1`) copre i suoi endpoint figlio, mai un prefisso come `/v1evil`. */
function endpointWithin(base: string, target: string): boolean {
  if (sameEndpoint(base, target)) return true;
  try {
    const baseUrl = new URL(endpointKey(base) || base);
    const targetUrl = new URL(endpointKey(target) || target);
    if (baseUrl.origin !== targetUrl.origin) return false;
    const basePath = baseUrl.pathname.replace(/\/+$/, "");
    const targetPath = targetUrl.pathname.replace(/\/+$/, "");
    return targetPath.startsWith(`${basePath}/`);
  } catch {
    return false;
  }
}

/**
 * Valuta la richiesta prima di ogni fetch. `allowedBaseUrls` contiene gli endpoint
 * esplicitamente autorizzati dal manager (pool free inclusi). Per un endpoint custom
 * il consenso deve riferirsi esattamente allo stesso base URL.
 */
export function evaluateAiPrivacy(input: {
  privacy: unknown;
  provider: string;
  url: string;
  allowedBaseUrls?: readonly string[];
  requireParentalConsent?: boolean;
  now?: number;
}): AiPrivacyDecision {
  if (isLocalAiEndpoint(input.provider, input.url)) {
    return { allowed: true, external: false, reason: "local", message: "Destinazione locale: nessun trasferimento esterno." };
  }
  const fail = (reason: AiPrivacyBlockReason, message: string): AiPrivacyDecision => ({ allowed: false, external: true, reason, message });
  if (!endpointKey(input.url)) return fail("invalid_configuration", "Endpoint non valido: uso il motore locale.");
  const privacy = normalizeAiPrivacy(input.privacy);
  if (!privacy.externalEnabled) {
    return fail("external_disabled", "I trasferimenti esterni sono disattivati: uso il motore locale.");
  }
  const consent = privacy.consent;
  if (!consent) return fail("consent_missing", "Manca il consenso documentato: uso il motore locale.");
  if (consent.revokedAt !== undefined && consent.revokedAt <= (input.now ?? Date.now())) {
    return fail("consent_revoked", "Il consenso è stato revocato: uso il motore locale.");
  }
  if (consent.informativeVersion !== AI_PRIVACY_INFORMATIVE_VERSION) {
    return fail("informative_stale", "L'informativa è cambiata: serve un nuovo consenso.");
  }
  if (input.requireParentalConsent !== false && consent.parentalConfirmation !== true) {
    return fail("parental_confirmation_required", "Serve la conferma di un adulto: uso il motore locale.");
  }
  if (consent.provider !== input.provider) {
    return fail("provider_not_authorized", "Il consenso non autorizza questo provider: uso il motore locale.");
  }
  const target = endpointKey(input.url);
  const consentEndpoint = endpointKey(consent.baseUrl);
  const candidates = input.allowedBaseUrls?.length
    ? input.allowedBaseUrls
    : input.provider === "free" ? [] : [consent.baseUrl];
  const targetAuthorized = candidates.some((endpoint) => endpointWithin(endpoint, input.url));
  const consentAuthorized = candidates.some((endpoint) => sameEndpoint(endpoint, consent.baseUrl));
  const providerEndpoint = input.provider === "free" || endpointWithin(consent.baseUrl, input.url);
  if (!target || !consentEndpoint || !targetAuthorized || !consentAuthorized || !providerEndpoint) {
    return fail("endpoint_not_authorized", "L'endpoint non è coperto dal consenso: uso il motore locale.");
  }
  return { allowed: true, external: true, reason: "allowed", message: "Consenso valido per questo provider e endpoint." };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Dati che è più sicuro tenere sul dispositivo invece di inviarli a un provider. */
export function hasSensitiveChatData(text: string, _ownerName?: string | null): boolean {
  const value = text.trim();
  if (!value) return false;
  if (/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b|https?:\/\/|\b(?:\+?\d[\d\s().-]{7,}\d)\b/i.test(value)) return true;
  if (/\b(?:mi\s+chiamo|il\s+mio\s+nome\s+è|il\s+mio\s+nome\s+e)\b/i.test(value)) return true;
  if (/\b(?:vivo|abito|resido)\s+(?:a|in|presso)\s+/i.test(value)) return true;
  if (/\b(?:via|viale|corso|piazza)\s+\d+[A-Za-z]?\b/i.test(value)) return true;
  // Il solo nome dell'umano viene anonimizzato nel payload: non forza il fallback locale.
  return false;
}

/** Rimuove i riferimenti evidenti prima di un eventuale invio autorizzato. */
export function minimizeOutboundText(text: string, ownerName?: string | null): string {
  let value = text.slice(0, 1900)
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/gi, "[contatto rimosso]")
    .replace(/https?:\/\/\S+/gi, "[link rimosso]")
    .replace(/\b(?:\+?\d[\d\s().-]{7,}\d)\b/g, "[numero rimosso]");
  if (ownerName?.trim()) {
    try { value = value.replace(new RegExp(escapeRegExp(ownerName.trim()), "gi"), "l'umano"); } catch { /* ignora */ }
  }
  return value.slice(0, 1900);
}

export function privacyBlockMessage(reason: AiPrivacyBlockReason): string {
  const messages: Record<AiPrivacyBlockReason, string> = {
    local: "",
    allowed: "",
    external_disabled: "I servizi AI esterni sono disattivati.",
    consent_missing: "Serve il consenso di un adulto prima di usare servizi AI esterni.",
    consent_revoked: "Il consenso ai servizi esterni è stato revocato.",
    informative_stale: "L'informativa è stata aggiornata: rileggila e dai un nuovo consenso.",
    provider_not_authorized: "Questo provider non è autorizzato dal consenso salvato.",
    endpoint_not_authorized: "Questo endpoint non è autorizzato dal consenso salvato.",
    parental_confirmation_required: "Serve la conferma di un adulto per i servizi esterni.",
    invalid_configuration: "La configurazione privacy non è valida: uso il motore locale.",
  };
  return messages[reason];
}
