import {
  getHadithSharhAndGrade,
  getUsoolBookSections,
  HadithRow,
  HadithSharhInfo,
  lookupRijalByNormNames,
  RijalNarratorRow,
  UsoolBookEntry,
} from "../db/database";
import { stripHtml } from "../utils/formatters";

export interface RaaviMatch {
  key: string;
  id: number;
  name: string;
  matchedAs: string;
  kunya: string;
  gradeEn: string;
  gradeAr: string;
  tabaqat: string;
  death: string;
  city: string;
  laqab: string;
  nasab: string;
  dhahabi: string;
  isMudallis: boolean;
  isAnan: boolean;
}

export interface UsoolMatch {
  key: string;
  topicKey: string;
  label: string;
  reason: string;
  detail: string;
  books: UsoolBookEntry[];
}

export interface HadithSharh {
  source: string;
  text: string;
}

export interface HadithInsights {
  raavis: RaaviMatch[];
  usool: UsoolMatch[];
  sharh: HadithSharh | null;
  extraGrade: string | null;
}

const HARAKAT_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const PUNCT_RE = /[^\u0621-\u064A\s]/g;
const WS_RE = /\s+/g;

const STOP_NAMES = new Set([
  "ابيه", "جده", "امه", "اخيه", "عمه", "خاله", "ابنه", "بنته", "امراته",
  "رجل", "امراه", "بعضهم", "غيره", "فلان", "شيخ", "ثقه", "النبي", "رسول الله",
  "الله", "صلي الله عليه وسلم", "رضي الله عنه", "رضي الله عنها", "رضي الله عنهم",
  "عليه السلام", "قال", "يقول", "سمعت", "حدثنا", "اخبرنا", "انبانا", "عن", "ان", "مسلم",
]);

const MATN_BOUNDARY_RE =
  /(?:قال\s+رسول\s+الله|ان\s+رسول\s+الله|عن\s+رسول\s+الله|سمعت\s+رسول\s+الله|ان\s+النبي|عن\s+النبي|سمعت\s+النبي|قال\s+النبي|سالت\s+النبي|رايت\s+النبي|صلي\s+الله\s+عليه\s+وسلم\s+(?:قال|انه|ان|كان|نهي|امر|سئل)|رضي\s+الله\s+عن(?:ه|ها|هم|هما)\s+(?:قال|ان|انه|انها|كان|كانت))/;

const ISNAD_SPLIT_RE =
  /(?:^|\s)(?:و?حدثنا|و?حدثني|و?اخبرنا|و?اخبرني|و?انبانا|و?انباني|سمعت|سمع|ثنا|نا|انا|عن|انه\s+سمع|انها\s+سمعت|قال\s+حدثنا|قال\s+اخبرنا|قال\s+سمعت|يقول|قالا|قال)(?=\s)/;

const HONORIFIC_RE =
  /(?:رضي\s+الله\s+عن[هم]ا?|رحمه\s+الله|عليه\s+السلام|صلي\s+الله\s+عليه\s+وسلم|تعالي|عز\s+وجل)/g;

export function normalizeArabicName(input: string): string {
  if (!input) return "";
  let s = input.replace(HARAKAT_RE, "");
  s = s.replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  s = s.replace(PUNCT_RE, " ").replace(WS_RE, " ").trim();
  s = s.replace(/(^|\s)ابن(\s|$)/g, "$1بن$2");
  return s.replace(WS_RE, " ").trim();
}

export function extractIsnadCandidates(arabicText: string): { norm: string; isAnan: boolean }[] {
  const norm = normalizeArabicName(arabicText);
  if (!norm) return [];
  const m = MATN_BOUNDARY_RE.exec(norm);
  let isnadPart = m ? norm.slice(0, m.index) : norm.slice(0, 320);
  if (isnadPart.length < 8) return [];
  isnadPart = isnadPart.replace(HONORIFIC_RE, " ");

  const parts = isnadPart.split(ISNAD_SPLIT_RE);
  const out: { norm: string; isAnan: boolean }[] = [];
  const seen = new Set<string>();

  for (const rawSeg of parts) {
    let seg = rawSeg.replace(WS_RE, " ").trim();
    seg = seg.replace(/^(?:ان|انه|انها|و|ف)\s+/, "").replace(/\s+(?:انه|انها|قال|يقول)$/, "").trim();
    if (!seg || seg.length < 3 || STOP_NAMES.has(seg)) continue;

    const words = seg.split(" ");
    if (words.length > 6) {
      if (words[0] === "ابو" || words[0] === "ابي" || words[0] === "ابا" || words[0] === "ابن" || words[0] === "بن" || words[0] === "ام" || words.slice(0, 3).includes("بن")) {
        seg = words.slice(0, 4).join(" ");
      } else {
        continue;
      }
    }
    if (!seen.has(seg) && !STOP_NAMES.has(seg)) {
      seen.add(seg);
      const isAnan = norm.includes(`عن ${seg}`);
      out.push({ norm: seg, isAnan });
    }
  }
  return out;
}

