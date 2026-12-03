import * as SQLite from "expo-sqlite";
import * as FileSystem from "expo-file-system";
import { Asset } from "expo-asset";
import { Platform } from "react-native";
import {
  EXTRA_BOOKS,
  ExtraBookKey,
  HADITH_BOOK_MAP,
  HADITH_BOOKS,
  TAFSEERS,
  TRANSLATIONS,
} from "./catalog";
import { buildSearchWhere } from "../utils/formatters";
import {
  getHindiAyah,
  getHindiSurahMap,
  getIstilahatChapters,
  getIstilahatItems,
  KNOWLEDGE_DB_BYTES,
  KNOWLEDGE_DB_FILENAME,
  KNOWLEDGE_REMOTE_URL,
  resetKnowledgeDbPromise,
} from "./knowledgeDb";
import {
  getPackMissingMessage,
  OfflinePackKey,
  OfflinePackRequiredError,
} from "./packErrors";

export { getPackMissingMessage, OfflinePackKey, OfflinePackRequiredError };

export interface SurahRow {
  SurahNumber: number;
  AyahCount: number;
  StartAyahNumber: number;
  NameArabic: string;
  NameEnglish: string;
  NameMeaning: string;
  Type: string;
  RevelationOrder: number;
  RukuCount: number;
}

export interface ParahRow {
  ParahNumber: number;
  Parah: string;
  NameEnglish: string;
  AyahCount: number;
}

export interface AyahHadithLink {
  book_table: string;
  book_name: string;
  book_urdu: string;
  hadith_number: number;
  match_source: string;
  confidence_score: number;
  evidence: string | null;
}

export interface AyahViewRow {
  SurahNumber: number;
  AyahNumber: number;
  AyahTextQalam: string;
  AyahTextMuhammadi: string;
  AyahTextPdms: string;
  AyahTextPlain: string;
  ParahNumber: number;
  Ruku: number;
  Sajda: number;
  T1Text: string | null;
  T2Text: string | null;
  TafseerText: string | null;
  UrduAudioText?: string | null;
  HindiAudioText?: string | null;
  EnglishAudioText?: string | null;
  hadithLinks: AyahHadithLink[];
}

export interface HadithRow {
  Id: number;
  HadithNumber: number;
  ChapterId: number;
  Chapter: string | null;
  Sanad: string | null;
  Arabic: string | null;
  Urdu: string | null;
  English: string | null;
  BookTable?: string;
  BookName?: string;
  BookUrdu?: string;
}

export interface HadithChapterRow {
  Id: number;
  Topic: string;
  HadithCount: number | null;
}

export interface AttachedHadithFull extends AyahHadithLink, HadithRow { }

export interface AyahDeepDetail {
  surah: SurahRow;
  ayah: {
    SurahNumber: number;
    AyahNumber: number;
    AyahTextQalam: string;
    AyahTextMuhammadi: string;
    AyahTextPdms: string;
    AyahTextPlain: string;
    ParahNumber: number;
    Ruku: number;
    Sajda: number;
  };
  translations: Record<string, string | null>;
  words: { Word: number; Arabic: string; English: string }[];
  tafsirs: {
    table: string;
    name: string;
    urdu: string;
    author: string;
    lang: "ur" | "en";
    translation: string | null;
    tafseer: string | null;
  }[];
  hadiths: AttachedHadithFull[];
}

export interface DuaRow {
  id: number;
  book: string;
  title: string;
  intro: string | null;
  arabic_text: string;
  translation: string;
  virtues: string | null;
}

export interface LibraryItemRow {
  Id: number;
  Book?: string;
  Chapter?: string;
  Title?: string;
  Text: string;
}

export interface UserBookmarkRow {
  id: number;
  collection_name: string;
  item_type: string;
  ref_key: string;
  title: string;
  subtitle: string | null;
  note: string | null;
  created_at: string;
}

export interface UserCollectionRow {
  id: number;
  name: string;
  count: number;
  created_at: string;
}

export interface UserNoteRow {
  id: number;
  item_type: string;
  ref_key: string;
  title: string;
  note: string;
  updated_at: string;
}

export interface UserLastReadRow {
  id: number;
  slot_key: string;
  item_type: string;
  ref_key: string;
  title: string;
  subtitle: string | null;
  updated_at: string;
}

export interface DuaCategoryRow {
  id: number;
  book: string;
  count: number;
}

export interface LibraryChapterRow {
  key: string;
  title: string;
  subTitle?: string;
  count: number;
  firstId?: number;
}

export interface HomeMoments {
  ayah: {
    SurahNumber: number;
    AyahNumber: number;
    AyahTextQalam: string;
    SurahEnglish: string;
    SurahArabic: string;
    TranslationUrdu: string;
    TranslationEnglish: string;
    TranslationHindi?: string;
    HadithCount: number;
  };
  hadith: HadithRow;
  zikr: DuaRow;
  stats: {
    totalHadiths: number;
    totalAyahs: number;
    totalLinks: number;
    linkedAyahs: number;
  };
}

const HADITH_1_SET = new Set([
  "bukhari",
  "muslim",
  "abudawood",
  "nasai",
  "tirmidhi",
  "ibnemaaja",
  "mishkaat",
  "motahimammalik",
  "shamail",
  "maarifulhadith",
  "silsila_sahiha",
]);

export interface DbInitProgress {
  percent: number;
  corePercent: number;
  stage: string;
  loadedMB: number;
  totalMB: number;
  coreReady: boolean;
  hadith1Ready: boolean;
  hadith2Ready: boolean;
  allReady: boolean;
}

const SHARD_BYTES: Record<DbShard, number> = {
  core: 57462784,
  hadith1: 200859648,
  hadith2: 261865472,
};
const TAFSEER_LIB_FILENAME = "bayan_tafseer_library.db";
const TAFSEER_LIB_BYTES = 179191808;
const TOTAL_ALL_BYTES = SHARD_BYTES.core + SHARD_BYTES.hadith1 + SHARD_BYTES.hadith2;

type DbShard = "core" | "hadith1" | "hadith2";
const shardPromises: Partial<Record<DbShard, Promise<SQLite.SQLiteDatabase>>> = {};
const shardBytesDone: Record<DbShard, number> = { core: 0, hadith1: 0, hadith2: 0 };
const shardReady: Record<DbShard, boolean> = { core: false, hadith1: false, hadith2: false };
let currentStage = "Preparing databases...";
const progressListeners = new Set<(p: DbInitProgress) => void>();

export function getDbProgress(): DbInitProgress {
  const totalLoaded = shardBytesDone.core + shardBytesDone.hadith1 + shardBytesDone.hadith2;
  const percent = Math.min(100, Math.max(0, Math.round((totalLoaded / TOTAL_ALL_BYTES) * 100)));
  const corePercent = Math.min(100, Math.max(0, Math.round((shardBytesDone.core / SHARD_BYTES.core) * 100)));
  return {
    percent,
    corePercent,
    stage: currentStage,
    loadedMB: Math.round(totalLoaded / (1024 * 1024)),
    totalMB: Math.round(TOTAL_ALL_BYTES / (1024 * 1024)),
    coreReady: shardReady.core,
    hadith1Ready: shardReady.hadith1,
    hadith2Ready: shardReady.hadith2,
    allReady: shardReady.core && shardReady.hadith1 && shardReady.hadith2,
  };
}

function emitProgress(): void {
  const snap = getDbProgress();
  for (const fn of progressListeners) {
    fn(snap);
  }
}

export function subscribeDbProgress(listener: (p: DbInitProgress) => void): () => void {
  progressListeners.add(listener);
  listener(getDbProgress());
  return () => {
    progressListeners.delete(listener);
  };
}

const PACK_BASE_URL = "https://github.com/Sameer-Malik20/bayan-offline-packs/releases/download/v1.0.0";

async function openShard(
  shard: DbShard,
  filename: string,
  moduleIdOrUrl: number | string,
  label: string
): Promise<SQLite.SQLiteDatabase> {
  const existing = shardPromises[shard];
  if (existing) return existing;

  const expected = SHARD_BYTES[shard];

  const p = (async () => {
    if (Platform.OS === "web") {
      throw new Error(
        "Offline SQLite bundle runs natively on Android/iOS via expo-sqlite. Use Android/iOS dev build or APK."
      );
    }
    const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
    const targetPath = `${sqliteDir}/${filename}`;
    const partPath = `${targetPath}.part`;
    const dirInfo = await FileSystem.getInfoAsync(sqliteDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });
    }

    const dbInfo = await FileSystem.getInfoAsync(targetPath);
    if (dbInfo.exists && (dbInfo.size ?? 0) >= expected * 0.98) {
      shardBytesDone[shard] = expected;
      shardReady[shard] = true;
      currentStage = `${label} ready`;
      emitProgress();
      return SQLite.openDatabaseAsync(filename);
    }

    // Remove incomplete file if a previous copy was interrupted
    if (dbInfo.exists) {
      await FileSystem.deleteAsync(targetPath, { idempotent: true });
    }

    if (typeof moduleIdOrUrl === "string") {
      throw new OfflinePackRequiredError(shard, label);
    } else {
      currentStage = `Preparing ${label}...`;
      emitProgress();
      const asset = Asset.fromModule(moduleIdOrUrl);
      if (asset.localUri) {
        await FileSystem.copyAsync({ from: asset.localUri, to: targetPath });
        shardBytesDone[shard] = expected;
      } else if (asset.uri && /^https?:\/\//i.test(asset.uri)) {
        let lastEmit = 0;
        const resumable = FileSystem.createDownloadResumable(
          asset.uri,
          partPath,
          {},
          (dp) => {
            const totalExp = dp.totalBytesExpectedToWrite > 0 ? dp.totalBytesExpectedToWrite : expected;
            const clamped = Math.min(expected, Math.round((dp.totalBytesWritten / totalExp) * expected));
            shardBytesDone[shard] = clamped;
            const now = Date.now();
            if (now - lastEmit > 120 || clamped >= expected) {
              lastEmit = now;
              emitProgress();
            }
          }
        );
        const res = await resumable.downloadAsync();
        if (!res?.uri) {
          throw new Error(`Failed to download ${filename}`);
        }
        await FileSystem.moveAsync({ from: res.uri, to: targetPath });
        shardBytesDone[shard] = expected;
      } else {
        await asset.downloadAsync();
        if (!asset.localUri) {
          throw new Error(`Failed to resolve bundled ${filename} asset URI.`);
        }
        await FileSystem.copyAsync({ from: asset.localUri, to: targetPath });
        shardBytesDone[shard] = expected;
      }
    }

    shardReady[shard] = true;
    currentStage = `${label} ready`;
    emitProgress();
    return SQLite.openDatabaseAsync(filename);
  })().catch((err) => {
    delete shardPromises[shard];
    throw err;
  });

  shardPromises[shard] = p;
  return p;
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  return openShard("core", "bayan_quran_dua.db", require("../../assets/db/bayan_quran_dua.db"), "Quran & Dua/Azkaar");
}

export async function getHadithDb(bookTable: string): Promise<SQLite.SQLiteDatabase> {
  if (HADITH_1_SET.has(bookTable)) {
    return openShard("hadith1", "bayan_hadith_1.db", `${PACK_BASE_URL}/bayan_hadith_1.db`, "Hadith Part 1 (Bukhari–Silsila)");
  }
  return openShard("hadith2", "bayan_hadith_2.db", `${PACK_BASE_URL}/bayan_hadith_2.db`, "Hadith Part 2 (Ahmad–Kanz)");
}

