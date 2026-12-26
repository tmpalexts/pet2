import { AI_PRIVACY_INFORMATIVE_VERSION, type AiPrivacySettings } from "../../../../shared/aiPrivacy";

export type AiProviderKey = "offline" | "ollama" | "free" | "gemini" | "groq" | "custom";

export interface AiProviderPresetInfo {
  id: AiProviderKey;
  label: string;
  shortLabel: string;
  baseUrl: string;
  defaultModel: string;
  modelSuggestions: string[];
  needsKey: boolean;
  keyHint: string;
  keyUrl?: string;
  hint: string;
}

export interface AiStatusInfo {
  ok?: boolean;
  provider: AiProviderKey;
  model: string;
  baseUrl: string;
  hasKey: boolean;
  keyPreview: string;
  needsKey: boolean;
  onlineConfigured: boolean;
  externalAuthorized?: boolean;
  effectiveProvider?: AiProviderKey;
  privacy?: AiPrivacySettings;
  privacyBlockReason?: string;
  updatedAt?: number;
  lastEngine: {
    provider?: AiProviderKey;
    label?: string;
    online: boolean;
    fallback: boolean;
    reason?: string;
    at?: number;
  } | null;
  providers: AiProviderPresetInfo[];
}

export async function postAiJson(url: string, body: Record<string, unknown>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-nina-client": "1" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data: data as Record<string, unknown> };
}

/** Il consenso esterno deve essere attivo, corrente e riferito al provider selezionato. */
export function hasActiveExternalConsent(status: AiStatusInfo | null): boolean {
  if (!status || status.provider === "offline" || status.externalAuthorized !== true || status.privacy?.externalEnabled !== true) return false;
  const consent = status.privacy.consent;
  if (!consent || consent.provider !== status.provider || !consent.parentalConfirmation) return false;
  if (consent.informativeVersion !== AI_PRIVACY_INFORMATIVE_VERSION) return false;
  return consent.revokedAt === undefined || consent.revokedAt > Date.now();
}
