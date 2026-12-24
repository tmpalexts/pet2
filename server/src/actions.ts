// Tamagotchi di Nina — stato persistente del peluche PER PROFILO (`pet_profile_state` per `profileId`).
// Le statistiche avanzano con la stessa formula pura (`advanceNeedsPure`/`applyCareEffectPure`) del client:
// dolce e visibile quando si gioca insieme, protetta dai pavimenti di conforto quando si è via. Nessuna colpa.
// Il Legame vive nella colonna dedicata `bondJson` (non in `brainJson`: `clearMemory` non lo cancella mai!).

import { defineAction, z, type ActionsModule, type Ctx } from "./domain/actionKit";
import { applyActionPure } from "./domain/applyActionPure";
import { careProfileOf, freshPetProfileFields, petNameOf, DEFAULT_PET_NAMES, type CharacterKind, type PetRow } from "./domain/petDefaults";
import { parseBrain } from "./domain/brain";
import { createPetRepository } from "../pet-repository";
import { stateSchema, animalMindSchema, type PetState } from "./domain/stateSchema";
import { advanceMind, parseMind, resetDayMind, serializeMind } from "../../shared/animalMind";
import { BORED_AT } from "../../shared/animalMind";
import { advanceNeedsPure, decayModeForRead } from "./domain/needs";
import { REWARD_BOND_POINTS, REWARD_COOLDOWN_MS, applyBondGainPure, missDeadline, owedOf, parseStoredBond, prizeScore, serializeStoredBond, spendForPill, toggleAllPrizes, unlockedGifts, type BondRewardReason } from "./domain/bond";
import { GAME_HEART, GAME_REWARDS, sfidaBond } from "../../shared/gameRewards";
import { applyGiftUse } from "../../shared/roomGifts";
import { applyRoomObject, ROOM_OBJECT_IDS } from "../../shared/roomObjects";
import { changeText, raiseHeart } from "../../shared/petStats";
import { openGames } from "../../shared/gameUnlocks";
import { CARE_PRIZE, healthOf } from "../../shared/homeWorld";
import { isTestCode } from "../../shared/testCode";

import { toStatePure } from "./domain/petStateView";

import { buildChatSystemPrompt } from "./prompts/buildChatSystemPrompt";
import { PET_PERSONA_BIOS } from "./personas/petMessages";
import type { ChatRequestDto, ChatReplyDto } from "./domain/chatTypes";
import { chatOffers, lockedGameAsked, offersHint } from "../chat-offers";
import { CHAT_MAX_CHARS, CHAT_OFFERS, GAME_IDS } from "../../shared/gameCatalog";
import type { PetRepository } from "./domain/petRepositoryPort";

export { stateSchema, DEFAULT_PET_NAMES };
export type { PetState };
export type CharacterId = CharacterKind;

const clamp = (v: number) => Math.max(0, Math.min(100, v));

function profileIdOf(ctx: Ctx): string {
  const pid = (ctx as unknown as { profileId?: unknown }).profileId;
  return typeof pid === "string" && pid.trim() ? pid : "default";
}

function petRepo(ctx: Ctx): PetRepository {
  const r = (ctx as unknown as { petRepository?: PetRepository }).petRepository;
  if (r) return r;
  if (typeof ctx.db === "function") return createPetRepository(ctx.db());
  throw new Error("PetRepository non disponibile nel contesto.");
}

export function toState(row: PetRow, now: Date, hoursAway = 0): PetState {
  return toStatePure(row, now, hoursAway);
}

async function loadPet(ctx: Ctx): Promise<{ row: PetRow; now: Date; hoursAway: number }> {
  const repo = petRepo(ctx);
  const pid = profileIdOf(ctx);
  const now = new Date();
  const existing = await repo.load(pid);

  const elapsedMin = Math.max(0, (now.getTime() - existing.updatedAt.getTime()) / 60_000);
  const hours = elapsedMin / 60;
  // Sotto 3 secondi non riscrive nulla e non sposta `updatedAt`: non si perde e non si conta due volte il tempo.
  if (elapsedMin < 0.05) return { row: existing, now, hoursAway: hours };

  const activeNow = (ctx as unknown as { userActiveNow?: boolean }).userActiveNow !== false;
  const mode = decayModeForRead(elapsedMin, activeNow);
  const mindNow = parseMind(existing.mindJson, now.getTime());
  const nextStats = advanceNeedsPure(
    { satiety: existing.satiety, happiness: existing.happiness, energy: existing.energy },
    elapsedMin,
    { sleeping: existing.sleeping, mode, bored: mindNow.noia >= BORED_AT, profile: careProfileOf(existing) },
  );
  // v22: la mente animale evolve anche a pagina chiusa, con le stesse regole di presenza/assenza dei bisogni.
  const mindNext = advanceMind(mindNow, elapsedMin, {
    sleeping: existing.sleeping,
    present: mode === "together",
    hour: now.getHours(),
  });
  const decayed: PetRow = {
    ...existing,
    satiety: nextStats.satiety,
    happiness: nextStats.happiness,
    energy: nextStats.energy,
    mindJson: serializeMind(mindNext),
    updatedAt: now,
  };
  await repo.save(pid, decayed);
  return { row: decayed, now, hoursAway: hours };
}