export interface RijalNarratorRow {
  id: number;
  full_name: string;
  norm_name: string;
  kunya: string;
  grade_en: string;
  grade_ar: string;
  tabaqat: string;
  death: string;
  city: string;
  laqab: string;
  nasab: string;
  dhahabi: string;
  is_mudallis: number;
  rank_score: number;
  matched_norm?: string;
}

const lazyDbPromises: Record<string, Promise<SQLite.SQLiteDatabase> | null> = {};

async function openLazyRemoteDb(
  filename: string,
  expectedBytes: number,
  packKey: OfflinePackKey,
  packLabel: string
): Promise<SQLite.SQLiteDatabase> {
  const existing = lazyDbPromises[filename];
  if (existing) return existing;

  const p = (async () => {
    if (Platform.OS === "web") {
      throw new Error(`Offline ${filename} runs natively on Android/iOS.`);
    }
    const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
    const targetPath = `${sqliteDir}/${filename}`;
    const dbInfo = await FileSystem.getInfoAsync(targetPath);
    if (!dbInfo.exists || (dbInfo.size ?? 0) < expectedBytes * 0.9) {
      throw new OfflinePackRequiredError(packKey, packLabel);
    }
    return SQLite.openDatabaseAsync(filename);
  })().catch((err) => {
    lazyDbPromises[filename] = null;
    throw err;
  });

  lazyDbPromises[filename] = p;
  return p;
}

const RIJAL_DB_BYTES = 90315776;

export async function getRijalDb(): Promise<SQLite.SQLiteDatabase> {
  return openLazyRemoteDb("bayan_rijal.db", RIJAL_DB_BYTES, "rijal", "Asma-ur-Rijal (115,735 Narrators)");
}

export async function lookupRijalByNormNames(
  normNames: string[]
): Promise<Map<string, RijalNarratorRow>> {
  const out = new Map<string, RijalNarratorRow>();
  if (normNames.length === 0 || Platform.OS === "web") return out;
  const db = await getRijalDb();
  const placeholders = normNames.map(() => "?").join(",");
  const rows = await db.getAllAsync<RijalNarratorRow & { is_primary: number }>(
    `SELECT nn.norm_name AS matched_norm, nn.is_primary,
            n.id, n.full_name, n.norm_name, n.kunya, n.grade_en, n.grade_ar,
            n.tabaqat, n.death, n.city, n.laqab, n.nasab, n.dhahabi, n.is_mudallis, n.rank_score
     FROM narrator_names nn
     JOIN narrators n ON n.id = nn.narrator_id
     WHERE nn.norm_name IN (${placeholders})`,
    normNames
  );
  const bestScore = new Map<string, number>();
  for (const r of rows) {
    const key = r.matched_norm ?? r.norm_name;
    const score = r.is_primary * 100000 + r.rank_score;
    const prev = bestScore.get(key);
    if (prev === undefined || score > prev) {
      bestScore.set(key, score);
      out.set(key, r);
    }
  }
  return out;
}

export interface HadithSharhInfo {
  sourceName: string;
  sharhText: string;
  grade: string | null;
}

const SHARH_DB_BYTES = 121980000;

export async function getSharhDb(): Promise<SQLite.SQLiteDatabase> {
  return openLazyRemoteDb(
    "bayan_sharh_v2.db",
    SHARH_DB_BYTES,
    "sharh",
    "Hadith Sharh & Usool (15.6k + 2 Books)"
  );
}

export async function getTafseerLibDb(): Promise<SQLite.SQLiteDatabase> {
  return openLazyRemoteDb(
    TAFSEER_LIB_FILENAME,
    TAFSEER_LIB_BYTES,
    "tafseerLib",
    "12 Tafseers & Islamic Library (Seerah, Fiqh, Tareekh)"
  );
}

export async function getTafseerLibDbOptional(): Promise<SQLite.SQLiteDatabase | null> {
  if (Platform.OS === "web") return null;
  if (lazyDbPromises[TAFSEER_LIB_FILENAME]) {
    try {
      return await lazyDbPromises[TAFSEER_LIB_FILENAME];
    } catch {
      return null;
    }
  }
  const info = await FileSystem.getInfoAsync(`${FileSystem.documentDirectory}SQLite/${TAFSEER_LIB_FILENAME}`);
  if (!info.exists || (info.size ?? 0) < TAFSEER_LIB_BYTES * 0.9) {
    return null;
  }
  return getTafseerLibDb();
}

export interface OfflinePackStatus {
  key: OfflinePackKey;
  label: string;
  filename: string;
  sizeMB: number;
  downloaded: boolean;
}

const OFFLINE_PACK_SPECS: {
  key: OfflinePackKey;
  label: string;
  filename: string;
  expectedBytes: number;
  remoteFile: string;
}[] = [
    { key: "core", label: "Quran & Dua / Azkaar (Bundled)", filename: "bayan_quran_dua.db", expectedBytes: SHARD_BYTES.core, remoteFile: "bayan_quran_dua.db" },
    { key: "tafseerLib", label: "12 Tafseers & Islamic Library (Seerah, Fiqh, Tareekh)", filename: TAFSEER_LIB_FILENAME, expectedBytes: TAFSEER_LIB_BYTES, remoteFile: TAFSEER_LIB_FILENAME },
    { key: "knowledge", label: "Science, Non-Muslim Q&A & Istilahat", filename: KNOWLEDGE_DB_FILENAME, expectedBytes: KNOWLEDGE_DB_BYTES, remoteFile: KNOWLEDGE_DB_FILENAME },
    { key: "hadith1", label: "Hadith Part 1 (Bukhari–Silsila)", filename: "bayan_hadith_1.db", expectedBytes: SHARD_BYTES.hadith1, remoteFile: "bayan_hadith_1.db" },
    { key: "hadith2", label: "Hadith Part 2 (Ahmad–Kanz)", filename: "bayan_hadith_2.db", expectedBytes: SHARD_BYTES.hadith2, remoteFile: "bayan_hadith_2.db" },
    { key: "rijal", label: "Asma-ur-Rijal (115,735 Narrators)", filename: "bayan_rijal.db", expectedBytes: RIJAL_DB_BYTES, remoteFile: "bayan_rijal.db" },
    { key: "sharh", label: "Hadith Sharh & Usool (15.6k + 2 Books)", filename: "bayan_sharh_v2.db", expectedBytes: SHARH_DB_BYTES, remoteFile: "bayan_sharh.db" },
  ];

export async function getOfflinePacksStatus(): Promise<OfflinePackStatus[]> {
  if (Platform.OS === "web") {
    return OFFLINE_PACK_SPECS.map((s) => ({
      key: s.key,
      label: s.label,
      filename: s.filename,
      sizeMB: Math.round(s.expectedBytes / (1024 * 1024)),
      downloaded: false,
    }));
  }
  const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
  const out: OfflinePackStatus[] = [];
  for (const s of OFFLINE_PACK_SPECS) {
    const info = await FileSystem.getInfoAsync(`${sqliteDir}/${s.filename}`);
    const downloaded = Boolean(info.exists && (info.size ?? 0) >= s.expectedBytes * 0.9);
    out.push({
      key: s.key,
      label: s.label,
      filename: s.filename,
      sizeMB: Math.round(s.expectedBytes / (1024 * 1024)),
      downloaded,
    });
  }
  return out;
}

export async function downloadOfflinePack(
  key: OfflinePackKey,
  onProgress?: (pct: number) => void
): Promise<void> {
  const spec = OFFLINE_PACK_SPECS.find((s) => s.key === key);
  if (!spec || Platform.OS === "web") return;
  if (key === "core") {
    await getDatabase();
    onProgress?.(100);
    return;
  }
  const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
  const targetPath = `${sqliteDir}/${spec.filename}`;
  const partPath = `${targetPath}.part`;
  const dirInfo = await FileSystem.getInfoAsync(sqliteDir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });
  }
  const info = await FileSystem.getInfoAsync(targetPath);
  if (info.exists && (info.size ?? 0) >= spec.expectedBytes * 0.9) {
    onProgress?.(100);
    return;
  }
  if (info.exists) {
    await FileSystem.deleteAsync(targetPath, { idempotent: true });
  }
  const downloadUrl = key === "knowledge" ? KNOWLEDGE_REMOTE_URL : `${PACK_BASE_URL}/${spec.remoteFile}`;
  const resumable = FileSystem.createDownloadResumable(
    downloadUrl,
    partPath,
    {},
    (dp) => {
      const totalExp = dp.totalBytesExpectedToWrite > 0 ? dp.totalBytesExpectedToWrite : spec.expectedBytes;
      const pct = Math.min(99, Math.max(0, Math.round((dp.totalBytesWritten / totalExp) * 100)));
      onProgress?.(pct);
    }
  );
  const res = await resumable.downloadAsync();
  if (!res?.uri) throw new Error(`Failed to download ${spec.filename}`);
  await FileSystem.moveAsync({ from: res.uri, to: targetPath });

  if (key === "knowledge") {
    resetKnowledgeDbPromise();
  } else if (key === "hadith1" || key === "hadith2") {
    delete shardPromises[key];
    shardBytesDone[key] = SHARD_BYTES[key];
    shardReady[key] = true;
    currentStage = `${spec.label} ready`;
    emitProgress();
  } else {
    lazyDbPromises[spec.filename] = null;
  }
  onProgress?.(100);
}

export async function getHadithSharhAndGrade(
  bookTable: string,
  hadithNumber: number
): Promise<HadithSharhInfo | null> {
  if (!bookTable || Platform.OS === "web") return null;
  const db = await getSharhDb();
  const [sharhRow, gradeRow] = await Promise.all([
    db.getFirstAsync<{ source_name: string; sharh_text: string }>(
      "SELECT source_name, sharh_text FROM hadith_sharh WHERE book_table = ? AND hadith_number = ? LIMIT 1",
      [bookTable, hadithNumber]
    ),
    db.getFirstAsync<{ grade: string }>(
      "SELECT grade FROM hadith_grades WHERE book_table = ? AND hadith_number = ? LIMIT 1",
      [bookTable, hadithNumber]
    ),
  ]);
  if (!sharhRow && !gradeRow) return null;
  return {
    sourceName: sharhRow?.source_name ?? "",
    sharhText: sharhRow?.sharh_text ?? "",
    grade: gradeRow?.grade ?? null,
  };
}

export interface UsoolBookEntry {
  topicKey: string;
  bookName: string;
  sectionTitle: string;
  content: string;
}

export async function getUsoolBookSections(
  topicKeys: string[]
): Promise<Record<string, UsoolBookEntry[]>> {
  const out: Record<string, UsoolBookEntry[]> = {};
  if (topicKeys.length === 0 || Platform.OS === "web") return out;
  const db = await getSharhDb();
  const placeholders = topicKeys.map(() => "?").join(",");
  const rows = await db.getAllAsync<{
    topic_key: string;
    book_name: string;
    section_title: string;
    content: string;
  }>(
    `SELECT topic_key, book_name, section_title, content
     FROM usool_books
     WHERE topic_key IN (${placeholders})`,
    topicKeys
  );
  for (const r of rows) {
    if (!out[r.topic_key]) out[r.topic_key] = [];
    out[r.topic_key].push({
      topicKey: r.topic_key,
      bookName: r.book_name,
      sectionTitle: r.section_title,
      content: r.content,
    });
  }
  return out;
}

let userTablesReady = false;

