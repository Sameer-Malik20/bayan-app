import * as SQLite from "expo-sqlite";
import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";
import { OfflinePackRequiredError } from "./packErrors";

export const KNOWLEDGE_DB_FILENAME = "bayan_knowledge.db";
export const KNOWLEDGE_DB_BYTES = 10887168; // ~10.38 MB
export const KNOWLEDGE_REMOTE_URL =
  "https://github.com/Sameer-Malik20/bayan-offline-packs/releases/download/v1.0.0/bayan_knowledge.db";

let knowledgeDbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function resetKnowledgeDbPromise(): void {
  knowledgeDbPromise = null;
}

export async function getKnowledgeDb(): Promise<SQLite.SQLiteDatabase> {
  if (knowledgeDbPromise) return knowledgeDbPromise;

  knowledgeDbPromise = (async () => {
    if (Platform.OS === "web") {
      throw new Error("Offline Knowledge SQLite runs natively on Android/iOS.");
    }
    const sqliteDir = `${FileSystem.documentDirectory}SQLite`;
    const targetPath = `${sqliteDir}/${KNOWLEDGE_DB_FILENAME}`;

    const dbInfo = await FileSystem.getInfoAsync(targetPath);
    if (!dbInfo.exists || (dbInfo.size ?? 0) < KNOWLEDGE_DB_BYTES * 0.9) {
      throw new OfflinePackRequiredError("knowledge", "Science, Non-Muslim Q&A & Istilahat");
    }

    return SQLite.openDatabaseAsync(KNOWLEDGE_DB_FILENAME);
  })().catch((err) => {
    knowledgeDbPromise = null;
    throw err;
  });

  return knowledgeDbPromise;
}

export async function isKnowledgeDbReady(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const info = await FileSystem.getInfoAsync(`${FileSystem.documentDirectory}SQLite/${KNOWLEDGE_DB_FILENAME}`);
  return Boolean(info.exists && (info.size ?? 0) >= KNOWLEDGE_DB_BYTES * 0.9);
}

export interface ScienceCategoryRow {
  id: string;
  title: string;
  title_ur: string;
  level: string;
  article_count: number;
}

export interface ScienceBlock {
  kind: "claim" | "lead" | "quote" | "text" | "ayah" | "closer" | "hadith";
  text?: string;
  sourceLabel?: string;
  sourceUrl?: string;
  surah?: number;
  ayah?: number;
  endAyah?: number;
  book?: string;
  number?: number;
}

export interface ScienceArticleRow {
  id: number;
  slug: string;
  title: string;
  category: string;
  level: string;
  claim: string;
  lead: string;
  summary: string;
  blocks_json: string;
  ayah_refs_json: string;
  sources_json: string;
}

export interface ScienceProcessNode {
  id: number;
  topic_id: string;
  node_id: string;
  relation: string;
  parent_node: string | null;
  logical_order: number;
  quranic_term_ar: string;
  keywords_en: string;
  keywords_ar: string;
  tafsir_summary: string;
  surah_number: number | null;
  ayah_number: number | null;
  source_book: string;
}

export interface ScienceExegesisRow {
  id: number;
  source_book: string;
  surah_number: number;
  ayah_number: number;
  text_en: string;
  text_ar: string;
}

export interface AyahScienceBundle {
  articles: ScienceArticleRow[];
  processNodes: ScienceProcessNode[];
  exegesis: ScienceExegesisRow[];
  ontologyTopics: { title: string; category: string; claim: string }[];
}

export async function getScienceCategories(): Promise<ScienceCategoryRow[]> {
  if (Platform.OS === "web") return [];
  const db = await getKnowledgeDb();
  return db.getAllAsync<ScienceCategoryRow>(
    "SELECT id, title, title_ur, level, article_count FROM science_categories ORDER BY article_count DESC, title ASC"
  );
}

