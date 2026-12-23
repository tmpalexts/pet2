// Hook React dell'unico loop `requestAnimationFrame` dell'intera applicazione (Lotto 4C).
// In tutto `client/src` questo e' l'UNICO punto in cui viene chiamato `requestAnimationFrame`!
// Ogni tick:
//   1. legge tempo reale (`now` da rAF, `dt` clampato come nella v21) ed espone l'input del frame;
//   2. chiama `updateScene(simState, dt, now, input)` dal core puro `engine/update.ts` (nessun React/DOM);
//   3. applica gli effetti di uscita accumulati (`input.events`: `say`, `burst`, `sound`, `care`, `ui`);
//   4. disegna la scena tramite il renderer passato (`drawScene` che mappa `clip` -> immagini `.webp` precaricate).

import { useEffect, type MutableRefObject } from "react";
import { updateScene } from "../../engine/update";
import { clampN } from "../../engine/physics";
import type { SimState, SimInput, SimEvent } from "../../engine/types";

/** Contatore osservabile dei frame rAF in attesa sul loop di scena (deve valere SEMPRE `0` o `1`). */
export const sceneLoopRuntimeStats = { pendingRafCount: 0 };

export interface SceneLoopBridge {
  getSim(): SimState;
  makeInput(now: number): SimInput;
  applyEvents(events: SimEvent[]): void;
  render(s: SimState, now: number, dt: number, input: SimInput): void;
  /** Misura fps opzionale (collegata a `window.__ninaPerf`). */
  recordFrame?(frameMs: number): void;
}

/**
 * Hook principale della scena: avvia al mount un singolo loop rAF che legge `bridgeRef.current`
 * ad ogni frame e lo cancella sempre in cleanup (mai loop multipli, nemmeno in React StrictMode).
 */
export function useSceneLoop(bridgeRef: MutableRefObject<SceneLoopBridge | null>): void {
  useEffect(() => {
    let rafId: number | null = null;
    let last = performance.now();
    let cancelled = false;

    const tick = (now: number) => {
      rafId = null;
      if (cancelled) return;
      // Misuriamo il tempo reale monotono (stesso clock di `performance.now()` usato dai timer nello stato).
      const nowMs = typeof now === "number" && Number.isFinite(now) ? now : performance.now();
      const frameMs = nowMs - last;
      last = nowMs;
      const dt = clampN(frameMs / 1000, 0.0001, 1 / 30);

      const bridge = bridgeRef.current;
      if (bridge) {
        try {
          bridge.recordFrame?.(frameMs);
          const simState = bridge.getSim();
          const input = bridge.makeInput(nowMs);
          updateScene(simState, dt, nowMs, input);
          bridge.applyEvents(input.events);
          bridge.render(simState, nowMs, dt, input);
        } catch (err) {
          // Non lasciamo mai morire silenziosamente il cuore della scena per un errore di un singolo tick:
          console.error("[nina scene loop]", err);
        }
      }

      if (!cancelled) {
        rafId = requestAnimationFrame(tick);
        sceneLoopRuntimeStats.pendingRafCount = rafId !== null ? 1 : 0;
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      sceneLoopRuntimeStats.pendingRafCount = 0;
    };
  }, [bridgeRef]);
}
