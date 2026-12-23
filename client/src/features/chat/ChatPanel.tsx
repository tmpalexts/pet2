import { useEffect, useState, type RefObject } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { CharacterId, FrameDef } from "../../engine/types";
import { COMPANION_PERSONAS } from "../../companionText";
import { cleanChatText } from "./cleanChatText";
import { buildNinaChatUrl } from "./duckUrl";
import { CHAT_MAX_CHARS, offerLabel, type ChatOffer } from "../../../../shared/gameCatalog";
import { HeartIcon, MoonIcon } from "../../components/icons";
import { GameIcon } from "../play/GameGuide";

export type ChatAction = "testatina" | "fusa" | "impastamento" | "miagolio" | "stiracchiamento" | "salto" | "nessuna";
export type ChatPose = ChatAction | "pensando" | "saluto";

/** Sottoinsieme strutturale di `FrameSet` usato per l'avatar animato dentro la chat. */
export interface ChatAvatarFrames {
  idle: FrameDef[];
  bat: FrameDef[];
  voice: FrameDef;
  purr: FrameDef[];
  knead: FrameDef[];
  stretchSeq: FrameDef[];
  yawn: FrameDef;
  jump8: FrameDef[];
  groom: FrameDef[];
}

function chatClipsFor(set: ChatAvatarFrames, kind: CharacterId): Record<ChatPose, { frames: string[]; ms: number; label: string; hearts: boolean; anim: string }> {
  const buddy = kind === "buddy";
  const cookie = kind === "cookie";
  return {
    saluto: { frames: [set.bat[0]!.src, set.bat[1]!.src, set.voice.src, set.idle[2]!.src], ms: 320, label: buddy ? "Bau! Ciao!" : cookie ? "Squittio! Ciao!" : "Ciao!", hearts: true, anim: "chat-bob" },
    pensando: { frames: [set.idle[0]!.src, set.idle[1]!.src, set.idle[2]!.src, set.idle[1]!.src, set.groom[0]!.src, set.groom[1]!.src], ms: 380, label: "sta pensando…", hearts: false, anim: "chat-bob" },
    testatina: { frames: set.purr.map((f) => f.src), ms: 300, label: buddy ? "testata e leccatina" : cookie ? "testatina dolce" : "testatina", hearts: true, anim: "chat-headbutt" },
    fusa: { frames: set.purr.map((f) => f.src), ms: 420, label: buddy ? "scodinzolio felice" : cookie ? "fusa e naso che freme" : "fusa fusa", hearts: true, anim: "chat-purr" },
    impastamento: { frames: set.knead.map((f) => f.src), ms: 300, label: buddy ? "zampata affettuosa" : cookie ? "zampette che impastano" : "impasta impasta", hearts: true, anim: "chat-bob" },
    miagolio: { frames: [set.voice.src, set.idle[2]!.src, set.voice.src, set.idle[0]!.src], ms: 340, label: buddy ? "bau bau!" : cookie ? "squittio dolce" : "miao!", hearts: false, anim: "chat-bob" },
    stiracchiamento: { frames: [...set.stretchSeq.map((f) => f.src), set.yawn.src], ms: 520, label: "stiracchiata", hearts: false, anim: "chat-bob" },
    salto: { frames: set.jump8.map((f) => f.src), ms: 150, label: cookie ? "binky di gioia!" : "salto di gioia!", hearts: true, anim: "chat-jump" },
    nessuna: { frames: [set.idle[0]!.src, set.idle[1]!.src, set.idle[2]!.src, set.idle[3]!.src], ms: 450, label: "in ascolto", hearts: false, anim: "chat-bob" },
  };
}

