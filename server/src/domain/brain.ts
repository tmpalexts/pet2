// Memoria episodica del peluche (colonna `brain_json` su `pet_profile_state`) — modulo PURO.
// Parsing rigoroso su tipi e Number.isFinite: un JSON rotto con `visits: "tante"` o `counts: {feed: "miao"}`
// non produce MAI NaN nelle somme (Lotto 3C). Non importa Node né DB.

export interface BrainEvent {
  t: number;
  kind: string;
  detail: string;
}

export interface Brain {
  visits: number;
  returns: number;
  lastSeenAt: number;
  lastAwayHours: number;
  counts: Record<string, number>;
  hourCounts: Record<string, number[]>;
  facts: string[];
  topics: string[];
  events: BrainEvent[];
  chatCount: number;
  lastChatAt: number;
  /** Generation del clearMemory: invalida le chat lente partite prima della cancellazione. */
  memoryEpoch?: number;
}

function numOr(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function nonNegInt(v: unknown): number {
  const n = numOr(v, 0);
  return n > 0 ? Math.floor(n) : 0;
}

function cleanStrList(v: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const item of v) {
    if (typeof item !== "string") continue;
    const t = item.trim().slice(0, maxLen);
    if (t) out.push(t);
  }
  return out.slice(-maxItems);
}

function cleanCounts(v: unknown): Record<string, number> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (!k || k.length > 30) continue;
    const n = numOr(val, 0);
    if (n > 0) out[k] = Math.floor(n);
  }
  return out;
}

function cleanHourCounts(v: unknown): Record<string, number[]> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Record<string, number[]> = {};
  for (const [k, arr] of Object.entries(v as Record<string, unknown>)) {
    if (!k || k.length > 30 || !Array.isArray(arr)) continue;
    const row = Array.from({ length: 24 }, (_, i) => Math.max(0, Math.floor(numOr(arr[i], 0))));
    out[k] = row;
  }
  return out;
}

function cleanEvents(v: unknown): BrainEvent[] {
  if (!Array.isArray(v)) return [];
  const out: BrainEvent[] = [];
  for (const e of v) {
    if (!e || typeof e !== "object") continue;
    const r = e as Record<string, unknown>;
    const t = numOr(r.t, 0);
    if (t <= 0) continue;
    const kind = typeof r.kind === "string" ? r.kind.trim().slice(0, 30) : "";
    const detail = typeof r.detail === "string" ? r.detail.trim().slice(0, 160) : "";
    if (kind) out.push({ t, kind, detail });
  }
  return out.slice(-40);
}

/** Parse sicuro e totale: non lancia mai, non restituisce mai NaN o tipi inattesi. */
export function parseBrain(json: string | null | undefined): Brain {
  const empty: Brain = {
    visits: 0, returns: 0, lastSeenAt: 0, lastAwayHours: 0,
    counts: {}, hourCounts: {}, facts: [], topics: [], events: [], chatCount: 0, lastChatAt: 0,
  };
  if (!json) return empty;
  try {
    const raw = JSON.parse(json) as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return empty;
    const r = raw as Record<string, unknown>;
    return {
      visits: nonNegInt(r.visits),
      returns: nonNegInt(r.returns),
      lastSeenAt: numOr(r.lastSeenAt, 0),
      lastAwayHours: Math.max(0, numOr(r.lastAwayHours, 0)),
      counts: cleanCounts(r.counts),
      hourCounts: cleanHourCounts(r.hourCounts),
      facts: cleanStrList(r.facts, 24, 200),
      topics: cleanStrList(r.topics, 12, 80),
      events: cleanEvents(r.events),
      chatCount: nonNegInt(r.chatCount),
      lastChatAt: numOr(r.lastChatAt, 0),
      ...(typeof r.memoryEpoch === "number" && Number.isFinite(r.memoryEpoch) && r.memoryEpoch > 0
        ? { memoryEpoch: Math.floor(r.memoryEpoch) }
        : {}),
    };
  } catch {
    return empty;
  }
}

export function serializeBrainClean(json: string | null | undefined): string {
  return JSON.stringify(parseBrain(json));
}

/** Svuota la memoria episodica e aumenta la generation, anche due clear nella stesso ms. */
export function clearBrain(json: string | null | undefined, nowMs: number): string {
  const previous = parseBrain(json);
  const cleared = parseBrain(null);
  cleared.memoryEpoch = Math.max(1, Math.floor(nowMs), (previous.memoryEpoch ?? 0) + 1);
  return JSON.stringify(cleared);
}

export function romeHour(now: Date): number {
  try {
    return Number(new Intl.DateTimeFormat("it-IT", { hour: "numeric", hour12: false, timeZone: "Europe/Rome" }).format(now)) % 24;
  } catch {
    return now.getHours();
  }
}

export function favoriteOf(brain: Brain): "feed" | "cuddle" | "groom" | "play" | "tap" | null {
  const kinds = ["feed", "cuddle", "groom", "play", "tap"] as const;
  let best: (typeof kinds)[number] | null = null;
  let bestN = 2;
  for (const k of kinds) {
    const n = brain.counts[k] ?? 0;
    if (n > bestN) { bestN = n; best = k; }
  }
  return best;
}

export function usualHourOf(brain: Brain, kind: string): number | null {
  const buckets = brain.hourCounts[kind];
  if (!buckets || !Array.isArray(buckets)) return null;
  const total = buckets.reduce((a, b) => a + numOr(b, 0), 0);
  if (total < 3) return null;
  let best = 0;
  for (let h = 1; h < 24; h++) if ((buckets[h] ?? 0) > (buckets[best] ?? 0)) best = h;
  return best;
}

export function recordInteractionOnBrain(brain: Brain, kind: string, now: Date, detail = ""): Brain {
  const next: Brain = {
    ...brain,
    counts: { ...brain.counts, [kind]: (brain.counts[kind] ?? 0) + 1 },
    hourCounts: { ...brain.hourCounts },
    facts: [...brain.facts],
    topics: [...brain.topics],
    events: [...brain.events],
  };
  const buckets = next.hourCounts[kind] ? [...next.hourCounts[kind]!] : Array.from({ length: 24 }, () => 0);
  buckets[romeHour(now)] = (buckets[romeHour(now)] ?? 0) + 1;
  next.hourCounts[kind] = buckets;
  next.lastSeenAt = now.getTime();
  next.events = [...next.events.slice(-39), { t: now.getTime(), kind, detail }];
  return next;
}

export function recordInteractionJson(brainJson: string | null | undefined, kind: string, now: Date, detail = ""): string {
  return JSON.stringify(recordInteractionOnBrain(parseBrain(brainJson), kind, now, detail));
}
