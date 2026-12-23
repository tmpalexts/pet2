// Kit locale di definizione azioni (Lotto 4D): usa solo Zod e le interfacce pure locali del nostro dominio.
// Ogni azione dichiara schemi Zod `request` e `response` e una `handler(ctx, args)`.
// Il contesto `ActionContext` mette al centro le nostre porte di dominio (`petRepository`, `chatProvider`)
// invece di imporre un generico `db<T = unknown>(): any` a chi definisce nuovi domain service.

import { z } from "zod";
import type { PetRepository } from "./petRepositoryPort";
import type { ChatProvider } from "./chatTypes";

export { z };

export interface ActionContext {
  /** `profileId` del profilo su cui lavora la richiesta corrente (risolto una volta per richiesta!). */
  profileId: string;
  /** Profilo esplicitamente indicato nell'header `x-nina-profile-id` della richiesta (se valido). */
  reqProfileId?: string;
  /** Porta di persistenza dello stato del peluche per `profileId` (tabella `pet_profile_state`). */
  petRepository?: PetRepository;
  /** Porta tipizzata del motore di chat che riceve un `ChatRequestDto` strutturato. */
  chatProvider?: ChatProvider;
  /** Negozio degli archivi profilo (anagrafica, lista profili, reset isolato). */
  profilesStore?: unknown;
  /** Indica che la persona sta attivamente guardando/giocando (modalità `together` vs `away` per i bisogni). */
  userActiveNow?: boolean;
  /** Coda per operazioni DB brevi sullo stesso profilo (non avvolge l'attesa rete LLM!). */
  withProfileLock?: <T>(profileId: string, fn: () => Promise<T>) => Promise<T>;
  /** Invalidazione cache lato server (no-op locale in questo backend HTTP). */
  invalidateQueries?: (...args: unknown[]) => void;
  /** Accesso diretto Drizzle (solo per codice infrastrutturale/migrazioni, non richiesto dai domain services). */
  db?: () => any;
  /** Adattatore legacy di inferenza (fallback se `chatProvider` non è fornito da uno strumento esterno). */
  inference?: {
    complete(prompt: string, options?: Record<string, unknown>): Promise<unknown>;
  };
  [key: string]: unknown;
}

/** Alias retrocompatibile col nome `Ctx` già usato nelle action. */
export type Ctx = ActionContext;

export interface ActionDefinition<
  S extends z.ZodTypeAny = z.ZodTypeAny,
  R extends z.ZodTypeAny = z.ZodTypeAny,
> {
  description?: string;
  request: S;
  response: R;
  handler: (ctx: ActionContext, args: z.output<S>) => unknown | Promise<unknown>;
}

export type ActionsModule = Record<string, { handler: (...args: any[]) => any }>;

/** Identità tipizzata: mantiene inalterati i descrittori `{ request, response, handler, description }`. */
export function defineAction<
  S extends z.ZodTypeAny,
  R extends z.ZodTypeAny,
>(definition: ActionDefinition<S, R>): ActionDefinition<S, R> {
  return definition;
}
