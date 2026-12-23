// Generatore casuale deterministico Mulberry32 (Lotto 4C).
// Puro al 100%: nessun `Math.random()`, `Date` o `window`.
// `createRng(seed)` ritorna direttamente la funzione `rand(min, max)` richiesta dal codice di scena,
// con metodi `.next()` e `.pickFrom(arr)` che condividono lo STESSO stream deterministico.

export type Rng = ((min: number, max: number) => number) & {
  next(): number;
  pickFrom<T>(arr: readonly T[]): T;
  readonly seed: number;
};

export function createRng(seed: number): Rng {
  let state = (Math.floor(seed) >>> 0) || 0x6d2b79f5;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rand = ((min: number, max: number): number => min + next() * (max - min)) as Rng;
  rand.next = next;
  rand.pickFrom = <T,>(arr: readonly T[]): T => {
    if (arr.length === 0) return undefined as unknown as T;
    return arr[Math.floor(next() * arr.length) % arr.length] as T;
  };
  return rand;
}
