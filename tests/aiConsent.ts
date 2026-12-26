import { AI_PRESETS, type AiManager, type AiProviderId } from "../server/ai-settings";
import { AI_PRIVACY_INFORMATIVE_VERSION } from "../shared/aiPrivacy";

/** Consenso esplicito per i soli test che simulano una chiamata online. */
export async function grantExternalConsent(
  manager: AiManager,
  provider: Exclude<AiProviderId, "offline"> = "free",
  baseUrl?: string,
): Promise<void> {
  const preset = AI_PRESETS.find((item) => item.id === provider);
  if (!preset) throw new Error(`Preset AI sconosciuto: ${provider}`);
  const endpoint = baseUrl ?? preset.baseUrl;
  const reply = await manager.handleJson("POST", "/api/ai-settings", {
    provider,
    ...(baseUrl ? { baseUrl } : {}),
    privacy: {
      action: "grant",
      provider,
      baseUrl: endpoint,
      informativeVersion: AI_PRIVACY_INFORMATIVE_VERSION,
      parentalConfirmation: true,
    },
  });
  if (reply.status !== 200 || (reply.body as { ok?: boolean }).ok === false) {
    throw new Error(`Consenso di test non salvato: ${JSON.stringify(reply)}`);
  }
}
