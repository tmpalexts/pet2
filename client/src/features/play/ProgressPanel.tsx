import { lazy, Suspense, useState } from "react";
const MemoryPostcard = lazy(() => import("./MemoryPostcard").then((m) => ({ default: m.MemoryPostcard })));
import { MemoryEditor } from "./MemoryEditor";
import { downloadAlbum } from "./exportAlbum";
import { togetherIdea, type IdeaContext, type TogetherAction } from "./togetherIdea";
import type { GameDifficulty } from "../../../../shared/gameDifficulty";
import { DIFFICULTY_HINT, DIFFICULTY_LABEL, GAME_DIFFICULTIES } from "../../../../shared/gameDifficulty";
import { gameLabel, type GameId, type PetId } from "../../../../shared/gameCatalog";
import type { WorldState } from "../../../../shared/homeWorld";
import { goalDefinitionForGoal, goalsForPet } from "../../../../shared/dailyGoals";
import { deleteMemory, editMemory, memoryCardsFor, memoriesFor } from "../../../../shared/memoryAlbum";
import { learnedHabitMode } from "../../../../shared/autonomy";
import { preferenceSummary, resetGameHabits } from "../../../../shared/personalPreferences";
import {
  COLLECTION_ITEMS,
  normalizeCollectionSelection,
  toggleCollectionSelection,
  unlockedCollectionItems,
  type CollectionItemId,
} from "../../../../shared/collection";

