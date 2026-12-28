// Catalogo dei giochi: identificativi, nomi e chi li gioca. Puro, usato dal gioco e dalla chat.
// La chat può proporre SOLO questi: nessun testo scritto da un'AI diventa un comando.

export type PetId = "nina" | "buddy" | "cookie";

/** `only`: chi lo gioca; assente = tutti */
export const GAME_CATALOG = [
  { id: "agguato", label: "Agguato" },
  { id: "pallina", label: "Pallina" },
  { id: "scatola", label: "Scatola" },
  { id: "corda", label: "Corda" },
  { id: "farfalla", label: "Farfalla" },
  { id: "nascondino", label: "Nascondino" },
  { id: "riporto", label: "Riporto" },
  { id: "acqua", label: "Zampe bagnate" },
  { id: "capricciosa", label: "Capricciosa", only: ["nina", "cookie"] },
  { id: "rosicchia", label: "Rosicchia", only: ["buddy"] },
] as const satisfies readonly { id: string; label: string; only?: readonly PetId[] }[];

export type GameId = (typeof GAME_CATALOG)[number]["id"];
export const GAME_IDS = GAME_CATALOG.map((g) => g.id) as [GameId, ...GameId[]];

/** Vecchi identificativi ancora presenti nei salvataggi locali. Non sono nuove modalità. */
export const LEGACY_GAME_ID_ALIASES = { percorsi: "nascondino" } as const satisfies Readonly<Record<string, GameId>>;

/** Normalizza un ID letto da un salvataggio: il vecchio «Percorsi» diventa il nuovo «Nascondino». */
export function canonicalGameId(value: unknown): GameId | null {
  if (typeof value !== "string") return null;
  const id = (LEGACY_GAME_ID_ALIASES as Readonly<Record<string, string>>)[value] ?? value;
  return (GAME_IDS as readonly string[]).includes(id) ? id as GameId : null;
}

/** I giochi che ognuno propone per primi. */
export const FAVORITE_GAMES: Record<PetId, readonly [GameId, GameId]> = {
  nina: ["agguato", "farfalla"],
  buddy: ["riporto", "rosicchia"],
  cookie: ["nascondino", "scatola"],
};

const onlyOf = (g: (typeof GAME_CATALOG)[number]): readonly PetId[] | undefined => ("only" in g ? g.only : undefined);
export const plays = (pet: PetId, id: GameId): boolean => {
  const g = GAME_CATALOG.find((x) => x.id === id);
  return Boolean(g && (onlyOf(g)?.includes(pet) ?? true));
};
export const gameLabel = (id: GameId): string => GAME_CATALOG.find((g) => g.id === id)?.label ?? id;

/** Le sole cose che un pulsante in chat può far partire: giochi, nanna, coccole o spazzolatura. */
export const CHAT_OFFERS = [...GAME_IDS, "nanna", "coccole", "spazzolatura"] as const;
export type ChatOffer = GameId | "nanna" | "coccole" | "spazzolatura";
export const offerLabel = (o: ChatOffer): string => (o === "nanna" ? "Nanna" : o === "coccole" ? "Coccole" : o === "spazzolatura" ? "Spazzolatura" : gameLabel(o));
/** Lunghezza massima di un messaggio in chat: la stessa per il campo di scrittura e per il server. */
export const CHAT_MAX_CHARS = 2000;