export async function ensureUserTables(): Promise<void> {
  if (userTablesReady) return;
  const db = await getDatabase();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_collections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS user_bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      collection_name TEXT NOT NULL DEFAULT 'Favorites',
      item_type TEXT NOT NULL,
      ref_key TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS user_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_type TEXT NOT NULL,
      ref_key TEXT NOT NULL,
      title TEXT NOT NULL,
      note TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(item_type, ref_key)
    );
    CREATE TABLE IF NOT EXISTS user_last_read (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slot_key TEXT NOT NULL UNIQUE,
      item_type TEXT NOT NULL,
      ref_key TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS user_app_state (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    INSERT OR IGNORE INTO user_collections (name) VALUES ('Favorites');
    INSERT OR IGNORE INTO user_collections (name) VALUES ('Daily Study');
  `);
  userTablesReady = true;
}

export async function getAppStateFlag(key: string): Promise<string | null> {
  if (Platform.OS === "web") return null;
  await ensureUserTables();
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM user_app_state WHERE key = ? LIMIT 1",
    [key]
  );
  return row?.value ?? null;
}

export async function setAppStateFlag(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") return;
  await ensureUserTables();
  const db = await getDatabase();
  await db.runAsync(
    "INSERT OR REPLACE INTO user_app_state (key, value) VALUES (?, ?)",
    [key, value]
  );
}

export async function initCoreDatabase(): Promise<void> {
  await getDatabase();
  await ensureUserTables();
}

export async function initRemainingDatabasesInBackground(): Promise<void> {
  if (Platform.OS === "web") return;
  const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
  const [h1Info, h2Info] = await Promise.all([
    FileSystem.getInfoAsync(`${sqliteDir}/bayan_hadith_1.db`),
    FileSystem.getInfoAsync(`${sqliteDir}/bayan_hadith_2.db`),
  ]);
  if (h1Info.exists && (h1Info.size ?? 0) >= SHARD_BYTES.hadith1 * 0.98) {
    await getHadithDb("bukhari");
  }
  if (h2Info.exists && (h2Info.size ?? 0) >= SHARD_BYTES.hadith2 * 0.98) {
    await getHadithDb("musnadahmad");
  }
}

export async function initAllDatabases(): Promise<void> {
  await getDatabase();
  await getHadithDb("bukhari");
  await getHadithDb("musnadahmad");
}

const HINDI_TRANS_COLS = new Set(["HindiNadwi", "HindiFarooq"]);
const VALID_TRANS_COLS = new Set(TRANSLATIONS.filter((t) => !HINDI_TRANS_COLS.has(t.col)).map((t) => t.col));
const VALID_TAFSEER_TABLES = new Set(TAFSEERS.map((t) => t.table));

export async function getHomeMoments(): Promise<HomeMoments> {
  const db = await getDatabase();
  const randomAyahId = Math.floor(Math.random() * 6235) + 1;

  const ayah = await db.getFirstAsync<{
    SurahNumber: number;
    AyahNumber: number;
    AyahTextQalam: string;
    SurahEnglish: string;
    SurahArabic: string;
    TranslationUrdu: string;
    TranslationEnglish: string;
  }>(
    `SELECT a.SurahNumber, a.AyahNumber, a.AyahTextQalam,
            s.NameEnglish AS SurahEnglish, s.NameArabic AS SurahArabic,
            t.Maududi AS TranslationUrdu, t.SaheehInternational AS TranslationEnglish
     FROM ayah a
     LEFT JOIN surah s ON s.SurahNumber = a.SurahNumber
     LEFT JOIN translations t ON t.SurahNumber = a.SurahNumber AND t.AyahNumber = a.AyahNumber
     WHERE a.Id = ?`,
    [randomAyahId]
  );

  const tlDb = await getTafseerLibDbOptional();
  const linkRow =
    ayah && tlDb
      ? await tlDb.getFirstAsync<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM ayah_hadith_links WHERE surah_number = ? AND ayah_number = ?",
        [ayah.SurahNumber, ayah.AyahNumber]
      )
      : { cnt: 0 };

  let hadith: HadithRow | null = null;
  if (shardReady.hadith1) {
    const h1Db = await getHadithDb("mishkaat");
    hadith =
      (await h1Db.getFirstAsync<HadithRow>(
        `SELECT Id, HadithNumber, ChapterId, Chapter, Sanad, Arabic, Urdu, '' AS English,
                'mishkaat' AS BookTable, 'Mishkaat' AS BookName, 'مشکوٰۃ المصابیح' AS BookUrdu
         FROM mishkaat WHERE Sanad = 'صحیح' ORDER BY RANDOM() LIMIT 1`
      )) ||
      (await h1Db.getFirstAsync<HadithRow>(
        `SELECT Id, HadithNumber, ChapterId, Chapter, Sanad, Arabic, Urdu, English,
                'bukhari' AS BookTable, 'Sahih Bukhari' AS BookName, 'صحیح بخاری' AS BookUrdu
         FROM bukhari ORDER BY RANDOM() LIMIT 1`
      ));
  }

  const zikr = await db.getFirstAsync<DuaRow>(
    "SELECT id, book, title, intro, arabic_text, translation, virtues FROM dua ORDER BY RANDOM() LIMIT 1"
  );

  const hindiAyah = ayah ? await getHindiAyah(ayah.SurahNumber, ayah.AyahNumber) : null;

  const linkStats = tlDb
    ? await tlDb.getFirstAsync<{ total: number; ayahs: number }>(
      "SELECT COUNT(*) AS total, COUNT(DISTINCT surah_number || ':' || ayah_number) AS ayahs FROM ayah_hadith_links"
    )
    : { total: 5423, ayahs: 1314 };

  return {
    ayah: {
      SurahNumber: ayah?.SurahNumber ?? 1,
      AyahNumber: ayah?.AyahNumber ?? 1,
      AyahTextQalam: ayah?.AyahTextQalam ?? "",
      SurahEnglish: ayah?.SurahEnglish ?? "Al-Faatiha",
      SurahArabic: ayah?.SurahArabic ?? "الفاتحة",
      TranslationUrdu: ayah?.TranslationUrdu ?? "",
      TranslationEnglish: ayah?.TranslationEnglish ?? "",
      TranslationHindi: hindiAyah?.HindiNadwi ?? hindiAyah?.HindiFarooq ?? "",
      HadithCount: linkRow?.cnt ?? 0,
    },
    hadith: hadith ?? {
      Id: 0,
      HadithNumber: 0,
      ChapterId: 0,
      Chapter: "",
      Sanad: "",
      Arabic: "",
      Urdu: shardReady.hadith1 ? "" : "Hadith database background me initialize ho raha hai...",
      English: "",
      BookTable: "bukhari",
      BookName: shardReady.hadith1 ? "Sahih Bukhari" : "Syncing Hadith DB",
      BookUrdu: "صحیح بخاری",
    },
    zikr: zikr ?? {
      id: 1,
      book: "Azkaar",
      title: "",
      intro: null,
      arabic_text: "",
      translation: "",
      virtues: null,
    },
    stats: {
      totalHadiths: 196953,
      totalAyahs: 6236,
      totalLinks: linkStats?.total ?? 5423,
      linkedAyahs: linkStats?.ayahs ?? 1314,
    },
  };
}

export async function getSurahs(): Promise<SurahRow[]> {
  const db = await getDatabase();
  return db.getAllAsync<SurahRow>(
    "SELECT SurahNumber, AyahCount, StartAyahNumber, NameArabic, NameEnglish, NameMeaning, Type, RevelationOrder, RukuCount FROM surah ORDER BY SurahNumber"
  );
}

export async function getParahs(): Promise<ParahRow[]> {
  const db = await getDatabase();
  return db.getAllAsync<ParahRow>(
    "SELECT ParahNumber, Parah, NameEnglish, AyahCount FROM parah ORDER BY ParahNumber"
  );
}

export async function getSurahAyahs(
  surahNumber: number,
  trans1Col: string,
  trans2Col: string,
  tafseerTable: string
): Promise<{ ayahs: AyahViewRow[]; intros: { Heading: string; Text: string }[] }> {
  const db = await getDatabase();
  const c1 = VALID_TRANS_COLS.has(trans1Col) ? trans1Col : "Maududi";
  const c2 = VALID_TRANS_COLS.has(trans2Col) ? trans2Col : "SaheehInternational";
  const tf = VALID_TAFSEER_TABLES.has(tafseerTable) ? tafseerTable : "ibnekaseer";

  const [rows, hindiMap, tlDb] = await Promise.all([
    db.getAllAsync<Omit<AyahViewRow, "hadithLinks" | "HindiAudioText" | "TafseerText">>(
      `SELECT a.SurahNumber, a.AyahNumber, a.AyahTextQalam, a.AyahTextMuhammadi, a.AyahTextPdms, a.AyahTextPlain,
              a.ParahNumber, a.Ruku, a.Sajda,
              t."${c1}" AS T1Text, t."${c2}" AS T2Text,
              t.Maududi AS UrduAudioText, t.SaheehInternational AS EnglishAudioText
       FROM ayah a
       LEFT JOIN translations t ON t.SurahNumber = a.SurahNumber AND t.AyahNumber = a.AyahNumber
       WHERE a.SurahNumber = ?
       ORDER BY a.AyahNumber ASC`,
      [surahNumber]
    ),
    getHindiSurahMap(surahNumber),
    getTafseerLibDbOptional(),
  ]);

  const tfByAyah = new Map<number, string | null>();
  const byAyah = new Map<number, AyahHadithLink[]>();
  const tfMeta = TAFSEERS.find((x) => x.table === tf);
  let intros: { Heading: string; Text: string }[] = [];

  if (tlDb) {
    const [tfRows, linkRows, introRows] = await Promise.all([
      tlDb.getAllAsync<{ AyahNumber: number; Tafseer: string | null }>(
        `SELECT AyahNumber, Tafseer FROM "${tf}" WHERE SurahNumber = ?`,
        [surahNumber]
      ),
      tlDb.getAllAsync<{
        ayah_number: number;
        book_table: string;
        hadith_number: number;
        match_source: string;
        confidence_score: number;
        evidence: string | null;
      }>(
        `SELECT ayah_number, book_table, hadith_number, match_source, confidence_score, evidence
         FROM ayah_hadith_links
         WHERE surah_number = ?
         ORDER BY confidence_score DESC, book_table, hadith_number`,
        [surahNumber]
      ),
      tfMeta?.introTable
        ? tlDb.getAllAsync<{ Heading: string; Text: string }>(
          `SELECT Heading, Text FROM "${tfMeta.introTable}" WHERE SurahNumber = ? ORDER BY Id`,
          [surahNumber]
        )
        : Promise.resolve([]),
    ]);

    for (const tr of tfRows) tfByAyah.set(tr.AyahNumber, tr.Tafseer);
    for (const lr of linkRows) {
      const bmeta = HADITH_BOOK_MAP[lr.book_table];
      const list = byAyah.get(lr.ayah_number) ?? [];
      list.push({
        book_table: lr.book_table,
        book_name: bmeta?.name ?? lr.book_table,
        book_urdu: bmeta?.urdu ?? "",
        hadith_number: lr.hadith_number,
        match_source: lr.match_source,
        confidence_score: lr.confidence_score,
        evidence: lr.evidence,
      });
      byAyah.set(lr.ayah_number, list);
    }
    intros = introRows;
  }

  return {
    ayahs: rows.map((r) => {
      const hi = hindiMap.get(r.AyahNumber);
      const t1Resolved =
        trans1Col === "HindiNadwi"
          ? hi?.HindiNadwi ?? r.T1Text
          : trans1Col === "HindiFarooq"
            ? hi?.HindiFarooq ?? r.T1Text
            : r.T1Text;
      const t2Resolved =
        trans2Col === "HindiNadwi"
          ? hi?.HindiNadwi ?? r.T2Text
          : trans2Col === "HindiFarooq"
            ? hi?.HindiFarooq ?? r.T2Text
            : r.T2Text;
      return {
        ...r,
        TafseerText: tfByAyah.get(r.AyahNumber) ?? null,
        T1Text: t1Resolved,
        T2Text: t2Resolved,
        HindiAudioText: hi?.HindiNadwi ?? hi?.HindiFarooq ?? null,
        hadithLinks: byAyah.get(r.AyahNumber) ?? [],
      };
    }),
    intros,
  };
}

export async function getParahStartSurah(parahNumber: number): Promise<{ SurahNumber: number; AyahNumber: number }> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ SurahNumber: number; AyahNumber: number }>(
    "SELECT SurahNumber, AyahNumber FROM ayah WHERE ParahNumber = ? ORDER BY Id ASC LIMIT 1",
    [parahNumber]
  );
  return row ?? { SurahNumber: 1, AyahNumber: 1 };
}

export async function getAyahDeepDetail(
  surahNumber: number,
  ayahNumber: number
): Promise<AyahDeepDetail | null> {
  const db = await getDatabase();
  const surah = await db.getFirstAsync<SurahRow>(
    "SELECT SurahNumber, AyahCount, StartAyahNumber, NameArabic, NameEnglish, NameMeaning, Type, RevelationOrder, RukuCount FROM surah WHERE SurahNumber = ?",
    [surahNumber]
  );
  const ayah = await db.getFirstAsync<AyahDeepDetail["ayah"]>(
    "SELECT SurahNumber, AyahNumber, AyahTextQalam, AyahTextMuhammadi, AyahTextPdms, AyahTextPlain, ParahNumber, Ruku, Sajda FROM ayah WHERE SurahNumber = ? AND AyahNumber = ?",
    [surahNumber, ayahNumber]
  );
  if (!surah || !ayah) return null;

  const [translationsRow, hindiRow] = await Promise.all([
    db.getFirstAsync<Record<string, string | null>>(
      "SELECT * FROM translations WHERE SurahNumber = ? AND AyahNumber = ?",
      [surahNumber, ayahNumber]
    ),
    getHindiAyah(surahNumber, ayahNumber),
  ]);
  const translations: Record<string, string | null> = {
    ...(translationsRow ?? {}),
    ...(hindiRow ? { HindiNadwi: hindiRow.HindiNadwi, HindiFarooq: hindiRow.HindiFarooq } : {}),
  };

  const words = await db.getAllAsync<{ Word: number; Arabic: string; English: string }>(
    "SELECT Word, Arabic, English FROM words WHERE SurahNumber = ? AND AyahNumber = ? ORDER BY Word",
    [surahNumber, ayahNumber]
  );

  const tlDb = await getTafseerLibDbOptional();
  const tafsirs: AyahDeepDetail["tafsirs"] = [];
  if (tlDb) {
    for (const tf of TAFSEERS) {
      const r = await tlDb.getFirstAsync<{ Translation: string | null; Tafseer: string | null }>(
        `SELECT Translation, Tafseer FROM "${tf.table}" WHERE SurahNumber = ? AND AyahNumber = ?`,
        [surahNumber, ayahNumber]
      );
      if (r) {
        tafsirs.push({
          table: tf.table,
          name: tf.name,
          urdu: tf.urdu,
          author: tf.author,
          lang: tf.lang,
          translation: r.Translation,
          tafseer: r.Tafseer,
        });
      }
    }
  }

  const linkRows = tlDb
    ? await tlDb.getAllAsync<{
      book_table: string;
      hadith_number: number;
      match_source: string;
      confidence_score: number;
      evidence: string | null;
    }>(
      `SELECT book_table, hadith_number, match_source, confidence_score, evidence
         FROM ayah_hadith_links
         WHERE surah_number = ? AND ayah_number = ?
         ORDER BY confidence_score DESC, book_table, hadith_number`,
      [surahNumber, ayahNumber]
    )
    : [];

  const hadiths: AttachedHadithFull[] = [];
  for (const lr of linkRows) {
    const bmeta = HADITH_BOOK_MAP[lr.book_table];
    if (!bmeta) continue;
    const neededShard: DbShard = HADITH_1_SET.has(bmeta.table) ? "hadith1" : "hadith2";
    if (!shardReady[neededShard]) {
      hadiths.push({
        ...lr,
        Id: lr.hadith_number,
        HadithNumber: lr.hadith_number,
        ChapterId: 0,
        Chapter: null,
        Sanad: null,
        Arabic: null,
        Urdu: null,
        English: `Hadith text requires downloading "${neededShard === "hadith1" ? "Hadith Part 1 (Bukhari–Silsila)" : "Hadith Part 2 (Ahmad–Kanz)"}" in Home → Settings → Offline Data Packs.`,
        book_name: bmeta.name,
        book_urdu: bmeta.urdu,
        BookTable: bmeta.table,
        BookName: bmeta.name,
        BookUrdu: bmeta.urdu,
      });
      continue;
    }
    const hdb = await getHadithDb(bmeta.table);
    const enCol = bmeta.hasEnglish ? "English" : "'' AS English";
    const hrow = await hdb.getFirstAsync<HadithRow>(
      `SELECT Id, HadithNumber, ChapterId, Chapter, Sanad, Arabic, Urdu, ${enCol}
       FROM "${bmeta.table}" WHERE HadithNumber = ? LIMIT 1`,
      [lr.hadith_number]
    );
    if (hrow) {
      hadiths.push({
        ...lr,
        ...hrow,
        book_name: bmeta.name,
        book_urdu: bmeta.urdu,
        BookTable: bmeta.table,
        BookName: bmeta.name,
        BookUrdu: bmeta.urdu,
      });
    }
  }

  return { surah, ayah, translations, words, tafsirs, hadiths };
}

export async function getHadithByNumber(
  bookTable: string,
  hadithNumber: number
): Promise<HadithRow | null> {
  const db = await getHadithDb(bookTable);
  const meta = HADITH_BOOK_MAP[bookTable];
  const row = await db.getFirstAsync<HadithRow>(
    `SELECT Id, HadithNumber, ChapterId, Chapter, Sanad, Arabic, Urdu, English
     FROM "${bookTable}" WHERE HadithNumber = ? LIMIT 1`,
    [hadithNumber]
  );
  if (!row) return null;
  return {
    ...row,
    BookTable: bookTable,
    BookName: meta?.name ?? bookTable,
    BookUrdu: meta?.urdu ?? "",
  };
}

export async function getHadithChapters(bookTable: string, query = ""): Promise<HadithChapterRow[]> {
  const b = HADITH_BOOK_MAP[bookTable];
  if (!b) return [];
  const db = await getHadithDb(b.table);
  const q = query.trim();
  const sw = q ? buildSearchWhere(["c.Topic"], q) : null;
  return db.getAllAsync<HadithChapterRow>(
    `SELECT c.Id, c.Topic, c.HadithCount
     FROM "${b.chaptersTable}" c
     LEFT JOIN "${b.table}" h ON h.ChapterId = c.Id
     ${sw ? `WHERE ${sw.where}` : ""}
     GROUP BY c.Id, c.Topic, c.HadithCount
     ORDER BY COALESCE(MIN(h.HadithNumber), 99999999) ASC, COALESCE(MIN(h.Id), 99999999) ASC, c.Id ASC`,
    sw ? sw.params : []
  );
}

export type HadithGradeFilter = "all" | "sahih" | "daif";

export async function getHadithList(
  bookTable: string,
  chapterId: number | null,
  sahihOnlyOrGrade: boolean | HadithGradeFilter,
  offset = 0,
  limit = 25,
  query = "",
  exact = false
): Promise<{ total: number; items: HadithRow[] }> {
  const b = HADITH_BOOK_MAP[bookTable];
  if (!b) return { total: 0, items: [] };
  const db = await getHadithDb(b.table);

  const grade: HadithGradeFilter =
    typeof sahihOnlyOrGrade === "boolean" ? (sahihOnlyOrGrade ? "sahih" : "all") : sahihOnlyOrGrade;

  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (chapterId !== null) {
    clauses.push("ChapterId = ?");
    params.push(chapterId);
  }
  if (grade === "sahih" && b.hasSanad) {
    clauses.push("Sanad = 'صحیح'");
  } else if (grade === "daif" && b.hasSanad) {
    clauses.push("Sanad = 'ضعیف'");
  }
  const q = query.trim();
  if (q) {
    if (/^\d+$/.test(q)) {
      clauses.push("HadithNumber = ?");
      params.push(Number(q));
    } else {
      const cols = ["Urdu", "Chapter", "Arabic", ...(b.hasEnglish ? ["English"] : [])];
      const sw = buildSearchWhere(cols, q, exact);
      clauses.push(sw.where);
      params.push(...sw.params);
    }
  }
  const where = clauses.length ? clauses.join(" AND ") : "1=1";
  const enCol = b.hasEnglish ? "English" : "'' AS English";

  const countRow = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM "${b.table}" WHERE ${where}`,
    params
  );
  const items = await db.getAllAsync<HadithRow>(
    `SELECT Id, HadithNumber, ChapterId, Chapter, Sanad, Arabic, Urdu, ${enCol}
     FROM "${b.table}" WHERE ${where}
     ORDER BY HadithNumber ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return {
    total: countRow?.cnt ?? 0,
    items: items.map((x) => ({ ...x, BookTable: b.table, BookName: b.name, BookUrdu: b.urdu })),
  };
}

export async function getSingleHadith(bookTable: string, hadithNumber: number): Promise<HadithRow | null> {
  const b = HADITH_BOOK_MAP[bookTable];
  if (!b) return null;
  const db = await getHadithDb(b.table);
  const enCol = b.hasEnglish ? "English" : "'' AS English";
  const row = await db.getFirstAsync<HadithRow>(
    `SELECT Id, HadithNumber, ChapterId, Chapter, Sanad, Arabic, Urdu, ${enCol}
     FROM "${b.table}" WHERE HadithNumber = ? LIMIT 1`,
    [hadithNumber]
  );
  return row ? { ...row, BookTable: b.table, BookName: b.name, BookUrdu: b.urdu } : null;
}

export async function resolveHadithTarget(
  bookTable: string,
  hadithNumber: number
): Promise<{ bookTable: string; chapterId: number; chapterTitle: string | null; offset: number; hadithNumber: number } | null> {
  const b = HADITH_BOOK_MAP[bookTable];
  if (!b) return null;
  const db = await getHadithDb(b.table);
  const row = await db.getFirstAsync<{ ChapterId: number; Chapter: string | null }>(
    `SELECT ChapterId, Chapter FROM "${b.table}" WHERE HadithNumber = ? LIMIT 1`,
    [hadithNumber]
  );
  if (!row) return null;
  const posRow = await db.getFirstAsync<{ pos: number }>(
    `SELECT COUNT(*) AS pos FROM "${b.table}" WHERE ChapterId = ? AND HadithNumber < ?`,
    [row.ChapterId, hadithNumber]
  );
  const pos = posRow?.pos ?? 0;
  return {
    bookTable: b.table,
    chapterId: row.ChapterId,
    chapterTitle: row.Chapter,
    offset: Math.floor(pos / 25) * 25,
    hadithNumber,
  };
}

export async function getDuaById(id: number): Promise<DuaRow | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<DuaRow>(
    "SELECT id, book, title, intro, arabic_text, translation, virtues FROM dua WHERE id = ? LIMIT 1",
    [id]
  );
  return row ?? null;
}

export async function resolveLibraryTarget(
  kind: "seerah" | "fiqh" | ExtraBookKey,
  itemId: number
): Promise<{ kind: "seerah" | "fiqh" | ExtraBookKey; subBook: string | null; chapterKey: string; itemId: number } | null> {
  const db = await getTafseerLibDb();
  if (kind === "seerah") {
    const row = await db.getFirstAsync<{ Id: number; Book: string }>(
      "SELECT Id, Book FROM seerahcontent WHERE Id = ? LIMIT 1",
      [itemId]
    );
    return row ? { kind, subBook: row.Book, chapterKey: String(row.Id), itemId: row.Id } : null;
  }
  if (kind === "fiqh") {
    const row = await db.getFirstAsync<{ id: number }>(
      "SELECT id FROM fiqh WHERE id = ? LIMIT 1",
      [itemId]
    );
    return row ? { kind, subBook: null, chapterKey: String(row.id), itemId: row.id } : null;
  }
  if (kind in EXTRA_BOOKS) {
    const row = await db.getFirstAsync<{ Id: number; ch: string }>(
      `SELECT Id, COALESCE(NULLIF(TRIM(Chapter), ''), Title, 'General') AS ch FROM "${kind}" WHERE Id = ? LIMIT 1`,
      [itemId]
    );
    return row ? { kind, subBook: null, chapterKey: row.ch, itemId: row.Id } : null;
  }
  return null;
}

export async function getDuaCategories(query = ""): Promise<DuaCategoryRow[]> {
  const db = await getDatabase();
  const q = query.trim();
  if (!q) {
    return db.getAllAsync<DuaCategoryRow>(
      `SELECT COALESCE(di.id, MIN(d.id)) AS id, d.book AS book, COUNT(d.id) AS count
       FROM dua d
       LEFT JOIN duaindex di ON di.book = d.book
       GROUP BY d.book
       ORDER BY COALESCE(di.sortorder, 999), COALESCE(di.id, 999), d.book`
    );
  }
  const sw = buildSearchWhere(["d.book", "d.title", "d.translation"], q);
  return db.getAllAsync<DuaCategoryRow>(
    `SELECT COALESCE(di.id, MIN(d.id)) AS id, d.book AS book, COUNT(d.id) AS count
     FROM dua d
     LEFT JOIN duaindex di ON di.book = d.book
     WHERE ${sw.where}
     GROUP BY d.book
     ORDER BY COALESCE(di.sortorder, 999), COALESCE(di.id, 999), d.book`,
    sw.params
  );
}

export async function getDuas(book: string | null, query = ""): Promise<DuaRow[]> {
  const db = await getDatabase();
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (book) {
    clauses.push("book = ?");
    params.push(book);
  }
  if (query.trim()) {
    const sw = buildSearchWhere(["title", "arabic_text", "translation", "virtues", "intro"], query);
    clauses.push(sw.where);
    params.push(...sw.params);
  }
  const where = clauses.length ? clauses.join(" AND ") : "1=1";
  return db.getAllAsync<DuaRow>(
    `SELECT id, book, title, intro, arabic_text, translation, virtues FROM dua WHERE ${where} ORDER BY id LIMIT 150`,
    params
  );
}

export async function getSeerahBooks(): Promise<{ Id: number; Name: string }[]> {
  const db = await getTafseerLibDb();
  return db.getAllAsync<{ Id: number; Name: string }>("SELECT Id, Name FROM seerahbooks ORDER BY Id");
}

export type LibraryAllKind = "seerah" | "fiqh" | "usool" | "sharh" | "rijal" | "istilahat" | ExtraBookKey;

const RIJAL_GRADE_LABELS: Record<string, string> = {
  companion: "صحابي (Companions)",
  reliable: "ثقة (Reliable)",
  mostly_reliable: "صدوق / مقبول (Mostly Reliable)",
  weak: "ضعيف (Weak)",
  abandoned: "متروك (Abandoned)",
  fabricator: "كذاب / متهم بالوضع (Fabricator)",
  unknown: "غير مصنف (Unknown)",
};

export async function getLibraryChapters(
  kind: LibraryAllKind,
  subBook: string | null = null,
  query = ""
): Promise<LibraryChapterRow[]> {
  const q = query.trim();

  if (kind === "usool") {
    const sdb = await getSharhDb();
    if (!subBook) {
      const sw = q ? buildSearchWhere(["book_name"], q) : null;
      const rows = await sdb.getAllAsync<{ book_name: string; cnt: number; minId: number }>(
        `SELECT book_name, COUNT(*) AS cnt, MIN(id) AS minId
         FROM usool_library
         ${sw ? `WHERE ${sw.where}` : ""}
         GROUP BY book_name
         ORDER BY minId ASC`,
        sw ? sw.params : []
      );
      return rows.map((r) => ({ key: r.book_name, title: r.book_name, count: r.cnt, firstId: r.minId }));
    }
    const clauses = ["book_name = ?"];
    const params: (string | number)[] = [subBook];
    if (q) {
      const sw = buildSearchWhere(["chapter_title", "content"], q);
      clauses.push(sw.where);
      params.push(...sw.params);
    }
    const rows = await sdb.getAllAsync<{ id: number; chapter_title: string }>(
      `SELECT id, chapter_title FROM usool_library WHERE ${clauses.join(" AND ")} ORDER BY id ASC`,
      params
    );
    return rows.map((r) => ({ key: String(r.id), title: r.chapter_title, subTitle: subBook, count: 1, firstId: r.id }));
  }

  if (kind === "sharh") {
    const sdb = await getSharhDb();
    const sw = q ? buildSearchWhere(["source_name", "book_table"], q) : null;
    const rows = await sdb.getAllAsync<{ book_table: string; source_name: string; cnt: number }>(
      `SELECT book_table, source_name, COUNT(*) AS cnt
       FROM hadith_sharh
       ${sw ? `WHERE ${sw.where}` : ""}
       GROUP BY book_table, source_name
       ORDER BY cnt DESC`,
      sw ? sw.params : []
    );
    return rows.map((r) => ({ key: r.book_table, title: r.source_name, subTitle: r.book_table, count: r.cnt }));
  }

  if (kind === "istilahat") {
    const chaps = await getIstilahatChapters(q);
    return chaps.map((c, idx) => ({
      key: c.category,
      title: c.category,
      count: c.count,
      firstId: idx + 1,
    }));
  }

  if (kind === "rijal") {
    const rdb = await getRijalDb();
    const rows = await rdb.getAllAsync<{ grade_en: string; cnt: number }>(
      `SELECT grade_en, COUNT(*) AS cnt FROM narrators GROUP BY grade_en`
    );
    const order = ["companion", "reliable", "mostly_reliable", "weak", "abandoned", "fabricator", "unknown"];
    rows.sort((a, b) => order.indexOf(a.grade_en) - order.indexOf(b.grade_en));
    return rows
      .map((r) => ({
        key: r.grade_en,
        title: RIJAL_GRADE_LABELS[r.grade_en] ?? r.grade_en,
        count: r.cnt,
      }))
      .filter((r) => !q || r.title.toLowerCase().includes(q.toLowerCase()));
  }

  const db = await getTafseerLibDb();

  if (kind === "seerah") {
    if (!subBook) {
      const sw = q ? buildSearchWhere(["sb.Name"], q) : null;
      const rows = await db.getAllAsync<{ Name: string; cnt: number; minId: number }>(
        `SELECT sb.Name AS Name, COUNT(sc.Id) AS cnt, COALESCE(sb.Id, MIN(sc.Id)) AS minId
         FROM seerahbooks sb
         LEFT JOIN seerahcontent sc ON sc.Book = sb.Name
         ${sw ? `WHERE ${sw.where}` : ""}
         GROUP BY sb.Name
         ORDER BY sb.Id ASC`,
        sw ? sw.params : []
      );
      return rows.map((r) => ({ key: r.Name, title: r.Name, count: r.cnt, firstId: r.minId }));
    }
    const clauses = ["Book = ?"];
    const params: (string | number)[] = [subBook];
    if (q) {
      const sw = buildSearchWhere(["Chapter", "Text"], q);
      clauses.push(sw.where);
      params.push(...sw.params);
    }
    const rows = await db.getAllAsync<{ Id: number; Chapter: string }>(
      `SELECT Id, Chapter FROM seerahcontent WHERE ${clauses.join(" AND ")} ORDER BY Id ASC`,
      params
    );
    return rows.map((r) => ({ key: String(r.Id), title: r.Chapter, subTitle: subBook, count: 1, firstId: r.Id }));
  }

  if (kind === "fiqh") {
    const sw = q ? buildSearchWhere(["Chapter", "Content"], q) : null;
    const rows = await db.getAllAsync<{ id: number; Chapter: string }>(
      `SELECT id, Chapter FROM fiqh ${sw ? `WHERE ${sw.where}` : ""} ORDER BY id ASC`,
      sw ? sw.params : []
    );
    return rows.map((r) => ({ key: String(r.id), title: r.Chapter, count: 1, firstId: r.id }));
  }

  if (kind in EXTRA_BOOKS) {
    const sw = q ? buildSearchWhere(["Chapter", "Title", "Text"], q) : null;
    const rows = await db.getAllAsync<{ Chapter: string; cnt: number; minId: number }>(
      `SELECT COALESCE(NULLIF(TRIM(Chapter), ''), Title, 'General') AS Chapter,
              COUNT(*) AS cnt, MIN(Id) AS minId
       FROM "${kind}"
       ${sw ? `WHERE ${sw.where}` : ""}
       GROUP BY COALESCE(NULLIF(TRIM(Chapter), ''), Title, 'General')
       ORDER BY minId ASC`,
      sw ? sw.params : []
    );
    return rows.map((r) => ({ key: r.Chapter, title: r.Chapter, count: r.cnt, firstId: r.minId }));
  }

  return [];
}

export async function getLibraryItems(
  kind: LibraryAllKind,
  subBook: string | null = null,
  offset = 0,
  limit = 25,
  chapterFilter: string | null = null,
  query = "",
  exact = false
): Promise<{ total: number; items: LibraryItemRow[] }> {
  const q = query.trim();

  if (kind === "usool") {
    const sdb = await getSharhDb();
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (subBook) {
      clauses.push("book_name = ?");
      args.push(subBook);
    }
    if (chapterFilter) {
      if (/^\d+$/.test(chapterFilter)) {
        clauses.push("id = ?");
        args.push(Number(chapterFilter));
      } else {
        clauses.push("chapter_title = ?");
        args.push(chapterFilter);
      }
    }
    if (q) {
      const sw = buildSearchWhere(["book_name", "chapter_title", "content"], q, exact);
      clauses.push(sw.where);
      args.push(...sw.params);
    }
    const where = clauses.length ? clauses.join(" AND ") : "1=1";
    const c = await sdb.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM usool_library WHERE ${where}`, args);
    const rows = await sdb.getAllAsync<{ id: number; book_name: string; chapter_title: string; content: string }>(
      `SELECT id, book_name, chapter_title, content FROM usool_library WHERE ${where} ORDER BY id LIMIT ? OFFSET ?`,
      [...args, limit, offset]
    );
    return {
      total: c?.cnt ?? 0,
      items: rows.map((r) => ({ Id: r.id, Book: r.book_name, Chapter: r.chapter_title, Text: r.content })),
    };
  }

  if (kind === "sharh") {
    const sdb = await getSharhDb();
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (chapterFilter) {
      clauses.push("book_table = ?");
      args.push(chapterFilter);
    }
    if (q) {
      if (/^#?\d+$/.test(q)) {
        clauses.push("hadith_number = ?");
        args.push(Number(q.replace("#", "")));
      } else {
        const sw = buildSearchWhere(["sharh_text", "source_name"], q, exact);
        clauses.push(sw.where);
        args.push(...sw.params);
      }
    }
    const where = clauses.length ? clauses.join(" AND ") : "1=1";
    const c = await sdb.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM hadith_sharh WHERE ${where}`, args);
    const rows = await sdb.getAllAsync<{ book_table: string; hadith_number: number; source_name: string; sharh_text: string }>(
      `SELECT book_table, hadith_number, source_name, sharh_text FROM hadith_sharh WHERE ${where} ORDER BY book_table ASC, hadith_number ASC LIMIT ? OFFSET ?`,
      [...args, limit, offset]
    );
    return {
      total: c?.cnt ?? 0,
      items: rows.map((r, idx) => ({
        Id: r.hadith_number * 100 + idx,
        Book: r.source_name,
        Chapter: `${r.book_table} · حدیث #${r.hadith_number}`,
        Title: `حدیث #${r.hadith_number}`,
        Text: r.sharh_text,
      })),
    };
  }

  if (kind === "istilahat") {
    const res = await getIstilahatItems(chapterFilter, q, offset, limit);
    return {
      total: res.total,
      items: res.items.map((it) => ({
        Id: it.id,
        Book: it.category,
        Chapter: it.title,
        Title: it.title,
        Text: it.body,
      })),
    };
  }

  if (kind === "rijal") {
    const rdb = await getRijalDb();
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (chapterFilter) {
      clauses.push("grade_en = ?");
      args.push(chapterFilter);
    }
    if (q) {
      const sw = buildSearchWhere(["full_name", "norm_name", "kunya", "laqab", "nasab"], q, exact);
      clauses.push(sw.where);
      args.push(...sw.params);
    }
    const where = clauses.length ? clauses.join(" AND ") : "1=1";
    const c = await rdb.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM narrators WHERE ${where}`, args);
    const rows = await rdb.getAllAsync<RijalNarratorRow>(
      `SELECT id, full_name, norm_name, kunya, grade_en, grade_ar, tabaqat, death, city, laqab, nasab, dhahabi, is_mudallis, rank_score
       FROM narrators WHERE ${where} ORDER BY id ASC LIMIT ? OFFSET ?`,
      [...args, limit, offset]
    );
    return {
      total: c?.cnt ?? 0,
      items: rows.map((r, idx) => {
        const parts: string[] = [];
        parts.push(`حکم: ${r.grade_ar || RIJAL_GRADE_LABELS[r.grade_en] || r.grade_en}`);
        if (r.kunya) parts.push(`کنیت: ${r.kunya}`);
        if (r.laqab) parts.push(`لقب: ${r.laqab}`);
        if (r.nasab) parts.push(`نسب: ${r.nasab}`);
        if (r.tabaqat) parts.push(`طبقہ: ${r.tabaqat}`);
        if (r.death) parts.push(`وفات: ${r.death}`);
        if (r.city) parts.push(`شہر: ${r.city}`);
        if (r.dhahabi) parts.push(`الذہبی: ${r.dhahabi}`);
        if (r.is_mudallis) parts.push("تنبیہ: مدلس");
        return {
          Id: offset + idx + 1,
          Book: `${RIJAL_GRADE_LABELS[r.grade_en] ?? r.grade_en} · #${offset + idx + 1}`,
          Chapter: r.full_name,
          Title: r.full_name,
          Text: parts.join("\n"),
        };
      }),
    };
  }

  const db = await getTafseerLibDb();

  if (kind === "seerah") {
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (subBook) {
      clauses.push("Book = ?");
      args.push(subBook);
    }
    if (chapterFilter) {
      if (/^\d+$/.test(chapterFilter)) {
        clauses.push("Id = ?");
        args.push(Number(chapterFilter));
      } else {
        clauses.push("Chapter = ?");
        args.push(chapterFilter);
      }
    }
    if (q) {
      const sw = buildSearchWhere(["Book", "Chapter", "Text"], q, exact);
      clauses.push(sw.where);
      args.push(...sw.params);
    }
    const where = clauses.length ? clauses.join(" AND ") : "1=1";
    const c = await db.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM seerahcontent WHERE ${where}`, args);
    const items = await db.getAllAsync<LibraryItemRow>(
      `SELECT Id, Book, Chapter, Text FROM seerahcontent WHERE ${where} ORDER BY Id LIMIT ? OFFSET ?`,
      [...args, limit, offset]
    );
    return { total: c?.cnt ?? 0, items };
  }

  if (kind === "fiqh") {
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (chapterFilter) {
      if (/^\d+$/.test(chapterFilter)) {
        clauses.push("id = ?");
        args.push(Number(chapterFilter));
      } else {
        clauses.push("Chapter = ?");
        args.push(chapterFilter);
      }
    }
    if (q) {
      const sw = buildSearchWhere(["Chapter", "Content"], q, exact);
      clauses.push(sw.where);
      args.push(...sw.params);
    }
    const where = clauses.length ? clauses.join(" AND ") : "1=1";
    const c = await db.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM fiqh WHERE ${where}`, args);
    const items = await db.getAllAsync<LibraryItemRow>(
      `SELECT id AS Id, Chapter, Content AS Text FROM fiqh WHERE ${where} ORDER BY id LIMIT ? OFFSET ?`,
      [...args, limit, offset]
    );
    return { total: c?.cnt ?? 0, items };
  }

  if (kind in EXTRA_BOOKS) {
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (chapterFilter) {
      clauses.push("COALESCE(NULLIF(TRIM(Chapter), ''), Title, 'General') = ?");
      args.push(chapterFilter);
    }
    if (q) {
      const sw = buildSearchWhere(["Chapter", "Title", "Text"], q, exact);
      clauses.push(sw.where);
      args.push(...sw.params);
    }
    const where = clauses.length ? clauses.join(" AND ") : "1=1";
    const c = await db.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM "${kind}" WHERE ${where}`, args);
    const items = await db.getAllAsync<LibraryItemRow>(
      `SELECT Id, Chapter, Title, Text FROM "${kind}" WHERE ${where} ORDER BY Id LIMIT ? OFFSET ?`,
      [...args, limit, offset]
    );
    return { total: c?.cnt ?? 0, items };
  }
  return { total: 0, items: [] };
}

export interface GlobalSearchResults {
  ayahs: {
    SurahNumber: number;
    AyahNumber: number;
    NameEnglish: string;
    NameArabic: string;
    AyahTextQalam: string;
    Translation: string;
    HadithCount: number;
  }[];
  hadiths: HadithRow[];
  duas: DuaRow[];
  library: (LibraryItemRow & { Source: string })[];
}

export async function globalSearch(
  query: string,
  scope: "all" | "quran" | "hadith" | "dua" | "books" = "all",
  hadithBook = "all",
  exact = false
): Promise<GlobalSearchResults> {
  const db = await getDatabase();
  const tlDb = await getTafseerLibDbOptional();
  const q = query.trim();
  const out: GlobalSearchResults = { ayahs: [], hadiths: [], duas: [], library: [] };
  if (!q) return out;

  const ayahRef = /^(\d{1,3})\s*[:-]\s*(\d{1,3})$/.exec(q);
  if (ayahRef) {
    const s = Number(ayahRef[1]);
    const a = Number(ayahRef[2]);
    const row = await db.getFirstAsync<GlobalSearchResults["ayahs"][0]>(
      `SELECT a.SurahNumber, a.AyahNumber, s.NameEnglish, s.NameArabic, a.AyahTextQalam,
              COALESCE(t.SaheehInternational, t.Maududi) AS Translation,
              0 AS HadithCount
       FROM ayah a
       LEFT JOIN surah s ON s.SurahNumber = a.SurahNumber
       LEFT JOIN translations t ON t.SurahNumber = a.SurahNumber AND t.AyahNumber = a.AyahNumber
       WHERE a.SurahNumber = ? AND a.AyahNumber = ?`,
      [s, a]
    );
    if (row) {
      if (tlDb) {
        const hc = await tlDb.getFirstAsync<{ cnt: number }>(
          "SELECT COUNT(*) AS cnt FROM ayah_hadith_links WHERE surah_number = ? AND ayah_number = ?",
          [s, a]
        );
        row.HadithCount = hc?.cnt ?? 0;
      }
      out.ayahs.push(row);
    }
    if (scope === "all") return out;
  }

  if ((scope === "all" || scope === "quran") && !ayahRef) {
    const sw = buildSearchWhere(
      ["a.AyahTextPlain", "t.SaheehInternational", "t.Maududi", "t.Jalandhary", "t.MaududiEn"],
      q,
      exact
    );
    out.ayahs = await db.getAllAsync<GlobalSearchResults["ayahs"][0]>(
      `SELECT a.SurahNumber, a.AyahNumber, s.NameEnglish, s.NameArabic, a.AyahTextQalam,
              COALESCE(t.SaheehInternational, t.Maududi) AS Translation,
              0 AS HadithCount
       FROM ayah a
       LEFT JOIN surah s ON s.SurahNumber = a.SurahNumber
       LEFT JOIN translations t ON t.SurahNumber = a.SurahNumber AND t.AyahNumber = a.AyahNumber
       WHERE ${sw.where}
       ORDER BY a.SurahNumber, a.AyahNumber LIMIT 30`,
      sw.params
    );
  }

  if (scope === "all" || scope === "hadith") {
    const books =
      hadithBook !== "all" && HADITH_BOOK_MAP[hadithBook]
        ? [HADITH_BOOK_MAP[hadithBook]]
        : HADITH_BOOKS;
    const isNum = /^\d+$/.test(q);
    for (const b of books) {
      if (out.hadiths.length >= 35) break;
      const neededShard: DbShard = HADITH_1_SET.has(b.table) ? "hadith1" : "hadith2";
      if (hadithBook === "all" && !shardReady[neededShard]) continue;
      const hdb = await getHadithDb(b.table);
      const enCol = b.hasEnglish ? "English" : "'' AS English";
      const sw = isNum
        ? { where: "HadithNumber = ?", params: [Number(q)] }
        : buildSearchWhere(
          ["Urdu", "Chapter", "Arabic", ...(b.hasEnglish ? ["English"] : [])],
          q,
          exact
        );
      const rows = await hdb.getAllAsync<HadithRow>(
        `SELECT Id, HadithNumber, ChapterId, Chapter, Sanad, Arabic, Urdu, ${enCol}
         FROM "${b.table}" WHERE ${sw.where} ORDER BY HadithNumber ASC LIMIT ?`,
        [...sw.params, books.length === 1 ? 35 : 5]
      );
      for (const r of rows) {
        out.hadiths.push({ ...r, BookTable: b.table, BookName: b.name, BookUrdu: b.urdu });
      }
    }
  }

  if (scope === "all" || scope === "dua") {
    const sw = buildSearchWhere(["title", "arabic_text", "translation"], q, exact);
    out.duas = await db.getAllAsync<DuaRow>(
      `SELECT id, book, title, intro, arabic_text, translation, virtues FROM dua WHERE ${sw.where} LIMIT 15`,
      sw.params
    );
  }

  if (scope === "all" || scope === "books") {
    const bookDb = scope === "books" ? await getTafseerLibDb() : tlDb;
    if (bookDb) {
      const swSeerah = buildSearchWhere(["Book", "Chapter", "Text"], q, exact);
      const seerahHits = await bookDb.getAllAsync<LibraryItemRow>(
        `SELECT Id, Book, Chapter, Text FROM seerahcontent WHERE ${swSeerah.where} LIMIT 8`,
        swSeerah.params
      );
      out.library.push(...seerahHits.map((x) => ({ ...x, Source: "Seerah" })));

      const swFiqh = buildSearchWhere(["Chapter", "Content"], q, exact);
      const fiqhHits = await bookDb.getAllAsync<LibraryItemRow>(
        `SELECT id AS Id, Chapter, Content AS Text FROM fiqh WHERE ${swFiqh.where} LIMIT 8`,
        swFiqh.params
      );
      out.library.push(...fiqhHits.map((x) => ({ ...x, Source: "Fiqh" })));
    }
  }

  return out;
}

export interface HadithSearchOptions {
  query: string;
  bookTable?: string;
  field?: "auto" | "urdu" | "english" | "arabic" | "chapter";
  exact?: boolean;
  sahihOnly?: boolean;
  gradeFilter?: HadithGradeFilter;
  limit?: number;
  onProgress?: (percent: number, label: string) => void;
}

export async function searchHadiths(opts: HadithSearchOptions): Promise<HadithRow[]> {
  const q = opts.query.trim();
  if (!q) return [];
  const bookTable = opts.bookTable && opts.bookTable !== "all" ? opts.bookTable : "all";
  const field = opts.field ?? "auto";
  const exact = opts.exact ?? false;
  const grade: HadithGradeFilter = opts.gradeFilter ?? (opts.sahihOnly ? "sahih" : "all");
  const limit = opts.limit ?? 60;

  const targetBooks =
    bookTable !== "all" && HADITH_BOOK_MAP[bookTable]
      ? [HADITH_BOOK_MAP[bookTable]]
      : HADITH_BOOKS;

  const isNum = /^\d+$/.test(q);
  const results: HadithRow[] = [];

  for (let idx = 0; idx < targetBooks.length; idx++) {
    if (results.length >= limit) break;
    const b = targetBooks[idx];
    const pct = Math.round(((idx + 1) / targetBooks.length) * 100);
    opts.onProgress?.(pct, `Searching ${b.name}...`);

    const neededShard: DbShard = HADITH_1_SET.has(b.table) ? "hadith1" : "hadith2";
    if (bookTable === "all" && !shardReady[neededShard]) continue;

    const hdb = await getHadithDb(b.table);
    if (field === "english" && !b.hasEnglish && !isNum) continue;

    const enCol = b.hasEnglish ? "English" : "'' AS English";
    let sqlWhere = "1=1";
    let params: (string | number)[] = [];

    if (isNum) {
      sqlWhere = "HadithNumber = ?";
      params = [Number(q)];
    } else {
      const cols =
        field === "urdu"
          ? ["Urdu"]
          : field === "english"
            ? ["English"]
            : field === "arabic"
              ? ["Arabic"]
              : field === "chapter"
                ? ["Chapter"]
                : ["Urdu", "Chapter", "Arabic", ...(b.hasEnglish ? ["English"] : [])];
      const sw = buildSearchWhere(cols, q, exact);
      sqlWhere = sw.where;
      params = sw.params;
    }

    if (grade === "sahih" && b.hasSanad) {
      sqlWhere = `(${sqlWhere}) AND Sanad = 'صحیح'`;
    } else if (grade === "daif" && b.hasSanad) {
      sqlWhere = `(${sqlWhere}) AND Sanad = 'ضعیف'`;
    }

    const perBookCap = targetBooks.length === 1 ? limit : Math.min(8, limit - results.length);
    const rows = await hdb.getAllAsync<HadithRow>(
      `SELECT Id, HadithNumber, ChapterId, Chapter, Sanad, Arabic, Urdu, ${enCol}
       FROM "${b.table}" WHERE ${sqlWhere} ORDER BY HadithNumber ASC LIMIT ?`,
      [...params, perBookCap]
    );
    for (const r of rows) {
      results.push({ ...r, BookTable: b.table, BookName: b.name, BookUrdu: b.urdu });
    }
  }

  opts.onProgress?.(100, "Done");
  return results;
}

export interface QuranSearchHit {
  SurahNumber: number;
  AyahNumber: number;
  NameEnglish: string;
  NameArabic: string;
  AyahTextQalam: string;
  MatchedText: string;
  HadithCount: number;
  SourceLabel: string;
}

export interface QuranSearchOptions {
  query: string;
  surahNumber?: number | null;
  source?: "all" | "arabic" | "translation" | "tafseer";
  translationCol?: string;
  tafseerTable?: string;
  exact?: boolean;
  limit?: number;
  onProgress?: (percent: number, label: string) => void;
}

export async function searchQuran(opts: QuranSearchOptions): Promise<QuranSearchHit[]> {
  const db = await getDatabase();
  const q = opts.query.trim();
  if (!q) return [];
  const source = opts.source ?? "all";
  const transCol = VALID_TRANS_COLS.has(opts.translationCol ?? "") ? opts.translationCol! : "Maududi";
  const tafseerTable = VALID_TAFSEER_TABLES.has(opts.tafseerTable ?? "") ? opts.tafseerTable! : "ibnekaseer";
  const exact = opts.exact ?? false;
  const limit = opts.limit ?? 50;

  opts.onProgress?.(20, "Checking Surah & Ayah references...");

  // Direct "2:255" or "2 255" jump
  const saMatch = /^(\d{1,3})\s*[:\-\s]\s*(\d{1,3})$/.exec(q);
  if (saMatch) {
    const s = Number(saMatch[1]);
    const a = Number(saMatch[2]);
    const row = await db.getFirstAsync<QuranSearchHit>(
      `SELECT a.SurahNumber, a.AyahNumber, s.NameEnglish, s.NameArabic, a.AyahTextQalam,
              COALESCE(t."${transCol}", t.SaheehInternational) AS MatchedText,
              0 AS HadithCount,
              'Reference Jump' AS SourceLabel
       FROM ayah a
       LEFT JOIN surah s ON s.SurahNumber = a.SurahNumber
       LEFT JOIN translations t ON t.SurahNumber = a.SurahNumber AND t.AyahNumber = a.AyahNumber
       WHERE a.SurahNumber = ? AND a.AyahNumber = ?`,
      [s, a]
    );
    opts.onProgress?.(100, "Done");
    return row ? [row] : [];
  }

  // If inside a specific Surah and query is a pure Ayah number (e.g. "255")
  if (opts.surahNumber && /^\d{1,3}$/.test(q)) {
    const a = Number(q);
    const row = await db.getFirstAsync<QuranSearchHit>(
      `SELECT a.SurahNumber, a.AyahNumber, s.NameEnglish, s.NameArabic, a.AyahTextQalam,
              COALESCE(t."${transCol}", t.SaheehInternational) AS MatchedText,
              0 AS HadithCount,
              'Ayah #' AS SourceLabel
       FROM ayah a
       LEFT JOIN surah s ON s.SurahNumber = a.SurahNumber
       LEFT JOIN translations t ON t.SurahNumber = a.SurahNumber AND t.AyahNumber = a.AyahNumber
       WHERE a.SurahNumber = ? AND a.AyahNumber = ?`,
      [opts.surahNumber, a]
    );
    opts.onProgress?.(100, "Done");
    return row ? [row] : [];
  }

  const surahClause = opts.surahNumber ? "a.SurahNumber = ?" : "1=1";
  const surahArg = opts.surahNumber ? [opts.surahNumber] : [];

  if (source === "tafseer") {
    opts.onProgress?.(55, `Searching ${tafseerTable}...`);
    const tlDb = await getTafseerLibDb();
    const tfSurahClause = opts.surahNumber ? "tf.SurahNumber = ?" : "1=1";
    const sw = buildSearchWhere(["tf.Tafseer", "tf.Translation"], q, exact);
    const tfHits = await tlDb.getAllAsync<{ SurahNumber: number; AyahNumber: number; MatchedText: string }>(
      `SELECT tf.SurahNumber, tf.AyahNumber, tf.Tafseer AS MatchedText
       FROM "${tafseerTable}" tf
       WHERE ${tfSurahClause} AND ${sw.where}
       ORDER BY tf.SurahNumber, tf.AyahNumber LIMIT ?`,
      [...surahArg, ...sw.params, limit]
    );
    const results: QuranSearchHit[] = [];
    for (const th of tfHits) {
      const meta = await db.getFirstAsync<{ NameEnglish: string; NameArabic: string; AyahTextQalam: string }>(
        `SELECT s.NameEnglish, s.NameArabic, a.AyahTextQalam
         FROM ayah a
         LEFT JOIN surah s ON s.SurahNumber = a.SurahNumber
         WHERE a.SurahNumber = ? AND a.AyahNumber = ?`,
        [th.SurahNumber, th.AyahNumber]
      );
      if (meta) {
        results.push({
          SurahNumber: th.SurahNumber,
          AyahNumber: th.AyahNumber,
          NameEnglish: meta.NameEnglish,
          NameArabic: meta.NameArabic,
          AyahTextQalam: meta.AyahTextQalam,
          MatchedText: th.MatchedText,
          HadithCount: 0,
          SourceLabel: "Tafseer",
        });
      }
    }
    opts.onProgress?.(100, "Done");
    return results;
  }

  opts.onProgress?.(60, source === "arabic" ? "Searching Quran Arabic..." : "Searching Ayahs & Translations...");
  const cols =
    source === "arabic"
      ? ["a.AyahTextPlain", "a.AyahTextQalam"]
      : source === "translation"
        ? [`t."${transCol}"`]
        : ["a.AyahTextPlain", `t."${transCol}"`, "t.Maududi", "t.Jalandhary", "t.SaheehInternational"];

  const sw = buildSearchWhere(cols, q, exact);
  const rows = await db.getAllAsync<QuranSearchHit>(
    `SELECT a.SurahNumber, a.AyahNumber, s.NameEnglish, s.NameArabic, a.AyahTextQalam,
            COALESCE(t."${transCol}", t.SaheehInternational) AS MatchedText,
            0 AS HadithCount,
            '${source === "arabic" ? "Arabic" : "Quran"}' AS SourceLabel
     FROM ayah a
     LEFT JOIN surah s ON s.SurahNumber = a.SurahNumber
     LEFT JOIN translations t ON t.SurahNumber = a.SurahNumber AND t.AyahNumber = a.AyahNumber
     WHERE ${surahClause} AND ${sw.where}
     ORDER BY a.SurahNumber, a.AyahNumber LIMIT ?`,
    [...surahArg, ...sw.params, limit]
  );
  opts.onProgress?.(100, "Done");
  return rows;
}

const bookmarkListeners = new Set<() => void>();
const bookmarkedKeysCache = new Set<string>();
let bookmarkCacheLoaded = false;

function emitBookmarkChange(): void {
  for (const fn of bookmarkListeners) fn();
}

export function subscribeBookmarks(listener: () => void): () => void {
  bookmarkListeners.add(listener);
  return () => {
    bookmarkListeners.delete(listener);
  };
}

export async function refreshBookmarkCache(): Promise<Set<string>> {
  await ensureUserTables();
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ item_type: string; ref_key: string }>(
    "SELECT DISTINCT item_type, ref_key FROM user_bookmarks"
  );
  bookmarkedKeysCache.clear();
  for (const r of rows) {
    bookmarkedKeysCache.add(`${r.item_type}:${r.ref_key}`);
  }
  bookmarkCacheLoaded = true;
  return new Set(bookmarkedKeysCache);
}

export async function isItemBookmarked(itemType: string, refKey: string): Promise<boolean> {
  if (!bookmarkCacheLoaded) await refreshBookmarkCache();
  return bookmarkedKeysCache.has(`${itemType}:${refKey}`);
}

export async function getBookmarkedRefSet(itemType?: string): Promise<Set<string>> {
  await refreshBookmarkCache();
  if (!itemType) return new Set(bookmarkedKeysCache);
  const out = new Set<string>();
  const prefix = `${itemType}:`;
  for (const key of bookmarkedKeysCache) {
    if (key.startsWith(prefix)) out.add(key.slice(prefix.length));
  }
  return out;
}

export async function getUserBookmarks(): Promise<UserBookmarkRow[]> {
  await ensureUserTables();
  const db = await getDatabase();
  return db.getAllAsync<UserBookmarkRow>(
    "SELECT id, collection_name, item_type, ref_key, title, subtitle, note, created_at FROM user_bookmarks ORDER BY id DESC"
  );
}

export async function addUserBookmark(
  itemType: string,
  refKey: string,
  title: string,
  subtitle: string,
  note = "",
  collectionName = "Favorites"
): Promise<void> {
  await ensureUserTables();
  const db = await getDatabase();
  const cleanCol = collectionName.trim() || "Favorites";
  await db.runAsync("INSERT OR IGNORE INTO user_collections (name) VALUES (?)", [cleanCol]);
  const existing = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM user_bookmarks WHERE collection_name = ? AND item_type = ? AND ref_key = ?",
    [cleanCol, itemType, refKey]
  );
  if (existing) {
    await db.runAsync(
      "UPDATE user_bookmarks SET title = ?, subtitle = ?, note = ? WHERE id = ?",
      [title, subtitle, note, existing.id]
    );
  } else {
    await db.runAsync(
      `INSERT INTO user_bookmarks (collection_name, item_type, ref_key, title, subtitle, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [cleanCol, itemType, refKey, title, subtitle, note]
    );
  }
  await refreshBookmarkCache();
  emitBookmarkChange();
}

