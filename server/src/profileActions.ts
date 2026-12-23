// Le 8 azioni multiprofilo definite con `defineAction` e schemi Zod COMPLETI su request e response (Lotto 3D).
// In `local-backend.ts` vengono eseguite con `request.parse` -> `handler(reqCtx, args)` -> `response.parse`,
// esattamente come `Actions`! Il client (`apiProfile`) è tipizzato da questo oggetto senza più `as unknown as`.

import { defineAction, z, type ActionsModule } from "./domain/actionKit";
import { stateSchema } from "./domain/stateSchema";
import type { ProfilesStore } from "../profiles";

const profileSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  character: z.string(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const chatMsgSchema = z.object({
  role: z.enum(["user", "nina"]),
  text: z.string(),
  viaDuck: z.boolean().optional(),
}).passthrough();

const profileBundle = z.object({
  profiles: z.array(profileSummarySchema),
  activeId: z.string(),
  needsName: z.boolean(),
  chat: z.array(chatMsgSchema),
  state: stateSchema.optional(),
  newProfileId: z.string().optional(),
  stateProfileId: z.string().optional(),
});

const idArg = z.string().trim().min(1).max(64);
const personNameArg = z.string().max(200).transform((s) => s.replace(/\s+/g, " ").trim()).pipe(z.string().min(1, "Scrivi un nome valido.").max(30, "Usa al massimo 30 caratteri."));

function storeOf(ctx: unknown): ProfilesStore {
  const s = (ctx as { profilesStore?: ProfilesStore }).profilesStore;
  if (!s) throw Object.assign(new Error("Archivio profili non disponibile in questo contesto."), { statusCode: 500 });
  return s;
}

function headerPidOf(ctx: unknown): string | undefined {
  const h = (ctx as { reqProfileId?: unknown }).reqProfileId;
  return typeof h === "string" && h ? h : undefined;
}

export const ProfileActions = {
  profileList: defineAction({
    description: "Elenca i profili esistenti, quello attivo predefinito e la chat del profilo richiesto, senza toccare gli altri.",
    request: z.object({ id: z.string().max(64).optional() }),
    response: profileBundle,
    async handler(ctx, args) {
      const store = storeOf(ctx);
      const sum = store.summarize();
      const headerPid = headerPidOf(ctx);
      const validHeader = headerPid && store.hasProfile(headerPid) ? headerPid : "";
      const wanted =
        (args.id && store.hasProfile(args.id) ? args.id : "") ||
        validHeader ||
        sum.activeId;
      const wp = sum.profiles.find((p) => p.id === wanted);
      return {
        ...sum,
        activeId: wanted,
        needsName: !wp || wp.name.trim().length === 0,
        chat: store.loadChat(wanted),
      };
    },
  }),

  profileSwitch: defineAction({
    description: "Cambia il profilo visualizzato in QUESTA scheda (non sovrascrive le altre schede né il profilo attivo di un altro dispositivo).",
    request: z.object({ id: idArg }),
    response: profileBundle,
    async handler(ctx, args) {
      return await storeOf(ctx).switchProfileIsolated(args.id);
    },
  }),

  profileConfirmName: defineAction({
    description: "Salva il nome della persona sul profilo indicato e restituisce la lista aggiornata e lo stato di quel profilo.",
    request: z.object({ id: z.string().max(64).optional(), name: personNameArg }),
    response: profileBundle,
    async handler(ctx, args) {
      const store = storeOf(ctx);
      const headerPid = headerPidOf(ctx);
      const wanted = (args.id && store.hasProfile(args.id) ? args.id : "")
        || (headerPid && store.hasProfile(headerPid) ? headerPid : "")
        || store.summarize().activeId;
      store.setProfileName(wanted, args.name);
      const sum = store.summarize();
      const state = await store.stateOfProfile(wanted);
      return { ...sum, activeId: wanted, needsName: false, chat: store.loadChat(wanted), state, stateProfileId: wanted };
    },
  }),

  profileCreate: defineAction({
    description: "Crea un nuovo profilo pulito con il nome indicato, isolato da nomi, ricordi, statistiche e chat degli altri profili.",
    request: z.object({ name: personNameArg }),
    response: profileBundle,
    async handler(ctx, args) {
      return await storeOf(ctx).createProfileIsolated(args.name);
    },
  }),

  profileRename: defineAction({
    description: "Rinomina un profilo esistente aggiornando anche come il peluche chiama quella persona.",
    request: z.object({ id: idArg, name: personNameArg }),
    response: profileBundle,
    async handler(ctx, args) {
      return await storeOf(ctx).renameProfileIsolated(args.id, args.name);
    },
  }),

  profileDelete: defineAction({
    description: "Elimina un profilo (ne deve restare almeno uno) senza toccare nomi, ricordi e chat degli altri profili.",
    request: z.object({ id: idArg }),
    response: profileBundle,
    async handler(ctx, args) {
      const store = storeOf(ctx);
      const headerPid = headerPidOf(ctx);
      const callerBefore = (headerPid && store.hasProfile(headerPid) ? headerPid : "") || store.summarize().activeId;
      const out = store.deleteProfile(args.id);
      const callerStillExists = store.hasProfile(callerBefore);
      const viewId = callerStillExists ? callerBefore : out.activeId;
      const state = await store.stateOfProfile(viewId);
      const chat = store.loadChat(viewId);
      const sum = store.summarize();
      const viewMeta = sum.profiles.find((p) => p.id === viewId);
      const viewNameEmpty = !viewMeta || !viewMeta.name.trim();
      return {
        ...out,
        profiles: sum.profiles,
        activeId: viewId,
        needsName: viewNameEmpty,
        chat,
        state,
        stateProfileId: viewId,
      };
    },
  }),

  profileSaveChat: defineAction({
    description: "Salva l'ultima parte della cronologia chat sul profilo specifico indicato (mai sopra un altro profilo).",
    request: z.object({
      id: z.string().max(64).optional(),
      chat: z.array(z.object({
        role: z.enum(["user", "nina"]),
        text: z.string(),
        viaDuck: z.boolean().optional(),
      }).passthrough()).max(120),
    }),
    response: z.object({ ok: z.boolean(), chat: z.array(chatMsgSchema) }),
    async handler(ctx, args) {
      const store = storeOf(ctx);
      const headerPid = headerPidOf(ctx);
      const id = (args.id && store.hasProfile(args.id) ? args.id : "")
        || (headerPid && store.hasProfile(headerPid) ? headerPid : "")
        || store.summarize().activeId;
      return store.saveChat(id, args.chat);
    },
  }),

  profileResetAll: defineAction({
    description: "Ricomincia da capo SOLO per il profilo di chi lo richiede (azzera ricordi, statistiche, nome e Legame di quel profilo, senza toccare gli altri profili né cambiare il motore AI).",
    request: z.object({ id: z.string().max(64).optional() }).default({}),
    response: profileBundle,
    async handler(ctx, args) {
      const store = storeOf(ctx);
      const headerPid = headerPidOf(ctx);
      const targetId = (headerPid && store.hasProfile(headerPid) ? headerPid : "")
        || (args.id && store.hasProfile(args.id) ? args.id : "")
        || store.summarize().activeId;
      return await store.resetProfileIsolated(targetId);
    },
  }),
} satisfies ActionsModule;
