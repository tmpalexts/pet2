import { type WorldState } from "../shared/homeWorld";
import { anyRecoveryActive } from "../shared/illness";

/** Il recovery vive nella mente del profilo; qui si legge solo lo DTO, senza toccare il DB. */
export function isRecoveryState(state: unknown, now: Date): boolean {
  const st = state as { character?: "nina" | "buddy" | "cookie"; mind?: { mondo?: WorldState } } | null;
  if (!st?.mind) return false;
  return anyRecoveryActive(st.mind.mondo, now.getTime());
}