export async function toggleUserBookmark(
  itemType: string,
  refKey: string,
  title: string,
  subtitle: string,
  note = "",
  collectionName = "Favorites"
): Promise<boolean> {
  await ensureUserTables();
  const db = await getDatabase();
  const cleanCol = collectionName.trim() || "Favorites";
  const existing = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM user_bookmarks WHERE item_type = ? AND ref_key = ? LIMIT 1",
    [itemType, refKey]
  );
  if (existing) {
    await db.runAsync("DELETE FROM user_bookmarks WHERE item_type = ? AND ref_key = ?", [itemType, refKey]);
    await refreshBookmarkCache();
    emitBookmarkChange();
    return false;
  }
  await addUserBookmark(itemType, refKey, title, subtitle, note, cleanCol);
  return true;
}

export async function deleteUserBookmark(id: number): Promise<void> {
  await ensureUserTables();
  const db = await getDatabase();
  await db.runAsync("DELETE FROM user_bookmarks WHERE id = ?", [id]);
  await refreshBookmarkCache();
  emitBookmarkChange();
}

export async function getCollectionsWithCounts(): Promise<UserCollectionRow[]> {
  await ensureUserTables();
  const db = await getDatabase();
  return db.getAllAsync<UserCollectionRow>(
    `SELECT c.id, c.name, COUNT(b.id) AS count, c.created_at
     FROM user_collections c
     LEFT JOIN user_bookmarks b ON b.collection_name = c.name
     GROUP BY c.id, c.name, c.created_at
     ORDER BY c.id ASC`
  );
}

