// Il prestito del giorno: un gioco ancora chiuso, a scelta, da provare fino a mezzanotte. Domani se ne sceglie un altro.
// Non apre niente per sempre: per quello servono i punti di Legame (shared/gameUnlocks.ts). Puro.
import { GAME_IDS, plays, type GameId, type PetId } from "./gameCatalog";
import { dayKey } from "./today";

export interface Loan { giorno: string; gioco: GameId }

/** Lettura tollerante del salvataggio. */
export function parseLoan(raw: unknown): Loan | null {
  const o = raw && typeof raw === "object" ? (raw as { giorno?: unknown; gioco?: unknown }) : {};
  const gioco = GAME_IDS.find((id) => id === o.gioco);
  return gioco && typeof o.giorno === "string" && /^\d{4}-\d\d-\d\d$/.test(o.giorno) ? { giorno: o.giorno, gioco } : null;
}

const isToday = (loan: Loan | null | undefined, nowMs: number): loan is Loan => loan?.giorno === dayKey(nowMs);

/** Il gioco in prestito adesso, se questo peluche lo sa fare. */
export const loanNow = (loan: Loan | null | undefined, pet: PetId, nowMs: number): GameId | null =>
  isToday(loan, nowMs) && plays(pet, loan.gioco) ? loan.gioco : null;

/** Oggi si può ancora scegliere. */
export const canBorrow = (loan: Loan | null | undefined, nowMs: number): boolean => !isToday(loan, nowMs);

export const borrow = (gioco: GameId, nowMs: number): Loan => ({ giorno: dayKey(nowMs), gioco });
