import type { GameDifficulty } from "../../../../shared/gameDifficulty";
import { DIFFICULTY_HINT, DIFFICULTY_LABEL, GAME_DIFFICULTIES } from "../../../../shared/gameDifficulty";
import { gameLabel, type GameId, type PetId } from "../../../../shared/gameCatalog";
import type { WorldState } from "../../../../shared/homeWorld";
import { goalDefinitionForGoal, goalsForPet } from "../../../../shared/dailyGoals";
import { memoryCardsFor, memoriesFor } from "../../../../shared/memoryAlbum";
import { preferenceSummary } from "../../../../shared/personalPreferences";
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
        <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#7a4962]">Difficoltà</span>
        <span className="text-[10px] font-semibold text-[#8a6578]">{DIFFICULTY_HINT[value]}</span>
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
            className={`min-h-9 rounded-lg px-1 text-[11px] font-bold transition active:scale-95 ${value === id ? "bg-pink-600 text-white shadow-sm" : "bg-white text-[#6b3c55] ring-1 ring-pink-100"}`}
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
  day: number;
  bondBest: number;
  availableGames: readonly GameId[];
  onChange: (fn: (world: WorldState) => WorldState) => void;
  onClose: () => void;
}

/** Album, preferenze e piccoli obiettivi sono qui, dentro il menu già esistente. */
export function ProgressPanel({ world, pet, petName, day, bondBest, availableGames, onChange, onClose }: ProgressPanelProps) {
  const goals = goalsForPet(world.obiettivi, pet, day, availableGames);
  const cards = memoryCardsFor(world.album, pet);
  const memories = memoriesFor(world.album, pet).slice(0, 6);
  const preferences = preferenceSummary(world.preferenze?.[pet], pet);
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
      className="absolute inset-x-2 bottom-[104px] z-[35] max-h-[calc(100%-112px)] overflow-y-auto rounded-2xl bg-white/97 p-3 shadow-xl ring-1 ring-pink-200 touch-pan-y"
    >
      <header className="mb-2 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-extrabold text-[#5a2b47]">Ricordi di {petName}</h2>
          <p className="text-[11px] font-semibold leading-snug text-[#7a5b6d]">Piccoli momenti reali, senza penalità o serie punitive.</p>
        </div>
        <button type="button" aria-label="Chiudi ricordi e obiettivi" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink-50 text-xl text-[#6b2f50]">×</button>
      </header>

      <section className="mb-3 rounded-xl bg-[#fff7fb] p-2" aria-labelledby="optional-goals-title">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id="optional-goals-title" className="text-xs font-extrabold text-[#5a2b47]">Obiettivi facoltativi</h3>
          <span className="text-[10px] font-semibold text-[#8a6578]">Giorno {day}</span>
        </div>
        <p className="mb-2 text-[10px] leading-snug text-[#7a5b6d]">Puoi ignorarli: saltare un giorno non costa niente.</p>
        <ul className="space-y-1.5">
          {goals.map((goal) => {
            const definition = goalDefinitionForGoal(pet, day, goal, availableGames);
            return (
              <li key={goal.id} data-testid={`goal-${goal.id}`} className="rounded-lg bg-white p-2 ring-1 ring-pink-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5a2b47]">{definition?.title ?? goal.id}{goal.personal ? " · personale" : ""}</span>
                  <span className={`text-[10px] font-extrabold ${goal.done ? "text-emerald-700" : "text-[#8a6578]"}`}>{goal.done ? "Fatto" : `${goal.progress}/${goal.target}`}</span>
                </div>
                <p className="mt-0.5 text-[10px] leading-snug text-[#7a5b6d]">{definition?.description}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-pink-100" aria-hidden="true">
                  <div className={`h-full rounded-full ${goal.done ? "bg-emerald-400" : "bg-pink-400"}`} style={{ width: `${Math.min(100, (goal.progress / Math.max(1, goal.target)) * 100)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mb-3 rounded-xl bg-[#f7f4ff] p-2" aria-labelledby="preferences-title">
        <h3 id="preferences-title" className="text-xs font-extrabold text-[#5a2b47]">Preferenze da scoprire</h3>
        <p className="mt-1 text-[11px] leading-snug text-[#6d5b7d]">Cibo: <strong>{preferences.food}</strong> · Gioco: <strong>{preferences.game}</strong></p>
        <p className="mt-1 text-[10px] leading-snug text-[#7a6b88]">Offri la pappa e vinci una partita: imparerai ciò che preferisce, senza penalità.</p>
      </section>

      <section className="mb-3" aria-labelledby="memory-cards-title">
        <h3 id="memory-cards-title" className="mb-1.5 text-xs font-extrabold text-[#5a2b47]">Cartoline dei ricordi</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {cards.map((card) => (
            <article key={card.id} data-testid={`memory-card-${card.id}`} className={`rounded-lg p-2 ring-1 ${card.unlocked ? "bg-[#fff1f6] ring-pink-200" : "bg-[#faf8fa] ring-[#eee7ed]"}`}>
              <h4 className="text-[11px] font-bold text-[#5a2b47]">{card.unlocked ? card.title : "Da scoprire"}</h4>
              <p className="mt-0.5 text-[10px] leading-snug text-[#7a5b6d]">{card.unlocked ? card.entry?.text : card.hint}</p>
            </article>
          ))}
        </div>
        {memories.length > 0 && (
          <ol className="mt-2 space-y-1" aria-label="Ultimi momenti insieme">
            {memories.map((entry) => (
              <li key={entry.id} className="rounded-lg bg-[#fffafc] px-2 py-1.5 text-[10px] leading-snug text-[#6d4a5e] ring-1 ring-pink-100">
                <strong>{entry.title}</strong>{entry.game ? ` · ${gameLabel(entry.game)}` : ""}
                <span className="ml-1 text-[#9a7b8b]">{new Date(entry.at).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" })}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="collection-title">
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <h3 id="collection-title" className="text-xs font-extrabold text-[#5a2b47]">Personalizza la stanza</h3>
          <span className="text-[10px] font-semibold text-[#8a6578]">fino a 3 · solo estetica</span>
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
                className={`min-h-12 rounded-lg p-2 text-left text-[10px] font-bold leading-snug ring-1 transition active:scale-95 ${isSelected ? "bg-pink-100 text-[#8f174f] ring-pink-300" : isUnlocked ? "bg-white text-[#5a2b47] ring-pink-100" : "bg-[#f5f2f4] text-[#a39aa1] ring-[#e9e2e7]"}`}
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
