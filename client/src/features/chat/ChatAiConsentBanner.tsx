import { useEffect, useState } from "react";
import { AI_PRIVACY_INFORMATIVE_VERSION } from "../../../../shared/aiPrivacy";
import { hasActiveExternalConsent, postAiJson, type AiStatusInfo } from "../ai/aiShared";

interface ChatAiConsentBannerProps {
  status: AiStatusInfo | null;
  onStatusChange: (status: AiStatusInfo) => void;
  onOpenSettings: () => void;
}

type Busy = "" | "grant" | "revoke" | "offline";

function providerLabel(provider: AiStatusInfo["provider"]): string {
  if (provider === "free") return "AI gratuita online";
  if (provider === "gemini") return "Google Gemini";
  if (provider === "groq") return "Groq";
  if (provider === "custom") return "AI personalizzata";
  return "Motore locale";
}

/** Attivazione e revoca nella chat: la sicurezza resta sempre nel manager AI. */
export default function ChatAiConsentBanner({ status, onStatusChange, onOpenSettings }: ChatAiConsentBannerProps) {
  const [showFreeSetup, setShowFreeSetup] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [busy, setBusy] = useState<Busy>("");
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const active = hasActiveExternalConsent(status);

  useEffect(() => {
    setShowFreeSetup(status?.provider === "free");
    setAdultConfirmed(false);
    setFeedback(null);
  }, [status?.provider]);

  if (!status) return null;

  const freeBaseUrl = status.baseUrl || status.providers.find((p) => p.id === "free")?.baseUrl || "";

  const updateStatus = (result: Awaited<ReturnType<typeof postAiJson>>) => {
    if (!result.ok || result.data.ok === false) {
      throw new Error(String(result.data.message || "Impostazioni AI non salvate."));
    }
    onStatusChange(result.data as unknown as AiStatusInfo);
  };

  const activateFree = async () => {
    if (!adultConfirmed || busy || !freeBaseUrl) return;
    setBusy("grant");
    setFeedback(null);
    try {
      const result = await postAiJson("/api/ai-settings", {
        provider: "free",
        privacy: {
          action: "grant",
          provider: "free",
          baseUrl: freeBaseUrl,
          informativeVersion: AI_PRIVACY_INFORMATIVE_VERSION,
          parentalConfirmation: true,
        },
      });
      updateStatus(result);
      setAdultConfirmed(false);
      setFeedback({ ok: true, text: "Chat gratuita attiva. Se un servizio non risponde, continua il motore locale." });
    } catch (error) {
      setFeedback({ ok: false, text: (error as Error).message || "Non riesco ad attivare la chat gratuita. Riprova." });
    } finally {
      setBusy("");
    }
  };

  const revoke = async () => {
    if (busy) return;
    setBusy("revoke");
    setFeedback(null);
    try {
      const result = await postAiJson("/api/ai-settings", {
        provider: status.provider,
        privacy: { action: "revoke" },
      });
      updateStatus(result);
      setAdultConfirmed(false);
      setPrivacyOpen(false);
      setFeedback({ ok: true, text: "Consenso revocato: le prossime risposte useranno il motore locale." });
    } catch (error) {
      setFeedback({ ok: false, text: (error as Error).message || "Non riesco a revocare il consenso. Riprova." });
    } finally {
      setBusy("");
    }
  };

  const stayLocal = async () => {
    if (status.provider === "offline") {
      setShowFreeSetup(false);
      setFeedback(null);
      return;
    }
    if (busy) return;
    setBusy("offline");
    setFeedback(null);
    try {
      const result = await postAiJson("/api/ai-settings", { provider: "offline" });
      updateStatus(result);
      setFeedback({ ok: true, text: "Motore locale attivo: nessun messaggio va su Internet." });
    } catch (error) {
      setFeedback({ ok: false, text: (error as Error).message || "Non riesco a passare al motore locale." });
    } finally {
      setBusy("");
    }
  };

  if (active) {
    return (
      <aside data-testid="chat-ai-consent-status" aria-label="Consenso AI esterno attivo" className="mx-3 mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11.5px] leading-snug text-emerald-950">
        <div className="flex min-h-8 items-center justify-between gap-2">
          <p className="min-w-0"><span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-600" /><b>{providerLabel(status.provider)} autorizzata</b>{status.lastEngine?.fallback ? " · ultima risposta locale" : status.lastEngine?.online ? " · ultima risposta online" : ""}</p>
          <button type="button" data-testid="chat-ai-privacy-toggle" aria-expanded={privacyOpen} aria-controls="chat-ai-privacy-details" onClick={() => setPrivacyOpen((open) => !open)} className="min-h-9 shrink-0 rounded-full bg-white px-3 font-display text-[11.5px] font-extrabold text-emerald-900 ring-1 ring-emerald-200">{privacyOpen ? "Chiudi" : "Privacy"}</button>
        </div>
        {privacyOpen && <div id="chat-ai-privacy-details" className="border-t border-emerald-200 pt-2 pb-1">
          <p>Il messaggio corrente minimizzato e il contesto minimo di gioco possono essere inviati online; nome della persona, ID, ricordi e storico restano qui.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" data-testid="chat-ai-revoke-consent" onClick={() => void revoke()} disabled={Boolean(busy)} className="min-h-9 rounded-full bg-white px-3 py-1.5 font-display text-[11.5px] font-extrabold text-rose-700 ring-1 ring-rose-200 disabled:opacity-50">Revoca e passa al locale</button>
            <button type="button" onClick={onOpenSettings} className="min-h-9 px-2 text-[11.5px] font-bold underline">Informativa e opzioni</button>
          </div>
        </div>}
        {feedback && <p role="status" className="mt-1 text-[11px] font-semibold">{feedback.text}</p>}
      </aside>
    );
  }

  if (status.provider === "offline" && !showFreeSetup) {
    return (
      <aside data-testid="chat-ai-local-note" aria-label="Motore locale attivo" className="mx-3 mt-2 rounded-2xl bg-slate-100 px-3 py-2.5 text-[11.5px] leading-snug text-slate-700">
        <p><b>Motore locale attivo.</b> I messaggi non escono da questo dispositivo.</p>
        <button type="button" data-testid="chat-ai-activate-free" onClick={() => setShowFreeSetup(true)} className="mt-1.5 rounded-full bg-white px-3 py-1.5 font-display text-[11.5px] font-extrabold text-pink-700 ring-1 ring-pink-200">Attiva la chat gratuita</button>
        {feedback && <p role="status" className="mt-1.5 text-[11px] font-semibold">{feedback.text}</p>}
      </aside>
    );
  }

  if (status.provider !== "free" && !showFreeSetup) return null;

  return (
    <aside data-testid="free-ai-banner" aria-label="Attivazione della chat gratuita" className="mx-3 mt-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-3.5 py-3 text-[#572d12]">
      <p className="font-display text-[14px] font-extrabold">Attiva la chat gratuita</p>
      <p className="mt-1 text-[12px] leading-snug">Gratis, senza chiave e senza account, ma usa Internet. Con il consenso di un adulto vengono inviati solo il messaggio corrente minimizzato e il contesto minimo di gioco. Nome, ID, ricordi e storico restano qui.</p>
      <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 rounded-xl bg-white/80 px-3 py-2 text-[12px] font-extrabold">
        <input type="checkbox" data-testid="free-ai-consent-checkbox" checked={adultConfirmed} onChange={(event) => setAdultConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600" />
        <span>Confermo di essere un adulto, ho letto l'informativa e autorizzo l'AI gratuita online</span>
      </label>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" data-testid="free-ai-activate" onClick={() => void activateFree()} disabled={Boolean(busy) || !adultConfirmed || !freeBaseUrl} className="rounded-full bg-emerald-700 px-4 py-2 font-display text-[12.5px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50">{busy === "grant" ? "Attivazione…" : "Attiva chat gratuita"}</button>
        <button type="button" data-testid="free-ai-stay-local" onClick={() => void stayLocal()} disabled={Boolean(busy)} className="rounded-full bg-white px-4 py-2 font-display text-[12.5px] font-extrabold text-slate-700 ring-1 ring-slate-300 disabled:opacity-50">Resta locale</button>
        <button type="button" onClick={onOpenSettings} className="rounded-full px-2 py-2 text-[11.5px] font-bold text-amber-900 underline">Informativa e opzioni</button>
      </div>
      {feedback && <p role="status" className={`mt-2 text-[11.5px] font-semibold ${feedback.ok ? "text-emerald-800" : "text-amber-900"}`}>{feedback.text}</p>}
    </aside>
  );
}
