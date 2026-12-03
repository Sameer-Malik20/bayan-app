import * as Speech from "expo-speech";
import { stripHtml } from "../utils/formatters";

export type AudioStatus = "idle" | "playing" | "paused";
export type AudioSpeechLang = "ur" | "hi" | "en";

export interface UrduAudioState {
  status: AudioStatus;
  activeKey: string | null;
  title: string;
  lang: AudioSpeechLang;
  langLabel: string;
  chunkIndex: number;
  totalChunks: number;
  progress: number; // 0..1
  voiceMissingWarning: boolean;
}

const listeners = new Set<(s: UrduAudioState) => void>();
const langListeners = new Set<(l: AudioSpeechLang) => void>();

let preferredLang: AudioSpeechLang = "ur";

let currentState: UrduAudioState = {
  status: "idle",
  activeKey: null,
  title: "",
  lang: "ur",
  langLabel: "Urdu Audio",
  chunkIndex: 0,
  totalChunks: 0,
  progress: 0,
  voiceMissingWarning: false,
};

let activeChunks: string[] = [];
let activeResolvedLang: AudioSpeechLang = "ur";
let sessionToken = 0;
const cachedVoices: Partial<Record<AudioSpeechLang, Speech.Voice | null>> = {};

const LANG_LABEL: Record<AudioSpeechLang, string> = {
  ur: "Urdu Audio",
  hi: "Hindi Audio",
  en: "English Audio",
};

function emit(): void {
  const snapshot = { ...currentState };
  for (const fn of listeners) fn(snapshot);
}

export function getPreferredAudioLang(): AudioSpeechLang {
  return preferredLang;
}

export function setPreferredAudioLang(lang: AudioSpeechLang): void {
  preferredLang = lang;
  for (const fn of langListeners) fn(lang);
}

export function subscribePreferredAudioLang(listener: (l: AudioSpeechLang) => void): () => void {
  langListeners.add(listener);
  listener(preferredLang);
  return () => {
    langListeners.delete(listener);
  };
}

export function getUrduAudioState(): UrduAudioState {
  return { ...currentState };
}

export function subscribeUrduAudio(listener: (s: UrduAudioState) => void): () => void {
  listeners.add(listener);
  listener(getUrduAudioState());
  return () => {
    listeners.delete(listener);
  };
}

async function resolveVoiceForLang(lang: AudioSpeechLang): Promise<Speech.Voice | null> {
  if (lang in cachedVoices) return cachedVoices[lang] ?? null;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const prefix = lang === "ur" ? "ur" : lang === "hi" ? "hi" : "en";
    const matching = voices.filter((v) => v.language?.toLowerCase().startsWith(prefix));
    if (matching.length === 0) {
      cachedVoices[lang] = null;
      return null;
    }
    const targetCodes =
      lang === "ur"
        ? ["ur-pk", "ur-in"]
        : lang === "hi"
        ? ["hi-in"]
        : ["en-in", "en-us", "en-gb"];

    let picked: Speech.Voice | undefined;
    for (const tc of targetCodes) {
      picked =
        matching.find((v) => v.language.toLowerCase() === tc && !v.identifier?.toLowerCase().includes("network")) ||
        matching.find((v) => v.language.toLowerCase() === tc);
      if (picked) break;
    }
    cachedVoices[lang] = picked ?? matching[0] ?? null;
    return cachedVoices[lang] ?? null;
  } catch {
    cachedVoices[lang] = null;
    return null;
  }
}