function ChatPetAvatar({ pose, nonce, frames, kind, name }: { pose: ChatPose; nonce: number; frames: ChatAvatarFrames; kind: CharacterId; name: string }) {
  const clip = chatClipsFor(frames, kind)[pose];
  const [idx, setIdx] = useState(0);
  // Avanza la posa solo finché la modale chat è montata (niente timer lasciati appesi).
  useChatPoseClock(clip.ms, () => setIdx((i) => i + 1), `${pose}:${nonce}`);
  return (
    <div className="relative flex shrink-0 flex-col items-center" role="img" aria-label={`${name} animato in chat: ${clip.label}`}>
      <div className="relative flex h-[76px] w-[76px] items-end justify-center overflow-visible rounded-full bg-white/25">
        <img key={`${pose}-${nonce}`} src={clip.frames[idx % clip.frames.length] ?? clip.frames[0]} alt="" className={`${clip.anim} max-h-[72px] w-auto max-w-[72px] object-contain`} draggable={false} />
        {clip.hearts && (
          <>
            <span key={`h1-${nonce}`} className="particle pointer-events-none absolute bottom-8 left-1 text-[15px]" style={{ ["--dx" as string]: "-12px" }} aria-hidden="true">💗</span>
            <span key={`h2-${nonce}`} className="particle pointer-events-none absolute bottom-10 right-0 text-[12px]" style={{ ["--dx" as string]: "12px", animationDelay: "0.45s" }} aria-hidden="true">💗</span>
            <span key={`h3-${nonce}`} className="particle pointer-events-none absolute bottom-6 left-7 text-[11px]" style={{ ["--dx" as string]: "4px", animationDelay: "0.9s" }} aria-hidden="true">💗</span>
          </>
        )}
        {pose === "pensando" && <span className="absolute -right-1 -top-1 animate-pulse text-[16px]" aria-hidden="true">💭</span>}
      </div>
      <span className="mt-0.5 rounded-full bg-black/25 px-2 py-px font-display text-[10.5px] font-extrabold leading-tight text-white">{clip.label}</span>
    </div>
  );
}

function useChatPoseClock(ms: number, tick: () => void, resetKey: string) {
  useEffect(() => {
    tick();
    const id = window.setInterval(tick, ms);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, resetKey]);
}

/** il contatore appare solo quando serve */
const COUNT_FROM = 300;
const OFFER_BG = { gioco: "bg-[#0c7f5b]", nanna: "bg-[#4f46e5]", coccole: "bg-[#be185d]" } as const;

export interface ChatPanelProps {
  petName: string;
  petThumb: string;
  character: CharacterId;
  frames: ChatAvatarFrames;
  ownerName: string;
  petNamesUi: Record<CharacterId, string>;
  messages: { role: "user" | "nina"; text: string; viaDuck?: boolean }[];
  isPending: boolean;
  chatPose: { pose: ChatPose; nonce: number };
  chatDraft: string;
  chatError: string;
  chatScrollRef: RefObject<HTMLDivElement | null>;
  onChatDraftChange: (value: string) => void;
  onSend: () => void;
  onSendText: (text: string) => void;
  /** che cosa si può far partire da qui: solo voci del catalogo */
  offers: readonly ChatOffer[];
  onOffer: (offer: ChatOffer) => void;
  onClose: () => void;
  onOpenAiSettings: () => void;
  buildDuckPrompt: (draftText: string) => string;
  onDuckPasted?: (cleanedText: string) => void;
}

/**
 * Modale Chat di compagnia (Lotto 4B, estratta da App.tsx).
 * Contiene chip `starterPrompts`, lista messaggi e campo invio `name="message"`.
 * Nessun banner tecnico del motore sulla schermata di gioco/chat: lo stato del motore sta solo in Impostazioni.
 */
