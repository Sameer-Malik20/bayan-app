import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from "react-native";

export type VoiceLangCode = "en-IN" | "ur-PK" | "hi-IN";

interface NativeBayanSpeech {
  isAvailable: () => Promise<boolean>;
  startListening: (langCode: string) => Promise<boolean>;
  stopListening: () => void;
}

function getSpeechModule(): NativeBayanSpeech | null {
  if (Platform.OS !== "android") return null;
  const mod = NativeModules.BayanSpeech as NativeBayanSpeech | undefined;
  return mod && typeof mod.startListening === "function" ? mod : null;
}

export function isVoiceRecognitionAvailable(): boolean {
  return getSpeechModule() !== null;
}

export interface VoiceSessionCallbacks {
  lang: VoiceLangCode;
  onStart?: () => void;
  onResult: (transcript: string, isFinal: boolean) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export async function startVoiceQuestionCapture(
  callbacks: VoiceSessionCallbacks
): Promise<(() => void) | null> {
  const mod = getSpeechModule();
  if (!mod) {
    callbacks.onError?.(
      "Voice capture is active in the Android APK/AAB build; tap your keyboard Mic icon to speak now."
    );
    return null;
  }

  if (Platform.OS === "android") {
    const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      callbacks.onError?.("Microphone permission denied. Please allow microphone access to speak.");
      return null;
    }
  }

  const emitter = new NativeEventEmitter(NativeModules.BayanSpeech);
  const subs: { remove: () => void }[] = [];
  const cleanup = () => {
    while (subs.length > 0) {
      try {
        subs.pop()?.remove();
      } catch {
        // ignore listener cleanup error
      }
    }
  };

  subs.push(emitter.addListener("BayanSpeechStart", () => callbacks.onStart?.()));
  subs.push(
    emitter.addListener("BayanSpeechResult", (ev: { transcript?: string; isFinal?: boolean }) => {
      const text = ev?.transcript?.trim() ?? "";
      if (text) callbacks.onResult(text, Boolean(ev?.isFinal));
    })
  );
  subs.push(
    emitter.addListener("BayanSpeechError", (ev: { message?: string }) => {
      cleanup();
      callbacks.onError?.(ev?.message || "Voice recognition failed");
    })
  );
  subs.push(
    emitter.addListener("BayanSpeechEnd", () => {
      cleanup();
      callbacks.onEnd?.();
    })
  );

  try {
    await mod.startListening(callbacks.lang);
  } catch (err) {
    cleanup();
    callbacks.onError?.(err instanceof Error ? err.message : "Could not start microphone");
    return null;
  }

  return () => {
    try {
      mod.stopListening();
    } catch {
      // ignore stop error
    }
    cleanup();
  };
}