export async function createCollection(name: string): Promise<void> {
  await ensureUserTables();
  const clean = name.trim();
  if (!clean) return;
  const db = await getDatabase();
  await db.runAsync("INSERT OR IGNORE INTO user_collections (name) VALUES (?)", [clean]);
}

export async function renameCollection(oldName: string, newName: string): Promise<void> {
  await ensureUserTables();
  const clean = newName.trim();
  if (!clean || oldName === clean) return;
  const db = await getDatabase();
  await db.runAsync("UPDATE user_collections SET name = ? WHERE name = ?", [clean, oldName]);
  await db.runAsync("UPDATE user_bookmarks SET collection_name = ? WHERE collection_name = ?", [clean, oldName]);
}

export async function deleteCollection(name: string): Promise<void> {
  await ensureUserTables();
  const db = await getDatabase();
  await db.runAsync("DELETE FROM user_bookmarks WHERE collection_name = ?", [name]);
  await db.runAsync("DELETE FROM user_collections WHERE name = ?", [name]);
}

export async function getCollectionItems(collectionName: string): Promise<UserBookmarkRow[]> {
  await ensureUserTables();
  const db = await getDatabase();
  return db.getAllAsync<UserBookmarkRow>(
    "SELECT id, collection_name, item_type, ref_key, title, subtitle, note, created_at FROM user_bookmarks WHERE collection_name = ? ORDER BY id DESC",
    [collectionName]
  );
}