export function prepareUrduSpeechText(raw: string): string {
  return stripHtml(raw)
    .replace(/ﷺ/g, " صلی اللہ علیہ وسلم ")
    .replace(/ؓ/g, " رضی اللہ عنہ ")
    .replace(/ؒ/g, " رحمۃ اللہ علیہ ")
    .replace(/﴿[^﴾]*﴾/g, " ")
    .replace(/[۞۝]/g, " ")
    .replace(/[A-Za-z_@#/*^~`|\\[\]{}<>]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function prepareSpeechText(raw: string, lang: AudioSpeechLang): string {
  if (lang === "ur") return prepareUrduSpeechText(raw);
  return stripHtml(raw)
    .replace(/ﷺ/g, lang === "hi" ? " सल्लल्लाहु अलैहि वसल्लम " : " peace be upon him ")
    .replace(/ؓ/g, " ")
    .replace(/ؒ/g, " ")
    .replace(/[۞۝﴿﴾]/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function splitSpeechChunks(text: string, lang: AudioSpeechLang, maxLen = 240): string[] {
  const cleaned = prepareSpeechText(text, lang);
  if (!cleaned) return [];
  const rawParts = cleaned
    .split(/(?<=[۔.!\n؟।])/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buf = "";
  for (const part of rawParts) {
    if (part.length > maxLen) {
      if (buf) {
        chunks.push(buf);
        buf = "";
      }
      const words = part.split(/\s+/);
      let line = "";
      for (const w of words) {
        if (`${line} ${w}`.trim().length > maxLen) {
          if (line) chunks.push(line);
          line = w;
        } else {
          line = `${line} ${w}`.trim();
        }
      }
      if (line) chunks.push(line);
      continue;
    }
    if (`${buf} ${part}`.trim().length > maxLen) {
      if (buf) chunks.push(buf);
      buf = part;
    } else {
      buf = `${buf} ${part}`.trim();
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function splitUrduChunks(text: string, maxLen = 240): string[] {
  return splitSpeechChunks(text, "ur", maxLen);
}

async function speakChunkAt(idx: number, token: number): Promise<void> {
  if (token !== sessionToken) return;
  if (idx >= activeChunks.length) {
    currentState = {
      status: "idle",
      activeKey: null,
      title: "",
      lang: activeResolvedLang,
      langLabel: LANG_LABEL[activeResolvedLang],
      chunkIndex: 0,
      totalChunks: 0,
      progress: 0,
      voiceMissingWarning: false,
    };
    emit();
    return;
  }

  const voice = await resolveVoiceForLang(activeResolvedLang);
  if (token !== sessionToken) return;

  currentState = {
    ...currentState,
    status: "playing",
    lang: activeResolvedLang,
    langLabel: LANG_LABEL[activeResolvedLang],
    chunkIndex: idx,
    totalChunks: activeChunks.length,
    progress: (idx + 1) / Math.max(1, activeChunks.length),
    voiceMissingWarning: voice === null,
  };
  emit();

  const fallbackBcp47 =
    activeResolvedLang === "ur" ? "ur-PK" : activeResolvedLang === "hi" ? "hi-IN" : "en-IN";

  Speech.speak(activeChunks[idx], {
    language: voice?.language || fallbackBcp47,
    voice: voice?.identifier,
    pitch: 1.0,
    rate: activeResolvedLang === "en" ? 0.98 : 0.94,
    onDone: () => {
      if (token !== sessionToken || currentState.status !== "playing") return;
      void speakChunkAt(idx + 1, token);
    },
    onStopped: () => {
      // handled cleanly by pause/stop
    },
    onError: () => {
      if (token !== sessionToken || currentState.status !== "playing") return;
      void speakChunkAt(idx + 1, token);
    },
  });
}

export interface MultilingualAudioInput {
  key: string;
  title: string;
  ur?: string | null;
  hi?: string | null;
  en?: string | null;
  langOverride?: AudioSpeechLang;
}

export async function speakOfflineAudio(input: MultilingualAudioInput): Promise<boolean> {
  const targetLang = input.langOverride ?? preferredLang;
  if (
    currentState.activeKey === input.key &&
    currentState.lang === targetLang &&
    currentState.status !== "idle"
  ) {
    await toggleUrduPauseResume();
    return true;
  }

  // Pick best matching script for the selected audio language so TTS never reads incompatible script
  const candidates: [AudioSpeechLang, string | null | undefined][] =
    targetLang === "hi"
      ? [
          ["hi", input.hi],
          ["en", input.en],
          ["ur", input.ur],
        ]
      : targetLang === "en"
      ? [
          ["en", input.en],
          ["hi", input.hi],
          ["ur", input.ur],
        ]
      : [
          ["ur", input.ur],
          ["hi", input.hi],
          ["en", input.en],
        ];

  let chosenLang: AudioSpeechLang = targetLang;
  let chunks: string[] = [];
  for (const [l, txt] of candidates) {
    if (txt && txt.trim()) {
      const c = splitSpeechChunks(txt, l);
      if (c.length > 0) {
        chosenLang = l;
        chunks = c;
        break;
      }
    }
  }
  if (chunks.length === 0) return false;

  sessionToken++;
  const myToken = sessionToken;
  await Speech.stop();
  activeChunks = chunks;
  activeResolvedLang = chosenLang;

  currentState = {
    status: "playing",
    activeKey: input.key,
    title: input.title,
    lang: chosenLang,
    langLabel: LANG_LABEL[chosenLang],
    chunkIndex: 0,
    totalChunks: chunks.length,
    progress: 1 / chunks.length,
    voiceMissingWarning: false,
  };
  emit();
  await speakChunkAt(0, myToken);
  return true;
}

export async function speakUrduText(
  key: string,
  title: string,
  rawUrduText: string,
  extra?: { hi?: string | null; en?: string | null; langOverride?: AudioSpeechLang }
): Promise<boolean> {
  return speakOfflineAudio({
    key,
    title,
    ur: rawUrduText,
    hi: extra?.hi,
    en: extra?.en,
    langOverride: extra?.langOverride,
  });
}

export async function toggleUrduPauseResume(): Promise<void> {
  if (currentState.status === "idle") return;
  if (currentState.status === "playing") {
    sessionToken++;
    await Speech.stop();
    currentState = {
      ...currentState,
      status: "paused",
    };
    emit();
    return;
  }
  sessionToken++;
  const myToken = sessionToken;
  await speakChunkAt(currentState.chunkIndex, myToken);
}

export async function stopUrduSpeech(): Promise<void> {
  sessionToken++;
  activeChunks = [];
  await Speech.stop();
  currentState = {
    status: "idle",
    activeKey: null,
    title: "",
    lang: preferredLang,
    langLabel: LANG_LABEL[preferredLang],
    chunkIndex: 0,
    totalChunks: 0,
    progress: 0,
    voiceMissingWarning: false,
  };
  emit();
}
