import { NativeModules, Platform } from "react-native";
import { getDatabase } from "../db/database";

export type OfflineTranslateLang = "ur" | "hi" | "en" | "ar";

interface NativeBayanTranslator {
  isAvailable: () => Promise<boolean>;
  getDownloadedModels: () => Promise<string[]>;
  downloadModel: (langCode: string) => Promise<boolean>;
  deleteModel: (langCode: string) => Promise<boolean>;
  translateText: (
    text: string,
    sourceLang: string,
    targetLang: string,
    downloadIfNeeded: boolean
  ) => Promise<string>;
}

function getNativeTranslator(): NativeBayanTranslator | null {
  if (Platform.OS !== "android") return null;
  const mod = NativeModules.BayanOfflineTranslator as NativeBayanTranslator | undefined;
  return mod && typeof mod.translateText === "function" ? mod : null;
}

export function isOfflineTranslatorNativeAvailable(): boolean {
  return getNativeTranslator() !== null;
}

export function detectTextLang(text: string): OfflineTranslateLang {
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  // Distinct Urdu letters (ٹ ڈ ڑ ں ہ ھ ی ے پ چ ژ ک گ)
  if (/[\u0679\u067E\u0686\u0688\u0691\u0698\u06A9\u06AF\u06BA\u06BE\u06C1\u06CC\u06D2]/.test(text)) {
    return "ur";
  }
  if (/[\u0600-\u06FF]/.test(text)) return "ar";
  return "en";
}

function makeHashKey(text: string): string {
  // Deterministic 53-bit hash + length for compact SQLite cache lookup
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hash = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  return `${text.length}:${hash}`;
}

let cacheTableReady = false;
async function ensureCacheTable() {
  if (Platform.OS === "web") return null;
  const db = await getDatabase();
  if (!cacheTableReady) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS user_translation_cache (
        cache_key TEXT NOT NULL,
        target_lang TEXT NOT NULL,
        translated_text TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (cache_key, target_lang)
      );
    `);
    cacheTableReady = true;
  }
  return db;
}

export async function translateOfflineText(params: {
  text: string;
  targetLang: OfflineTranslateLang;
  sourceLang?: OfflineTranslateLang;
}): Promise<{ translated: string; fromCache: boolean }> {
  const clean = params.text.trim();
  if (!clean) return { translated: "", fromCache: false };

  const src = params.sourceLang ?? detectTextLang(clean);
  if (src === params.targetLang) {
    return { translated: clean, fromCache: true };
  }

  const cacheKey = makeHashKey(`${src}:${clean}`);
  const db = await ensureCacheTable();
  if (db) {
    const cached = await db.getFirstAsync<{ translated_text: string }>(
      "SELECT translated_text FROM user_translation_cache WHERE cache_key = ? AND target_lang = ? LIMIT 1",
      [cacheKey, params.targetLang]
    );
    if (cached?.translated_text) {
      return { translated: cached.translated_text, fromCache: true };
    }
  }

  const nativeMod = getNativeTranslator();
  if (!nativeMod) {
    throw new Error(
      "Offline ML Kit text translator is available inside the installed Android APK/AAB build."
    );
  }

  const LANG_NAMES: Record<OfflineTranslateLang, string> = {
    ar: "Arabic (عربي)",
    ur: "Urdu (اردو)",
    hi: "Hindi (हिंदी)",
    en: "English",
  };
  const downloadedModels = await getDownloadedTranslationModels();
  const missing: string[] = [];
  if (!downloadedModels.includes(src)) missing.push(LANG_NAMES[src]);
  if (!downloadedModels.includes(params.targetLang)) missing.push(LANG_NAMES[params.targetLang]);
  if (missing.length > 0) {
    throw new Error(
      `Offline language model (${missing.join(" & ")}, ~30 MB each) is not downloaded yet. Please go to Home → Settings → Offline Text Translation Models and download it.`
    );
  }

  const translated = await nativeMod.translateText(clean, src, params.targetLang, false);
  if (db && translated.trim()) {
    await db.runAsync(
      `INSERT OR REPLACE INTO user_translation_cache (cache_key, target_lang, translated_text)
       VALUES (?, ?, ?)`,
      [cacheKey, params.targetLang, translated]
    );
  }
  return { translated, fromCache: false };
}

export async function getDownloadedTranslationModels(): Promise<OfflineTranslateLang[]> {
  const nativeMod = getNativeTranslator();
  if (!nativeMod) return [];
  const raw = await nativeMod.getDownloadedModels();
  return raw.filter((x): x is OfflineTranslateLang =>
    x === "ar" || x === "en" || x === "hi" || x === "ur"
  );
}

export async function downloadTranslationModel(lang: OfflineTranslateLang): Promise<boolean> {
  const nativeMod = getNativeTranslator();
  if (!nativeMod) {
    throw new Error("Offline ML Kit models can be downloaded in the Android APK/AAB build.");
  }
  return nativeMod.downloadModel(lang);
}

export async function deleteTranslationModel(lang: OfflineTranslateLang): Promise<boolean> {
  const nativeMod = getNativeTranslator();
  if (!nativeMod) return false;
  return nativeMod.deleteModel(lang);
}