export async function getItemNote(itemType: string, refKey: string): Promise<string> {
  await ensureUserTables();
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ note: string }>(
    "SELECT note FROM user_notes WHERE item_type = ? AND ref_key = ?",
    [itemType, refKey]
  );
  return row?.note ?? "";
}

export async function saveItemNote(itemType: string, refKey: string, title: string, note: string): Promise<void> {
  await ensureUserTables();
  const db = await getDatabase();
  const trimmed = note.trim();
  if (!trimmed) {
    await db.runAsync("DELETE FROM user_notes WHERE item_type = ? AND ref_key = ?", [itemType, refKey]);
    return;
  }
  await db.runAsync(
    `INSERT INTO user_notes (item_type, ref_key, title, note, updated_at)
     VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(item_type, ref_key) DO UPDATE SET
       title = excluded.title,
       note = excluded.note,
       updated_at = CURRENT_TIMESTAMP`,
    [itemType, refKey, title, trimmed]
  );
}

export async function getAllNotes(): Promise<UserNoteRow[]> {
  await ensureUserTables();
  const db = await getDatabase();
  return db.getAllAsync<UserNoteRow>(
    "SELECT id, item_type, ref_key, title, note, updated_at FROM user_notes ORDER BY id DESC"
  );
}

export async function deleteItemNote(id: number): Promise<void> {
  await ensureUserTables();
  const db = await getDatabase();
  await db.runAsync("DELETE FROM user_notes WHERE id = ?", [id]);
}

