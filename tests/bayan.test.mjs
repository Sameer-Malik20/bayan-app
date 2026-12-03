import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const APP_DIR = path.resolve(import.meta.dirname, "..");
const DB_DIR = path.join(APP_DIR, "assets", "db");
const QURAN_DUA_DB = path.join(DB_DIR, "bayan_quran_dua.db");
const TAFSEER_LIB_DB = path.join(DB_DIR, "bayan_tafseer_library.db");
const H1_DB = path.join(DB_DIR, "bayan_hadith_1.db");
const H2_DB = path.join(DB_DIR, "bayan_hadith_2.db");

test("Sharded SQLite databases (<512 MiB Metro limit) & APK fonts exist", () => {
  for (const dbPath of [QURAN_DUA_DB, TAFSEER_LIB_DB, H1_DB, H2_DB]) {
    assert.equal(fs.existsSync(dbPath), true, `${path.basename(dbPath)} must exist`);
    const sz = fs.statSync(dbPath).size;
    assert.ok(sz > 50_000_000, `${path.basename(dbPath)} must be populated`);
    assert.ok(sz < 400_000_000, `${path.basename(dbPath)} must stay well under Metro 512 MiB limit`);
  }
  assert.ok(fs.statSync(QURAN_DUA_DB).size < 65_000_000, "Bundled bayan_quran_dua.db must stay compact (<65 MB raw)");
  for (const font of ["AlQalam.ttf", "Nastaleeq.ttf", "NooreHuda.ttf", "Mehr.ttf", "Inter.ttf"]) {
    assert.equal(fs.existsSync(path.join(APP_DIR, "assets", "fonts", font)), true, `${font} must exist`);
  }
});

test("Sharded databases contain 100% of Quran, Hadith, Tafseer, Library, and Ayah-Hadith links", () => {
  const core = new DatabaseSync(QURAN_DUA_DB, { readOnly: true });
  const tfLib = new DatabaseSync(TAFSEER_LIB_DB, { readOnly: true });
  const h1 = new DatabaseSync(H1_DB, { readOnly: true });
  const h2 = new DatabaseSync(H2_DB, { readOnly: true });

  const count = (db, table) => db.prepare(`SELECT COUNT(*) AS c FROM "${table}"`).get().c;

  assert.equal(count(core, "surah"), 114);
  assert.equal(count(core, "parah"), 30);
  assert.equal(count(core, "ayah"), 6236);
  assert.equal(count(core, "translations"), 6236);
  assert.equal(count(core, "words"), 77429);
  assert.equal(count(core, "dua"), 310);

  assert.equal(count(tfLib, "ibnekaseer"), 6236);
  assert.equal(count(tfLib, "tafseeralquran"), 6236);
  assert.equal(count(tfLib, "fiqh"), 300);
  assert.equal(count(tfLib, "seerahbooks"), 34);
  assert.equal(count(tfLib, "seerahcontent"), 247);
  assert.equal(count(tfLib, "tareekh"), 1332);
  assert.equal(count(tfLib, "hayatussahaba"), 859);
  assert.equal(count(tfLib, "deeniyat"), 46);
  assert.equal(count(tfLib, "poetry"), 627);
  assert.equal(count(tfLib, "ayah_hadith_links"), 5423);

  const h1Tables = [
    "bukhari", "muslim", "abudawood", "nasai", "tirmidhi", "ibnemaaja",
    "mishkaat", "motahimammalik", "shamail", "maarifulhadith", "silsila_sahiha",
  ];
  const h2Tables = [
    "musnadahmad", "baihaqi", "shaiba", "kanzulummal",
    "tahavi", "darqutni", "darmi", "motah_imam_muhammad", "hammaam",
  ];

  let totalHadiths = 0;
  for (const t of h1Tables) totalHadiths += count(h1, t);
  for (const t of h2Tables) totalHadiths += count(h2, t);
  assert.equal(totalHadiths, 196953);

  // Verify Ayah 2:255 & 96:1 links resolve across shards
  const l96 = tfLib.prepare("SELECT book_table, hadith_number FROM ayah_hadith_links WHERE surah_number=96 AND ayah_number=1").all();
  assert.ok(l96.some((r) => r.book_table === "muslim" && r.hadith_number === 403));
  const m403 = h1.prepare("SELECT HadithNumber FROM muslim WHERE HadithNumber=403").get();
  assert.equal(m403.HadithNumber, 403);

  // Verify Hadith number + Urdu word search + Quran Surah:Ayah search
  const b4703 = h1.prepare("SELECT HadithNumber, Chapter FROM bukhari WHERE HadithNumber=4703").get();
  assert.equal(b4703.HadithNumber, 4703);

  const urduHits = h1.prepare("SELECT HadithNumber FROM bukhari WHERE Urdu LIKE '%نماز%' AND Urdu LIKE '%روزہ%' LIMIT 10").all();
  assert.ok(urduHits.length > 0, "Urdu AND search must return matching Bukhari hadiths");

  const ayah255 = core.prepare("SELECT SurahNumber, AyahNumber, AyahTextPlain FROM ayah WHERE SurahNumber=2 AND AyahNumber=255").get();
  assert.equal(ayah255.AyahNumber, 255);

  core.close();
  tfLib.close();
  h1.close();
  h2.close();
});