const GRADE_EN_LABELS: Record<string, string> = {
  companion: "صحابي (Companion)",
  reliable: "ثقة (Reliable)",
  mostly_reliable: "صدوق / مقبول (Mostly Reliable)",
  weak: "ضعيف (Weak)",
  abandoned: "متروك (Abandoned)",
  fabricator: "كذاب / متهم بالوضع (Fabricator)",
  unknown: "غير مصنف (Unknown)",
};

export function formatRijalGrade(gradeEn: string, gradeAr: string): string {
  if (gradeAr && gradeAr.trim()) return gradeAr.trim();
  return GRADE_EN_LABELS[gradeEn] ?? gradeEn;
}

function buildUsoolMatches(
  hadith: HadithRow,
  raavis: RaaviMatch[],
  extraGrade: string | null
): UsoolMatch[] {
  const usool: UsoolMatch[] = [];
  const seen = new Set<string>();
  const pushUsool = (u: UsoolMatch) => {
    if (seen.has(u.key) || usool.length >= 4) return;
    seen.add(u.key);
    usool.push(u);
  };

  const sanad = stripHtml(hadith.Sanad) || (extraGrade ?? "");
  const arabic = stripHtml(hadith.Arabic);
  const urdu = stripHtml(hadith.Urdu);
  const combined = `${sanad} ${urdu}`;

  const isZaeef = /ضعیف|ضعيف|منکر|موضوع|باطل|متروک|لا يصح|سندہ ضعیف|da'if|daif|weak|mawdu|munkar/i.test(sanad);
  const mentionsShadh = /تفرد|شاذ|علت|معلل|مضطرب|مدرج|منکر/.test(combined);
  const mentionsInqita = /انقطاع|منقطع|مرسل|لم یسمع|سماع نہیں/.test(combined);
  const hasTirmidhiSpecialTerm =
    hadith.BookTable === "tirmidhi" && /حسن\s*صحيح|حسن\s*غريب|غريب/.test(`${arabic} ${sanad} ${urdu}`);

  const mudallisAnan = raavis.filter((r) => r.isMudallis && r.isAnan);
  if (mudallisAnan.length > 0) {
    pushUsool({
      key: "usool:tadlis",
      topicKey: "tadlis",
      label: "تدلیس اور عنعنہ کی تحقیق",
      reason: `مدلس راوی (${mudallisAnan.map((r) => r.name).slice(0, 2).join("، ")}) نے «عن» سے روایت کی ہے`,
      detail:
        "اصولِ حدیث کے مطابق جب مدلس راوی «عن» (عنعنہ) سے روایت کرے تو سماع کی تصریح (حدثنا/أخبرنا) ثابت نہ ہونے تک سند میں انقطاع کا احتمال رہتا ہے۔",
      books: [],
    });
  }

  if (isZaeef) {
    pushUsool({
      key: "usool:zaeef",
      topicKey: "zaeef",
      label: "اسنادی حکم: ضعیف / معلول",
      reason: sanad ? `حکم: ${sanad.slice(0, 80)}` : "سند میں ضعف یا علت کا ذکر موجود ہے",
      detail:
        "ضعیف حدیث کی صحت راویوں کے ضبط، عدالت اور اتصالِ سند پر منحصر ہوتی ہے۔ اوپر راویوں کی فہرست میں ہر راوی کا جرح و تعدیل کا درجہ دیکھیں۔",
      books: [],
    });
  }

  const weakRaavis = raavis.filter((r) => r.gradeEn === "weak" || r.gradeEn === "abandoned" || r.gradeEn === "fabricator");
  if (weakRaavis.length > 0 && !isZaeef) {
    pushUsool({
      key: "usool:weak-raavi",
      topicKey: "weak_raavi",
      label: "سند میں کمزور راوی کی نشاندہی",
      reason: `${weakRaavis[0].name} (${formatRijalGrade(weakRaavis[0].gradeEn, weakRaavis[0].gradeAr)})`,
      detail:
        "سند میں ایک یا زائد راویوں پر جرح موجود ہے۔ متابعات و شواہد کی بنیاد پر محدثین کا حتمی حکم مختلف ہو سکتا ہے۔",
      books: [],
    });
  }

  if (mentionsShadh) {
    pushUsool({
      key: "usool:shadh",
      topicKey: "shadh_munkar",
      label: "شاذ / منکر / معلل کی تحقیق",
      reason: "تخریج میں شذوذ، تفرد یا علت کی طرف اشارہ موجود ہے",
      detail:
        "اگر ثقہ راوی اپنے سے اوثق راویوں کی مخالفت کرے تو حدیث شاذ کہلاتی ہے، اور اگر ضعیف راوی مخالفت کرے تو منکر کہلاتی ہے۔",
      books: [],
    });
  }

  if (hasTirmidhiSpecialTerm) {
    pushUsool({
      key: "usool:tirmizi",
      topicKey: "tirmizi",
      label: "امام ترمذی کی اصطلاحات (حسن صحیح / غریب)",
      reason: "جامع الترمذی کی مخصوص اسنادی اصطلاح",
      detail:
        "امام ترمذی کی اصطلاح «حسن صحیح» سے مراد یا تو دو مختلف اسانید ہیں یا سند کے حسن ہونے کے ساتھ متن کی شہرت مقصود ہوتی ہے۔",
      books: [],
    });
  }

  if (mentionsInqita) {
    pushUsool({
      key: "usool:inqita",
      topicKey: "inqita",
      label: "انقطاعِ سند و سماع کا بیان",
      reason: "راویوں کے درمیان ملاقات یا سماع ثابت نہ ہونے کی طرف اشارہ",
      detail:
        "متصل سند کے لیے ہر راوی کا اپنے شیخ سے براہِ راست سماع یا کم از کم معاصرت و لقائے ممکنہ کا ثبوت ضروری ہے۔",
      books: [],
    });
  }

  return usool;
}

