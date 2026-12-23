// Client tipizzati RPC dell'app (`api` per `Actions`, `apiProfile` per `ProfileActions`).
// Tipi derivati DIRETTAMENTE dagli oggetti `Actions` (`server/src/actions.ts`) e `ProfileActions`
// (`server/src/profileActions.ts`) con schemi Zod `request`/`response` completi: nessun `as unknown as`!

import type { Actions } from "../../server/src/actions";
import type { ProfileActions } from "../../server/src/profileActions";
import { createActionClient } from "./lib/rpc";

export { createActionClient };
export type { ApiRequest, ApiResponse } from "./lib/rpc";

export const api = createActionClient<typeof Actions>();
export const apiProfile = createActionClient<typeof ProfileActions>();

export interface ProfileSummaryItem {
  id: string;
  name: string;
  character: string;
  createdAt: number;
  updatedAt: number;
}

export interface ProfileChatMsg {
  role: "user" | "nina";
  text: string;
  viaDuck?: boolean;
}

export const PROFILE_STORAGE_KEY = "nina-client-profile-id";

export function getTabProfileId(): string {
  try {
    return window.sessionStorage.getItem(PROFILE_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setTabProfileId(id: string): void {
  try {
    if (id) window.sessionStorage.setItem(PROFILE_STORAGE_KEY, id);
    else window.sessionStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch { /* storage non disponibile */ }
}
