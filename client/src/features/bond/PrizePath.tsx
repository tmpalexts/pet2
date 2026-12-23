// I premi del Legame, in ordine: giochi e regali aperti, il prossimo e quanto manca.
import type { PetId } from "../../../../shared/gameCatalog";
import { nextPrize, prizePath, type Prize } from "../../../../shared/gameUnlocks";
import { ROOM_OBJECTS, ROOM_OBJECT_IDS, type RoomObjectId } from "../../../../shared/roomObjects";
import { STAT_LABEL, type StatKey } from "../../../../shared/petStats";
import { GameIcon } from "../play/GameGuide";

export const pointsWord = (n: number): string => `${n} ${n === 1 ? "punto" : "punti"}`;
/** «Corda» o «il cuscino»: i giochi fra virgolette, i regali con il loro articolo. */
export const prizeName = (p: Prize): string => (p.kind === "game" ? `«${p.label}»` : p.label);

export function LockIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="4.6" y="10.6" width="14.8" height="10.4" rx="3" fill="currentColor" />
    </svg>
  );
}

/** Barra verso il prossimo premio, con le parole accanto: si capisce anche senza il colore. */
export function NextPrize({ pet, points, won, compact = false }: { pet: PetId; points: number; won: readonly string[]; compact?: boolean }) {
  const next = nextPrize(pet, points, won);
  if (!next) return <p data-testid="next-prize" className="text-[12px] font-bold text-[#6b3552]">Avete sbloccato tutti i premi!</p>;
  const { prize, from, missing } = next;
  const share = Math.max(0, Math.min(1, (points - from) / (prize.at - from)));
  return (
    <div data-testid="next-prize" className={compact ? "min-w-0" : ""}>
      <p className={`${compact ? "text-[12px]" : "text-[12.5px]"} font-bold leading-snug text-[#6b3552]`}>
        Prossimo premio: <b className="font-extrabold text-[#a3195b]">{prizeName(prize)}</b>, {missing === 1 ? "manca" : "mancano"} {pointsWord(missing)}
      </p>
      <div role="progressbar" aria-label={`Punti verso ${prizeName(prize)}`} aria-valuemin={from} aria-valuemax={prize.at} aria-valuenow={Math.round(points)} className="mt-1 h-2 w-full overflow-hidden rounded-full bg-pink-100">
        <div className="h-full rounded-full bg-[#ec4899] motion-safe:transition-[width] motion-safe:duration-700" style={{ width: `${Math.round(share * 100)}%` }} />
      </div>
    </div>
  );
}

/** Tutti i giochi con il loro punteggio: aperti, o con il lucchetto. */
export function GamePrizes({ pet, points, won }: { pet: PetId; points: number; won: readonly string[] }) {
  const games = prizePath(pet).filter((p): p is Extract<Prize, { kind: "game" }> => p.kind === "game");
  return (
    <ul data-testid="game-prizes" aria-label="Giochi da sbloccare" className="mt-2 grid grid-cols-2 gap-1.5 min-[420px]:grid-cols-3">
      {games.map((p) => {
        const open = points >= p.at || won.includes(p.id);
        return (
          <li key={p.id} data-open={open ? "true" : "false"} className={`flex items-center gap-1.5 rounded-xl px-2 py-1.5 ring-1 ${open ? "bg-white ring-pink-100" : "bg-white/60 ring-black/5"}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden ${open ? "" : "opacity-50 grayscale"}`} aria-hidden="true"><GameIcon id={p.id} character={pet} /></span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-[12px] font-extrabold text-[#43253a]">{p.label}</span>
              <span className="flex items-center gap-0.5 text-[11px] font-semibold text-[#8a6a7d]">{open ? "Aperto" : <><LockIcon className="h-3 w-3" />{p.at} punti</>}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const OBJECT_NAME: Record<RoomObjectId, string> = { finestra: "Finestra", cuscini: "Cuscini a terra", tazza: "Tazza", vaso: "Fiore", ordine: "Rimettere a posto" };
const gains = (id: RoomObjectId) => (Object.entries(ROOM_OBJECTS[id].effect) as [StatKey, number][]).map(([k, v]) => `${STAT_LABEL[k]} ${v > 0 ? "+" : "−"}${Math.abs(v)}`).join(", ");
/** Che cosa danno gli oggetti della stanza. `cushions`: in verticale i cuscini a terra non ci sono. */
export function ObjectPrizes({ cushions }: { cushions: boolean }) {
  return (
    <ul data-testid="object-prizes" aria-label="Oggetti della stanza" className="mt-2 space-y-1">
      {ROOM_OBJECT_IDS.filter((id) => id !== "cuscini" || cushions).map((id) => (
        <li key={id} className="rounded-xl bg-white px-2.5 py-1.5 text-[12px] font-medium leading-snug text-[#5c3650] ring-1 ring-pink-100">
          <b className="font-display font-extrabold text-[#43253a]">{OBJECT_NAME[id]}</b> <span className="font-bold text-[#0c7f5b]">{gains(id)}</span><br />{ROOM_OBJECTS[id].does}
        </li>
      ))}
    </ul>
  );
}