export default function ChatPanel({
  petName,
  petThumb,
  character,
  frames,
  ownerName,
  petNamesUi,
  messages,
  isPending,
  chatPose,
  chatDraft,
  chatError,
  chatScrollRef,
  onChatDraftChange,
  onSend,
  onSendText,
  offers,
  onOffer,
  onClose,
  onOpenAiSettings,
  buildDuckPrompt,
  onDuckPasted,
}: ChatPanelProps) {
  const [showDuckBox, setShowDuckBox] = useState(false);
  const [duckPaste, setDuckPaste] = useState("");
  /* Quando il motore è online chi scrive deve saperlo, anche senza aprire le Impostazioni. */
  const [onlineAi, setOnlineAi] = useState(false);
  /* Nella demo si parte dal motore integrato: qui si può scegliere l'AI online sapendo dove vanno i messaggi. */
  const [offerAi, setOfferAi] = useState(false);
  const queryClient = useQueryClient();
  /* l'invito si vede appena si apre la chat, anche con messaggi vecchi; quando si scrive lascia il posto alle risposte e resta il pulsante in alto */
  const [wrote, setWrote] = useState(false);
  useEffect(() => {
    const el = chatScrollRef.current;
    if (offerAi && !wrote && el) el.scrollTop = messages.length ? el.scrollHeight : 0;
  }, [offerAi, wrote]); // eslint-disable-line react-hooks/exhaustive-deps
  const chooseEngine = (provider: "free" | "offline") => {
    fetch("/api/ai-settings", { method: "POST", headers: { "Content-Type": "application/json", "x-nina-client": "1" }, body: JSON.stringify({ provider }) })
      .then((r) => {
        if (!r.ok) return;
        setOfferAi(false);
        setOnlineAi(provider === "free");
        void queryClient.invalidateQueries({ queryKey: ["ai-status"] });
      })
      .catch(() => { /* l'invito resta lì: si può riprovare */ });
  };
  useEffect(() => {
    let alive = true;
    fetch("/api/ai-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { provider?: string; updatedAt?: number } | null) => {
        if (!alive || !d) return;
        setOnlineAi(["free", "gemini", "groq"].includes(d.provider ?? ""));
        setOfferAi(d.provider === "offline" && !d.updatedAt); /* nell'app chi è offline l'ha scelto: niente invito */
      })
      .catch(() => { /* server locale non raggiungibile: nessuna nota */ });
    return () => { alive = false; };
  }, []);

  const openDuckAiSync = () => {
    const url = buildNinaChatUrl(buildDuckPrompt(chatDraft));
    // window.open chiamato SUBITO nell'onClick (sincrono): mai filtrato dal popup blocker
    const w = window.open(url, "_blank", "noopener,noreferrer");
    if (w) { try { w.opener = null; } catch { /* ignora */ } }
  };

  const addDuckPasteToChat = () => {
    const t = duckPaste.trim();
    if (!t) return;
    const cleaned = cleanChatText(t);
    if (!cleaned) return;
    onDuckPasted?.(cleaned);
    setDuckPaste("");
    setShowDuckBox(false);
  };

  const left = CHAT_MAX_CHARS - chatDraft.length;
  const counting = left <= COUNT_FROM;
  /* la nota in alto e il contatore accorciano l'elenco: l'ultima risposta resta in vista */
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el && messages.length) el.scrollTop = el.scrollHeight;
  }, [onlineAi, counting]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = () => { if (chatDraft.trim()) setWrote(true); onSend(); };
  const offerCard = offerAi && !wrote && (
    <section data-testid="chat-ai-offer" aria-label="Scegli chi risponde nella chat" className="rounded-2xl border-2 border-emerald-200 bg-white px-3.5 py-3">
      <p className="font-display text-[14px] font-extrabold text-[#33202e]">Vuoi risposte più libere?</p>
      <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-[#6c4b5f]">
        Ora risponde il motore integrato e i messaggi restano nel browser. Con l'AI gratuita messaggi, nome e ricordi vanno a servizi su Internet
        (OVHcloud e Kilo), che possono registrarli: non scrivere dati privati.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" data-testid="chat-ai-accept" onClick={() => chooseEngine("free")} className="min-h-11 rounded-full bg-emerald-700 px-4 font-display text-[13px] font-extrabold text-white active:scale-95">Usa l'AI gratuita</button>
        <button type="button" data-testid="chat-ai-decline" onClick={() => chooseEngine("offline")} className="min-h-11 rounded-full bg-white px-4 font-display text-[13px] font-extrabold text-slate-700 ring-1 ring-slate-300 active:scale-95">Resta nel browser</button>
      </div>
    </section>
  );

  return (
    <section data-ui aria-label={`Chat di compagnia con ${petName}`} className="absolute inset-0 z-30 flex flex-col bg-[#fff7fb]">
      <header className="flex items-center gap-2 bg-[var(--shell)] px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <ChatPetAvatar pose={isPending ? "pensando" : chatPose.pose} nonce={chatPose.nonce} frames={frames} kind={character} name={petName} />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-extrabold leading-none">Chat con {petName}</h2>
          <p className="mt-0.5 truncate text-[12px] font-medium text-white/90">{ownerName ? `Con ${ownerName} · ci sono per te` : "Qui ci siamo noi due: raccontami pure"}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={`Chiudi la chat e torna da ${petName}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/25 font-display text-lg font-extrabold active:scale-95">✕</button>
      </header>
      {onlineAi && (
        <p data-testid="chat-online-note" className="px-3 pt-2 text-[11.5px] font-medium leading-snug text-[#6c4b5f]">
          Le risposte arrivano da un'AI su Internet: non scrivere dati privati. Puoi cambiare in «Motore AI».
        </p>
      )}
      {/* Nessun banner tecnico del motore sulla schermata di gioco/chat (specie sui cellulari):
          lo stato del motore sta solo in Impostazioni -> Motore AI. Qui solo piccoli comandi compatti. */}
      <div className="flex items-center justify-between gap-2 px-3 pt-2" data-testid="chat-compact-links">
        <button
          type="button"
          onClick={() => setShowDuckBox((v) => !v)}
          className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-pink-700 shadow-sm ring-1 ring-pink-200"
        >
          {showDuckBox ? "Chiudi opzioni browser" : "Apri nel browser (duck.ai)"}
        </button>
        <button
          type="button"
          data-testid="chat-ai-button"
          onClick={offerAi && wrote ? () => setWrote(false) : onOpenAiSettings}
          aria-label={offerAi && wrote ? "Prova l'AI gratuita" : "Motore AI: apri le Impostazioni"}
          className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-sm ring-1 ring-slate-200"
        >
          {offerAi && wrote ? "Prova l'AI gratuita…" : "Motore AI…"}
        </button>
      </div>

      {showDuckBox && (
        <section aria-label="Usare duck.ai manualmente dal browser" className="border-b border-pink-200 bg-[#fff0f7] px-3 py-3 text-[12.5px] text-[#4c2b40]">
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-[13.5px] font-extrabold text-[#7c2d5c]">Scelta manuale: duck.ai nel browser</p>
            <button type="button" onClick={() => setShowDuckBox(false)} aria-label="Chiudi il riquadro duck.ai" className="rounded-full px-2 font-bold text-pink-800">✕</button>
          </div>
          <p className="mt-1 leading-snug">
            duck.ai non offre un'API pubblica ufficiale e non può essere incorporato in questa app. Il tasto <b>duck.ai ↗</b> apre una scheda normale del tuo browser con un testo già pronto (personalità di {petName}, carattere, tuo nome, i ricordi che ti ha detto in gioco e gli ultimi messaggi della chat).
            Quando hai letto la risposta lì, copiala e incollala qui sotto per aggiungerla alla chat.
          </p>
          <button
            type="button"
            onClick={openDuckAiSync}
            className="mt-2 rounded-full bg-pink-600 px-4 py-2 font-display text-[12.5px] font-extrabold text-white shadow active:scale-95"
          >
            Apri duck.ai ora con il contesto di {petName} ↗
          </button>
          <label htmlFor="duck-paste-area" className="mt-2.5 block text-[12px] font-bold text-[#4c2b40]">Incolla qui la risposta copiata da duck.ai</label>
          <textarea
            id="duck-paste-area"
            aria-label="Incolla la risposta copiata da duck.ai"
            rows={2}
            value={duckPaste}
            onChange={(e) => setDuckPaste(e.target.value)}
            placeholder={`Incolla la risposta che hai ricevuto su duck.ai da ${petName}…`}
            className="mt-1 w-full rounded-2xl border-2 border-pink-200 bg-white px-3 py-2 text-[14px] leading-snug text-[#33202e] outline-none focus:border-pink-500"
          />
          <div className="mt-2 flex items-center justify-end">
            <button
              type="button"
              disabled={!duckPaste.trim()}
              onClick={addDuckPasteToChat}
              className="rounded-full bg-[var(--shell)] px-4 py-1.5 font-display text-[12.5px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50"
            >
              Aggiungi alla chat (via duck.ai)
            </button>
          </div>
        </section>
      )}

      <div ref={chatScrollRef} className="flex-1 space-y-2.5 overflow-y-auto touch-pan-y px-3 py-3" style={{ touchAction: "pan-y pinch-zoom" }} aria-live="polite">
        {!messages.length && offerCard}
        {messages.length === 0 && !isPending && (
          <div className="mx-auto max-w-[340px] py-2 text-center" data-testid="chat-empty-welcome">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-sm ring-2 ring-pink-100">
              <img src={petThumb} alt="" draggable={false} className="h-16 w-auto object-contain" />
            </div>
            <p className="mt-3 font-display text-[17px] font-extrabold text-[#33202e]">
              Ciao{ownerName ? `, ${ownerName}` : ""}! Sono {petName}.
            </p>
            <p className="mt-1.5 text-[13.5px] font-medium leading-relaxed text-[#6c4b5f]">
              {COMPANION_PERSONAS[character].welcomeBlurb}
            </p>
            <p className="mt-2.5 text-[12px] font-bold text-[#8a6a7d]">Da dove cominciamo? Puoi scegliere una di queste o scrivere tu:</p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-2">
              {COMPANION_PERSONAS[character].starterPrompts(petNamesUi[character] || petName).map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  data-testid="chat-starter-chip"
                  disabled={isPending}
                  onClick={() => { setWrote(true); onSendText(promptText); }}
                  className="rounded-full bg-white px-3.5 py-2 font-display text-[13px] font-extrabold text-[#7c2d5c] shadow-sm ring-1 ring-pink-200 transition active:scale-95 disabled:opacity-50 hover:bg-pink-50"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
            <p className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed shadow-sm ${m.role === "user" ? "rounded-br-md bg-[var(--shell)] font-semibold text-white" : "rounded-bl-md bg-white font-medium text-[#33202e]"}`}>
              {cleanChatText(m.text)}
            </p>
            {m.viaDuck && (
              <span className="mt-0.5 ml-3 inline-block rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-pink-800">via duck.ai</span>
            )}
          </div>
        ))}
        {isPending && (
          <div className="flex justify-start">
            <p className="animate-pulse rounded-3xl rounded-bl-md bg-white px-4 py-2.5 font-display text-[15px] font-bold text-[#8a6a7d] shadow-sm">{petName} sta pensando… 🐾</p>
          </div>
        )}
        {!isPending && offers.length > 0 && (
          <div data-testid="chat-offers" role="group" aria-label={`Che cosa fare con ${petName}`} className="flex flex-wrap gap-2 pl-1">
            {offers.map((o) => (
              <button key={o} type="button" data-testid={`chat-offer-${o}`} onClick={() => onOffer(o)} aria-label={o === "nanna" ? `Metti ${petName} a dormire` : o === "coccole" ? `Coccola ${petName}` : `Gioca a ${offerLabel(o)} con ${petName}`} className={`flex min-h-12 items-center gap-2 rounded-full py-1.5 pl-2.5 pr-4 font-display text-[14px] font-extrabold text-white shadow-sm active:scale-95 ${OFFER_BG[o === "nanna" || o === "coccole" ? o : "gioco"]}`}>
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white">
                  {o === "nanna" ? <MoonIcon className="h-5 w-5 text-[#4f46e5]" /> : o === "coccole" ? <HeartIcon className="h-5 w-5 text-[#be185d]" /> : <span className="scale-[0.8]"><GameIcon id={o} character={character} /></span>}
                </span>
                {offerLabel(o)}
              </button>
            ))}
          </div>
        )}
        {messages.length > 0 && offerCard}
      </div>
      {chatError && <p role="alert" className="mx-3 mb-2 rounded-2xl bg-rose-100 px-4 py-2 text-[13.5px] font-semibold text-rose-700">{chatError}</p>}
      <form
        className="flex items-end gap-2 border-t border-[var(--border)] bg-white px-3 pb-[max(0.7rem,env(safe-area-inset-bottom))] pt-2.5"
        onSubmit={(e) => { e.preventDefault(); send(); }}
      >
        <label className="flex-1">
          <span className="sr-only">Scrivi un messaggio a {petName}</span>
          <textarea
            value={chatDraft}
            onChange={(e) => onChatDraftChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={`Scrivi a ${petName}…`}
            rows={1}
            maxLength={CHAT_MAX_CHARS}
            aria-describedby={counting ? "chat-left" : undefined}
            name="message"
            className="max-h-28 w-full resize-none rounded-3xl border-2 border-[var(--border)] bg-[#fff7fb] px-4 py-2.5 text-[16px] font-medium text-[#33202e] outline-none focus:border-[var(--shell)]"
          />
          {counting && (
            <span id="chat-left" data-testid="chat-left" className={`mt-1 block pr-3 text-right text-[11.5px] font-bold ${left ? "text-[#6c4b5f]" : "text-rose-700"}`}>
              {left ? `Ancora ${left} caratteri` : "Messaggio pieno: invialo e continua nel prossimo"}
            </span>
          )}
        </label>
        <button type="submit" disabled={isPending} aria-label={`Invia il messaggio a ${petName}`} className="rounded-full bg-[var(--shell)] px-5 py-3 font-display text-[15px] font-extrabold text-white shadow active:scale-95 disabled:opacity-60">
          Invia
        </button>
      </form>
    </section>
  );
}
