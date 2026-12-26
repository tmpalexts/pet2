// Adattatore Node per il motore chat: il core shared non importa path, fs o process.
import { createAiManager, type AiManager } from "./ai-settings";
import {
  createLocalChatProvider as createCoreLocalChatProvider,
  createLocalInference as createCoreLocalInference,
  type LocalInferenceHooks,
} from "./local-inference-core";

export {
  clearOfflineSession,
  hasOfflineSession,
  resetOfflineSessions,
} from "./local-inference-core";
export { hasSensitiveChatData, minimizeOutboundText } from "../shared/aiPrivacy";
export type { CompleteOptions, LocalInferenceHooks, NinaChatAction } from "./local-inference-core";

const managerFor = (storageDir?: string, current?: AiManager): AiManager => current ?? createAiManager({
  storageDir,
  log: (msg) => console.warn("[nina-ai]", msg),
});

export function createLocalInference(hooks: LocalInferenceHooks = {}) {
  return createCoreLocalInference({ ...hooks, aiManager: managerFor(hooks.storageDir, hooks.aiManager) });
}

export function createLocalChatProvider(hooks: { aiManager?: AiManager; storageDir?: string } = {}) {
  return createCoreLocalChatProvider({ ...hooks, aiManager: managerFor(hooks.storageDir, hooks.aiManager) });
}
