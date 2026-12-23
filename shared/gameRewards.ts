/* Premi dei giochi (v24). Ogni gioco che assegna Legame ha una voce qui: si parte dalla palla
   e si aggiungono gli altri giochi con la stessa forma. `dailyCap` limita i premi al giorno
   (il conteggio è fatto dal server, mai dal client). */
export const GAME_REWARDS = {
  /** premio fisso di Pallina/Riporto fino alla v26: resta accettato dal server per le schede già aperte */
  palla: { label: "Pallina", dailyCap: 6 },
  /** gioco a punti vinto dal giocatore: il Legame dipende dalle stelle (una per ogni cuore rimasto) */
  sfida: { label: "Sfida", dailyCap: 8 },
} as const;

export type GameRewardId = keyof typeof GAME_REWARDS;

/** Quanto fa bene al Cuore finire bene un gioco: per ogni stella, e per le cinque prese insieme. */
export const GAME_HEART = { perStar: 4, round: 8 } as const;

/** Legame per 1, 2 e 3 stelle. */
export const SFIDA_BOND_BY_STARS = [4, 8, 12] as const;

export function sfidaBond(stars: number): number {
  const i = Math.min(3, Math.max(1, Math.floor(Number.isFinite(stars) ? stars : 1))) - 1;
  return SFIDA_BOND_BY_STARS[i]!;
}
