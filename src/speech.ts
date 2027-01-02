import { lang } from "./i18n.js";
import { consent } from "./consent.js";
import { loadJson, saveJson } from "./store.js";

/** Read-aloud and talk-to-type, using what the browser already has. */
const KEY = "grv:voice";
let auto = loadJson<boolean>(KEY, true);
const synth = typeof speechSynthesis === "undefined" ? null : speechSynthesis;
// Some browsers only fill the list after it is asked for once.
synth?.getVoices();

function voiceFor(l: string): SpeechSynthesisVoice | undefined {
  const voices = synth?.getVoices().filter((v) => v.lang.toLowerCase().startsWith(l)) ?? [];
  // A voice on the device is preferred: the text then stays here.
  return voices.find((v) => v.localService) ?? voices[0];
}

/** Emoji, bullets and stage directions are for the eyes. */
export function speakable(text: string): string {
  return text.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200d\ufe0f•~]/gu, " ").replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
}

export const speech = {
  /** False when there is no voice for this language: better silent than mispronounced. */
  ready: (): boolean => !!voiceFor(lang()),
  auto: (): boolean => auto,
  setAuto(on: boolean): void {
    auto = on;
    saveJson(KEY, on);
    if (!on) synth?.cancel();
  },
  say(...texts: string[]): void {
    const voice = voiceFor(lang());
    if (!synth || !voice) return;
    synth.cancel();
    for (const text of texts.map(speakable).filter(Boolean)) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.9;
      synth.speak(u);
    }
  },
  stop(): void {
    synth?.cancel();
  },
};

// ---- Microphone -----------------------------------------------------------------

interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
}

const Recognizer = (globalThis as any).SpeechRecognition ?? (globalThis as any).webkitSpeechRecognition;

/** Browsers may send audio to their maker to transcribe it, so this needs consent too. */
export function micReady(): boolean {
  return !!Recognizer && consent.ai();
}

/** Start listening. Returns a stop function. */
export function listen(onText: (text: string) => void, onEnd: () => void): () => void {
  speech.stop();
  const r: Recognition = new Recognizer();
  r.lang = lang() === "vi" ? "vi-VN" : "en-US";
  r.interimResults = false;
  r.onresult = (e) => onText(Array.from(e.results, (x) => x[0]!.transcript).join(" "));
  r.onend = onEnd;
  r.start();
  return () => r.stop();
}
