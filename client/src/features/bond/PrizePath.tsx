// I premi del Legame, in ordine: giochi e regali aperti, il prossimo e quanto manca.
import { offerLabel, type PetId } from "../../../../shared/gameCatalog";
import { BELLY_POINTS, nextPrize, openGames, prizePath, type Prize } from "../../../../shared/gameUnlocks";
import { ROOM_OBJECTS, ROOM_OBJECT_IDS, type RoomObjectId } from "../../../../shared/roomObjects";
import { STAT_LABEL, type StatKey } from "../../../../shared/petStats";
import { GIFT_PURPOSE } from "../../../../shared/roomGifts";
import { GameIcon } from "../play/GameGuide";
import { RoomGiftPreview } from "./RoomDecor";
import panciaNina from "../../assets/frames2/pancia-1.webp";
import panciaBuddy from "../../assets/buddy/pancia-1.webp";
import panciaCookie from "../../assets/coniglio/pancia-1.webp";

const BELLY_IMG: Record<PetId, string> = { nina: panciaNina, buddy: panciaBuddy, cookie: panciaCookie };
const bellyHow = (petName: string) => `Accarezza ${petName} due volte di fila: si mette a pancia in su. Poi passa il dito o il mouse avanti e indietro sulla pancia.`;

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

/** Barra verso il prossimo premio, con le parole accanto: si capisce anche senza il colore. `full`: i punti di oggi sono finiti; `best`: punteggio dei premi già aperti. */
export function NextPrize({ pet, points, best = points, won, full = false, compact = false }: { pet: PetId; points: number; best?: number; won: readonly string[]; full?: boolean; compact?: boolean }) {
  const next = nextPrize(pet, points, won, best);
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
      {full && <p data-testid="day-full" className="mt-1 text-[12px] font-semibold leading-snug text-[#6d4a5e]">Per oggi i punti sono finiti: a domani!</p>}
    </div>
  );
}

/** Il cartoncino di un premio appena arrivato, uguale per giochi e regali. `hint`: come si gioca, in una riga. */
export function PrizeToast({ prize, pet, petName, hint, onUse, onLater }: { prize: Prize; pet: PetId; petName: string; hint?: string; onUse: () => void; onLater: () => void }) {
  const game = prize.kind === "game";
  const belly = prize.kind === "belly";
  const what = belly ? bellyHow(petName) : game ? `${petName} l'ha imparato a ${pointsWord(prize.at)} di Legame.${hint ? ` ${hint}.` : ""}` : `${GIFT_PURPOSE[prize.id].does}${prize.id === "toy" ? "" : " Toccalo nella stanza quando vuoi."}`;
  return (
    <div data-ui data-testid={game ? "game-unlock-toast" : belly ? "belly-unlock-toast" : "bond-unlock-toast"} role="status" onPointerDown={(e) => e.stopPropagation()}
      className="bubble-pop absolute left-1/2 top-[24%] [@media(max-height:480px)]:left-[58%] z-[35] flex w-[min(340px,90vw)] -translate-x-1/2 flex-col items-center rounded-[1.8rem] bg-white/96 px-5 py-4 text-center shadow-xl ring-2 ring-pink-200 [@media(max-height:480px)]:top-3">
      <span className={`flex h-20 items-center justify-center ${game ? "w-20 rounded-3xl bg-[#fff1f6]" : belly ? "w-44" : "w-32 scale-[0.82]"}`} aria-hidden="true">
        {game ? <span className="block scale-[1.9]"><GameIcon id={prize.id} character={pet} /></span> : belly ? <img src={BELLY_IMG[pet]} alt="" draggable={false} className="max-h-full max-w-full" /> : <RoomGiftPreview gift={prize.id} character={pet} />}
      </span>
      <p className="mt-2 font-display text-[17px] font-extrabold leading-snug text-[#6b2f50]">{game ? "Nuovo gioco" : belly ? "Nuova coccola" : "Nuovo regalo"}: {prizeName(prize)}!</p>
      <p className="mt-1 text-[13px] font-semibold leading-snug text-[#6d4a5e]">{what}</p>
      <div className="mt-2.5 flex flex-wrap justify-center gap-2">
        <button type="button" data-testid={game ? "game-unlock-play" : belly ? "belly-unlock-try" : "bond-unlock-use"} onClick={onUse} className="min-h-11 rounded-full bg-pink-600 px-5 font-display text-[13px] font-extrabold text-white shadow active:scale-95">{game || prize.id === "toy" ? "Giochiamo" : belly ? "Prova i grattini" : "Provalo subito"}</button>
        <button type="button" onClick={onLater} className="min-h-11 rounded-full bg-[#fff1f6] px-4 text-[13px] font-bold text-[#5a2b47] ring-1 ring-pink-200 active:scale-95">Più tardi</button>
      </div>
    </div>
  );
}