async function savePet(ctx: Ctx, row: PetRow): Promise<void> {
  const pid = profileIdOf(ctx);
  const clean: PetRow = {
    ...row,
    profileId: pid,
    satiety: clamp(row.satiety),
    happiness: clamp(row.happiness),
    energy: clamp(row.energy),
    traitGiocosa: clamp(row.traitGiocosa),
    traitCoccolona: clamp(row.traitCoccolona),
    traitCuriosa: clamp(row.traitCuriosa),
    traitPigra: clamp(row.traitPigra),
    traitDispettosa: clamp(row.traitDispettosa),
    traitArrabbiata: clamp(row.traitArrabbiata),
    sizeScale: Math.max(0.7, Math.min(1.35, row.sizeScale)),
  };
  await petRepo(ctx).save(pid, clean);
  ctx.invalidateQueries?.();
}

/** Stato aggiornato per un profilo specifico senza far salire il contatore delle visite (per i pannelli profilo). */
export async function getPetStateSnapshot(ctx: Ctx): Promise<PetState> {
  const { row, now, hoursAway } = await loadPet(ctx);
  return toState(row, now, hoursAway);
}

function withBondGain(row: PetRow, character: CharacterKind, amount: number, opts: Parameters<typeof applyBondGainPure>[3]) {
  const prev = parseStoredBond(row.bondJson);
  const res = applyBondGainPure(prev, character, amount, opts);
  row.bondJson = serializeStoredBond(res.stored);
  return res;
}

type PetChatAction = "testatina" | "fusa" | "impastamento" | "miagolio" | "stiracchiamento" | "salto" | "nessuna";

const actionKind = z.enum(["feed", "cuddle", "play", "sleep", "wake", "tap"]);