test("Custom Bayan logo PNGs, list-first chapter counts, HTML tag cleanup, and exact Ayah-Hadith coverage", () => {
  for (const img of ["icon.png", "adaptive-icon.png", "splash-icon.png", "favicon.png"]) {
    const imgPath = path.join(APP_DIR, "assets", img);
    assert.equal(fs.existsSync(imgPath), true, `${img} must exist`);
    assert.ok(fs.statSync(imgPath).size > 500, `${img} must be non-empty`);
  }

  const core = new DatabaseSync(QURAN_DUA_DB, { readOnly: true });
  const tfLib = new DatabaseSync(TAFSEER_LIB_DB, { readOnly: true });

  // Verify exact Quran Ayah vs Hadith-linked Ayah coverage
  const totalAyahs = core.prepare("SELECT COUNT(*) AS c FROM ayah").get().c;
  const linkedAyahs = tfLib.prepare(
    "SELECT COUNT(DISTINCT surah_number * 1000 + ayah_number) AS c FROM ayah_hadith_links"
  ).get().c;
  const totalLinks = tfLib.prepare("SELECT COUNT(*) AS c FROM ayah_hadith_links").get().c;
  assert.equal(totalAyahs, 6236);
  assert.equal(linkedAyahs, 1314);
  assert.equal(totalLinks, 5423);

  // Verify distinct chapter groupings for list-first library sections
  const distinctLib = (sql) => tfLib.prepare(sql).get().c;
  assert.equal(distinctLib("SELECT COUNT(DISTINCT Chapter) AS c FROM deeniyat"), 7);
  assert.equal(distinctLib("SELECT COUNT(DISTINCT Chapter) AS c FROM fiqh"), 300);
  assert.equal(distinctLib("SELECT COUNT(DISTINCT Chapter) AS c FROM tareekh"), 99);
  assert.equal(distinctLib("SELECT COUNT(DISTINCT Chapter) AS c FROM hayatussahaba"), 55);
  assert.equal(distinctLib("SELECT COUNT(DISTINCT Chapter) AS c FROM poetry"), 4);
  assert.equal(core.prepare("SELECT COUNT(DISTINCT book) AS c FROM dua").get().c, 13);

  // Verify <small><small> tag removal logic matches formatters.ts stripHtml
  const row = core.prepare("SELECT arabic_text FROM dua WHERE arabic_text LIKE '%<small>%' LIMIT 1").get();
  assert.ok(row, "Dua sample containing <small> should exist for verification");
  const cleaned = row.arabic_text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(div|p|li|tr)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/<\/?[a-z]+[^>]*>?/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  assert.equal(/<small|<\/small|<b>|<\/b>/i.test(cleaned), false, "Cleaned dua text must contain no HTML tags");
  assert.ok(cleaned.includes("1"), "Inner Ayah verse number must be preserved");

  core.close();
  tfLib.close();
});

test("IshaatulHadith files are completely removed (copyright-safe build)", () => {
  assert.equal(fs.existsSync(path.join(APP_DIR, "src", "data", "ishaat")), false);
  assert.equal(fs.existsSync(path.join(APP_DIR, "src", "services", "ishaatService.ts")), false);
  assert.equal(fs.existsSync(path.join(APP_DIR, "src", "components", "IshaatLibraryView.tsx")), false);
});

test("Itqan Rijal SQLite database (bayan_rijal.db) supports offline narrator matching", () => {
  const rijalDb = new DatabaseSync(path.join(APP_DIR, "assets", "db", "bayan_rijal.db"), {
    open: true,
    readOnly: true,
  });
  const countRow = rijalDb.prepare("SELECT COUNT(*) AS c FROM narrators").get();
  assert.equal(countRow.c, 115735);
  const nameCount = rijalDb.prepare("SELECT COUNT(*) AS c FROM narrator_names").get();
  assert.ok(nameCount.c > 350000);

  // Check famous narrator lookup (e.g. سفيان / يحيى بن سعيد الانصاري / قتيبة بن سعيد)
  const hit = rijalDb
    .prepare(
      `SELECT n.full_name, n.grade_en, n.grade_ar
       FROM narrator_names nn
       JOIN narrators n ON n.id = nn.narrator_id
       WHERE nn.norm_name = ?
       ORDER BY nn.is_primary DESC, n.rank_score DESC
       LIMIT 1`
    )
    .get("يحيي بن سعيد الانصاري");
  assert.ok(hit && hit.full_name.includes("يحيى بن سعيد"));
  assert.equal(hit.grade_en, "reliable");
  rijalDb.close();
});