export async function getScienceArticles(
  category: string | null = null,
  query = "",
  limit = 350
): Promise<ScienceArticleRow[]> {
  if (Platform.OS === "web") return [];
  const db = await getKnowledgeDb();
  const q = query.trim();

  if (q) {
    const ftsQ = buildSafeFtsQuery(q);
    if (ftsQ) {
      const clauses = ["science_fts MATCH ?"];
      const args: (string | number)[] = [ftsQ];
      if (category && category !== "all") {
        clauses.push("sa.category = ?");
        args.push(category);
      }
      try {
        const rows = await db.getAllAsync<ScienceArticleRow>(
          `SELECT sa.*
           FROM science_fts
           JOIN science_articles sa ON sa.id = science_fts.rowid
           WHERE ${clauses.join(" AND ")}
           ORDER BY bm25(science_fts) ASC
           LIMIT ?`,
          [...args, limit]
        );
        if (rows.length > 0) return rows;
      } catch {
        // fallback to LIKE below
      }
    }
    const like = `%${q}%`;
    const clauses = ["(title LIKE ? OR claim LIKE ? OR lead LIKE ? OR summary LIKE ? OR ayah_refs_json LIKE ? OR category LIKE ?)"];
    const args: (string | number)[] = [like, like, like, like, like, like];
    if (category && category !== "all") {
      clauses.push("category = ?");
      args.push(category);
    }
    return db.getAllAsync<ScienceArticleRow>(
      `SELECT * FROM science_articles WHERE ${clauses.join(" AND ")} ORDER BY title ASC LIMIT ?`,
      [...args, limit]
    );
  }

  if (category && category !== "all") {
    return db.getAllAsync<ScienceArticleRow>(
      "SELECT * FROM science_articles WHERE category = ? ORDER BY title ASC LIMIT ?",
      [category, limit]
    );
  }
  return db.getAllAsync<ScienceArticleRow>("SELECT * FROM science_articles ORDER BY title ASC LIMIT ?", [limit]);
}

export async function getScienceAyahMapForSurah(surahNumber: number): Promise<Map<number, number>> {
  const map = new Map<number, number>();
  if (Platform.OS === "web") return map;
  try {
    const db = await getKnowledgeDb();
    const rows = await db.getAllAsync<{ ayah_number: number; cnt: number }>(
      "SELECT ayah_number, COUNT(*) AS cnt FROM science_ayah_links WHERE surah_number = ? GROUP BY ayah_number",
      [surahNumber]
    );
    for (const r of rows) {
      map.set(r.ayah_number, r.cnt);
    }
  } catch {
    // non-fatal when knowledge db isn't initialized yet
  }
  return map;
}

export async function getScienceByAyah(
  surahNumber: number,
  ayahNumber: number
): Promise<AyahScienceBundle> {
  if (Platform.OS === "web") {
    return { articles: [], processNodes: [], exegesis: [], ontologyTopics: [] };
  }
  const db = await getKnowledgeDb();
  const articles = await db.getAllAsync<ScienceArticleRow>(
    `SELECT DISTINCT sa.*
     FROM science_ayah_links sal
     JOIN science_articles sa ON sa.id = sal.article_id
     WHERE sal.surah_number = ? AND sal.ayah_number = ?
     ORDER BY sa.title ASC`,
    [surahNumber, ayahNumber]
  );

  const directNodes = await db.getAllAsync<ScienceProcessNode>(
    "SELECT * FROM science_process_nodes WHERE surah_number = ? AND ayah_number = ? ORDER BY logical_order ASC",
    [surahNumber, ayahNumber]
  );

  let processNodes: ScienceProcessNode[] = directNodes;
  if (directNodes.length > 0) {
    const topicIds = Array.from(new Set(directNodes.map((n) => n.topic_id)));
    const ph = topicIds.map(() => "?").join(",");
    processNodes = await db.getAllAsync<ScienceProcessNode>(
      `SELECT * FROM science_process_nodes WHERE topic_id IN (${ph}) ORDER BY topic_id ASC, logical_order ASC`,
      topicIds
    );
  }

  const exegesis = await db.getAllAsync<ScienceExegesisRow>(
    "SELECT * FROM science_exegesis WHERE surah_number = ? AND ayah_number = ? ORDER BY id ASC",
    [surahNumber, ayahNumber]
  );

  const ontologyTopics = await db.getAllAsync<{ title: string; category: string; claim: string }>(
    `SELECT DISTINCT title, category, claim
     FROM science_ayah_links
     WHERE surah_number = ? AND ayah_number = ? AND article_id IS NULL`,
    [surahNumber, ayahNumber]
  );

  return { articles, processNodes, exegesis, ontologyTopics };
}

export type QaAudience = "all" | "non_muslim" | "understand_islam" | "islamic_qa";

export interface QaEntryRow {
  id: number;
  audience: "non_muslim" | "understand_islam" | "islamic_qa";
  category: string;
  category_ur: string;
  question_en: string;
  question_ur: string;
  answer_en: string;
  answer_ur: string;
  short_summary: string;
  keywords: string;
  ayah_refs_json: string;
  hadith_refs_json: string;
  sort_order: number;
}

export interface QaSearchBundle {
  qaResults: QaEntryRow[];
  relatedScience: ScienceArticleRow[];
  expandedTerms: string[];
  totalCount: number;
}

