# -*- coding: utf-8 -*-
"""
Build bayan_knowledge.db for Bayan App:
  1. Quran & Science:
     - 202 articles + 15 categories from TheAbubakrAbu/Quran-Tajweed-Engine (data/miracles.json, MIT)
     - 73 process-flow nodes + 194 ayah ontology + 260 Tafsir Ilmi rows from Ebad-urRehman/QurSci-Onto
     - Unified science_ayah_links (per Surah:Ayah lookup across all datasets) + FTS5
  2. Non-Muslim Q&A & Understand Islam:
     - Curated bilingual (EN + UR + Roman-Urdu/Hinglish keywords) QA bank
     - All Ayah & Hadith references validated against bayan_core.db and bayan_hadith_1.db
     - FTS5 index for instant offline Voice + Text Q&A search
  3. Urdu Istilahat-e-Hadith, Uloom-ul-Hadith & Hujjiyat-e-Hadith:
     - Clean Urdu articles from islamicurdubooks.com (No Copyright Notice)

Output:
  bayan-app/assets/db/bayan_knowledge.db
"""

import csv
import html as html_lib
import io
import json
import os
import re
import sqlite3
import sys
import urllib.request

from qa_seed import QA_ENTRIES
from qa_seed_extra import QA_ENTRIES_EXTRA
from qa_seed_deep import QA_ENTRIES_DEEP
from science_seed_extra import SCIENCE_ARTICLES_EXTRA

APP_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DB = os.path.join(APP_DIR, "assets", "db", "bayan_knowledge.db")
CORE_DB = os.path.join(APP_DIR, "assets", "db", "bayan_core.db")
H1_DB = os.path.join(APP_DIR, "assets", "db", "bayan_hadith_1.db")

HEADERS = {"User-Agent": "BayanKnowledgeBuilder/1.0"}

SCIENCE_CAT_URDU = {
    "history": "تاریخ اور قدیم اقوام",
    "egyptology": "آثارِ مصر اور فرعون",
    "zoology": "حیوانات اور جانور",
    "botany": "نباتات اور پودے",
    "mathematics": "ریاضی اور اعداد",
    "biology": "حیاتیات (بائیولوجی)",
    "physiology": "انسانی جسم و اعضا",
    "geology": "ارضیات اور پہاڑ",
    "hydrology": "پانی اور آبی چکر",
    "meteorology": "موسمیات، بادل اور بارش",
    "embryology": "جنینیات (تخلیقِ انسان)",
    "chemistry": "کیمیا (کیمسٹری)",
    "physics": "طبیعیات (فزکس)",
    "astronomy": "فلکیات (سیارے و ستارے)",
    "cosmology": "کائنات اور بگ بینگ",
    "prophetic_medicine": "طبِ نبوی ﷺ اور حفظانِ صحت",
}

QCRI_CAT_URDU = {
    "Islamic Creed": "عقائدِ اسلام",
    "Prophetic Biography": "سیرتِ نبوی ﷺ",
    "Hadith Studies": "علومِ حدیث",
    "Qur'anic Studies": "علومِ قرآن",
    "Jurisprudence": "فقہ و شرعی مسائل",
    "Islamic Ethics and Morality": "اسلامی اخلاقیات و آداب",
    "Islamic History": "اسلامی تاریخ",
    "Islamic Finance and Economics": "اسلامی معیشت و بینکاری",
    "Islamic Family Law": "خاندانی و عائلی مسائل",
    "Contemporary Issues": "عصری مسائل",
    "Comparative Religion": "تقابلِ ادیان",
    "Misconceptions & Interfaith": "غلط فہمیوں کا ازالہ اور تقابلِ ادیان",
}

QCRI_BLACKLIST_SUBSTRINGS = (
    "mobygames",
    "sid meier",
    "asteroid 1974",
    "larry johnson",
    "arterial baroreceptor",
    "median age of that population",
)

SKIP_EXEGESIS_AYAHS = {
    "2:57", "3:97", "6:92", "7:58", "7:133", "12:4", "39:62", "50:4", "54:1", "69:11"
}

ONTO_CAT_TO_SCI_CAT = {
    "Astronomy Celestial": "astronomy",
    "Day Night Cycles": "astronomy",
    "Light And Darkness": "physics",
    "Heavens Chracteristics": "cosmology",
    "Pairing Zaug": "physics",
    "Qadar": "physics",
    "Hydrology Water Cycle": "meteorology",
    "Winds Movement": "meteorology",
    "Atmospheric Phenomena": "meteorology",
    "Mountains Stability": "geology",
    "Earthquakes Surface Change": "geology",
    "Earth Layers": "geology",
    "Minerals Metals": "geology",
    "Landforms": "geology",
    "Plant Life Agriculture": "botany",
    "Embryology Development": "embryology",
    "Reproduction Heredity": "embryology",
    "Physiology": "physiology",
    "Animal Behavior Ecosystems": "zoology",
    "Time Related": "physics",
    "Oceanography": "hydrology",
}


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8", errors="replace")