export async function setManualLastRead(
  slotKey: string,
  itemType: string,
  refKey: string,
  title: string,
  subtitle = ""
): Promise<void> {
  await ensureUserTables();
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO user_last_read (slot_key, item_type, ref_key, title, subtitle, updated_at)
     VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(slot_key) DO UPDATE SET
       item_type = excluded.item_type,
       ref_key = excluded.ref_key,
       title = excluded.title,
       subtitle = excluded.subtitle,
       updated_at = CURRENT_TIMESTAMP`,
    [slotKey, itemType, refKey, title, subtitle]
  );
}

export async function getLastReadList(): Promise<UserLastReadRow[]> {
  await ensureUserTables();
  const db = await getDatabase();
  return db.getAllAsync<UserLastReadRow>(
    "SELECT id, slot_key, item_type, ref_key, title, subtitle, updated_at FROM user_last_read ORDER BY id DESC"
  );
}

export interface BayanBackupPayload {
  app: "Bayan";
  version: number;
  exportedAt: string;
  collections: { name: string; created_at?: string }[];
  bookmarks: Omit<UserBookmarkRow, "id">[];
  notes: Omit<UserNoteRow, "id">[];
  lastRead: Omit<UserLastReadRow, "id">[];
}

export async function exportBackupPayload(): Promise<string> {
  await ensureUserTables();
  const db = await getDatabase();
  const collections = await db.getAllAsync<{ name: string; created_at: string }>(
    "SELECT name, created_at FROM user_collections ORDER BY id ASC"
  );
  const bookmarks = await db.getAllAsync<Omit<UserBookmarkRow, "id">>(
    "SELECT collection_name, item_type, ref_key, title, subtitle, note, created_at FROM user_bookmarks ORDER BY id ASC"
  );
  const notes = await db.getAllAsync<Omit<UserNoteRow, "id">>(
    "SELECT item_type, ref_key, title, note, updated_at FROM user_notes ORDER BY id ASC"
  );
  const lastRead = await db.getAllAsync<Omit<UserLastReadRow, "id">>(
    "SELECT slot_key, item_type, ref_key, title, subtitle, updated_at FROM user_last_read ORDER BY id ASC"
  );
  const payload: BayanBackupPayload = {
    app: "Bayan",
    version: 1,
    exportedAt: new Date().toISOString(),
    collections,
    bookmarks,
    notes,
    lastRead,
  };
  return JSON.stringify(payload, null, 2);
}

export async function importBackupPayload(
  rawJson: string
): Promise<{ collections: number; bookmarks: number; notes: number; lastRead: number }> {
  await ensureUserTables();
  const parsed = JSON.parse(rawJson) as Partial<BayanBackupPayload>;
  if (!parsed || parsed.app !== "Bayan" || !Array.isArray(parsed.bookmarks)) {
    throw new Error("Invalid Bayan backup format.");
  }
  const db = await getDatabase();
  let cCount = 0;
  let bCount = 0;
  let nCount = 0;
  let lCount = 0;

  for (const col of parsed.collections ?? []) {
    if (col?.name) {
      await db.runAsync("INSERT OR IGNORE INTO user_collections (name) VALUES (?)", [col.name.trim()]);
      cCount++;
    }
  }
  for (const bm of parsed.bookmarks ?? []) {
    if (bm?.item_type && bm?.ref_key && bm?.title) {
      await addUserBookmark(
        bm.item_type,
        bm.ref_key,
        bm.title,
        bm.subtitle ?? "",
        bm.note ?? "",
        bm.collection_name ?? "Favorites"
      );
      bCount++;
    }
  }
  for (const nt of parsed.notes ?? []) {
    if (nt?.item_type && nt?.ref_key && nt?.note) {
      await saveItemNote(nt.item_type, nt.ref_key, nt.title ?? nt.ref_key, nt.note);
      nCount++;
    }
  }
  for (const lr of parsed.lastRead ?? []) {
    if (lr?.slot_key && lr?.item_type && lr?.ref_key) {
      await setManualLastRead(lr.slot_key, lr.item_type, lr.ref_key, lr.title ?? "", lr.subtitle ?? "");
      lCount++;
    }
  }
  return { collections: cCount, bookmarks: bCount, notes: nCount, lastRead: lCount };
}

export async function getQuranHadithCoverageStats(): Promise<{
  totalAyahs: number;
  linkedAyahs: number;
  totalLinks: number;
}> {
  const db = await getDatabase();
  const aRow = await db.getFirstAsync<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM ayah");
  const tlDb = await getTafseerLibDbOptional();
  const lRow = tlDb
    ? await tlDb.getFirstAsync<{ linked: number; total: number }>(
      "SELECT COUNT(DISTINCT surah_number * 1000 + ayah_number) AS linked, COUNT(*) AS total FROM ayah_hadith_links"
    )
    : null;
  return {
    totalAyahs: aRow?.cnt ?? 6236,
    linkedAyahs: lRow?.linked ?? 1314,
    totalLinks: lRow?.total ?? 5423,
  };
}

export interface UserFeedbackRow {
  id: number;
  category: string;
  rating: number;
  message: string;
  contact: string;
  status: string;
  created_at: string;
}

async function ensureFeedbackTable(): Promise<SQLite.SQLiteDatabase> {
  const db = await getDatabase();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_feedback_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      rating INTEGER NOT NULL,
      message TEXT NOT NULL,
      contact TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
  return db;
}

export async function saveUserFeedbackLog(
  category: string,
  rating: number,
  message: string,
  contact: string,
  status: string
): Promise<void> {
  if (Platform.OS === "web") return;
  const db = await ensureFeedbackTable();
  await db.runAsync(
    "INSERT INTO user_feedback_log (category, rating, message, contact, status) VALUES (?, ?, ?, ?, ?)",
    [category, rating, message, contact, status]
  );
}

export async function getUserFeedbackLogs(): Promise<UserFeedbackRow[]> {
  if (Platform.OS === "web") return [];
  const db = await ensureFeedbackTable();
  return db.getAllAsync<UserFeedbackRow>(
    "SELECT id, category, rating, message, contact, status, created_at FROM user_feedback_log ORDER BY id DESC LIMIT 20"
  );
}