// Multilingual Hinglish / Roman Urdu / Urdu -> Concept expansion so spoken & typed queries always hit right answers
const SYNONYM_MAP: Record<string, string[]> = {
  barish: ["rain", "water", "cycle", "hydrology", "meteorology", "cloud", "evaporation"],
  baarish: ["rain", "water", "cycle", "hydrology", "meteorology", "cloud"],
  bhap: ["evaporation", "water", "cycle", "cloud", "vapor"],
  badal: ["cloud", "rain", "meteorology", "hail"],
  samandar: ["sea", "ocean", "water", "barrier", "waves"],
  pani: ["water", "hydrology", "living", "springs"],
  zameen: ["earth", "mountains", "geology", "cosmology"],
  pahad: ["mountains", "pegs", "geology"],
  suraj: ["sun", "astronomy", "orbit", "light"],
  chand: ["moon", "astronomy", "orbit", "light"],
  kainat: ["universe", "cosmology", "big", "bang", "expansion"],
  duniya: ["world", "universe", "purpose", "life", "test"],
  khuda: ["god", "allah", "creator", "existence"],
  bhagwan: ["god", "allah", "idols", "tawhid"],
  murti: ["idols", "statues", "kaaba", "worship"],
  puja: ["worship", "idols", "kaaba", "prayer"],
  isai: ["christian", "jesus", "trinity", "mary"],
  masih: ["jesus", "isa", "christian", "mary"],
  isa: ["jesus", "christian", "mary", "trinity"],
  hindu: ["hinduism", "vedas", "upanishads", "idols", "neighbors", "beef", "cow"],
  cow: ["beef", "cow", "qurbani", "india", "hindu", "neighbors"],
  beef: ["beef", "cow", "qurbani", "india", "hindu", "neighbors"],
  jaat: ["caste", "racism", "equality", "bilal", "discrimination"],
  karma: ["karma", "reincarnation", "afterlife", "judgment", "atom"],
  rebirth: ["reincarnation", "karma", "afterlife", "judgment"],
  muddy: ["muddy", "spring", "sunset", "18:86", "qarnayn"],
  makkhi: ["fly", "wing", "bukhari", "3320", "bacteria"],
  fly: ["fly", "wing", "bukhari", "3320", "housefly", "bacteria"],
  miswak: ["miswak", "oral", "teeth", "brush", "887"],
  kalonji: ["black", "seed", "thymoquinone", "5688", "healing"],
  wabaa: ["plague", "quarantine", "epidemic", "5728"],
  talwar: ["sword", "jihad", "forced", "conversion", "compulsion"],
  qatal: ["kill", "violence", "innocent", "terrorism", "5:32"],
  dahshatgard: ["terrorism", "extremists", "violence", "peace"],
  aurat: ["women", "hijab", "rights", "inheritance", "marriage"],
  parda: ["hijab", "modesty", "women"],
  shadi: ["marriage", "wives", "polygamy", "consent"],
  talaq: ["divorce", "triple", "marriage", "women"],
  wirasat: ["inheritance", "son", "daughter", "share"],
  sharab: ["alcohol", "intoxicants", "haram"],
  suar: ["pork", "haram", "food"],
  namaz: ["pray", "prayer", "salah", "times"],
  roza: ["fasting", "ramadan", "water"],
  zakat: ["zakat", "charity", "poverty", "poor"],
  qurbani: ["sacrifice", "eid", "adha", "animal"],
  bakrid: ["eid", "adha", "sacrifice"],
  taqdir: ["destiny", "qadr", "free", "will"],
  shaitan: ["satan", "iblis", "devil", "evil"],
  dukh: ["suffering", "pain", "evil", "test"],
  takleef: ["suffering", "pain", "test"],
  maut: ["death", "after", "hereafter", "purpose"],
  jannat: ["heaven", "paradise", "non", "muslims"],
  jahannam: ["hell", "afterlife", "justice"],
  kalima: ["shahadah", "convert", "become", "muslim"],
  musalman: ["muslim", "islam", "meaning", "convert"],
  mazhab: ["religion", "compulsion", "peace", "sects"],
  firqa: ["sects", "sunni", "shia"],
  sawal: ["questioning", "reason", "doubt", "thinking"],
  "بارش": ["rain", "water", "cycle", "hydrology"],
  "سمندر": ["sea", "ocean", "water", "barrier"],
  "پہاڑ": ["mountains", "pegs", "geology"],
  "جہاد": ["jihad", "peace", "violence"],
  "عورت": ["women", "rights", "hijab"],
  "شراب": ["alcohol", "haram"],
  "عیسی": ["jesus", "christian", "trinity"],
  "تقدیر": ["destiny", "free", "will"],
};