def clean_html_text(raw: str) -> str:
    txt = html_lib.unescape(raw)
    txt = re.sub(r"<br\s*/?>", "\n", txt, flags=re.I)
    txt = re.sub(r"</(p|div|li|tr|h[1-6])>", "\n", txt, flags=re.I)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = re.sub(r"[ \t]{2,}", " ", txt)
    txt = re.sub(r"\n{3,}", "\n\n", txt)
    return txt.strip()


def fetch_islamicurdubooks_istilahat():
    """Parse structured Urdu Istilahat-e-Hadith, Uloom, and Hujjiyat pages."""
    entries = []

    # 1. info/info-detail.php — concise, clean Urdu glossary divided by babblue headings
    try:
        page = fetch_text("https://islamicurdubooks.com/info/info-detail.php")
        tokens = re.findall(
            r"<div[^>]*class=['\"]([^'\"]*)['\"][^>]*>(.*?)</div>",
            page,
            flags=re.S | re.I,
        )
        cur_cat = "بنیادی اصطلاحاتِ حدیث"
        pending_title = None
        for cls, inner in tokens:
            cls_l = cls.lower()
            txt = clean_html_text(inner)
            if not txt:
                continue
            if "babblue" in cls_l:
                cur_cat = txt.strip()
                pending_title = None
            elif "btnryellow" in cls_l:
                pending_title = txt.rstrip(":").strip()
            elif "lhp8" in cls_l:
                title = pending_title or txt[:48]
                entries.append({
                    "category": cur_cat,
                    "title": title,
                    "body": txt,
                    "source_url": "https://islamicurdubooks.com/info/info-detail.php",
                })
                pending_title = None
    except Exception as e:
        print("Warning fetching info-detail.php:", e)

    # 2. Check istalahat_hadith.php main short cards / articles (top detailed cards from info_detail_part)
    part_ids = [29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]
    seen_pairs = {(e["category"], e["title"]) for e in entries}
    for bc_id in part_ids:
        url = f"https://islamicurdubooks.com/info/info_detail_part.php?bc_id={bc_id}"
        try:
            page = fetch_text(url)
            # Extract main title from babblue/btn1
            m_cat = re.search(r"<div[^>]*class=['\"][^'\"]*babblue[^'\"]*['\"][^>]*>(.*?)</div>", page, re.S | re.I)
            cat_name = clean_html_text(m_cat.group(1)) if m_cat else f"اصطلاحاتِ حدیث ({bc_id})"
            blocks = re.findall(
                r"<div[^>]*class=['\"][^'\"]*btnryellow[^'\"]*['\"][^>]*>(.*?)</div>\s*<div[^>]*class=['\"][^'\"]*lhp8[^'\"]*['\"][^>]*>(.*?)</div>",
                page,
                flags=re.S | re.I,
            )
            for t_raw, b_raw in blocks:
                t = clean_html_text(t_raw).rstrip(":").strip()
                b = clean_html_text(b_raw)
                if t and b and (cat_name, t) not in seen_pairs:
                    seen_pairs.add((cat_name, t))
                    entries.append({
                        "category": cat_name,
                        "title": t,
                        "body": b,
                        "source_url": url,
                    })
        except Exception as e:
            print(f"Warning fetching bc_id={bc_id}:", e)

    # 3. Also pull bsc_id short pages linked from istalahat_hadith.php (clean definition pages)
    try:
        idx_html = fetch_text("https://islamicurdubooks.com/istalahat_hadith.php")
        bsc_links = re.findall(r"href=['\"]([^'\"]*bsc_id=(\d+)[^'\"]*)['\"][^>]*>(.*?)</a>", idx_html, re.S | re.I)
        # Fetch up to 70 distinct bsc_id articles cleanly
        fetched_ids = set()
        for href, bid, lbl in bsc_links:
            if bid in fetched_ids:
                continue
            fetched_ids.add(bid)
            full_url = href if href.startswith("http") else f"https://islamicurdubooks.com/{href.lstrip('/')}"
            try:
                sub = fetch_text(full_url)
                # Main prose typically inside .lhp8 or .urdu-detail or main body paragraph
                paras = re.findall(r"<div[^>]*class=['\"][^'\"]*(?:lhp8|fonturdu\s+fs2)[^'\"]*['\"][^>]*>(.*?)</div>", sub, re.S | re.I)
                cleaned_parts = []
                for p in paras:
                    cp = clean_html_text(p)
                    if len(cp) > 35 and "Islamic Urdu Books" not in cp and "سائٹ مینو" not in cp:
                        cleaned_parts.append(cp)
                title = clean_html_text(lbl).strip()
                body = "\n\n".join(dict.fromkeys(cleaned_parts))
                if title and len(body) > 40 and ("اصطلاحاتِ حدیث (تفصیل)", title) not in seen_pairs:
                    seen_pairs.add(("اصطلاحاتِ حدیث (تفصیل)", title))
                    entries.append({
                        "category": "اصطلاحاتِ حدیث (تفصیل)",
                        "title": title,
                        "body": body,
                        "source_url": full_url,
                    })
            except Exception:
                pass
    except Exception as e:
        print("Warning fetching istalahat index:", e)

    return entries


