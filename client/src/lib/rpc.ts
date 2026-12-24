// Client RPC tipizzato locale (Lotti 3D e 4D): client RPC tipizzato della nostra applicazione (nessun SDK esterno).
// Fa `POST /actions` sulla STESSA origine con JSON `{ action, args }`, header CSRF `x-nina-client: 1` e
// header di profilo scheda `x-nina-profile-id` (letto da `sessionStorage` della scheda, così due schede
// con profili diversi non si sovrascrivono fra loro!). Errori non-2xx diventano `Error` leggibile.

import type { z } from "zod";

type AnyAction = {
  request: z.ZodTypeAny;
  response: z.ZodTypeAny;
};

export type ApiResponse<T, K extends keyof T> =
  T[K] extends (...args: any[]) => infer R ? Awaited<R> : never;

export type ApiRequest<T, K extends keyof T> =
  T[K] extends (arg: infer A, ...args: any[]) => any ? A : never;

export interface ActionClientOptions {
  endpoint?: string;
  /** Funzione per ottenere l'id profilo della scheda (default: `sessionStorage["nina-client-profile-id"]`). */
  getProfileId?: () => string;
}

export type ActionClient<T extends Record<string, AnyAction>> = {
  [K in keyof T]: (
    args: z.input<T[K]["request"]>,
    /** Override opzionale: utile per completare una operazione sul profilo da cui è partita. */
    profileId?: string,
  ) => Promise<z.output<T[K]["response"]>>;
};

export function defaultTabProfileId(): string {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      return window.sessionStorage.getItem("nina-client-profile-id") || "";
    }
  } catch { /* storage non disponibile (privacy mode) */ }
  return "";
}

export function createActionClient<T extends Record<string, AnyAction>>(
  options?: ActionClientOptions,
): ActionClient<T> {
  const endpoint = options?.endpoint || "/actions";
  const getPid = options?.getProfileId || defaultTabProfileId;

  return new Proxy({} as Record<string, unknown>, {
    get(_target, prop) {
      if (typeof prop !== "string" || prop === "then") return undefined;
      return async (args: unknown, profileId?: string) => {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          "x-nina-client": "1",
        };
        const pid = profileId !== undefined ? profileId : getPid();
        if (pid) headers["x-nina-profile-id"] = pid;

        const res = await fetch(endpoint, {
          method: "POST",
          headers,
          credentials: "same-origin",
          cache: "no-store",
          body: JSON.stringify({ action: prop, args: args ?? {} }),
        });

        const raw = await res.text();
        let data: unknown = {};
        try {
          data = raw ? JSON.parse(raw) : {};
        } catch {
          data = null;
        }

        if (!res.ok) {
          const obj = (data && typeof data === "object" ? data : {}) as { error?: unknown; message?: unknown };
          const msg = typeof obj.error === "string" && obj.error
            ? obj.error
            : typeof obj.message === "string" && obj.message
              ? obj.message
              : `Non riesco a parlare col server locale (${res.status}).`;
          throw new Error(msg);
        }
        return data;
      };
    },
  }) as ActionClient<T>;
}