const insightCache = new Map<string, HadithInsights>();
let activeInsightJobs = 0;
const insightWaiters: (() => void)[] = [];

async function acquireInsightSlot(): Promise<void> {
  if (activeInsightJobs < 2) {
    activeInsightJobs += 1;
    return;
  }
  await new Promise<void>((resolve) => insightWaiters.push(resolve));
  activeInsightJobs += 1;
}

function releaseInsightSlot(): void {
  activeInsightJobs = Math.max(0, activeInsightJobs - 1);
  const next = insightWaiters.shift();
  if (next) next();
}

export async function getHadithInsightsAsync(hadith: HadithRow): Promise<HadithInsights> {
  const cacheKey = `${hadith.BookTable ?? "h"}:${hadith.HadithNumber}`;
  const cached = insightCache.get(cacheKey);
  if (cached) return cached;

  await acquireInsightSlot();
  try {
    const cachedAfterWait = insightCache.get(cacheKey);
    if (cachedAfterWait) return cachedAfterWait;
    return await computeHadithInsights(hadith, cacheKey);
  } finally {
    releaseInsightSlot();
  }
}

async function computeHadithInsights(hadith: HadithRow, cacheKey: string): Promise<HadithInsights> {

  const arabicText = stripHtml(hadith.Arabic);
  const cands = extractIsnadCandidates(arabicText);

  // Build candidate norm names including 3-word prefix fallback for "X بن Y Z"
  const queryNorms = new Set<string>();
  const fallbacks = new Map<string, string>();
  for (const c of cands) {
    queryNorms.add(c.norm);
    const w = c.norm.split(" ");
    if (w.length >= 3 && (w[1] === "بن" || w[0] === "ابو" || w[0] === "ابي" || w[0] === "ابا")) {
      const prefix = w.slice(0, 3).join(" ");
      queryNorms.add(prefix);
      fallbacks.set(c.norm, prefix);
    }
  }

  const [rijalRes, sharhRes] = await Promise.allSettled([
    lookupRijalByNormNames(Array.from(queryNorms)),
    hadith.BookTable ? getHadithSharhAndGrade(hadith.BookTable, hadith.HadithNumber) : Promise.resolve(null),
  ]);
  const matchedMap = rijalRes.status === "fulfilled" ? rijalRes.value : new Map<string, RijalNarratorRow>();
  const sharhInfo: HadithSharhInfo | null = sharhRes.status === "fulfilled" ? sharhRes.value : null;
  const bothOk = rijalRes.status === "fulfilled" && sharhRes.status === "fulfilled";

  const raavis: RaaviMatch[] = [];
  const seenIds = new Set<number>();

  for (const c of cands) {
    const row = matchedMap.get(c.norm) ?? (fallbacks.has(c.norm) ? matchedMap.get(fallbacks.get(c.norm)!) : undefined);
    if (!row || seenIds.has(row.id)) continue;
    seenIds.add(row.id);
    raavis.push({
      key: `rv:${row.id}`,
      id: row.id,
      name: row.full_name,
      matchedAs: c.norm,
      kunya: row.kunya || "",
      gradeEn: row.grade_en,
      gradeAr: row.grade_ar || "",
      tabaqat: row.tabaqat || "",
      death: row.death || "",
      city: row.city || "",
      laqab: row.laqab || "",
      nasab: row.nasab || "",
      dhahabi: row.dhahabi || "",
      isMudallis: row.is_mudallis === 1,
      isAnan: c.isAnan,
    });
    if (raavis.length >= 10) break;
  }

  const extraGrade = sharhInfo?.grade ?? null;
  const sharh: HadithSharh | null =
    sharhInfo && sharhInfo.sharhText
      ? { source: sharhInfo.sourceName, text: sharhInfo.sharhText }
      : null;
  const usool = buildUsoolMatches(hadith, raavis, extraGrade);
  if (usool.length > 0) {
    try {
      const bookMap = await getUsoolBookSections(usool.map((u) => u.topicKey));
      for (const u of usool) {
        u.books = bookMap[u.topicKey] ?? [];
      }
    } catch {
      // keep usool without classical excerpts if DB unavailable
    }
  }
  const out: HadithInsights = { raavis, usool, sharh, extraGrade };
  if (bothOk) {
    if (insightCache.size > 400) insightCache.clear();
    insightCache.set(cacheKey, out);
  }
  return out;
}
