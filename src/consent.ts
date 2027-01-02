import { loadJson, saveJson } from "./store.js";

/**
 * Online AI needs a yes from a parent or guardian and from the child
 * (Law 91/2025/QH15 asks for the child's own consent from age seven).
 * Until both are given, nothing a child writes or says leaves the device.
 */
export interface Consent {
  decided: boolean;
  ai: boolean;
  at: number;
}

const KEY = "grv:consent:v1";
let current = loadJson<Consent>(KEY, { decided: false, ai: false, at: 0 });
const listeners = new Set<() => void>();

export const AI_URL: string = import.meta.env?.VITE_AI_URL ?? "";

export const consent = {
  /** True only in builds that were given a proxy address. */
  available: (): boolean => AI_URL !== "",
  decided: (): boolean => current.decided,
  ai: (): boolean => current.ai && AI_URL !== "",
  set(ai: boolean): void {
    current = { decided: true, ai, at: Date.now() };
    saveJson(KEY, current);
    for (const fn of listeners) fn();
  },
  onChange(fn: () => void): void {
    listeners.add(fn);
  },
};