export const Actions = {
  getState: defineAction({
    description:
      "Restituisce lo stato attuale del peluche per questo profilo (sazietà, felicità, energia, sonno, contatori e Legame), applicando il passaggio di tempo gentile e non punitivo.",
    request: z.object({}),
    response: z.object({ state: stateSchema }),
    async handler(ctx) {
      const { row, now, hoursAway } = await loadPet(ctx);
      const brain = parseBrain(row.brainJson);
      const gapH = brain.lastSeenAt ? (now.getTime() - brain.lastSeenAt) / 3_600_000 : 0;
      if (!brain.lastSeenAt || gapH > 1 / 3) {
        brain.visits += 1;
        if (gapH > 2) {
          brain.returns += 1;
          brain.lastAwayHours = Math.round(gapH * 10) / 10;
          brain.events = [...brain.events.slice(-39),
            { t: now.getTime(), kind: "return", detail: `ritorno dopo ${Math.round(gapH)} ore` }];
        }
      }
      brain.lastSeenAt = now.getTime();
      const next: PetRow = { ...row, brainJson: JSON.stringify(brain), updatedAt: now };
      await savePet(ctx, next);
      return { state: toState(next, now, hoursAway) };
    },
  }),


  doAction: defineAction({
    description:
      "Fa compiere un'azione di cura al peluche: feed (pappa), cuddle (coccole), play (gioca), sleep (nanna), wake (sveglia) o tap (toccala). Usa la logica pura `applyActionPure` in `domain/applyActionPure.ts` (che usa `applyCareEffectPure` condiviso col client).",
    request: z.object({ action: actionKind }),
    response: z.object({
      state: stateSchema,
      reaction: z.object({
        kind: z.enum(["feed", "cuddle", "play", "sleep", "wake", "tap", "blocked"]),
        message: z.string(),
      }),
    }),
    async handler(ctx, args) {
      const { row, now } = await loadPet(ctx);
      const res = applyActionPure(row, args.action, now);
      await savePet(ctx, res.next);
      return { state: toState(res.next, now), reaction: { kind: res.kind, message: res.message } };
    },
  }),


  setName: defineAction({
    description:
      "Salva il nome con cui Nina deve chiamare il suo umano; Nina lo userà nei saluti e nelle richieste.",
    request: z.object({ name: z.string().trim().min(1).max(30) }),
    response: z.object({
      state: stateSchema,
      reaction: z.object({ kind: z.literal("tap"), message: z.string() }),
    }),
    async handler(ctx, args): Promise<{ state: PetState; reaction: { kind: "tap"; message: string } }> {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, ownerName: args.name, updatedAt: now };
      await savePet(ctx, next);
      return {
        state: toState(next, now),
        reaction: { kind: "tap", message: `Piacere, ${args.name}! Da ora ti chiamo così.` },
      };
    },
  }),

  chatNina: defineAction({
    description:
      "Chat affettuosa con il personaggio attivo del profilo: usa il ChatProvider con ChatRequestDto tipizzato (specie, nome, genere e ricordi dal DTO, non da regex sul prompt) e salva solo i ricordi nuovi sulla riga fresca riletta dopo la risposta, senza bloccare le cure.",
    request: z.object({
      message: z.string().trim().min(1).max(CHAT_MAX_CHARS),
      history: z.array(z.object({
        role: z.enum(["user", "nina"]),
        text: z.string().max(2000),
      })).max(20).default([]),
      localHour: z.number().min(0).max(23).optional(),
      weekday: z.string().max(20).optional(),
      /** giochi già aperti in questo browser perché vinti prima dei premi: si aggiungono a quelli dei punti */
      wonGames: z.array(z.enum(GAME_IDS)).max(GAME_IDS.length).default([]),
    }),
    response: z.object({
      reply: z.string(),
      action: z.enum(["testatina", "fusa", "impastamento", "miagolio", "stiracchiamento", "salto", "nessuna"]),
      /** pulsanti da mostrare sotto la risposta: solo voci dell'elenco chiuso, scelte dal messaggio e mai dal testo dell'AI */
      offers: z.array(z.enum(CHAT_OFFERS)).max(2),
    }),
    async handler(ctx, args) {
      // 1) Lettura breve del contesto sotto lock del solo profilo (poi NESSUN lock per il tempo di attesa della rete LLM!)
      const pid = profileIdOf(ctx);
      const withLockEarly = (ctx as unknown as { withProfileLock?: (pid: string, fn: () => Promise<unknown>) => Promise<unknown> }).withProfileLock;
      const loaded = withLockEarly
        ? (await withLockEarly(pid, () => loadPet(ctx)) as Awaited<ReturnType<typeof loadPet>>)
        : await loadPet(ctx);
      const { row, now } = loaded;
      const state = toState(row, now);
      const brain = parseBrain(row.brainJson);
      const petName = petNameOf(row, row.character);
      const character = row.character;
      const persona = PET_PERSONA_BIOS[character];
      const bond = parseStoredBond(row.bondJson);
      const mind = parseMind(row.mindJson, now.getTime()), bored = mind.noia >= BORED_AT;
      const ill = Boolean(healthOf(mind.mondo, character).malato);
      const health = ill ? "ill" as const : owedOf(bond, character)?.late ? "punished" as const : undefined;
      const open = health ? [] : openGames(character, prizeScore(bond, character), args.wonGames);
      const offers = chatOffers(args.message, character, { energy: state.energy, sleeping: state.sleeping, open });
      const locked = health ? null : lockedGameAsked(args.message, character, open);
      const system = buildChatSystemPrompt({
        character,
        fields: row,
        brain,
        localHour: args.localHour,
        weekday: args.weekday,
        health,
        bored,
      }) + offersHint(offers, locked);
      const prevTurns = args.history.slice(-12).map((m) => ({
        role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
        text: m.text.slice(0, 1400),
      }));

      const dto: ChatRequestDto = {
        profileId: pid,
        kind: character,
        petName,
        masc: character !== "nina",
        species: persona.speciesNoun,
        speciesNoun: persona.speciesNoun,
        carattere: state.carattere,
        openGames: open,
        health,
        bored,
        ownerName: row.ownerName?.trim() || null,
        facts: brain.facts,
        topics: brain.topics,
        mood: state.mood,
        satiety: row.satiety,
        happiness: row.happiness,
        energy: row.energy,
        message: args.message,
        turns: prevTurns,
        system,
        localHour: args.localHour,
        weekday: args.weekday,
        timeoutSecs: 60,
      };

      // 2) Inferenza FUORI da qualsiasi lock globale o per profilo (Pappa e altri profili non aspettano!)
      let out: { reply: string; action: PetChatAction; memoryNotes: string[]; topic: string; learnedOwnerName?: string | null };
      const provider = (ctx as unknown as { chatProvider?: { complete(input: ChatRequestDto): Promise<ChatReplyDto> } }).chatProvider;
      if (provider && typeof provider.complete === "function") {
        out = await provider.complete(dto);
      } else {
        const legacyOut = await ctx.inference!.complete(
          args.history.length ? [...prevTurns.map((t) => `${t.role === "user" ? (row.ownerName ?? "Umano") : petName}: ${t.text}`), `${row.ownerName ?? "Umano"}: ${args.message}`].join("\n") : `${row.ownerName ?? "Umano"}: ${args.message}`,
          {
            schema: z.object({
              reply: z.string(),
              action: z.enum(["testatina", "fusa", "impastamento", "miagolio", "stiracchiamento", "salto", "nessuna"]),
              memoryNotes: z.array(z.string().max(160)).max(3),
              topic: z.string().max(60),
            }),
            system,
            timeout_secs: 60,
          },
        ) as { reply: string; action: PetChatAction; memoryNotes: string[]; topic: string };
        out = { ...legacyOut, learnedOwnerName: null };
      }

      // Rete di sicurezza: toglie *didascalie* dal testo e le converte nell'azione vera se necessario.
      let action: PetChatAction = out.action;
      const staged = out.reply.match(/\*\s*(testatina|fusa|impastamento|impasta|miagolio|miao|stiracchiamento|stirata|salto|salta)[^*]*\*/i);
      if (action === "nessuna" && staged?.[1]) {
        const w = staged[1].toLowerCase();
        action = w.startsWith("testa") ? "testatina"
          : w.startsWith("fusa") ? "fusa"
          : w.startsWith("impasta") ? "impastamento"
          : w.startsWith("stir") ? "stiracchiamento"
          : w.startsWith("salt") ? "salto" : "miagolio";
      }
      const reply = out.reply
        .replace(/\*[^*\n]{1,40}\*/g, "")
        .replace(/\*\*/g, "")
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      const memoryNotes = Array.isArray(out.memoryNotes) ? out.memoryNotes : [];
      const topicText = typeof out.topic === "string" ? out.topic.trim() : "";
      const learnedOwner = typeof out.learnedOwnerName === "string" && out.learnedOwnerName.trim()
        ? out.learnedOwnerName.trim().slice(0, 30)
        : null;

      // 3) Salvataggio sotto BREVE lock del SOLO profilo e su riga FRESCA riletta dal DB: niente lost-update!
      const saveMemories = async () => {
        const { row: fresh } = await loadPet(ctx);
        const b2 = parseBrain(fresh.brainJson);
        const known = new Set(b2.facts.map((f) => f.toLowerCase()));
        for (const note of memoryNotes) {
          if (typeof note !== "string") continue;
          const clean = note.trim().slice(0, 160);
          if (clean && !known.has(clean.toLowerCase())) { b2.facts.push(clean); known.add(clean.toLowerCase()); }
        }
        b2.facts = b2.facts.slice(-24);
        if (topicText) b2.topics = [...b2.topics.slice(-11), topicText.slice(0, 60)];
        b2.chatCount += 1;
        b2.lastChatAt = Date.now();
        b2.lastSeenAt = Date.now();
        b2.events = [...b2.events.slice(-39), { t: Date.now(), kind: "chat", detail: topicText }];
        const patch: PetRow = { ...fresh, brainJson: JSON.stringify(b2), updatedAt: new Date() };
        if (learnedOwner) patch.ownerName = learnedOwner;
        await savePet(ctx, patch);
      };

      const withLock = (ctx as unknown as { withProfileLock?: (pid: string, fn: () => Promise<unknown>) => Promise<unknown> }).withProfileLock;
      if (typeof withLock === "function") await withLock(pid, saveMemories);
      else await saveMemories();

      const isBuddy = character === "buddy";
      const isCookie = character === "cookie";
      return {
        reply: reply || (isBuddy ? "Bau… non ho trovato le parole. Riprova a chiedermelo, dai."
          : isCookie ? "Squittio… non ho trovato le parole. Riprova a chiedermelo, dai."
          : "Miao… non ho trovato le parole. Riprova a chiedermelo, dai."),
        action,
        offers,
      };
    },
  }),


  setCharacter: defineAction({
    description:
      "Salva le impostazioni di carattere di Nina dai cursori (affettuosa, curiosa, dispettosa, arrabbiata, giocosa, pigra, 0-100) e la sua dimensione; cambiano comportamento autonomo, emozioni e tono in chat.",
    request: z.object({
      giocosa: z.number().min(0).max(100),
      coccolona: z.number().min(0).max(100),
      curiosa: z.number().min(0).max(100),
      pigra: z.number().min(0).max(100),
      dispettosa: z.number().min(0).max(100),
      arrabbiata: z.number().min(0).max(100),
      sizeScale: z.number().min(0.7).max(1.35),
    }),
    response: z.object({ state: stateSchema }),
    async handler(ctx, args) {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = {
        ...row, updatedAt: now,
        traitGiocosa: args.giocosa, traitCoccolona: args.coccolona,
        traitCuriosa: args.curiosa, traitPigra: args.pigra,
        traitDispettosa: args.dispettosa, traitArrabbiata: args.arrabbiata,
        sizeScale: args.sizeScale,
      };
      await savePet(ctx, next);
      return { state: toState(next, now) };
    },
  }),

  chooseCharacter: defineAction({
    description:
      "Sceglie il personaggio attivo, Nina (gattina), Buddy (cagnolino) o Cookie (coniglietto): statistiche, carattere e nome restano condivisi, cambiano clip, voce, nuvolette e chat.",
    request: z.object({ character: z.enum(["nina", "buddy", "cookie"]) }),
    response: z.object({
      state: stateSchema,
      reaction: z.object({ kind: z.literal("tap"), message: z.string() }),
    }),
    async handler(ctx, args): Promise<{ state: PetState; reaction: { kind: "tap"; message: string } }> {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, character: args.character, updatedAt: now };
      await savePet(ctx, next);
      const nome = row.ownerName?.trim();
      const chosenName = petNameOf(next, args.character);
      const message = args.character === "buddy"
        ? (nome ? `Ciao ${nome}, sono ${chosenName}! Bau! Giochiamo?` : `Ciao, sono ${chosenName}! Bau! Come devo chiamarti?`)
        : args.character === "cookie"
          ? (nome ? `Ciao ${nome}, sono ${chosenName}! Naso che freme… saltelliamo?` : `Ciao, sono ${chosenName}! Come devo chiamarti?`)
          : (nome ? `Eccomi di nuovo, ${nome}! Sono ${chosenName}, miao!` : `Eccomi, sono ${chosenName}! Come devo chiamarti?`);
      return { state: toState(next, now), reaction: { kind: "tap", message } };
    },
  }),

  setBunnyName: defineAction({
    description:
      "Salva il nome del coniglietto (Cookie di default), modificabile dalle impostazioni; lo usa in selettore, saluti, nuvolette e chat.",
    request: z.object({ name: z.string().trim().min(1).max(30) }),
    response: z.object({
      state: stateSchema,
      reaction: z.object({ kind: z.literal("tap"), message: z.string() }),
    }),
    async handler(ctx, args): Promise<{ state: PetState; reaction: { kind: "tap"; message: string } }> {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, bunnyName: args.name, updatedAt: now };
      await savePet(ctx, next);
      const nome = row.ownerName?.trim();
      return {
        state: toState(next, now),
        reaction: { kind: "tap", message: nome ? `Ora mi chiamo ${args.name}, ${nome}! Naso che freme di gioia.` : `Ora mi chiamo ${args.name}! Naso che freme di gioia.` },
      };
    },
  }),

  setPetName: defineAction({
    description:
      "Cambia il nome di un personaggio (Nina, Buddy o Cookie) dalle impostazioni: il nuovo nome è persistente e usato in selettore, saluti, nuvolette, chip e chat.",
    request: z.object({
      character: z.enum(["nina", "buddy", "cookie"]),
      name: z.string().trim().min(1).max(30),
    }),
    response: z.object({
      state: stateSchema,
      reaction: z.object({ kind: z.literal("tap"), message: z.string() }),
    }),
    async handler(ctx, args): Promise<{ state: PetState; reaction: { kind: "tap"; message: string } }> {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, updatedAt: now };
      if (isTestCode(args.name)) {
        /* il nome resta quello di prima: così il codice non si vede in giro */
        const { stored, open } = toggleAllPrizes(parseStoredBond(row.bondJson));
        next.bondJson = serializeStoredBond(stored);
        await savePet(ctx, next);
        return { state: toState(next, now), reaction: { kind: "tap", message: open ? "Tutti i premi sono aperti, per provarli." : "Premi richiusi: siamo di nuovo ai punti di prima." } };
      }
      if (args.character === "nina") next.catName = args.name;
      else if (args.character === "buddy") next.dogName = args.name;
      else next.bunnyName = args.name;
      await savePet(ctx, next);
      const nome = row.ownerName?.trim();
      const voice = args.character === "buddy" ? "Bau!" : args.character === "cookie" ? "Naso che freme di gioia." : "Miao!";
      return {
        state: toState(next, now),
        reaction: { kind: "tap", message: nome ? `Ora mi chiamo ${args.name}, ${nome}! ${voice}` : `Ora mi chiamo ${args.name}! ${voice}` },
      };
    },
  }),

  resetPetNames: defineAction({
    description:
      "Ripristina i nomi originali dei tre personaggi: Nina, Buddy e Cookie.",
    request: z.object({}),
    response: z.object({ state: stateSchema }),
    async handler(ctx) {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, catName: "Nina", dogName: "Buddy", bunnyName: "Cookie", updatedAt: now };
      await savePet(ctx, next);
      return { state: toState(next, now) };
    },
  }),

  clearMemory: defineAction({
    description:
      "Cancella la memoria episodica dei pet: fatti detti in chat, abitudini, visite e preferenze apprese ripartono da zero (nomi e statistiche restano).",
    request: z.object({}),
    response: z.object({ state: stateSchema }),
    async handler(ctx) {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, brainJson: "{}", updatedAt: now };
      await savePet(ctx, next);
      return { state: toState(next, now) };
    },
  }),

  setEmotionRing: defineAction({
    description:
      "Accende o spegne il cerchio colorato dell'emozione e il suo distintivo attorno al personaggio (spento di default: nessun cerchietto sullo schermo quando e' spento).",
    request: z.object({ enabled: z.boolean() }),
    response: z.object({ state: stateSchema }),
    async handler(ctx, args) {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, emotionRing: args.enabled, updatedAt: now };
      await savePet(ctx, next);
      return { state: toState(next, now) };
    },
  }),

  resetPet: defineAction({
    description:
      "Ricomincia la giornata del peluche di questo profilo: azzera statistiche e contatori conservando specie, nomi, tratti, memoria dei ricordi e Legame (Amicizia) conquistato!",
    request: z.object({}),
    response: z.object({ state: stateSchema }),
    async handler(ctx) {
      const now = new Date();
      const { row: before } = await loadPet(ctx);
      const freshFields = freshPetProfileFields(now, {
        ownerName: before.ownerName,
        traitGiocosa: before.traitGiocosa, traitCoccolona: before.traitCoccolona,
        traitCuriosa: before.traitCuriosa, traitPigra: before.traitPigra,
        traitDispettosa: before.traitDispettosa, traitArrabbiata: before.traitArrabbiata,
        sizeScale: before.sizeScale,
        character: before.character,
        bunnyName: before.bunnyName,
        catName: before.catName,
        dogName: before.dogName,
        brainJson: before.brainJson,
        emotionRing: before.emotionRing,
        bondJson: before.bondJson,
        mindJson: serializeMind(resetDayMind(parseMind(before.mindJson, now.getTime()), now.getTime())),
        createdAt: now,
        updatedAt: now,
      });
      const fresh: PetRow = { profileId: profileIdOf(ctx), ...freshFields };
      await savePet(ctx, fresh);
      return { state: toState(fresh, now) };
    },
  }),

  animalSync: defineAction({
    description:
      "Salva la mente animale del peluche di questo profilo (bisogni interiori, irritazione, fiducia, abitudini). Aggiorna solo la colonna della mente: NON sposta il tempo dei bisogni.",
    request: z.object({ mind: animalMindSchema }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const pid = profileIdOf(ctx);
      const repo = petRepo(ctx);
      const row = await repo.load(pid);
      const mindJson = serializeMind(parseMind(args.mind, Date.now()));
      await repo.save(pid, { ...row, mindJson });
      return { ok: true as const };
    },
  }),

  completeGame: defineAction({
    description:
      "Registra il completamento di un round dei 5 punti col giocattolo (una sola volta per round): assegna il bonus principale di Legame al personaggio del profilo e restituisce lo stato con l'elenco dei regali appena sbloccati.",
    request: z.object({}).default({}),
    response: z.object({
      state: stateSchema,
      unlockedNow: z.array(z.enum(["cushion", "toy", "rest"])),
      change: z.string(),
    }),
    async handler(ctx) {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, updatedAt: now };
      const gain = withBondGain(next, next.character, REWARD_BOND_POINTS.round_complete, {
        nowMs: now.getTime(),
        reasonKey: "round_complete",
        cooldownMs: REWARD_COOLDOWN_MS.round_complete,
      });
      const b = parseBrain(next.brainJson);
      /* una risposta doppia non premia due volte: né il Legame né il Cuore */
      if (gain.counted) {
        next.happiness = raiseHeart(row, GAME_HEART.round);
        b.lastSeenAt = now.getTime();
        b.events = [...b.events.slice(-39), { t: now.getTime(), kind: "round", detail: "Cinque punti insieme" }];
        next.brainJson = JSON.stringify(b);
      }
      await savePet(ctx, next);
      return { state: toState(next, now), unlockedNow: gain.unlockedNow, change: changeText(row, next) };
    },
  }),

  gameReward: defineAction({
    description:
      "Premio di un gioco completato: Legame al personaggio del profilo, con cooldown anti-doppio-conteggio e tetto giornaliero per gioco. «sfida» vale in base alle stelle (1–3). Punti e tetto li decide il server.",
    request: z.object({ game: z.enum(["palla", "sfida"]), stars: z.number().int().min(1).max(3).optional() }),
    response: z.object({
      state: stateSchema,
      unlockedNow: z.array(z.enum(["cushion", "toy", "rest"])),
      gained: z.number().int().min(0),
      capReached: z.boolean(),
      change: z.string(),
    }),
    async handler(ctx, args) {
      const { row, now } = await loadPet(ctx);
      const b = parseBrain(row.brainJson);
      const today = now.toDateString();
      const doneToday = b.events.filter((e) => e.kind === "premio" && e.detail === args.game && new Date(e.t).toDateString() === today).length;
      if (doneToday >= GAME_REWARDS[args.game].dailyCap) {
        return { state: toState(row, now), unlockedNow: [], gained: 0, capReached: true, change: "" };
      }
      /* vincere fa bene al Cuore, ancora di più con tante stelle */
      const next: PetRow = { ...row, updatedAt: now };
      const reasonKey = args.game === "sfida" ? "game_sfida" : "game_palla";
      const points = args.game === "sfida" ? sfidaBond(args.stars ?? 1) : REWARD_BOND_POINTS.game_palla;
      const gain = withBondGain(next, next.character, points, {
        nowMs: now.getTime(),
        reasonKey,
        cooldownMs: REWARD_COOLDOWN_MS[reasonKey],
      });
      if (gain.counted) {
        next.happiness = raiseHeart(row, GAME_HEART.perStar * (args.game === "sfida" ? args.stars ?? 1 : 1));
        b.lastSeenAt = now.getTime();
        b.events = [...b.events.slice(-39), { t: now.getTime(), kind: "premio", detail: args.game }];
        next.brainJson = JSON.stringify(b);
      }
      await savePet(ctx, next);
      return { state: toState(next, now), unlockedNow: gain.unlockedNow, gained: gain.gained, capReached: gain.counted && gain.gained === 0, change: changeText(row, next) };
    },
  }),

  useGift: defineAction({
    description:
      "Usa un regalo del Legame già sbloccato dal personaggio attivo: il cuscino riempie il Cuore, l'angolino del riposo ridà Energia. L'effetto ha un'attesa contata dal server; durante l'attesa risponde senza cambiare niente.",
    request: z.object({ gift: z.enum(["cushion", "rest"]) }),
    response: z.object({ state: stateSchema, applied: z.boolean(), waitMs: z.number().min(0), change: z.string() }),
    async handler(ctx, args) {
      const { row, now } = await loadPet(ctx);
      const bond = parseStoredBond(row.bondJson);
      if (row.sleeping || !unlockedGifts(prizeScore(bond, row.character)).includes(args.gift)) {
        return { state: toState(row, now), applied: false, waitMs: 0, change: "" };
      }
      const key = `use:${args.gift}`;
      const res = applyGiftUse(row, args.gift, bond.lastByReason[key] ?? 0, now.getTime());
      if (!res.applied) return { state: toState(row, now), applied: false, waitMs: res.waitMs, change: "" };
      bond.lastByReason[key] = now.getTime();
      const next: PetRow = { ...res.stats, bondJson: serializeStoredBond(bond), updatedAt: now };
      await savePet(ctx, next);
      return { state: toState(next, now), applied: true, waitMs: 0, change: changeText(row, next) };
    },
  }),

  useObject: defineAction({
    description:
      "Usa un oggetto della stanza (finestra, cuscini, tazza, vaso, oppure rimettere in ordine): migliora Pappa, Cuore o Energia secondo `shared/roomObjects.ts`. L'attesa la conta il server; durante l'attesa risponde senza cambiare niente.",
    request: z.object({ object: z.enum(ROOM_OBJECT_IDS) }),
    response: z.object({ state: stateSchema, applied: z.boolean(), waitMs: z.number().min(0), change: z.string() }),
    async handler(ctx, args) {
      const { row, now } = await loadPet(ctx);
      const bond = parseStoredBond(row.bondJson);
      const key = `obj:${args.object}`;
      const res = row.sleeping ? null : applyRoomObject(row, args.object, bond.lastByReason[key] ?? 0, now.getTime());
      if (!res?.applied) return { state: toState(row, now), applied: false, waitMs: res?.waitMs ?? 0, change: "" };
      bond.lastByReason[key] = now.getTime();
      const next: PetRow = { ...res.stats, bondJson: serializeStoredBond(bond), updatedAt: now };
      await savePet(ctx, next);
      return { state: toState(next, now), applied: true, waitMs: 0, change: changeText(row, next) };
    },
  }),

  health: defineAction({
    description:
      "Salute del peluche attivo (`shared/illness.ts`). «pill» dà la pastiglia: costa 1 punto di Legame, da recuperare in fretta. «late» registra il tempo scaduto: un altro punto in meno, fino al limite; senza punti da recuperare non cambia niente. I premi aperti non si perdono.",
    request: z.object({ event: z.enum(["pill", "late"]) }),
    response: z.object({ state: stateSchema }),
    async handler(ctx, args) {
      const { row, now } = await loadPet(ctx);
      const prev = parseStoredBond(row.bondJson);
      const bond = args.event === "pill" ? spendForPill(prev, row.character) : missDeadline(prev, row.character);
      const next: PetRow = { ...row, bondJson: serializeStoredBond(bond), updatedAt: now };
      await savePet(ctx, next);
      return { state: toState(next, now) };
    },
  }),

  dayCares: defineAction({
    description:
      "Premio per le tre cure di oggi (pappa, coccole o gioco): `CARE_PRIZE` punti di Legame al peluche attivo, una volta al giorno per profilo e oltre il tetto giornaliero. Chiesto di nuovo lo stesso giorno risponde con `gained` 0.",
    request: z.object({}),
    response: z.object({ state: stateSchema, gained: z.number() }),
    async handler(ctx) {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, updatedAt: now };
      const { gained } = withBondGain(next, next.character, CARE_PRIZE, { nowMs: now.getTime(), reasonKey: "day_cares", dayPrize: true });
      await savePet(ctx, next);
      return { state: toState(next, now), gained };
    },
  }),

  fulfillWish: defineAction({
    description:
      "Assegna il bonus affettuoso di Legame quando il peluche voleva qualcosa (desiderio food, cuddle, play o rest) ed è stato accontentato davvero (la cura è già stata applicata da doAction).",
    request: z.object({ kind: z.enum(["food", "cuddle", "play", "rest"]) }),
    response: z.object({
      state: stateSchema,
      unlockedNow: z.array(z.enum(["cushion", "toy", "rest"])),
    }),
    async handler(ctx, args) {
      const { row, now } = await loadPet(ctx);
      const next: PetRow = { ...row, updatedAt: now };
      const reasonKey: BondRewardReason = args.kind === "food" ? "wish_food"
        : args.kind === "cuddle" ? "wish_cuddle"
        : args.kind === "play" ? "wish_play" : "wish_rest";
      const gain = withBondGain(next, next.character, REWARD_BOND_POINTS[reasonKey], {
        nowMs: now.getTime(),
        reasonKey,
        cooldownMs: REWARD_COOLDOWN_MS[reasonKey],
      });
      await savePet(ctx, next);
      return { state: toState(next, now), unlockedNow: gain.unlockedNow };
    },
  }),
} satisfies ActionsModule;
