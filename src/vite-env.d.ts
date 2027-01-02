/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Address of the AI proxy. Empty: the game runs on LocalReasoner only. */
  readonly VITE_AI_URL?: string;
  readonly VITE_AI_TIMEOUT_MS?: string;
}
