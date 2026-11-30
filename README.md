# Bayan — Offline Quran, Hadith, Ilm al-Rijal & Islamic Library

**Package ID:** `com.bayan.islambayan`  
**Platform:** Android & iOS (Expo / React Native + `expo-sqlite`)  
**Offline Data Packs:** [Sameer-Malik20/bayan-offline-packs (Release v1.0.0)](https://github.com/Sameer-Malik20/bayan-offline-packs/releases/tag/v1.0.0)

Bayan is a fast, ad-free, offline-first Islamic study and reference application featuring the Holy Quran, 20 Hadith collections (`196,953` Hadiths), `115,735` Ilm al-Rijal narrator profiles, `15,611` classical Hadith Sharh commentaries, Usool-e-Hadith texts, and a full Islamic Library.

---

## Key Features

### 1. Al-Quran Al-Kareem
* **Mushaf & Ayah-by-Ayah Views:** Arabic scripts (`AlQalam`, `NooreHuda`), multiple Urdu & English translations, and classical Tafseer.
* **Ayah-to-Hadith Cross-References:** View linked authentic Hadiths directly beneath Quranic Ayahs.
* **Fast Navigation & Search:** Jump by Surah or Parah, and search by `Surah:Ayah`, Arabic, Urdu, or English with `AND` (`&`) / `OR` (`+`) operators.

### 2. 20 Hadith Collections (`196,953` Hadiths)
* **Kutub al-Sittah & Major Collections:** Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawood, Jami' at-Tirmidhi, Sunan an-Nasai, Sunan Ibn Majah, Musnad Ahmad, Muwatta Imam Malik, Muwatta Imam Muhammad, Mishkat al-Masabih, Shamail Tirmidhi, Silsila Sahiha, Maarif-ul-Hadith, Sunan al-Baihaqi, Musannaf Ibn Abi Shaybah, Kanz ul-Ummal, Sharh Ma'ani al-Athar (Tahavi), Sunan al-Darqutni, Sunan al-Darimi, and Sahifah Hammam ibn Munabbih.
* **Horizontal RTL Paged Reader (`PagedReaderModal`):** Tap any Hadith to read in a right-to-left swipeable pager with:
  * **Find Hadith** modal (jump by Book + Hadith Number)
  * **Arabic Toggle (`A`)** (Urdu by default; shows Arabic when toggled)
  * **Bookmark, Copy, Share, Notes, Collections & Urdu TTS** on content tap

### 3. Ilm al-Rijal, Classical Sharh & Targeted Usool-e-Hadith
* **Asma-ur-Rijal (`115,735` Narrators):** Matches Arabic Isnad chains against `bayan_rijal.db` to display narrator grades (*Jarh wa Ta'dil*), *kunya*, *laqab*, *nasab*, *tabaqah*, *city*, and death dates offline.
* **Classical Hadith Sharh (`15,611` Entries):** Public-domain classical commentaries aligned by Hadith number:
  * *Fath al-Bari* (Ibn Hajar) — Sahih al-Bukhari (`6,895` entries)
  * *Awn al-Mabud* — Sunan Abi Dawood (`2,835` entries)
  * *Tuhfat al-Ahwadhi* — Jami' at-Tirmidhi (`1,837` entries)
  * *Hashiyat as-Sindi* — Ibn Majah (`1,088`) & Nasai (`957`)
  * *Sharh az-Zarqani* — Muwatta Imam Malik (`1,029` entries)
  * *Al-Minhaj* (Imam an-Nawawi) — Sahih Muslim (`970` entries)
* **Targeted Usool-e-Hadith:** Surfaces relevant excerpts from **Muqaddimah Ibn al-Salah** and **Nukhbat al-Fikar / Nuzhat al-Nazar** only when a Hadith involves weakness, *tadlis* (`عن` by a *mudallis*), *inqita*, *shadh/munkar*, or special Tirmidhi terminology.

### 4. Islamic Library
* **Seerah** (`34` Books), **Fiqh** (`300` Chapters), **Tareekh** (`1,332` entries), **Hayat-us-Sahaba** (`859` entries), **Deeniyat** (`46` entries), and **Iqbal Poetry** (`627` entries).
* Dedicated browsable tabs for **Usool-e-Hadith (`2` Books, `115` chapters)**, **Hadith Sharh (`7` Books)**, and **Asma-ur-Rijal (`115,735` Narrators)**.

### 5. Daily Tools & Personal Study
* **Azkaar & Duas**, **Prayer Times & Qibla Compass**, **Tasbeeh Counter**, **Bookmarks**, **Collections**, **Notes**, and **Local JSON Backup/Restore**.
* **Offline Data Packs Manager:** View status and download optional SQLite packs in **Bayan Settings** (or let them download automatically on first use).

---

## Architecture & Offline Database Split

To keep the installable app bundle under ~90 MB while supporting ~901 MB of offline SQLite databases:

| Database | Mode | Contents |
|---|---|---|
| `bayan_core.db` (`225.7 MB`) | Bundled (`assets/db/`) | Quran, Translations, Tafseer, Ayah-Hadith links, Duas, Seerah/Library |
| `bayan_hadith_1.db` (`191.6 MB`) | Auto / Settings Download | Bukhari, Muslim, Abu Dawood, Nasai, Tirmidhi, Ibn Majah, Mishkat, Malik, Shamail, Maarif, Silsila |
| `bayan_hadith_2.db` (`249.7 MB`) | Auto / Settings Download | Musnad Ahmad, Baihaqi, Ibn Abi Shaybah, Kanz ul-Ummal, Tahavi, Darqutni, Darimi, Muwatta Muhammad, Hammaam |
| `bayan_rijal.db` (`86.1 MB`) | Auto / Settings Download | `115,735` narrator profiles & `382,069` normalized name variants |
| `bayan_sharh.db` (`116.3 MB`) | Auto / Settings Download | `15,611` classical Sharh entries, `27,727` gradings, `115` Usool-e-Hadith library chapters |

All downloadable packs are hosted on [Sameer-Malik20/bayan-offline-packs](https://github.com/Sameer-Malik20/bayan-offline-packs/releases/tag/v1.0.0) and cached permanently in `FileSystem.documentDirectory/SQLite/`.

---

## Local Development Setup

```bash
# 1. Clone the repository
git clone https://github.com/Sameer-Malik20/bayan-app.git
cd bayan-app

# 2. Install dependencies
npm install

# 3. Download bayan_core.db into assets/db/ (from bayan-offline-packs Release v1.0.0)
# Place bayan_core.db at: assets/db/bayan_core.db

# 4. Start Expo dev server
npx expo start -c
```

### Verification Commands
```bash
node ./node_modules/typescript/bin/tsc --noEmit
node ./node_modules/eslint/bin/eslint.js .
node --test tests/*.test.mjs
```

---

## Data Sources & Attribution
* **Ilm al-Rijal & Hadith Gradings:** [R3GENESI5/Itqan](https://github.com/R3GENESI5/Itqan) (open-source computational concordance & Rijal dataset)
* **Classical Hadith Sharh:** [msh3ban74/mishkat-data](https://github.com/msh3ban74/mishkat-data) (public-domain classical commentaries)
* **Usool-e-Hadith Texts:** [OpenITI](https://github.com/OpenITI) (*Muqaddimah Ibn al-Salah* & *Nuzhat al-Nazar / Nukhbat al-Fikar*)

---

## Privacy & Author
* **Privacy Policy:** [PRIVACY_POLICY.md](./PRIVACY_POLICY.md)
* **Developer:** Mohd Sameer (`sameermalik63901@gmail.com`)