export function DifficultyPicker({
  value,
  onChange,
}: {
  value: GameDifficulty;
  onChange: (value: GameDifficulty) => void;
}) {
  return (
    <div className="rounded-xl bg-[#fff7fb] p-1.5 ring-1 ring-pink-100" aria-label="Difficoltà dei giochi">
      <div className="mb-1 flex items-center justify-between gap-2 px-0.5">
        <span className="text-[13px] font-extrabold uppercase tracking-wide text-[#7a4962]">Difficoltà</span>
        <span className="text-xs font-semibold text-[#8a6578]">{DIFFICULTY_HINT[value]}</span>
      </div>
      <div className="grid grid-cols-3 gap-1" role="group" aria-label="Scegli la difficoltà">
        {GAME_DIFFICULTIES.map((id) => (
          <button
            key={id}
            type="button"
            data-testid={`difficulty-${id}`}
            aria-pressed={value === id}
            title={DIFFICULTY_HINT[id]}
            onClick={() => onChange(id)}
            className={`min-h-11 rounded-lg px-1 text-[13px] font-bold transition active:scale-95 ${value === id ? "bg-pink-600 text-white shadow-sm" : "bg-white text-[#6b3c55] ring-1 ring-pink-100"}`}
          >
            {DIFFICULTY_LABEL[id]}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ProgressPanelProps {
  world: WorldState;
  pet: PetId;
  petName: string;
  petThumb: string;
  day: number;
  bondBest: number;
  availableGames: readonly GameId[];
  ideaContext: IdeaContext;
  onChange: (fn: (world: WorldState) => WorldState) => void;
  onClose: () => void;
  onTogetherAction: (action: TogetherAction) => void;
}

/** Album, preferenze e piccoli obiettivi sono qui, dentro il menu già esistente. */
export function ProgressPanel({ world, pet, petName, petThumb, day, bondBest, availableGames, ideaContext, onChange, onClose, onTogetherAction }: ProgressPanelProps) {
  const [postcardId, setPostcardId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmHabitReset, setConfirmHabitReset] = useState(false);
  const goals = goalsForPet(world.obiettivi, pet, day, availableGames);
  const idea = togetherIdea(goals, ideaContext);
  const cards = memoryCardsFor(world.album, pet);
  const memories = memoriesFor(world.album, pet);
  const preferences = preferenceSummary(world.preferenze?.[pet], pet);
  const habitMode = learnedHabitMode(world.preferenze?.[pet]);
  const unlocked = unlockedCollectionItems(bondBest, world.obiettivi, pet, world.decorSbloccati?.[pet]);
  const selected = normalizeCollectionSelection(world.decorScelti?.[pet], unlocked);

  const chooseCollection = (id: CollectionItemId) => {
    const next = toggleCollectionSelection(selected, id, unlocked, pet);
    onChange((current) => ({ ...current, decorScelti: { ...current.decorScelti, [pet]: next } }));
  };

  return (
    <section
      data-ui
      data-testid="progress-panel"
      role="dialog"
      aria-modal="true"
      aria-label={`Ricordi e obiettivi di ${petName}`}
      onPointerDown={(event) => event.stopPropagation()}
      className="pet-progress-panel absolute inset-x-2 bottom-[104px] z-[35] max-h-[calc(100%-112px)] overflow-y-auto rounded-2xl bg-white/97 p-3 shadow-xl ring-1 ring-pink-200 touch-pan-y"
    >
      <header className="mb-2 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-extrabold text-[#5a2b47]">Ricordi di {petName}</h2>
          <p className="text-[13px] font-semibold leading-snug text-[#7a5b6d]">Piccoli momenti reali, senza penalità o serie punitive.</p>
        </div>
        <button type="button" aria-label="Chiudi ricordi e obiettivi" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pink-50 text-xl text-[#6b2f50]">×</button>
      </header>

      <section className="pet-diary-hero" aria-label={`Il diario di ${petName}`}>
        <div className="pet-diary-copy"><span className="pet-diary-kicker">LA VOSTRA STORIA</span><h3>Piccole cose,<br /><em>grandi ricordi.</em></h3><p>Giorno {day} insieme · {cards.filter((card) => card.unlocked).length} ricordi scoperti</p></div>
        <img src={petThumb} alt="" draggable={false} />
      </section>
      {idea && <section data-testid="together-idea" className="mb-3 rounded-2xl bg-[#eaf8ef] p-3 ring-1 ring-emerald-100" aria-label="Un'idea per stare insieme">
        <p className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-700">Un'idea per oggi</p>
        <h3 className="mt-1 font-display text-[15px] font-extrabold text-emerald-950">{idea.title}</h3>
        <p className="mt-1 text-xs leading-snug text-emerald-900">{idea.reason} È solo un suggerimento: puoi ignorarlo.</p>
        <button type="button" onClick={() => onTogetherAction(idea.action)} className="mt-2 min-h-11 rounded-full bg-emerald-700 px-4 text-xs font-extrabold text-white">{idea.button}</button>
      </section>}
      <section className="mb-3 rounded-xl bg-[#fff7fb] p-2" aria-labelledby="optional-goals-title">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id="optional-goals-title" className="text-[13px] font-extrabold text-[#5a2b47]">Obiettivi facoltativi</h3>
          <span className="text-xs font-semibold text-[#8a6578]">Giorno {day}</span>
        </div>
        <p className="mb-2 text-xs leading-snug text-[#7a5b6d]">Puoi ignorarli: saltare un giorno non costa niente.</p>
        <ul className="space-y-1.5">
          {goals.map((goal) => {
            const definition = goalDefinitionForGoal(pet, day, goal, availableGames);
            return (
              <li key={goal.id} data-testid={`goal-${goal.id}`} className="rounded-lg bg-white p-2 ring-1 ring-pink-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-[#5a2b47]">{definition?.title ?? goal.id}{goal.personal ? " · personale" : ""}</span>
                  <span className={`text-xs font-extrabold ${goal.done ? "text-emerald-700" : "text-[#8a6578]"}`}>{goal.done ? "Fatto" : `${goal.progress}/${goal.target}`}</span>
                </div>
                <p className="mt-0.5 text-xs leading-snug text-[#7a5b6d]">{definition?.description}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-pink-100" aria-hidden="true">
                  <div className={`h-full rounded-full ${goal.done ? "bg-emerald-400" : "bg-pink-400"}`} style={{ width: `${Math.min(100, (goal.progress / Math.max(1, goal.target)) * 100)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mb-3 rounded-xl bg-[#f7f4ff] p-2" aria-labelledby="preferences-title">
        <h3 id="preferences-title" className="text-[13px] font-extrabold text-[#5a2b47]">Le vostre abitudini</h3>
        <p className="mt-1 text-[13px] leading-snug text-[#6d5b7d]">Pappa abituale: <strong>{preferences.food}</strong> · Gioco vinto più spesso: <strong>{preferences.game}</strong></p>
        <p className="mt-1 text-xs leading-snug text-[#7a6b88]">Il gioco compare dopo almeno due vittorie; è una cronologia delle vostre azioni, non un gusto dedotto.</p>
        <p data-testid="habit-behavior" className="mt-1 text-xs leading-snug text-[#6d5b7d]">{habitMode ? `Le vittorie ripetute rendono un po' più probabile ${habitMode === "hide" ? "nascondersi" : habitMode === "explore" ? "esplorare" : "giocare da solo"}, quando l'attività è disponibile. Il carattere e i bisogni contano sempre.` : "Dopo due vittorie nello stesso gioco, le vostre abitudini possono influenzare leggermente ciò che fa da solo."}</p>
        {confirmHabitReset ? <div className="mt-2 rounded-lg bg-white p-2 text-xs" role="group" aria-label="Conferma azzeramento abitudini"><p>Azzerare i conteggi di gioco di {petName}? Ricordi, punti e premi restano. Le nuove vittorie potranno essere apprese di nuovo.</p><button type="button" data-testid="confirm-reset-habits" onClick={() => { onChange((current) => ({ ...current, preferenze: { ...current.preferenze, [pet]: resetGameHabits(current.preferenze?.[pet], pet, Date.now()) } })); setConfirmHabitReset(false); }} className="mr-3 min-h-11 font-bold text-rose-700 underline">Sì, azzera</button><button type="button" onClick={() => setConfirmHabitReset(false)} className="min-h-11 font-bold underline">Annulla</button></div> : <button type="button" data-testid="reset-habits" onClick={() => setConfirmHabitReset(true)} className="mt-1 min-h-11 text-xs font-bold text-[#70466d] underline">Azzera abitudini di gioco</button>}

      </section>

      <section className="mb-3" aria-labelledby="memory-cards-title">
        <div className="mb-2 rounded-xl bg-[#f5f1fb] p-2 text-xs leading-snug text-[#5a4568]">
          <p>Puoi esportare questo diario in JSON. Il file può contenere il nome del peluche e i testi dei ricordi: conservalo con cura. Non contiene la chat. Non è un backup ripristinabile.</p>
          <button type="button" data-testid="export-diary" onClick={() => downloadAlbum(world.album, pet)} className="mt-1 min-h-11 rounded-full bg-white px-3 font-extrabold text-[#6a3a70] ring-1 ring-[#e1cce4]">Esporta il diario</button>
        </div>
        <h3 id="memory-cards-title" className="mb-1.5 text-[13px] font-extrabold text-[#5a2b47]">Cartoline dei ricordi</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {cards.map((card) => (
            <article key={card.id} data-testid={`memory-card-${card.id}`} className={`rounded-lg p-2 ring-1 ${card.unlocked ? "bg-[#fff1f6] ring-pink-200" : "bg-[#faf8fa] ring-[#eee7ed]"}`}>
              <h4 className="text-[13px] font-bold text-[#5a2b47]">{card.unlocked ? card.title : "Da scoprire"}</h4>
              <p className="mt-0.5 text-xs leading-snug text-[#7a5b6d]">{card.unlocked ? card.entry?.text : card.hint}</p>
              {card.unlocked && <button type="button" data-testid={`postcard-${card.id}`} onClick={() => setPostcardId(card.id)} className="mt-1 min-h-11 rounded-full bg-white px-3 text-xs font-extrabold text-pink-700 ring-1 ring-pink-200">Crea cartolina</button>}
              {card.entry && <MemoryEditor entry={card.entry} onSave={(title, text) => onChange((current) => ({ ...current, album: editMemory(current.album, pet, card.entry!.id, title, text, Date.now()) }))} />}
              {card.entry && (deletingId === card.entry.id ? <div role="group" aria-label="Conferma eliminazione ricordo" className="mt-1 text-xs"><p>Eliminare anche il momento associato? Le copie esportate rimangono nei tuoi file.</p><button type="button" data-testid="confirm-delete-memory-card" onClick={() => { const id = card.entry!.id; onChange((current) => ({ ...current, album: deleteMemory(current.album, pet, id) })); setDeletingId(null); setPostcardId(null); }} className="mr-3 min-h-11 font-bold text-rose-800 underline">Sì, elimina</button><button type="button" onClick={() => setDeletingId(null)} className="min-h-11 font-bold underline">Annulla</button></div> : <button type="button" data-testid={`delete-memory-card-${card.id}`} data-memory-id={card.entry.id} onClick={() => setDeletingId(card.entry!.id)} className="ml-1 min-h-11 px-2 text-xs font-bold text-rose-700 underline">Elimina ricordo</button>)}
            </article>
          ))}
        </div>
        {postcardId && cards.some((card) => card.id === postcardId && card.unlocked) && <Suspense fallback={<p role="status" className="text-xs text-[#7a5b6d]">Preparo la cartolina…</p>}><MemoryPostcard pet={pet} cardId={postcardId} onClose={() => setPostcardId(null)} /></Suspense>}
        <p className="mt-1 text-xs text-[#7a5b6d]">Momenti disponibili del personaggio (massimo 48 recenti). Eliminare un momento rimuove anche l'eventuale copia nella cartolina; la chat è separata.</p>
        {memories.length > 0 && (
          <ol className="mt-2 space-y-1" aria-label="Ultimi momenti insieme">
            {memories.map((entry) => (
              <li key={entry.id} data-testid="memory-row" data-memory-id={entry.id} className="rounded-lg bg-[#fffafc] px-2 py-1.5 text-xs leading-snug text-[#6d4a5e] ring-1 ring-pink-100">
                <strong>{entry.title}</strong>{entry.game ? ` · ${gameLabel(entry.game)}` : ""}
                <span className="ml-1 text-[#9a7b8b]">{new Date(entry.at).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" })}</span>
                <MemoryEditor entry={entry} onSave={(title, text) => onChange((current) => ({ ...current, album: editMemory(current.album, pet, entry.id, title, text, Date.now()) }))} />
                {deletingId === entry.id ? <div role="group" aria-label="Conferma eliminazione ricordo" className="mt-1 rounded-lg bg-rose-50 p-2"><p>Eliminare questo ricordo e la sua eventuale copia nella cartolina? Le copie esportate restano nei tuoi file.</p><div className="flex gap-2"><button type="button" data-testid="confirm-delete-memory" onClick={() => { onChange((current) => ({ ...current, album: deleteMemory(current.album, pet, entry.id) })); setDeletingId(null); }} className="min-h-11 font-bold text-rose-800 underline">Sì, elimina</button><button type="button" onClick={() => setDeletingId(null)} className="min-h-11 font-bold underline">Annulla</button></div></div> : <button type="button" data-testid="delete-memory" onClick={() => setDeletingId(entry.id)} className="ml-2 min-h-11 font-bold text-rose-700 underline">Elimina</button>}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="collection-title">
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <h3 id="collection-title" className="text-[13px] font-extrabold text-[#5a2b47]">Personalizza la stanza</h3>
          <span className="text-xs font-semibold text-[#8a6578]">fino a 3 · solo estetica</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {COLLECTION_ITEMS.map((item) => {
            const isUnlocked = unlocked.includes(item.id);
            const isSelected = selected.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`collection-${item.id}`}
                aria-pressed={isSelected}
                disabled={!isUnlocked}
                title={isUnlocked ? item.description : "Continua a giocare e fare piccoli obiettivi per sbloccarlo."}
                onClick={() => chooseCollection(item.id)}
                className={`min-h-12 rounded-lg p-2 text-left text-xs font-bold leading-snug ring-1 transition active:scale-95 ${isSelected ? "bg-pink-100 text-[#8f174f] ring-pink-300" : isUnlocked ? "bg-white text-[#5a2b47] ring-pink-100" : "bg-[#f5f2f4] text-[#a39aa1] ring-[#e9e2e7]"}`}
              >
                <span className="block">{item.label}{isSelected ? " ✓" : ""}</span>
                <span className="mt-0.5 block font-medium opacity-80">{isUnlocked ? item.description : "Ancora bloccato"}</span>
              </button>
            );
          })}
        </div>
      </section>
    </section>
  );
}