/** Tutti i giochi con il loro punteggio: aperti, in prova per oggi (`loan`), o con il lucchetto. */
export function GamePrizes({ pet, points, won, loan = null }: { pet: PetId; points: number; won: readonly string[]; loan?: string | null }) {
  const later = prizePath(pet).filter((p): p is Extract<Prize, { kind: "game" }> => p.kind === "game");
  const games = [...openGames(pet, 0).map((id) => ({ id, label: offerLabel(id), at: 0 })), ...later];
  return (
    <ul data-testid="game-prizes" aria-label="Giochi" className="mt-2 grid grid-cols-2 gap-1.5 min-[420px]:grid-cols-3">
      {games.map((p) => {
        const own = points >= p.at || won.includes(p.id), open = own || p.id === loan;
        return (
          <li key={p.id} data-open={open ? "true" : "false"} className={`flex items-center gap-1.5 rounded-xl px-2 py-1.5 ring-1 ${open ? "bg-white ring-pink-100" : "bg-white/60 ring-black/5"}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden ${open ? "" : "opacity-50 grayscale"}`} aria-hidden="true"><GameIcon id={p.id} character={pet} /></span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-[12px] font-extrabold text-[#43253a]">{p.label}</span>
              <span className="flex items-center gap-0.5 text-[11px] font-semibold text-[#8a6a7d]">{own ? "Aperto" : open ? "In prova oggi" : <><LockIcon className="h-3 w-3" />{p.at} punti</>}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** I grattini sulla pancia nella carta Amicizia: come si fanno, e un pulsante per provarli. */
export function BellyPrize({ pet, petName, points, onTry }: { pet: PetId; petName: string; points: number; onTry: () => void }) {
  const open = points >= BELLY_POINTS;
  return (
    <div data-testid="belly-prize" data-open={open ? "true" : "false"} className={`mt-2 flex items-center gap-2.5 rounded-2xl p-2 ring-1 ${open ? "bg-white ring-pink-100" : "bg-white/60 ring-black/5"}`}>
      <img src={BELLY_IMG[pet]} alt="" draggable={false} className={`w-[84px] shrink-0 ${open ? "" : "opacity-50 grayscale"}`} />
      <div className="min-w-0 flex-1">
        <p className="font-display text-[12.5px] font-extrabold leading-tight text-[#43253a]">Grattini sulla pancia</p>
        <p className="mt-0.5 flex items-center gap-0.5 text-[11px] font-semibold text-[#8a6a7d]">{open ? "Sbloccati!" : <><LockIcon className="h-3 w-3" />{BELLY_POINTS} punti</>}</p>
        <p className="mt-0.5 text-[12px] font-medium leading-snug text-[#5c3650]">{bellyHow(petName)} Più durano, più sale il Cuore.</p>
        {open && <button type="button" data-testid="belly-try" onClick={onTry} className="mt-1.5 min-h-11 rounded-full bg-pink-100 px-4 font-display text-[12px] font-extrabold text-pink-900 transition active:scale-95">Prova i grattini</button>}
      </div>
    </div>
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