def fetch_qcri_faith_qa(valid_ayahs):
    """Fetch & filter authentic non-inheritance Q&As from QCRI/IslamicFaithQA (Apache-2.0)."""
    url = "https://huggingface.co/datasets/QCRI/IslamicFaithQA/resolve/main/english/dataset_with_difficulty_clean_updated.jsonl"
    raw = fetch_text(url)
    results = []
    seen_questions = set()
    islamic_terms = (
        "islam", "muslim", "quran", "qur'an", "hadith", "prophet", "allah",
        "ramadan", "halal", "shariah", "fiqh", "mosque", "prayer", "zakat",
        "hajj", "fasting", "secularism", "orientalism", "reiki", "salat",
    )
    for line in raw.splitlines():
        if not line.strip():
            continue
        r = json.loads(line)
        q = (r.get("question") or "").strip()
        a = (r.get("gold_answer") or "").strip()
        src = r.get("source") or ""
        ct = (r.get("category_type") or "").strip()
        cat_raw = (r.get("category") or "").strip()
        if not q or not a or len(q) < 12 or len(a) < 20:
            continue
        if src == "QIAS2025" or "Inheritance" in ct or "Inheritance" in cat_raw:
            continue
        low = (q + " " + a).lower()
        if any(bad in low for bad in QCRI_BLACKLIST_SUBSTRINGS):
            continue
        if ct == "Contemporary Issues" and not any(t in q.lower() for t in islamic_terms):
            continue
        q_norm = re.sub(r"\W+", " ", q.lower()).strip()
        if q_norm in seen_questions:
            continue
        seen_questions.add(q_norm)

        is_misconception_or_interfaith = (
            "misconception" in cat_raw.lower()
            or "other faith" in cat_raw.lower()
            or ct == "Comparative Religion"
        )
        audience = "non_muslim" if is_misconception_or_interfaith else "islamic_qa"
        display_cat = "Misconceptions & Interfaith" if is_misconception_or_interfaith else (ct or "Islamic Knowledge")
        display_cat_ur = QCRI_CAT_URDU.get(display_cat, "اسلامی معلومات و فقہ")

        # Extract valid Surah:Ayah pairs mentioned in answer or question
        ayah_refs = []
        for s_str, a_str in re.findall(r"\b(\d{1,3}):(\d{1,3})\b", f"{q} {a}"):
            ref = f"{int(s_str)}:{int(a_str)}"
            if ref in valid_ayahs and ref not in ayah_refs:
                ayah_refs.append(ref)

        # Build crisp 1-sentence short_summary without cutting mid-word
        first_sent = re.split(r"(?<=[.!?])\s+", a, maxsplit=1)[0].strip()
        short_summary = first_sent[:220] if len(first_sent) <= 220 else (first_sent[:217].rsplit(" ", 1)[0] + "...")

        results.append({
            "audience": audience,
            "category": display_cat,
            "category_ur": display_cat_ur,
            "question_en": q,
            "question_ur": "",
            "answer_en": f"{a}\n\n[Source: QCRI IslamicFaithQA ({src or 'IslamTrust'}) — Apache-2.0]",
            "answer_ur": "",
            "short_summary": short_summary,
            "keywords": f"{display_cat} {cat_raw} {src}".lower(),
            "ayah_refs": ayah_refs[:6],
            "hadith_refs": [],
        })
    return results


