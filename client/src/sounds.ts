// Motore audio v20: SOLO registrazioni vere (WAV in ./assets/sounds, crediti in CREDITS.md).
// Zero OscillatorNode / suoni sintetici: ogni effetto passa da AudioBufferSourceNode + GainNode.
// - Pool di varianti per specie senza ripetere mai l'ultimo campione scelto.
// - Leggera variazione di velocita' (+-3.5%) per evitare effetto "ripetitivo".
// - Fusa vere di Nina in loop continuo durante la modalita' "purr" (Coccole) e i grattini sulla pancia, con fade dolci.
// - Rispetta soundOn (interruttore suoni) e sblocco AudioContext al primo gesto dell'utente.

import meowNina1 from "./assets/sounds/meow_nina_1.wav";
import meowNina2 from "./assets/sounds/meow_nina_2.wav";
import meowNina3 from "./assets/sounds/meow_nina_3.wav";
import meowNina4 from "./assets/sounds/meow_nina_4.wav";
import meowNina5 from "./assets/sounds/meow_nina_5.wav";
import meowNina6 from "./assets/sounds/meow_nina_6.wav";
import meowNina7 from "./assets/sounds/meow_nina_7.wav";
import meowNina8 from "./assets/sounds/meow_nina_8.wav";
import meowFame1 from "./assets/sounds/meow_fame_1.wav";
import meowFame2 from "./assets/sounds/meow_fame_2.wav";
import meowFame3 from "./assets/sounds/meow_fame_3.wav";
import fusaLoop1 from "./assets/sounds/fusa_loop_1.wav";
import fusaLoop2 from "./assets/sounds/fusa_loop_2.wav";
import fusaBreve1 from "./assets/sounds/fusa_breve_1.wav";
import fusaBreve2 from "./assets/sounds/fusa_breve_2.wav";
import mangiaNina1 from "./assets/sounds/mangia_nina_1.wav";
import mangiaNina2 from "./assets/sounds/mangia_nina_2.wav";
import mangiaNina3 from "./assets/sounds/mangia_nina_3.wav";
import bauBuddy1 from "./assets/sounds/bau_buddy_1.wav";
import bauBuddy2 from "./assets/sounds/bau_buddy_2.wav";
import bauBuddy3 from "./assets/sounds/bau_buddy_3.wav";
import bauBuddy4 from "./assets/sounds/bau_buddy_4.wav";
import bauBuddy5 from "./assets/sounds/bau_buddy_5.wav";
import bauBuddy6 from "./assets/sounds/bau_buddy_6.wav";
import bauBuddy7 from "./assets/sounds/bau_buddy_7.wav";
import bauBuddy8 from "./assets/sounds/bau_buddy_8.wav";
import bauBuddy9 from "./assets/sounds/bau_buddy_9.wav";
import bauBuddy10 from "./assets/sounds/bau_buddy_10.wav";
import coccoleBuddy1 from "./assets/sounds/coccole_buddy_1.wav";
import coccoleBuddy2 from "./assets/sounds/coccole_buddy_2.wav";
import dormiBuddy1 from "./assets/sounds/dormi_buddy_1.wav";
import dormiBuddy2 from "./assets/sounds/dormi_buddy_2.wav";
import mangiaBuddy1 from "./assets/sounds/mangia_buddy_1.wav";
import mangiaBuddy2 from "./assets/sounds/mangia_buddy_2.wav";
import mangiaBuddy3 from "./assets/sounds/mangia_buddy_3.wav";
import mangiaBuddy4 from "./assets/sounds/mangia_buddy_4.wav";
import squittioCookie1 from "./assets/sounds/squittio_cookie_1.wav";
import squittioCookie2 from "./assets/sounds/squittio_cookie_2.wav";
import squittioCookie3 from "./assets/sounds/squittio_cookie_3.wav";
import squittioCookie4 from "./assets/sounds/squittio_cookie_4.wav";
import squittioCookie5 from "./assets/sounds/squittio_cookie_5.wav";
import squittioCookie6 from "./assets/sounds/squittio_cookie_6.wav";
import squittioCookie7 from "./assets/sounds/squittio_cookie_7.wav";
import squittioCookie8 from "./assets/sounds/squittio_cookie_8.wav";
import contentoCookie1 from "./assets/sounds/contento_cookie_1.wav";
import contentoCookie2 from "./assets/sounds/contento_cookie_2.wav";
import mangiaCookie1 from "./assets/sounds/mangia_cookie_1.wav";
import mangiaCookie2 from "./assets/sounds/mangia_cookie_2.wav";
import mangiaCookie3 from "./assets/sounds/mangia_cookie_3.wav";
import mangiaCookie4 from "./assets/sounds/mangia_cookie_4.wav";

