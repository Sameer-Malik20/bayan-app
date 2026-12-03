# -*- coding: utf-8 -*-
"""
Split bayan_core.db into two focused SQLite databases:
  1. bayan_quran_dua.db (Bundled inside APK -> ~11 MB compressed):
     Quran (surah, parah, ayah, words, translations), Dua/Azkaar (dua, duaindex),
     and user tables (user_collections, user_bookmarks).
  2. bayan_tafseer_library.db (Hosted on GitHub Release v1.0.0):
     All 12 Tafseer tables + intro tables, ayah_hadith_links, and 7 Library books
     (seerahbooks, seerahcontent, fiqh, tareekh, hayatussahaba, deeniyat, poetry).
"""

import os
import sqlite3

APP_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DB_DIR = os.path.join(APP_DIR, "assets", "db")
CORE_DB = os.path.join(DB_DIR, "bayan_core.db")
QURAN_DUA_DB = os.path.join(DB_DIR, "bayan_quran_dua.db")
TAFSEER_LIB_DB = os.path.join(DB_DIR, "bayan_tafseer_library.db")

QURAN_DUA_TABLES = {
    "surah",
    "parah",
    "ayah",
    "words",
    "translations",
    "dua",
    "duaindex",
    "user_collections",
    "user_bookmarks",
}

TAFSEER_LIB_TABLES = {
    "aasanquran",
    "aasanquranintro",
    "ahsanulbayan",
    "bayanulquran",
    "bayanulquranintro",
    "ibnekaseer",
    "ibnekaseerenglish",
    "maarifulquran",
    "maarifulquranenglish",
    "tafheemulquran",
    "tafheemulquranintro",
    "tafheemenglish",
    "tafheemenglishintro",
    "tafseeralquran",
    "taiseerulquran",
    "ayah_hadith_links",
    "seerahbooks",
    "seerahcontent",
    "fiqh",
    "tareekh",
    "hayatussahaba",
    "deeniyat",
    "poetry",
}


def build_subset(out_path: str, table_set: set[str]):
    if os.path.exists(out_path):
        os.remove(out_path)
    src = sqlite3.connect(CORE_DB)
    dst = sqlite3.connect(out_path)
    dst.execute("PRAGMA journal_mode=DELETE")
    dst.execute("PRAGMA synchronous=NORMAL")
    dst.execute("ATTACH DATABASE ? AS src", (CORE_DB,))

    tables = src.execute(
        "SELECT name, sql FROM sqlite_master WHERE type='table' AND sql IS NOT NULL"
    ).fetchall()
    for name, sql in tables:
        if name in table_set:
            dst.execute(sql)
            dst.execute(f'INSERT INTO "{name}" SELECT * FROM src."{name}"')

    indexes = src.execute(
        "SELECT name, tbl_name, sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL"
    ).fetchall()
    for _, tbl, sql in indexes:
        if tbl in table_set:
            dst.execute(sql)

    dst.commit()
    dst.execute("DETACH DATABASE src")
    dst.execute("VACUUM")
    dst.close()
    src.close()

    sz = os.path.getsize(out_path)
    print(f"Built {os.path.basename(out_path)}: {sz:,} bytes ({sz / (1024 * 1024):.2f} MB)")
    return sz


def main():
    if not os.path.exists(CORE_DB):
        raise FileNotFoundError(f"Missing master {CORE_DB}")
    build_subset(QURAN_DUA_DB, QURAN_DUA_TABLES)
    build_subset(TAFSEER_LIB_DB, TAFSEER_LIB_TABLES)


if __name__ == "__main__":
    main()