def validate_refs(all_qa, extra_sci):
    core = sqlite3.connect(CORE_DB)
    h1 = sqlite3.connect(H1_DB) if os.path.exists(H1_DB) else None
    valid_ayahs = {
        r[0] for r in core.execute("SELECT SurahNumber || ':' || AyahNumber FROM ayah").fetchall()
    }
    core.close()

    for q in all_qa:
        clean_refs = [r for r in q["ayah_refs"] if r in valid_ayahs]
        dropped = [r for r in q["ayah_refs"] if r not in valid_ayahs]
        if dropped:
            print(f"WARNING: Dropped invalid ayah refs {dropped} in QA: {q['question_en'][:50]}")
        q["ayah_refs"] = clean_refs

        if h1 and q.get("hadith_refs"):
            kept_h = []
            for hr in q["hadith_refs"]:
                bk, num = hr["book"], int(hr["number"])
                try:
                    row = h1.execute(
                        f'SELECT HadithNumber FROM "{bk}" WHERE HadithNumber = ? LIMIT 1',
                        (num,),
                    ).fetchone()
                    if row:
                        kept_h.append(hr)
                    else:
                        print(f"WARNING: Hadith {bk} #{num} not found in h1 — removing from QA card")
                except Exception as exc:
                    print(f"WARNING: Hadith check error for {bk} #{num}: {exc}")
            q["hadith_refs"] = kept_h

    for art in extra_sci:
        art["ayah_refs"] = [r for r in art.get("ayah_refs", []) if r in valid_ayahs]
        if h1 and art.get("hadith_refs"):
            kept_h = []
            for hr in art["hadith_refs"]:
                bk, num = hr["book"], int(hr["number"])
                row = h1.execute(f'SELECT HadithNumber FROM "{bk}" WHERE HadithNumber = ? LIMIT 1', (num,)).fetchone()
                if row:
                    kept_h.append(hr)
                else:
                    print(f"WARNING: Hadith {bk} #{num} not found for science article {art['slug']}")
            art["hadith_refs"] = kept_h

    if h1:
        h1.close()
    return valid_ayahs


