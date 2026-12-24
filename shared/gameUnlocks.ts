// Un gioco alla volta: tutti partono con la sola pallina e gli altri giochi si aprono con i punti di Legame.
// Un gioco chiuso si può provare per un giorno: `gameLoan.ts`.
// I punti si contano sul server. Un gioco aperto resta aperto anche se la pastiglia costa un punto (`prizeScore` in bond.ts).
import { FAVORITE_GAMES, GAME_IDS, gameLabel, plays, type GameId, type PetId } from "./gameCatalog";
import { GIFT_IDS, GIFT_POINTS, type RoomGiftId } from "./roomGifts";

/** In che ordine ognuno impara i giochi: la pallina c'è subito, poi vengono quelli che gli somigliano di più. */
export const GAME_ORDER: Readonly<Record<PetId, readonly GameId[]>> = {
  nina: ["pallina", ...FAVORITE_GAMES.nina, "scatola", "corda", "capricciosa", "nascondino", "acqua", "riporto"],
  buddy: ["pallina", ...FAVORITE_GAMES.buddy, "corda", "acqua", "agguato", "farfalla", "scatola", "nascondino"],
  cookie: ["pallina", ...FAVORITE_GAMES.cookie, "farfalla", "corda", "capricciosa", "acqua", "agguato", "riporto"],
};
/** Punti di Legame per il primo, secondo, terzo… gioco dell'ordine. I regali stanno in mezzo (18, 54, 108).
 *  Con il tetto di punti al giorno (`DAILY_BOND_MAX`) arriva almeno un premio ogni giorno, per otto giorni. */
export const GAME_POINTS = [0, 10, 22, 28, 42, 70, 90, 126, 150] as const;

export function pointsFor(pet: PetId, id: GameId): number {
  const i = GAME_ORDER[pet].indexOf(id);
  return i < 0 ? Infinity : GAME_POINTS[i] ?? GAME_POINTS[GAME_POINTS.length - 1]!;
}

/** Giochi aperti. `won`: giochi già vinti prima che esistessero i premi, che restano aperti. */
export function openGames(pet: PetId, points: number, won: readonly string[] = []): GameId[] {
  return GAME_IDS.filter((id) => plays(pet, id) && (pointsFor(pet, id) <= points || won.includes(id)));
}

/** Punti a cui il peluche si fida abbastanza da mettersi a pancia in su. */
export const BELLY_POINTS = 35;

export type Prize = { kind: "game"; id: GameId; at: number; label: string } | { kind: "gift"; id: RoomGiftId; at: number; label: string }
  | { kind: "belly"; id: "pancia"; at: number; label: string };
const GIFT_LABEL: Record<RoomGiftId, string> = { cushion: "il cuscino", toy: "il giocattolo speciale", rest: "l'angolino del riposo" };

/** Tutti i premi di un peluche, dal più vicino al più lontano. */
export function prizePath(pet: PetId): Prize[] {
  const games = GAME_ORDER[pet].map((id): Prize => ({ kind: "game", id, at: pointsFor(pet, id), label: gameLabel(id) })).filter((p) => p.at > 0);
  const gifts = GIFT_IDS.map((id): Prize => ({ kind: "gift", id, at: GIFT_POINTS[id], label: GIFT_LABEL[id] }));
  return [...games, ...gifts, { kind: "belly", id: "pancia", at: BELLY_POINTS, label: "i grattini sulla pancia" } satisfies Prize].sort((a, b) => a.at - b.at);
}

/** Il prossimo premio, da che punteggio si parte e quanto manca. `best`: il punteggio che ha già aperto dei premi. Null quando sono finiti. */
export function nextPrize(pet: PetId, points: number, won: readonly string[] = [], best = points): { prize: Prize; from: number; missing: number } | null {
  const path = prizePath(pet);
  const prize = path.find((p) => p.at > best && !(p.kind === "game" && won.includes(p.id)));
  if (!prize) return null;
  const from = Math.max(0, ...path.filter((p) => p.at <= best).map((p) => p.at));
  return { prize, from, missing: Math.ceil(prize.at - points) };
}
