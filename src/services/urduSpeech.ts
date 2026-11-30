import * as Speech from "expo-speech";
import { stripHtml } from "../utils/formatters";

export type AudioStatus = "idle" | "playing" | "paused";

export interface UrduAudioState {
  status: AudioStatus;
  activeKey: string | null;
  title: string;
  chunkIndex: number;
  totalChunks: number;
  progress: number; // 0..1
  voiceMissingWarning: boolean;
}

const listeners = new Set<(s: UrduAudioState) => void>();

let currentState: UrduAudioState = {
  status: "idle",
  activeKey: null,
  title: "",
  chunkIndex: 0,
  totalChunks: 0,
  progress: 0,
  voiceMissingWarning: false,
};

let activeChunks: string[] = [];
let sessionToken = 0;
let cachedUrduVoice: Speech.Voice | null | undefined = undefined;

function emit(): void {
  const snapshot = { ...currentState };
  for (const fn of listeners) fn(snapshot);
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

async function resolveUrduVoice(): Promise<Speech.Voice | null> {
  if (cachedUrduVoice !== undefined) return cachedUrduVoice;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const urduVoices = voices.filter((v) => v.language?.toLowerCase().startsWith("ur"));
    if (urduVoices.length === 0) {
      cachedUrduVoice = null;
      return null;
    }
    const preferred =
      urduVoices.find((v) => v.language.toLowerCase() === "ur-pk" && !v.identifier?.toLowerCase().includes("network")) ||
      urduVoices.find((v) => v.language.toLowerCase() === "ur-in" && !v.identifier?.toLowerCase().includes("network")) ||
      urduVoices.find((v) => v.language.toLowerCase() === "ur-pk") ||
      urduVoices[0];
    cachedUrduVoice = preferred ?? null;
    return cachedUrduVoice;
  } catch {
    cachedUrduVoice = null;
    return null;
  }
}

export function prepareUrduSpeechText(raw: string): string {
  const clean = stripHtml(raw)
    .replace(/ﷺ/g, " صلی اللہ علیہ وسلم ")
    .replace(/ؓ/g, " رضی اللہ عنہ ")
    .replace(/ؒ/g, " رحمۃ اللہ علیہ ")
    .replace(/﴿[^﴾]*﴾/g, " ")
    .replace(/[۞۝]/g, " ")
    // Remove stray Latin words/brackets so TTS strictly stays in Urdu phonetics
    .replace(/[A-Za-z_@#/*^~`|\\[\]{}<>]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return clean;
}

export function splitUrduChunks(text: string, maxLen = 240): string[] {
  const cleaned = prepareUrduSpeechText(text);
  if (!cleaned) return [];
  const rawParts = cleaned
    .split(/(?<=[۔.!\n؟])/)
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

async function speakChunkAt(idx: number, token: number): Promise<void> {
  if (token !== sessionToken) return;
  if (idx >= activeChunks.length) {
    currentState = {
      status: "idle",
      activeKey: null,
      title: "",
      chunkIndex: 0,
      totalChunks: 0,
      progress: 0,
      voiceMissingWarning: false,
    };
    emit();
    return;
  }

  const urduVoice = await resolveUrduVoice();
  if (token !== sessionToken) return;

  currentState = {
    ...currentState,
    status: "playing",
    chunkIndex: idx,
    totalChunks: activeChunks.length,
    progress: (idx + 1) / Math.max(1, activeChunks.length),
    voiceMissingWarning: urduVoice === null,
  };
  emit();

  Speech.speak(activeChunks[idx], {
    language: urduVoice?.language || "ur-PK",
    voice: urduVoice?.identifier,
    pitch: 1.0,
    rate: 0.94,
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

export async function speakUrduText(
  key: string,
  title: string,
  rawUrduText: string
): Promise<boolean> {
  if (currentState.activeKey === key && currentState.status !== "idle") {
    await toggleUrduPauseResume();
    return true;
  }

  const chunks = splitUrduChunks(rawUrduText);
  if (chunks.length === 0) return false;

  sessionToken++;
  const myToken = sessionToken;
  await Speech.stop();
  activeChunks = chunks;

  currentState = {
    status: "playing",
    activeKey: key,
    title,
    chunkIndex: 0,
    totalChunks: chunks.length,
    progress: 1 / chunks.length,
    voiceMissingWarning: false,
  };
  emit();
  await speakChunkAt(0, myToken);
  return true;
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
  // Resume from paused chunkIndex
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
    chunkIndex: 0,
    totalChunks: 0,
    progress: 0,
    voiceMissingWarning: false,
  };
  emit();
}