def main():
    print("1. Fetching miracles.json from Quran-Tajweed-Engine (MIT)...")
    miracles_raw = fetch_text("https://raw.githubusercontent.com/TheAbubakrAbu/Quran-Tajweed-Engine/main/data/miracles.json")
    miracles = json.loads(miracles_raw)

    print("2. Fetching QurSci-Onto CSVs...")
    sci_onto_csv = fetch_text("https://raw.githubusercontent.com/Ebad-urRehman/QurSci-Onto/master/data/scientific_ontology.csv")
    ayah_onto_csv = fetch_text("https://raw.githubusercontent.com/Ebad-urRehman/QurSci-Onto/master/data/ayah_ontology.csv")
    exeg_csv = fetch_text("https://raw.githubusercontent.com/Ebad-urRehman/QurSci-Onto/master/data/exegesis_rows.csv")

    print("3. Fetching Urdu Istilahat-e-Hadith from islamicurdubooks.com...")
    istilahat = fetch_islamicurdubooks_istilahat()
    print(f"   Collected {len(istilahat)} Urdu Istilahat entries.")

    print("3b. Fetching Hindi Quran translations (Unlicense via fawazahmed0/quran-api)...")
    hi_nadwi = json.loads(fetch_text("https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/hin-suhelfarooqkhan.min.json")).get("quran", [])
    hi_farooq = json.loads(fetch_text("https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/hin-muhammadfarooqk.min.json")).get("quran", [])
    hi_map = {}
    for row in hi_nadwi:
        hi_map[(int(row["chapter"]), int(row["verse"]))] = [row.get("text", "").strip(), ""]
    for row in hi_farooq:
        k = (int(row["chapter"]), int(row["verse"]))
        if k in hi_map:
            hi_map[k][1] = row.get("text", "").strip()
        else:
            hi_map[k] = ["", row.get("text", "").strip()]
    print(f"   Collected {len(hi_map)} Hindi Quran verses.")

    curated_qa = QA_ENTRIES + QA_ENTRIES_EXTRA + QA_ENTRIES_DEEP
    print(f"4. Validating {len(curated_qa)} curated Q&As and {len(SCIENCE_ARTICLES_EXTRA)} extra science articles...")
    valid_ayahs = validate_refs(curated_qa, SCIENCE_ARTICLES_EXTRA)

    print("4b. Fetching QCRI/IslamicFaithQA (Apache-2.0)...")
    qcri_qa = fetch_qcri_faith_qa(valid_ayahs)
    seen_curated_q = {re.sub(r"\W+", " ", q["question_en"].lower()).strip() for q in curated_qa}
    qcri_dedup = [q for q in qcri_qa if re.sub(r"\W+", " ", q["question_en"].lower()).strip() not in seen_curated_q]
    all_qa = curated_qa + qcri_dedup
    print(f"   Added {len(qcri_dedup)} QCRI Q&As -> total {len(all_qa)} Q&As.")

    if os.path.exists(OUT_DB):
        os.remove(OUT_DB)
    os.makedirs(os.path.dirname(OUT_DB), exist_ok=True)
    conn = sqlite3.connect(OUT_DB)
    cur = conn.cursor()

    cur.executescript(
        """
        PRAGMA journal_mode=DELETE;
        PRAGMA synchronous=NORMAL;

        CREATE TABLE science_categories (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            title_ur TEXT NOT NULL,
            level TEXT NOT NULL,
            article_count INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE science_articles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            slug TEXT UNIQUE NOT NULL,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            level TEXT NOT NULL,
            claim TEXT NOT NULL,
            lead TEXT NOT NULL,
            summary TEXT NOT NULL,
            blocks_json TEXT NOT NULL,
            ayah_refs_json TEXT NOT NULL,
            sources_json TEXT NOT NULL
        );

        CREATE TABLE science_ayah_links (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            surah_number INTEGER NOT NULL,
            ayah_number INTEGER NOT NULL,
            article_id INTEGER,
            slug TEXT,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            claim TEXT NOT NULL,
            source_type TEXT NOT NULL
        );
        CREATE INDEX idx_sci_ayah ON science_ayah_links(surah_number, ayah_number);

        CREATE TABLE science_process_nodes (
            id INTEGER PRIMARY KEY,
            topic_id TEXT NOT NULL,
            node_id TEXT NOT NULL,
            relation TEXT NOT NULL,
            parent_node TEXT,
            logical_order INTEGER NOT NULL,
            quranic_term_ar TEXT,
            keywords_en TEXT,
            keywords_ar TEXT,
            tafsir_summary TEXT,
            surah_number INTEGER,
            ayah_number INTEGER,
            source_book TEXT
        );
        CREATE INDEX idx_proc_ayah ON science_process_nodes(surah_number, ayah_number);
        CREATE INDEX idx_proc_topic ON science_process_nodes(topic_id, logical_order);

        CREATE TABLE science_exegesis (
            id INTEGER PRIMARY KEY,
            source_book TEXT,
            surah_number INTEGER NOT NULL,
            ayah_number INTEGER NOT NULL,
            text_en TEXT NOT NULL,
            text_ar TEXT NOT NULL
        );
        CREATE INDEX idx_exeg_ayah ON science_exegesis(surah_number, ayah_number);

        CREATE TABLE qa_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            audience TEXT NOT NULL,
            category TEXT NOT NULL,
            category_ur TEXT NOT NULL,
            question_en TEXT NOT NULL,
            question_ur TEXT NOT NULL,
            answer_en TEXT NOT NULL,
            answer_ur TEXT NOT NULL,
            short_summary TEXT NOT NULL,
            keywords TEXT NOT NULL,
            ayah_refs_json TEXT NOT NULL,
            hadith_refs_json TEXT NOT NULL,
            sort_order INTEGER NOT NULL
        );
        CREATE INDEX idx_qa_audience ON qa_entries(audience, category);

        CREATE TABLE istilahat_hadith (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT NOT NULL,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            source_url TEXT NOT NULL
        );
        CREATE INDEX idx_istilahat_cat ON istilahat_hadith(category);

        CREATE TABLE quran_hindi (
            surah_number INTEGER NOT NULL,
            ayah_number INTEGER NOT NULL,
            hindi_nadwi TEXT NOT NULL,
            hindi_farooq TEXT NOT NULL,
            PRIMARY KEY (surah_number, ayah_number)
        );
        """
    )

    # Insert science articles & ayah links
    cat_counts = {}
    for art in miracles.get("articles", []):
        cat = art.get("category", "general")
        cat_counts[cat] = cat_counts.get(cat, 0) + 1
        blocks = art.get("blocks", [])
        claim = next((b.get("text", "") for b in blocks if b.get("kind") == "claim"), "")
        lead = next((b.get("text", "") for b in blocks if b.get("kind") == "lead"), "")
        texts = [b.get("text", "") for b in blocks if b.get("kind") in ("text", "closer") and b.get("text")]
        summary = " ".join(texts)[:900]

        sources = []
        ayah_pairs = []
        seen_ap = set()
        for b in blocks:
            if b.get("kind") == "quote" and b.get("sourceLabel"):
                sources.append({"label": b.get("sourceLabel"), "url": b.get("sourceUrl", "")})
            if b.get("kind") == "ayah" and b.get("surah") and b.get("ayah"):
                s_num = int(b["surah"])
                a_start = int(b["ayah"])
                a_end = int(b.get("endAyah") or a_start)
                if a_end < a_start or a_end - a_start > 25:
                    a_end = a_start
                for a_num in range(a_start, a_end + 1):
                    if (s_num, a_num) not in seen_ap:
                        seen_ap.add((s_num, a_num))
                        ayah_pairs.append((s_num, a_num))

        ayah_strs = [f"{s}:{a}" for s, a in ayah_pairs]
        cur.execute(
            """INSERT INTO science_articles
               (slug, title, category, level, claim, lead, summary, blocks_json, ayah_refs_json, sources_json)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                art["slug"],
                art["title"],
                cat,
                art.get("level", "intermediate"),
                claim,
                lead,
                summary,
                json.dumps(blocks, ensure_ascii=False),
                json.dumps(ayah_strs),
                json.dumps(sources, ensure_ascii=False),
            ),
        )
        art_id = cur.lastrowid
        for s_num, a_num in ayah_pairs:
            cur.execute(
                """INSERT INTO science_ayah_links
                   (surah_number, ayah_number, article_id, slug, title, category, claim, source_type)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (s_num, a_num, art_id, art["slug"], art["title"], cat, claim, "miracles"),
            )

    # Track covered Surah:Ayah refs across miracles + extra articles
    covered_ayah_refs = set()
    for s_row in cur.execute("SELECT ayah_refs_json FROM science_articles").fetchall():
        for ref in json.loads(s_row[0] or "[]"):
            covered_ayah_refs.add(ref)

    # Insert extra curated Quran/Hadith Science & Prophetic Medicine articles
    for art in SCIENCE_ARTICLES_EXTRA:
        cat = art["category"]
        cat_counts[cat] = cat_counts.get(cat, 0) + 1
        blocks = list(art["blocks"])
        for hr in art.get("hadith_refs", []):
            blocks.append({"kind": "hadith", "book": hr["book"], "number": hr["number"]})
        sources = [
            {"label": b.get("sourceLabel"), "url": b.get("sourceUrl", "")}
            for b in blocks
            if b.get("kind") == "quote" and b.get("sourceLabel")
        ]
        ayah_strs = list(art.get("ayah_refs", []))
        for ref in ayah_strs:
            covered_ayah_refs.add(ref)
        cur.execute(
            """INSERT INTO science_articles
               (slug, title, category, level, claim, lead, summary, blocks_json, ayah_refs_json, sources_json)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                art["slug"],
                art["title"],
                cat,
                art.get("level", "intermediate"),
                art["claim"],
                art["lead"],
                art["summary"],
                json.dumps(blocks, ensure_ascii=False),
                json.dumps(ayah_strs),
                json.dumps(sources, ensure_ascii=False),
            ),
        )
        art_id = cur.lastrowid
        for ref in ayah_strs:
            s_num, a_num = (int(x) for x in ref.split(":"))
            cur.execute(
                """INSERT INTO science_ayah_links
                   (surah_number, ayah_number, article_id, slug, title, category, claim, source_type)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (s_num, a_num, art_id, art["slug"], art["title"], cat, art["claim"], "prophetic_science"),
            )

    # Insert QurSci-Onto scientific_ontology.csv (73 process nodes)
    reader = csv.DictReader(io.StringIO(sci_onto_csv))
    for row in reader:
        sa = (row.get("Surah:Ayah") or "").strip()
        m = re.match(r"^(\d+):(\d+)", sa)
        s_num = int(m.group(1)) if m else None
        a_num = int(m.group(2)) if m else None
        cur.execute(
            """INSERT INTO science_process_nodes
               (id, topic_id, node_id, relation, parent_node, logical_order, quranic_term_ar, keywords_en, keywords_ar, tafsir_summary, surah_number, ayah_number, source_book)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                int(row["id"]),
                row.get("hasTopicID", ""),
                row.get("hasNodeID", ""),
                row.get("hasRelation", ""),
                None if row.get("hasParentNode") in ("NULL", "", None) else row.get("hasParentNode"),
                int(row.get("hadLogicalOrder") or 0),
                row.get("hasQuranicTermArabic", ""),
                row.get("hasScientificKeywords", ""),
                row.get("hasScientificKeywordsArabic", ""),
                row.get("hasTafsirSummary", ""),
                s_num,
                a_num,
                row.get("hasSourceBook", ""),
            ),
        )

    # Also add ontology ayah links from ayah_ontology.csv where missing
    existing_links = {
        (r[0], r[1], r[2])
        for r in cur.execute("SELECT surah_number, ayah_number, title FROM science_ayah_links").fetchall()
    }
    onto_topic_map = {}
    reader_ao = csv.DictReader(io.StringIO(ayah_onto_csv))
    for row in reader_ao:
        try:
            s_num = int(row["surah_no"])
            a_num = int(row["ayah_no"])
            topics = json.loads(row.get("hasScientificTopics") or "[]") if (row.get("hasScientificTopics") or "").startswith("[") else []
            cats = json.loads(row.get("hasBroadCategories") or "[]") if (row.get("hasBroadCategories") or "").startswith("[") else []
            cat = (cats[0] if cats else "general").lower()
            topic_raw = (topics[0] if topics else "").replace("_", " ").title()
            if topic_raw and f"{s_num}:{a_num}" not in onto_topic_map:
                onto_topic_map[f"{s_num}:{a_num}"] = (cat, topic_raw)
            title = topic_raw or f"Scientific Exegesis {s_num}:{a_num}"
            if not any(x[0] == s_num and x[1] == a_num for x in existing_links):
                cur.execute(
                    """INSERT INTO science_ayah_links
                       (surah_number, ayah_number, article_id, slug, title, category, claim, source_type)
                       VALUES (?, ?, NULL, NULL, ?, ?, ?, 'ontology')""",
                    (s_num, a_num, title, cat, f"Scientific Tafsir focus on {title}",),
                )
                existing_links.add((s_num, a_num, title))
        except Exception:
            pass

    # Insert exegesis_rows.csv
    exeg_grouped = {}
    reader_ex = csv.DictReader(io.StringIO(exeg_csv))
    for row in reader_ex:
        try:
            s_num = int(row["SurahNo"])
            a_num = int(row["Ayah"])
            book = (row.get("SourceBook") or "Tafsir Ayat Al-Kawniyah").strip()
            t_en = (row.get("ScientificTopicTextEnglish") or "").strip()
            t_ar = (row.get("ScientificTopicTextArabic") or "").strip()
            cur.execute(
                """INSERT INTO science_exegesis
                   (id, source_book, surah_number, ayah_number, text_en, text_ar)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (
                    int(row["id"]),
                    book,
                    s_num,
                    a_num,
                    t_en,
                    t_ar,
                ),
            )
            exeg_grouped.setdefault((s_num, a_num), []).append((book, t_en, t_ar))
        except Exception:
            pass

    # Promote verified uncovered Tafsir Ayat Al-Kawniyah ayahs into browsable science_articles
    promoted_ex_count = 0
    for (s_num, a_num), rows_ex in sorted(exeg_grouped.items()):
        ref = f"{s_num}:{a_num}"
        if ref in covered_ayah_refs or ref in SKIP_EXEGESIS_AYAHS or ref not in valid_ayahs:
            continue
        broad_cat, topic_label = onto_topic_map.get(ref, ("biological", "Cosmic Sign & Tafsir"))
        if "historical event" in topic_label.lower() or broad_cat == "non_scientific":
            continue
        best_en = max((x[1] for x in rows_ex), key=len, default="")
        if len(best_en) < 100:
            continue

        sci_cat = ONTO_CAT_TO_SCI_CAT.get(topic_label, "biology")
        slug = f"tafsir_ilmi_{s_num}_{a_num}"
        title = f"{topic_label} ({ref})"
        first_sent = re.split(r"(?<=[.|!\n])\s+", best_en, maxsplit=1)[0].strip()
        claim = first_sent[:220] if first_sent else best_en[:220]
        lead = f"Classical & modern scientific reflection on Surah {s_num}, Ayah {a_num} from Tafsir Ayat Al-Kawniyah (QurSci-Onto)."
        summary = " ".join(x[1] for x in rows_ex if x[1])[:900]

        blocks = [
            {"kind": "claim", "text": claim},
            {"kind": "lead", "text": lead},
            {"kind": "ayah", "surah": s_num, "ayah": a_num},
        ]
        sources = []
        seen_src = set()
        for book, en_txt, ar_txt in rows_ex:
            if en_txt:
                blocks.append({"kind": "text", "text": en_txt})
            if ar_txt:
                blocks.append({"kind": "text", "text": ar_txt})
            if book and book not in seen_src:
                seen_src.add(book)
                sources.append({"label": f"{book} ({ref})", "url": ""})
                blocks.append({"kind": "quote", "text": f"{book} — Ayah {ref}", "sourceLabel": book})

        cur.execute(
            """INSERT INTO science_articles
               (slug, title, category, level, claim, lead, summary, blocks_json, ayah_refs_json, sources_json)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                slug,
                title,
                sci_cat,
                "intermediate",
                claim,
                lead,
                summary,
                json.dumps(blocks, ensure_ascii=False),
                json.dumps([ref]),
                json.dumps(sources, ensure_ascii=False),
            ),
        )
        art_id = cur.lastrowid
        cat_counts[sci_cat] = cat_counts.get(sci_cat, 0) + 1
        promoted_ex_count += 1
        cur.execute(
            "UPDATE science_ayah_links SET article_id = ?, slug = ?, title = ?, claim = ? WHERE surah_number = ? AND ayah_number = ? AND article_id IS NULL",
            (art_id, slug, title, claim, s_num, a_num),
        )

    print(f"   Promoted {promoted_ex_count} uncovered Tafsir Ayat Al-Kawniyah entries into science_articles.")

    # Insert science_categories using updated counts + Prophetic Medicine category
    seen_cats = set()
    for c in miracles.get("categories", []):
        cid = c["id"]
        seen_cats.add(cid)
        cur.execute(
            "INSERT INTO science_categories (id, title, title_ur, level, article_count) VALUES (?, ?, ?, ?, ?)",
            (cid, cid.replace("_", " ").title(), SCIENCE_CAT_URDU.get(cid, cid.title()), c["level"], cat_counts.get(cid, 0)),
        )
    if "prophetic_medicine" not in seen_cats:
        cur.execute(
            "INSERT INTO science_categories (id, title, title_ur, level, article_count) VALUES (?, ?, ?, ?, ?)",
            ("prophetic_medicine", "Prophetic Medicine", SCIENCE_CAT_URDU["prophetic_medicine"], "beginner", cat_counts.get("prophetic_medicine", 0)),
        )

    # Insert Q&A entries
    for idx, q in enumerate(all_qa, start=1):
        cur.execute(
            """INSERT INTO qa_entries
               (audience, category, category_ur, question_en, question_ur, answer_en, answer_ur, short_summary, keywords, ayah_refs_json, hadith_refs_json, sort_order)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                q["audience"],
                q["category"],
                q["category_ur"],
                q["question_en"],
                q["question_ur"],
                q["answer_en"],
                q["answer_ur"],
                q["short_summary"],
                q["keywords"],
                json.dumps(q["ayah_refs"]),
                json.dumps(q.get("hadith_refs", [])),
                idx,
            ),
        )

    # Insert Urdu Istilahat-e-Hadith
    for e in istilahat:
        cur.execute(
            "INSERT INTO istilahat_hadith (category, title, body, source_url) VALUES (?, ?, ?, ?)",
            (e["category"], e["title"], e["body"], e["source_url"]),
        )

    # Insert Hindi Quran translations
    for (s_num, a_num), (t_nadwi, t_farooq) in sorted(hi_map.items()):
        cur.execute(
            "INSERT INTO quran_hindi (surah_number, ayah_number, hindi_nadwi, hindi_farooq) VALUES (?, ?, ?, ?)",
            (s_num, a_num, t_nadwi, t_farooq),
        )

    # Build FTS5 indexes
    cur.executescript(
        """
        CREATE VIRTUAL TABLE science_fts USING fts5(
            title, category, claim, lead, summary, ayah_refs_json,
            content='science_articles', content_rowid='id', tokenize='unicode61'
        );
        INSERT INTO science_fts(science_fts) VALUES('rebuild');

        CREATE VIRTUAL TABLE qa_fts USING fts5(
            question_en, question_ur, answer_en, answer_ur, short_summary, keywords, category,
            content='qa_entries', content_rowid='id', tokenize='unicode61'
        );
        INSERT INTO qa_fts(qa_fts) VALUES('rebuild');

        CREATE VIRTUAL TABLE istilahat_fts USING fts5(
            category, title, body,
            content='istilahat_hadith', content_rowid='id', tokenize='unicode61'
        );
        INSERT INTO istilahat_fts(istilahat_fts) VALUES('rebuild');
        """
    )

    conn.commit()
    conn.execute("VACUUM")
    conn.close()

    sz_kb = os.path.getsize(OUT_DB) / 1024
    print(f"\nSUCCESS: Built {OUT_DB} ({sz_kb:.1f} KB / {sz_kb/1024:.2f} MB)")
    check = sqlite3.connect(OUT_DB)
    for tbl in ["science_categories", "science_articles", "science_ayah_links", "science_process_nodes", "science_exegesis", "qa_entries", "istilahat_hadith", "quran_hindi"]:
        c = check.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0]
        print(f"  {tbl}: {c} rows")
    check.close()


if __name__ == "__main__":
    main()
