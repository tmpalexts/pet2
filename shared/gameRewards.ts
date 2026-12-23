/* Premi dei giochi (v24). Ogni gioco che assegna Legame ha una voce qui: si parte dalla palla
   e si aggiungono gli altri giochi con la stessa forma. `dailyCap` limita i premi al giorno
   (il conteggio è fatto dal server, mai dal client). */
export const GAME_REWARDS = {
  palla: { label: "Pallina", dailyCap: 6 },
} as const;

export type GameRewardId = keyof typeof GAME_REWARDS;

/** Sessioni di gioco che contano come «palla» (Pallina e Riporto). */
export const BALL_GAME_SESSION_IDS = ["pallina", "riporto"] as const;
