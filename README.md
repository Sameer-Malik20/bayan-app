# Bayan — Offline Quran, 20 Hadith Books, Ilm al-Rijal, Science & Islamic Library

**Package ID:** `com.bayan.islambayan`  
**Current Version:** `1.1.0` (`versionCode: 2`)  
**Platform:** Android & iOS (Expo SDK 53 / React Native 0.79 + `expo-sqlite`)  
**Offline Data Packs:** [Sameer-Malik20/bayan-offline-packs (Release v1.0.0)](https://github.com/Sameer-Malik20/bayan-offline-packs/releases/tag/v1.0.0)

**Bayan** is a fast, ad-free, privacy-first Islamic knowledge, Quran, Hadith, and comparative study application. To keep the base install lightweight (**~47.6 MB APK** / **~56.5 MB AAB**), the **Holy Quran & Duas/Azkaar** work out of the box immediately on install, while optional deep libraries (`196,953` Hadiths, `11` Tafseers, `115,735` Rijal narrators, `15,611` classical Sharh entries, Islamic Library, `287` Quran & Science articles, `2,810` Ask & Islam Q&A entries, and ~30 MB ML Kit translation models) download **only when the user explicitly taps Download in Settings** (zero background auto-downloads).

---

## Complete Feature Overview

### 1. Al-Quran Al-Kareem (`bayan_quran_dua.db` — Bundled Offline)
* **Complete Mushaf & Ayah Reader:** `114` Surahs, `30` Parahs, `6,236` Ayahs, and `77,429` word-by-word meanings with Arabic typography (`AlQalam`, `NooreHuda`, `Mehr`, `Nastaleeq`).
* **25 Quran Translations (`TRANSLATIONS`):**
  * **14 Urdu:** Fateh Muhammad Jalandhari, Maududi, Mufti Taqi Usmani, Muhammad Junagarhi, Ahmad Raza Khan, Tahir ul Qadri, Abdus Salam Bhutvi, Abdur Rahman Kilani, Amin Ahsan Islahi, Dr. Israr Ahmed, Dr. Aslam Siddiqui, Allama Jawadi, Muhammad Hussain Najafi, and Riffat Aijaz.
  * **2 Hindi (via optional Knowledge Pack):** Suhel Farooq Khan & Nadwi (`HindiNadwi`) and Muhammad Farooq Khan (`HindiFarooq`).
  * **8 English + Transliteration:** Saheeh International, Maududi (EN), Taqi Usmani (EN), Mubarakpuri, Pickthall, Abdullah Yusuf Ali, Sarwar, Shakir, and Roman Transliteration.
* **11 Classical Tafseers (`TAFSEERS` — via Tafseer & Library Pack):** `8` Urdu Tafseers (*Ibn-e-Kaseer*, *Tafheem ul Quran*, *Maarif ul Quran*, *Tafseer Al-Quran*, *Bayan ul Quran*, *Taiseer ul Quran*, *Ahsan ul Bayan*, *Aasan Quran* + Surah introductions) and `3` English Tafseers (*Ibn Kathir*, *Tafheem*, *Maarif ul Quran*).
* **Ayah Detail Modal (`AyahDetailModal`):** Inspect word-by-word meanings, compare translations, read Tafseers, view **`5,423` Ayah-to-Hadith cross-references**, and jump to linked **Quran & Science** research articles.
* **Fast Jump & Query Search:** Jump directly by `Surah:Ayah`, Parah, or search Arabic/Urdu/English text with boolean operators (`&` AND / `+` OR).

### 2. 20 Hadith Collections (`196,953` Hadiths — Optional Packs 1 & 2)
* **Part 1 (`bayan_hadith_1.db`):** Sahih Bukhari (`~7,282`), Sahih Muslim (`~7,570`), Sunan Abu Dawood (`~5,295`), Sunan Nasai (`~5,772`), Jame' Tirmidhi (`~3,977`), Sunan Ibn-e-Majah (`~4,346`), Mishkaat al-Masabih (`~6,294`), Muwatta Imam Malik (`~1,740`), Shamail Tirmidhi (`~390`), Maarif ul Hadith (`~2,115`), Silsila As-Sahiha (`~3,704`).
* **Part 2 (`bayan_hadith_2.db`):** Musnad Ahmad (`~26,407`), Sunan al-Bayhaqi (`~21,818`), Musannaf Ibn Abi Shaybah (`~39,097`), Kanz al-Ummal (`~44,554`), Sharh Ma'ani al-Athar / Al-Tahawi (`~7,327`), Sunan Al-Daraqutni (`~4,752`), Sunan Darmi (`~3,367`), Muwatta Imam Muhammad (`~1,007`), Sahifa Ibn Hammaam (`~139`).
* **Horizontal RTL Paged Reader (`PagedReaderModal`):** Swipe right-to-left between Hadiths, jump by Book + Hadith Number (**Find Hadith**), toggle Arabic script (`A`), inspect Isnad/Sharh/Usool insights, bookmark, copy, share, save to Collections, add Notes, or play offline TTS audio.

### 3. Ilm al-Rijal, Classical Sharh & Targeted Usool-e-Hadith (`bayan_rijal.db` & `bayan_sharh.db`)
* **Asma-ur-Rijal (`115,735` Narrators / `382,069` Name Variants):** Offline Arabic Isnad parser (`hadithInsightService.ts`) matches narrator chains to display *Jarh wa Ta'dil* authenticity grades, *kunya*, *laqab*, *nasab*, *tabaqah*, city, and death dates.
* **Classical Hadith Sharh (`15,611` Entries across 7 Books + `27,727` Muhaddiseen Gradings):**
  * *Fath al-Bari* (Ibn Hajar — Sahih al-Bukhari)
  * *Al-Minhaj* (Imam an-Nawawi — Sahih Muslim)
  * *Awn al-Mabud* (Sunan Abu Dawood)
  * *Tuhfat al-Ahwadhi* (Jami' at-Tirmidhi)
  * *Hashiyat as-Sindi* (Sunan Ibn Majah & Sunan an-Nasai)
  * *Sharh az-Zarqani* (Muwatta Imam Malik)
* **Targeted Usool-e-Hadith (`2` Books, `115` Chapters):** Surfaces targeted classical excerpts from *Muqaddimah Ibn al-Salah* and *Nukhbat al-Fikar / Nuzhat al-Nazar* when a Hadith involves chain grading, *tadlis*, or weakness indicators, plus **`186` Urdu Istilahat-e-Hadith** definitions.

### 4. Islamic Library (`bayan_tafseer_library.db`)
* **Seerah Books:** `34` classical Seerah volumes (`247` chapters).
* **Fiqh:** `300` structured Fiqh chapters.
* **Tareekh-e-Islam:** `1,332` historical chapters by Maulana Akbar Shah Najeebabadi.
* **Hayat-us-Sahaba:** `859` chapters by Maulana Muhammad Yusuf Kandhlawi.
* **Deeniyat:** `46` chapters by Syed Abul Ala Maududi.
* **Iqbal Poetry:** `627` Urdu/Persian poetic selections (*Kalam-e-Iqbal*).
* **Dedicated Research Tabs:** Direct browsing inside **Library** for *Usool-e-Hadith*, *Hadith Sharh*, *Asma-ur-Rijal*, *Quran & Science*, and *Ask & Islam*.

### 5. Quran & Science Explorer (`bayan_knowledge.db`)
* **`287` Research Articles** across **`16` Scientific Categories** (Cosmology, Embryology, Oceanography, Geology, Physics, Botany, Zoology, Physiology, Neuroscience, Hydrology, Astronomy, History/Archaeology, etc.).
* **`501` Quranic Ayah Cross-Links**, **`73` structured scientific process flow nodes**, and **`214` classical exegesis comparisons**.
* Category filtering, full-text search, Ayah preview links, and offline Urdu/Hindi/English translation + TTS audio.

### 6. Ask & Islam — Non-Muslim Q&A & Comparative Study (`bayan_knowledge.db`)
* **`2,810` Q&A Entries** covering interfaith questions, misconceptions about Islam, theology, ethics, women's rights, comparative scripture, and scientific/philosophical objections.
* Topic filters, instant search, inline offline Urdu/Hindi/English AI translation, and offline audio playback.

### 7. Offline AI Text Translation, Audio TTS & Voice Search
* **On-Device ML Kit Translation (`BayanOfflineTranslator` / `OfflineTranslatePanel.tsx`):** Translate Arabic, Urdu, Hindi, and English texts completely offline on Android with SQLite translation caching (`offline_translation_cache`). Each ~30 MB language model is downloaded strictly on user request from **Settings → Offline Text Translation Models**.
* **Offline Text-to-Speech (`urduSpeech.ts` / `AudioPlayerBar.tsx`):** Play/pause/stop audio narration in Urdu, Hindi, or English across Ayahs, Hadiths, Duas, Tafseers, Science articles, Sharh, and Q&A.
* **Voice Input (`voiceInput.ts`):** Trigger voice-assisted search on supported Android devices.

### 8. Daily Tools, Onboarding & User Safeguards
* **Azkaar & Duas (`AzkaarScreen`):** `310` daily Masnoon Duas & Azkaar organized across `13` categories (bundled offline by default).
* **Prayer Times & Qibla Compass:** On-device solar calculations using optional device GPS coordinates + sensor-based Qibla direction (`expo-location`, `expo-sensors`).
* **Personal Study Tools:** Tasbeeh Counter, Bookmarks, Custom Collections, Notes, Reading History (`Last Read`), and Local JSON Backup / Restore.
* **First-Time Onboarding Tour (`OnboardingTourModal`):** 4-step interactive walkthrough on first launch (persisted offline in SQLite `user_app_state`, with a **Replay App Tour** button inside Settings).
* **Zero Auto-Downloads & Clear Missing-Pack Prompts (`MissingPackCard`):** Screens requiring optional packs never trigger silent background downloads; instead they catch `OfflinePackRequiredError` cleanly and show an English prompt with a one-tap **Open Settings ↗** button.
* **Translation & Data Accuracy Notice + Feedback (`FeedbackModal`):** Settings includes an accuracy notice warning that offline AI translations and compiled datasets may occasionally contain mistakes, paired with a direct **Send Feedback / Report Mistake** button.

---

## Modular Offline Database Architecture

All optional data packs are hosted on [Sameer-Malik20/bayan-offline-packs (`v1.0.0`)](https://github.com/Sameer-Malik20/bayan-offline-packs/releases/tag/v1.0.0) and saved locally in `FileSystem.documentDirectory/SQLite/` only when requested by the user:

| Database File | Size | Delivery Mode | Contents |
|---|---|---|---|
| `bayan_quran_dua.db` | `54.8 MB` | **Bundled in APK/AAB** | `114` Surahs, `30` Parahs, `6,236` Ayahs, `77,429` word meanings, `23` Urdu/EN translations, `310` Duas (`13` categories) |
| `bayan_tafseer_library.db` | `170.9 MB` | **Optional Settings Pack** | `11` Tafseers (`8` UR + `3` EN + intros), `5,423` Ayah-Hadith links, `34` Seerah books, Fiqh, Tareekh, Sahaba, Deeniyat, Iqbal Poetry |
| `bayan_knowledge.db` | `10.4 MB` | **Optional Settings Pack** | `287` Quran & Science articles, `2,810` Ask & Islam Q&A entries, `186` Istilahat-e-Hadith, `6,236` Hindi Quran Ayahs |
| `bayan_hadith_1.db` | `191.6 MB` | **Optional Settings Pack** | Hadith Collections Part 1 (Bukhari through Silsila As-Sahiha) |
| `bayan_hadith_2.db` | `249.7 MB` | **Optional Settings Pack** | Hadith Collections Part 2 (Musnad Ahmad through Kanz al-Ummal) |
| `bayan_rijal.db` | `86.1 MB` | **Optional Settings Pack** | `115,735` Ilm al-Rijal narrator profiles & `382,069` normalized Arabic name lookup variants |
| `bayan_sharh.db` | `116.3 MB` | **Optional Settings Pack** | `15,611` classical Sharh commentaries, `27,727` gradings, `115` Usool-e-Hadith library chapters (stored locally as `bayan_sharh_v2.db`) |

*(Note: `bayan_core.db` is also preserved in the release archive for legacy monolithic setups.)*

---

## Project Structure

```text
bayan-app/
├── App.tsx                       # Root navigation, swipeable bottom tabs, onboarding & modal wiring
├── app.json                      # Expo config (com.bayan.islambayan, v1.1.0, versionCode 2)
├── src/
│   ├── screens/
│   │   ├── HomeScreen.tsx        # Daily Ayah/Hadith, Hijri date, search & quick action grid
│   │   ├── QuranScreen.tsx       # Surah/Parah browser, Mushaf & Ayah reader, jump & search
│   │   ├── HadithScreen.tsx      # 20-book Hadith browser with Find Hadith & RTL reader
│   │   ├── AzkaarScreen.tsx      # 310 Duas & Azkaar across 13 categories
│   │   ├── SeerahLibraryScreen.tsx # Seerah, Fiqh, Tareekh, Sahaba, Deeniyat, Iqbal, Usool, Sharh, Rijal
│   │   ├── ScienceExplorerView.tsx # 287 Quran & Science articles + structured process notes
│   │   └── QaIslamView.tsx       # 2,810 Ask & Islam Q&A entries
│   ├── components/
│   │   ├── AyahDetailModal.tsx   # Word-by-word, translations, Tafseers, linked Hadiths & Science
│   │   ├── PagedReaderModal.tsx  # Horizontal RTL Hadith reader
│   │   ├── HadithCard.tsx        # Hadith display with Isnad Raavis, Usool & Sharh badges
│   │   ├── OfflineTranslatePanel.tsx # On-device ML Kit Urdu/Hindi/English/Arabic translator UI
│   │   ├── MissingPackCard.tsx   # Clean missing-pack instructions + Open Settings shortcut
│   │   ├── OnboardingTourModal.tsx # First-time 4-step user onboarding walkthrough
│   │   ├── ToolsModals.tsx       # Global Search, Bookmarks, Prayer/Qibla, Tasbeeh, Collections, Backup, Settings
│   │   ├── FeedbackModal.tsx     # Report mistake / feedback form
│   │   └── ...                   # Glass UI primitives, AudioPlayerBar, BottomBar, ProgressBar
│   ├── db/
│   │   ├── database.ts           # SQLite shard/pack loaders, search queries & user tables
│   │   ├── knowledgeDb.ts        # Quran & Science, Q&A, Istilahat & Hindi Quran loader
│   │   ├── packErrors.ts         # OfflinePackRequiredError & user-facing instructions
│   │   └── catalog.ts            # Metadata for 20 Hadith books, 25 Translations, 11 Tafseers & Extra Books
│   └── services/
│       ├── hadithInsightService.ts # Arabic Isnad extraction, Rijal matching & Usool rules
│       ├── offlineTranslator.ts  # Native Android ML Kit bridge + SQLite cache
│       ├── urduSpeech.ts         # Offline multi-language TTS audio manager
│       ├── feedbackService.ts    # Feedback submission helper
│       └── voiceInput.ts         # Voice search helper
├── scripts/                      # Python database split & knowledge/Q&A curation scripts
└── tests/bayan.test.mjs          # Automated SQLite schema, data integrity & coverage tests
```

---

## Local Development, Verification & Build

### Prerequisites
* Node.js 18+ & npm
* Python 3.11+ (optional, for running `scripts/` database builders)
* Android SDK / JDK 17+ (for native Android builds)

### Setup
```bash
# 1. Clone the repository
git clone https://github.com/Sameer-Malik20/bayan-app.git
cd bayan-app

# 2. Install dependencies
npm install

# 3. Download bundled base database from bayan-offline-packs Release v1.0.0
# Place bayan_quran_dua.db at: assets/db/bayan_quran_dua.db
# (Optional: place the remaining .db packs in assets/db/ for running full test verification)

# 4. Start Metro / Expo dev server
npx expo start -c
```

### Verification Commands
```bash
npm run build   # tsc --noEmit
npm run lint    # eslint .
npm run test    # node --test tests/*.test.mjs
```

### Android Release Builds
```bash
cd android
.\gradlew.bat assembleRelease   # Outputs signed app-release.apk (~47.6 MB, arm64-v8a)
.\gradlew.bat bundleRelease     # Outputs signed app-release.aab (~56.5 MB, arm64-v8a)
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