test("Hadith chapters sort by book HadithNumber order (not alphabetical chapter Id)", () => {
  const h1 = new DatabaseSync(path.join(APP_DIR, "assets", "db", "bayan_hadith_1.db"), {
    open: true,
    readOnly: true,
  });
  for (const [tbl, chTbl, expectedMin] of [
    ["bukhari", "bukharichapters", 1],
    ["muslim", "muslimchapters", 0],
    ["abudawood", "abudawoodchapters", 1],
    ["nasai", "nasaichapters", 1],
  ]) {
    const first = h1
      .prepare(
        `SELECT c.Id, MIN(h.HadithNumber) AS minH
         FROM "${chTbl}" c
         LEFT JOIN "${tbl}" h ON h.ChapterId = c.Id
         GROUP BY c.Id
         ORDER BY COALESCE(MIN(h.HadithNumber), 99999999) ASC, c.Id ASC
         LIMIT 1`
      )
      .get();
    assert.equal(first.minH, expectedMin, `${tbl} first chapter must start at Hadith #${expectedMin}`);
  }
  h1.close();
});

test("Hadith insights data supports offline Usool-e-Hadith (Zaeef) & Rijal Isnad matching", () => {
  const h1 = new DatabaseSync(path.join(APP_DIR, "assets", "db", "bayan_hadith_1.db"), {
    open: true,
    readOnly: true,
  });

  // 1. Shamail #1 has Arabic Isnad
  const sh1 = h1.prepare("SELECT HadithNumber, Arabic FROM shamail WHERE HadithNumber = 1 LIMIT 1").get();
  assert.ok(sh1 && sh1.Arabic.length > 20);

  // 2. Zaeef Hadiths exist in abudawood for Usool-e-Hadith tagging
  const zd = h1.prepare("SELECT COUNT(*) AS c FROM abudawood WHERE Sanad = 'ضعیف'").get();
  assert.ok(zd.c > 0);
  h1.close();
});

test("Classical Sharh & Muhaddiseen gradings DB (bayan_sharh.db) aligns with Bukhari & Musnad Ahmad", () => {
  const sdb = new DatabaseSync(path.join(APP_DIR, "assets", "db", "bayan_sharh.db"), {
    open: true,
    readOnly: true,
  });
  const sCount = sdb.prepare("SELECT COUNT(*) AS c FROM hadith_sharh").get();
  assert.ok(sCount.c >= 15000);
  const gCount = sdb.prepare("SELECT COUNT(*) AS c FROM hadith_grades").get();
  assert.ok(gCount.c >= 25000);

  const b1 = sdb
    .prepare("SELECT source_name, sharh_text FROM hadith_sharh WHERE book_table = 'bukhari' AND hadith_number = 1")
    .get();
  assert.ok(b1 && b1.source_name.includes("فتح الباري") && b1.sharh_text.length > 50);

  const a1 = sdb
    .prepare("SELECT grade FROM hadith_grades WHERE book_table = 'musnadahmad' AND hadith_number = 1")
    .get();
  assert.ok(a1 && a1.grade.length > 0);

  const uCount = sdb.prepare("SELECT COUNT(*) AS c FROM usool_books").get();
  assert.ok(uCount.c >= 10);

  const ulCount = sdb.prepare("SELECT COUNT(*) AS c FROM usool_library").get();
  assert.equal(ulCount.c, 115);
  sdb.close();
});

test("Knowledge DB (bayan_knowledge.db) contains Quran & Science, Non-Muslim Q&A, and Urdu Istilahat", () => {
  const kdbPath = path.join(DB_DIR, "bayan_knowledge.db");
  assert.equal(fs.existsSync(kdbPath), true, "bayan_knowledge.db must exist");
  const kdb = new DatabaseSync(kdbPath, { open: true, readOnly: true });

  const count = (t) => kdb.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c;
  assert.equal(count("science_categories"), 16);
  assert.equal(count("science_articles"), 287);
  assert.ok(count("science_ayah_links") >= 450);
  assert.equal(count("science_process_nodes"), 73);
  assert.ok(count("qa_entries") >= 2500);
  assert.ok(count("istilahat_hadith") >= 100);
  assert.equal(count("quran_hindi"), 6236);

  // Verify FTS5 full-text queries work offline
  const sciHit = kdb.prepare("SELECT rowid FROM science_fts WHERE science_fts MATCH 'rain OR water OR quarantine' LIMIT 5").all();
  assert.ok(sciHit.length > 0, "science_fts should match rain/water/quarantine articles");

  const qaHit = kdb.prepare("SELECT rowid FROM qa_fts WHERE qa_fts MATCH 'barish OR water OR hijab OR hinduism' LIMIT 5").all();
  assert.ok(qaHit.length > 0, "qa_fts should match expanded bilingual Q&A keywords");

  // Ensure off-topic trivia noise was filtered out of QCRI/IslamicFaithQA
  const noiseHit = kdb.prepare("SELECT COUNT(*) AS c FROM qa_entries WHERE lower(question_en) LIKE '%mobygames%'").get().c;
  assert.equal(noiseHit, 0, "noise trivia must be excluded from qa_entries");

  // Verify Ayah 21:30 Big Bang / water link exists
  const a2130 = kdb.prepare("SELECT COUNT(*) AS c FROM science_ayah_links WHERE surah_number=21 AND ayah_number=30").get().c;
  assert.ok(a2130 > 0, "Surah 21:30 should have Science links");

  kdb.close();
});