export type PetCharacter = "nina" | "buddy" | "cookie";

const SOUND_POOLS: Record<string, string[]> = {
  meow: [meowNina1, meowNina2, meowNina3, meowNina4, meowNina5, meowNina6, meowNina7, meowNina8],
  hungry: [meowFame1, meowFame2, meowFame3],
  purrLoop_nina: [fusaLoop1, fusaLoop2],
  cuddle_nina: [fusaBreve1, fusaBreve2],
  cuddle_buddy: [coccoleBuddy1, coccoleBuddy2],
  cuddle_cookie: [contentoCookie1, contentoCookie2],
  eat_nina: [mangiaNina1, mangiaNina2, mangiaNina3],
  eat_buddy: [mangiaBuddy1, mangiaBuddy2, mangiaBuddy3, mangiaBuddy4],
  eat_cookie: [mangiaCookie1, mangiaCookie2, mangiaCookie3, mangiaCookie4],
  bark: [bauBuddy1, bauBuddy2, bauBuddy3, bauBuddy4, bauBuddy5, bauBuddy6, bauBuddy7, bauBuddy8, bauBuddy9, bauBuddy10],
  cuddle_buddy_extra: [coccoleBuddy1, bauBuddy1],
  sleep_buddy: [dormiBuddy1, dormiBuddy2],
  squeak: [squittioCookie1, squittioCookie2, squittioCookie3, squittioCookie4, squittioCookie5, squittioCookie6, squittioCookie7, squittioCookie8],
};

const ALL_SOUND_URLS = Array.from(new Set(Object.values(SOUND_POOLS).flat()));

interface PurrLoopHandle {
  source: AudioBufferSourceNode;
  gain: GainNode;
  buf: string;
}

interface LiveVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

class PetSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = true;
  private character: PetCharacter = "nina";
  private inited = false;
  private prefetchStarted = false;
  private decodedStarted = false;
  private rawData = new Map<string, ArrayBuffer>();
  private buffers = new Map<string, AudioBuffer>();
  private decodingSet = new Set<string>();
  private lastIndex = new Map<string, number>();
  private lastPlayMs = new Map<string, number>();
  private purrHandle: PurrLoopHandle | null = null;
  private wantPurrLoop = false;
  private wantPurrKind = "purrLoop_nina";
  private liveVoices = new Set<LiveVoice>();
  private stats = {
    oscillatorsCreated: 0,
    loadedCount: 0,
    totalFiles: ALL_SOUND_URLS.length,
    enabled: true,
    ctxState: "none" as string,
    purrActive: false,
    purrStarts: 0,
    purrStops: 0,
    currentPurrFile: "",
    playCounts: {} as Record<string, number>,
    variantsByPool: {} as Record<string, string[]>,
    poolSizes: {} as Record<string, number>,
    lastPlayedFile: "",
    lastPlayedKind: "",
    lastPlayedAt: 0,
    voicesActive: 0,
    unlockCount: 0,
  };

  constructor() {
    for (const [k, list] of Object.entries(SOUND_POOLS)) {
      this.stats.poolSizes[k] = list.length;
    }
  }

  init(initialEnabled: boolean, initialChar: PetCharacter): void {
    this.enabled = initialEnabled;
    this.character = initialChar;
    this.stats.enabled = initialEnabled;
    if (typeof window === "undefined") return;
    if (!this.inited) {
      this.inited = true;
      (window as unknown as Record<string, unknown>).__ninaSounds = this.stats;
      const onGesture = () => { this.unlock(); };
      window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
      window.addEventListener("mousedown", onGesture, { capture: true, passive: true });
      window.addEventListener("touchstart", onGesture, { capture: true, passive: true });
      window.addEventListener("keydown", onGesture, { capture: true, passive: true });
      window.addEventListener("click", onGesture, { capture: true, passive: true });
      this.prefetch();
    }
    if (this.enabled) {
      this.applyMasterGain();
    }
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.stats.enabled = on;
    if (on) this.unlock();
    else this.stopPurrLoop(0.12);
    this.applyMasterGain();
  }

  setCharacter(c: PetCharacter): void {
    if (this.character !== c) {
      this.character = c;
      if (this.purrHandle) this.stopPurrLoop(0.15);
    }
  }

  private applyMasterGain(): void {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.enabled ? 1 : 0, t, 0.03);
    } catch { /* ok */ }
  }

  prefetch(): void {
    if (this.prefetchStarted || typeof fetch !== "function") return;
    this.prefetchStarted = true;
    const queue = [...ALL_SOUND_URLS];
    const worker = async () => {
      while (queue.length > 0) {
        const url = queue.shift();
        if (!url || this.rawData.has(url)) continue;
        try {
          const res = await fetch(url, { credentials: "same-origin" });
          if (res.ok) {
            const ab = await res.arrayBuffer();
            this.rawData.set(url, ab);
            if (this.ctx) this.decodeOne(url, ab);
          }
        } catch { /* asset non disponibile: ignora senza bloccare */ }
      }
      this.decodedStarted = true;
      this.flushDecodes();
    };
    const nWorkers = 6;
    const jobs: Promise<void>[] = [];
    for (let i = 0; i < nWorkers; i++) jobs.push(worker());
    void Promise.all(jobs).then(() => {
      this.flushDecodes();
    });
  }

  private flushDecodes(): void {
    if (!this.ctx) return;
    for (const [url, ab] of this.rawData.entries()) {
      this.decodeOne(url, ab);
    }
  }

  private decodeOne(url: string, ab: ArrayBuffer): void {
    const ctx = this.ctx;
    if (!ctx || this.buffers.has(url) || this.decodingSet.has(url)) return;
    this.decodingSet.add(url);
    // decodeAudioData distacca l'ArrayBuffer: passiamo sempre una copia!
    const copy = ab.slice(0);
    ctx.decodeAudioData(
      copy,
      (buf) => {
        this.buffers.set(url, buf);
        this.decodingSet.delete(url);
        this.stats.loadedCount = this.buffers.size;
        if (this.wantPurrLoop && !this.purrHandle) {
          const pool = SOUND_POOLS[this.wantPurrKind] || [];
          const ready = pool.some((u) => this.buffers.has(u));
          if (ready) this.startPurrLoop();
        }
      },
      () => {
        this.decodingSet.delete(url);
      },
    );
  }

  unlock(): void {
    if (typeof window === "undefined") return;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 1 : 0;
        this.master.connect(this.ctx.destination);
        this.stats.ctxState = this.ctx.state;
        this.stats.unlockCount += 1;
        this.flushDecodes();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().then(() => {
          if (this.ctx) this.stats.ctxState = this.ctx.state;
        }).catch(() => { /* ignora */ });
      } else {
        this.stats.ctxState = this.ctx.state;
      }
    } catch { /* audio non disponibile */ }
  }

  private pickUrl(poolName: string): string | null {
    const pool = SOUND_POOLS[poolName] || [];
    if (pool.length === 0) return null;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1) {
      const prev = this.lastIndex.get(poolName);
      if (idx === prev) idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
    }
    this.lastIndex.set(poolName, idx);
    // Preferiamo campioni gia' decodificati, ma rispettando la non-ripetizione dell'ultimo.
    const preferred = pool[idx] as string;
    return preferred;
  }

  private recordPlay(kindKey: string, poolName: string, url: string): void {
    this.stats.playCounts[kindKey] = (this.stats.playCounts[kindKey] || 0) + 1;
    const short = url.split("/").pop() || url;
    this.stats.lastPlayedFile = short;
    this.stats.lastPlayedKind = kindKey;
    this.stats.lastPlayedAt = Date.now();
    const arr = this.stats.variantsByPool[poolName] || [];
    if (!arr.includes(short)) {
      arr.push(short);
      this.stats.variantsByPool[poolName] = arr;
    }
  }

  private playOneShot(poolName: string, kindKey: string, gainVal: number, cooldownMs: number, allowLoopModeSkip = false): boolean {
    if (!this.enabled) return false;
    this.unlock();
    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const last = this.lastPlayMs.get(kindKey) ?? -1e9;
    if (!allowLoopModeSkip && nowMs - last < cooldownMs) return false;

    const ctx = this.ctx;
    if (!ctx || !this.master) return false;
    // Scegli un campione GIA' decodificato se ce n'e' uno disponibile senza ripetere l'ultimo del pool!
    const pool = SOUND_POOLS[poolName] || [];
    if (pool.length === 0) return false;
    const ready = pool.filter((u) => this.buffers.has(u));
    if (ready.length === 0) {
      if (!this.ctx) this.unlock();
      else this.flushDecodes();
      this.prefetch();
      return false;
    }
    const prevUrl = this.lastPoolFile.get(poolName);
    const candidates = ready.length > 1 && prevUrl ? ready.filter((u) => u !== prevUrl) : ready;
    const list = candidates.length > 0 ? candidates : ready;
    const chosen = list[Math.floor(Math.random() * list.length)] as string;

    const buf = this.buffers.get(chosen);
    if (!buf) return false;
    try {
      if (ctx.state === "suspended") void ctx.resume();
      const t = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buf;
      source.playbackRate.value = 1 + (Math.random() * 2 - 1) * 0.035;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.012);
      source.connect(g).connect(this.master);
      const handle: LiveVoice = { source, gain: g };
      this.liveVoices.add(handle);
      this.stats.voicesActive = this.liveVoices.size;
      source.onended = () => {
        this.liveVoices.delete(handle);
        this.stats.voicesActive = this.liveVoices.size;
        try { source.disconnect(); g.disconnect(); } catch { /* ok */ }
      };
      source.start(t);
      this.lastPlayMs.set(kindKey, nowMs);
      this.lastPoolFile.set(poolName, chosen);
      this.recordPlay(kindKey, poolName, chosen);
      return true;
    } catch {
      return false;
    }
  }

  private lastPoolFile = new Map<string, string>();

  private voicePoolFor(char: PetCharacter): string {
    return char === "nina" ? "meow" : char === "buddy" ? "bark" : "squeak";
  }

  play(kind: string, char?: PetCharacter): void {
    const ch: PetCharacter = char ?? this.character;
    if (!this.enabled) return;
    switch (kind) {
      case "meow":
        this.playOneShot("meow", "meow", 0.62, 1250);
        break;
      case "bark":
        this.playOneShot("bark", "bark", 0.58, 1350);
        break;
      case "squeak":
        this.playOneShot("squeak", "squeak", 0.54, 1200);
        break;
      case "hungry":
        if (ch === "nina") this.playOneShot("hungry", "hungry", 0.58, 3000);
        else this.playOneShot(this.voicePoolFor(ch), `voice_${ch}`, 0.5, 2200);
        break;
      case "cuddle":
      case "love":
        if (ch === "nina" && this.purrHandle) return; // il loop di fusa vera sta gia' suonando: niente doppioni
        this.playOneShot(`cuddle_${ch}`, `cuddle_${ch}`, ch === "nina" ? 0.48 : 0.45, 1600);
        break;
      case "tap":
        if (ch === "cookie") this.playOneShot("squeak", "squeak", 0.45, 1600);
        else this.playOneShot(`cuddle_${ch}`, `cuddle_${ch}`, 0.42, 1800);
        break;
      case "play":
      case "wake":
        this.playOneShot(this.voicePoolFor(ch), `voice_${ch}`, ch === "buddy" ? 0.52 : 0.56, 1400);
        break;
      case "feed":
        // Il crunch di Pappa viene suonato da syncEat() mentre mode === "eat" (nessun doppione dalla risposta server).
        break;
      case "eat":
        this.playOneShot(`eat_${ch}`, `eat_${ch}`, 0.5, 800);
        break;
      case "sleep":
        if (ch === "nina") this.playOneShot("cuddle_nina", `sleep_nina`, 0.38, 3500);
        else if (ch === "buddy") this.playOneShot("sleep_buddy", "sleep_buddy", 0.46, 3500);
        else this.playOneShot("cuddle_cookie", "sleep_cookie", 0.34, 3500);
        break;
      case "bored":
        // Annoiato: un lamento piano (Buddy sbuffa col suo respiro da sdraiato), e poi basta per un bel po'.
        this.playOneShot(ch === "nina" ? "hungry" : ch === "buddy" ? "sleep_buddy" : "squeak", `bored_${ch}`, 0.3, 25000);
        break;
      case "jump":
        this.playOneShot(this.voicePoolFor(ch), `jump_${ch}`, 0.36, 3200);
        break;
      case "catch":
        this.playOneShot(this.voicePoolFor(ch), `catch_${ch}`, 0.38, 3400);
        break;
      case "land":
      case "blocked":
      default:
        // Silenzioso: niente colpi sintetici ne' squilli casuali.
        break;
    }
  }

  // Chiamato dal loop rAF: sincronizza fusa in loop di Nina e nient'altro (leggero, nessuna allocazione se non cambia stato).
  syncLoop(character: PetCharacter, mode: string, sleeping: boolean, enabled: boolean): void {
    this.setCharacter(character);
    const should = enabled && this.enabled && character === "nina" && (mode === "purr" || mode === "belly") && !sleeping;
    this.wantPurrLoop = should;
    this.wantPurrKind = "purrLoop_nina";
    if (should && !this.purrHandle) {
      if (this.ctx && this.buffers.size > 0) this.startPurrLoop();
      else if (this.ctx) this.flushDecodes();
    } else if (!should && this.purrHandle) {
      this.stopPurrLoop(0.3);
    }
  }

  private startPurrLoop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.purrHandle || !this.wantPurrLoop || !this.enabled) return;
    const pool = SOUND_POOLS.purrLoop_nina || [];
    const avail = pool.filter((u) => this.buffers.has(u));
    if (avail.length === 0) return;
    let chosen = this.pickUrl("purrLoop_nina") || avail[0]!;
    if (avail.length === 1) chosen = avail[0]!;
    const buf = this.buffers.get(chosen);
    if (!buf) return;
    try {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * 0.025;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.62, t + 0.5);
      src.connect(g).connect(this.master);
      src.start(t);
      this.purrHandle = { source: src, gain: g, buf: chosen };
      this.stats.purrActive = true;
      this.stats.purrStarts += 1;
      this.stats.currentPurrFile = chosen.split("/").pop() || chosen;
      this.recordPlay("purr_loop", "purrLoop_nina", chosen);
    } catch { /* ok */ }
  }

  private stopPurrLoop(fadeSec = 0.3): void {
    const h = this.purrHandle;
    this.purrHandle = null;
    this.stats.purrActive = false;
    if (h) {
      this.stats.purrStops += 1;
      if (this.ctx) {
        try {
          const t = this.ctx.currentTime;
          h.gain.gain.cancelScheduledValues(t);
          h.gain.gain.setValueAtTime(Math.max(0.0001, h.gain.gain.value), t);
          h.gain.gain.linearRampToValueAtTime(0.0001, t + fadeSec);
          h.source.onended = () => {
            try { h.source.disconnect(); h.gain.disconnect(); } catch { /* ok */ }
          };
          h.source.stop(t + fadeSec + 0.03);
        } catch { /* ok */ }
      }
    }
  }
}

export const petSounds = new PetSoundEngine();
