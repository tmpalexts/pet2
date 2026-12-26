// Motori AI della demo: il core condiviso non contiene file, path o variabili d'ambiente del server.
// La scelta e il consenso restano nel localStorage; le chiavi enterprise non sono ammesse in questa build.
import { AI_PRESETS, createAiManager, type AiPresetPublic, type AiProviderId } from "../../../server/ai-settings-core";

export const DEMO_AI_STORAGE_KEY = "nina-demo-ai-v1";

type KeyValue = Pick<Storage, "getItem" | "setItem">;

const FALLBACK = "Se non risponde nessuno, risponde il motore integrato nel browser.";
/** Dove i testi dell'app parlano di «PC» o di «scelta predefinita». */
const TEXTS: Partial<Record<AiProviderId, Partial<AiPresetPublic>>> = {
  offline: {
    keyHint: "Nessuna chiave, nessun account: funziona subito in questa pagina.",
    hint: "Risponde in questa pagina con la personalità del peluche e i ricordi salvati. I messaggi restano nel browser. È anche il ripiego automatico quando un'AI online non risponde.",
  },
  free: {
    label: "AI online gratis (usa Internet)",
    hint: `Nessuna chiave e nessun account. Con il consenso di un adulto, solo il messaggio corrente minimizzato e il contesto minimo di gioco vanno a OVHcloud (Europa) o a Kilo Gateway; nome, ID, ricordi e storico restano in questo browser. ${FALLBACK}`,
  },
  gemini: { hint: `Usa i server di Google su Internet: i messaggi scritti nella chat vengono inviati a Google. ${FALLBACK}` },
  groq: { hint: `Risposte molto veloci dai server di Groq: i messaggi della chat vengono inviati su Internet. ${FALLBACK}` },
  ollama: { hint: `Il modello gira sul tuo computer: i messaggi non vanno su Internet. Ollama deve essere acceso sullo stesso computer e accettare questo sito. ${FALLBACK}` },
};
const DEMO_AI_PRESETS: AiPresetPublic[] = AI_PRESETS.map((p) => ({ ...p, ...TEXTS[p.id] }));

export function createBrowserAi(storage: KeyValue | null, webOrigin: string) {
  /* se il browser blocca il salvataggio, la scelta vale finché la pagina resta aperta */
  let memory: string | null = null;
  // Rimuove una eventuale chiave legacy da localStorage: la demo non deve conservarla.
  const scrubLegacyKey = () => {
    try {
      const raw = storage?.getItem(DEMO_AI_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (typeof parsed.apiKey === "string" && parsed.apiKey) {
          delete parsed.apiKey;
          storage?.setItem(DEMO_AI_STORAGE_KEY, JSON.stringify(parsed));
        }
      }
    } catch { /* storage bloccato o dato legacy non JSON: il manager resta fail-closed */ }
  };
  scrubLegacyKey();
  return createAiManager({
    store: {
      read() {
        if (memory !== null) return memory;
        try { return storage?.getItem(DEMO_AI_STORAGE_KEY) ?? null; } catch { return null; }
      },
      write(text) {
        if (memory === null && storage) {
          try { storage.setItem(DEMO_AI_STORAGE_KEY, text); return; } catch { /* da qui in poi solo in memoria */ }
        }
        memory = text;
      },
    },
    env: {},
    allowApiKeys: false,
    presets: DEMO_AI_PRESETS,
    webOrigin,
  });
}