const STOP_WORDS = new Set([
  "what", "why", "how", "is", "are", "was", "were", "the", "a", "an", "in", "on", "of", "to", "for",
  "with", "about", "does", "do", "did", "can", "could", "would", "should", "tell", "me", "explain",
  "islam", "islamic", "muslim", "muslims", "quran", "please", "kya", "kyu", "kyun", "kaise", "hai",
  "hain", "mein", "me", "ko", "ka", "ki", "ke", "se", "aur", "par", "ho", "hota", "hoti", "kar",
  "کیا", "کیوں", "کیسے", "ہے", "ہیں", "میں", "کو", "کا", "کی", "کے", "سے", "اور", "پر",
]);

export function expandNaturalLanguageTerms(rawQuery: string): string[] {
  const cleaned = rawQuery
    .toLowerCase()
    .replace(/[?!.,،۔؟'"()[\]{}]/g, " ")
    .trim();
  if (!cleaned) return [];
  const rawTokens = cleaned.split(/\s+/).filter(Boolean);
  const kept = rawTokens.filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  const base = kept.length > 0 ? kept : rawTokens;
  const out = new Set<string>(base);
  for (const tok of base) {
    const mapped = SYNONYM_MAP[tok];
    if (mapped) {
      for (const m of mapped) out.add(m);
    }
  }
  return Array.from(out).slice(0, 12);
}

function buildSafeFtsQuery(rawQuery: string): string {
  const terms = expandNaturalLanguageTerms(rawQuery);
  if (terms.length === 0) return "";
  const safe = terms
    .map((t) => t.replace(/["*:^~+-]/g, "").trim())
    .filter((t) => t.length >= 2);
  if (safe.length === 0) return "";
  // Use OR between expanded tokens; BM25 naturally ranks documents matching more terms highest!
  return safe.map((t) => `"${t}"`).join(" OR ");
}

export async function getQaCategories(audience: QaAudience = "all"): Promise<string[]> {
  if (Platform.OS === "web") return [];
  const db = await getKnowledgeDb();
  const rows =
    audience === "all"
      ? await db.getAllAsync<{ category: string }>("SELECT DISTINCT category FROM qa_entries ORDER BY sort_order ASC")
      : await db.getAllAsync<{ category: string }>(
        "SELECT DISTINCT category FROM qa_entries WHERE audience = ? ORDER BY sort_order ASC",
        [audience]
      );
  return rows.map((r) => r.category);
}

export async function searchQaAndKnowledge(
  query: string,
  audience: QaAudience = "all",
  category: string | null = null,
  limit = 60
): Promise<QaSearchBundle> {
  if (Platform.OS === "web") {
    return { qaResults: [], relatedScience: [], expandedTerms: [], totalCount: 0 };
  }
  const db = await getKnowledgeDb();
  const q = query.trim();

  if (!q) {
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (audience !== "all") {
      clauses.push("audience = ?");
      args.push(audience);
    }
    if (category && category !== "all") {
      clauses.push("category = ?");
      args.push(category);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const countRow = await db.getFirstAsync<{ c: number }>(
      `SELECT COUNT(*) AS c FROM qa_entries ${where}`,
      args
    );
    const rows = await db.getAllAsync<QaEntryRow>(
      `SELECT * FROM qa_entries ${where} ORDER BY sort_order ASC LIMIT ?`,
      [...args, limit]
    );
    return { qaResults: rows, relatedScience: [], expandedTerms: [], totalCount: countRow?.c ?? rows.length };
  }

  const expanded = expandNaturalLanguageTerms(q);
  const ftsQ = buildSafeFtsQuery(q);
  let qaResults: QaEntryRow[] = [];

  if (ftsQ) {
    try {
      const clauses = ["qa_fts MATCH ?"];
      const args: (string | number)[] = [ftsQ];
      if (audience !== "all") {
        clauses.push("qa.audience = ?");
        args.push(audience);
      }
      if (category && category !== "all") {
        clauses.push("qa.category = ?");
        args.push(category);
      }
      qaResults = await db.getAllAsync<QaEntryRow>(
        `SELECT qa.*
         FROM qa_fts
         JOIN qa_entries qa ON qa.id = qa_fts.rowid
         WHERE ${clauses.join(" AND ")}
         ORDER BY bm25(qa_fts, 4.0, 4.0, 1.5, 1.5, 3.0, 5.0, 2.0) ASC
         LIMIT 35`,
        args
      );
    } catch {
      qaResults = [];
    }
  }

  // Fallback LIKE scan if FTS returned empty (e.g. Urdu diacritics/partial substring)
  if (qaResults.length === 0) {
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (audience !== "all") {
      clauses.push("audience = ?");
      args.push(audience);
    }
    if (category && category !== "all") {
      clauses.push("category = ?");
      args.push(category);
    }
    const termClauses: string[] = [];
    for (const term of expanded.length > 0 ? expanded.slice(0, 6) : [q]) {
      const lk = `%${term}%`;
      termClauses.push("(question_en LIKE ? OR question_ur LIKE ? OR answer_en LIKE ? OR answer_ur LIKE ? OR keywords LIKE ?)");
      args.push(lk, lk, lk, lk, lk);
    }
    if (termClauses.length > 0) clauses.push(`(${termClauses.join(" OR ")})`);
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    qaResults = await db.getAllAsync<QaEntryRow>(
      `SELECT * FROM qa_entries ${where} ORDER BY sort_order ASC LIMIT 35`,
      args
    );
  }

  // Also fetch up to 5 related Science Proof articles using the same smart query!
  const relatedScience = await getScienceArticles(null, q, 5);
  return { qaResults, relatedScience, expandedTerms: expanded, totalCount: qaResults.length };
}

export interface IstilahatChapter {
  category: string;
  count: number;
}

export interface IstilahatItem {
  id: number;
  category: string;
  title: string;
  body: string;
  source_url: string;
}

export async function getIstilahatChapters(query = ""): Promise<IstilahatChapter[]> {
  if (Platform.OS === "web") return [];
  const db = await getKnowledgeDb();
  const q = query.trim();
  if (q) {
    const lk = `%${q}%`;
    return db.getAllAsync<IstilahatChapter>(
      `SELECT category, COUNT(*) AS count
       FROM istilahat_hadith
       WHERE category LIKE ? OR title LIKE ? OR body LIKE ?
       GROUP BY category
       ORDER BY MIN(id) ASC`,
      [lk, lk, lk]
    );
  }
  return db.getAllAsync<IstilahatChapter>(
    "SELECT category, COUNT(*) AS count FROM istilahat_hadith GROUP BY category ORDER BY MIN(id) ASC"
  );
}

export async function getIstilahatItems(
  category: string | null = null,
  query = "",
  offset = 0,
  limit = 25
): Promise<{ total: number; items: IstilahatItem[] }> {
  if (Platform.OS === "web") return { total: 0, items: [] };
  const db = await getKnowledgeDb();
  const q = query.trim();
  const clauses: string[] = [];
  const args: (string | number)[] = [];
  if (category) {
    clauses.push("category = ?");
    args.push(category);
  }
  if (q) {
    const lk = `%${q}%`;
    clauses.push("(category LIKE ? OR title LIKE ? OR body LIKE ?)");
    args.push(lk, lk, lk);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const cnt = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM istilahat_hadith ${where}`,
    args
  );
  const items = await db.getAllAsync<IstilahatItem>(
    `SELECT id, category, title, body, source_url FROM istilahat_hadith ${where} ORDER BY id ASC LIMIT ? OFFSET ?`,
    [...args, limit, offset]
  );
  return { total: cnt?.c ?? 0, items };
}

export interface HindiAyahRow {
  ayah_number: number;
  hindi_nadwi: string;
  hindi_farooq: string;
}

export async function getHindiSurahMap(
  surahNumber: number
): Promise<Map<number, { HindiNadwi: string; HindiFarooq: string }>> {
  const out = new Map<number, { HindiNadwi: string; HindiFarooq: string }>();
  if (Platform.OS === "web") return out;
  try {
    const db = await getKnowledgeDb();
    const rows = await db.getAllAsync<HindiAyahRow>(
      "SELECT ayah_number, hindi_nadwi, hindi_farooq FROM quran_hindi WHERE surah_number = ?",
      [surahNumber]
    );
    for (const r of rows) {
      out.set(r.ayah_number, { HindiNadwi: r.hindi_nadwi, HindiFarooq: r.hindi_farooq });
    }
  } catch {
    // non-fatal
  }
  return out;
}

export async function getHindiAyah(
  surahNumber: number,
  ayahNumber: number
): Promise<{ HindiNadwi: string; HindiFarooq: string } | null> {
  if (Platform.OS === "web") return null;
  try {
    const db = await getKnowledgeDb();
    const row = await db.getFirstAsync<HindiAyahRow>(
      "SELECT ayah_number, hindi_nadwi, hindi_farooq FROM quran_hindi WHERE surah_number = ? AND ayah_number = ? LIMIT 1",
      [surahNumber, ayahNumber]
    );
    return row ? { HindiNadwi: row.hindi_nadwi, HindiFarooq: row.hindi_farooq } : null;
  } catch {
    return null;
  }
}
