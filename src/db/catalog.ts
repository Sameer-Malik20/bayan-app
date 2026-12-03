export interface HadithBookMeta {
  id: number;
  table: string;
  chaptersTable: string;
  name: string;
  urdu: string;
  hasEnglish: boolean;
  hasSanad: boolean;
  approxCount: number;
}

export const HADITH_BOOKS: HadithBookMeta[] = [
  { id: 1, table: "bukhari", chaptersTable: "bukharichapters", name: "Sahih Bukhari", urdu: "صحیح بخاری", hasEnglish: true, hasSanad: true, approxCount: 7282 },
  { id: 2, table: "muslim", chaptersTable: "muslimchapters", name: "Sahih Muslim", urdu: "صحیح مسلم", hasEnglish: true, hasSanad: true, approxCount: 7570 },
  { id: 3, table: "abudawood", chaptersTable: "abudawoodchapters", name: "Abu Dawood", urdu: "سنن ابوداؤد", hasEnglish: true, hasSanad: true, approxCount: 5295 },
  { id: 4, table: "nasai", chaptersTable: "nasaichapters", name: "Sunan Nasai", urdu: "سنن نسائی", hasEnglish: true, hasSanad: true, approxCount: 5772 },
  { id: 5, table: "tirmidhi", chaptersTable: "tirmidhichapters", name: "Jame' Tirmidhi", urdu: "جامع ترمذی", hasEnglish: true, hasSanad: true, approxCount: 3977 },
  { id: 6, table: "ibnemaaja", chaptersTable: "ibnemaajachapters", name: "Ibn-e-Majah", urdu: "سنن ابن ماجہ", hasEnglish: true, hasSanad: true, approxCount: 4346 },
  { id: 7, table: "mishkaat", chaptersTable: "mishkaatchapters", name: "Mishkaat", urdu: "مشکوٰۃ المصابیح", hasEnglish: false, hasSanad: true, approxCount: 6294 },
  { id: 8, table: "motahimammalik", chaptersTable: "motahimammalikchapters", name: "Muwatta Imam Malik", urdu: "موطا امام مالک", hasEnglish: true, hasSanad: false, approxCount: 1740 },
  { id: 9, table: "musnadahmad", chaptersTable: "musnadahmadchapters", name: "Musnad Ahmad", urdu: "مسند احمد", hasEnglish: false, hasSanad: false, approxCount: 26407 },
  { id: 10, table: "shamail", chaptersTable: "shamailchapters", name: "Shamail Tirmidhi", urdu: "شمائل ترمذی", hasEnglish: true, hasSanad: false, approxCount: 390 },
  { id: 11, table: "maarifulhadith", chaptersTable: "maarifulhadithchapters", name: "Maarif ul Hadith", urdu: "معارف الحدیث", hasEnglish: false, hasSanad: false, approxCount: 2115 },
  { id: 12, table: "darmi", chaptersTable: "darmi_chapters", name: "Sunan Darmi", urdu: "سنن دارمی", hasEnglish: false, hasSanad: false, approxCount: 3367 },
  { id: 13, table: "hammaam", chaptersTable: "hammaam_chapters", name: "Sahifa Ibn Hammaam", urdu: "صحیفہ ابن ہمام", hasEnglish: false, hasSanad: false, approxCount: 139 },
  { id: 14, table: "motah_imam_muhammad", chaptersTable: "motah_imam_muhammad_chapters", name: "Muwatta Imam Muhammad", urdu: "موطا امام محمد", hasEnglish: false, hasSanad: false, approxCount: 1007 },
  { id: 15, table: "darqutni", chaptersTable: "darqutni_chapters", name: "Al-Daraqutni", urdu: "سنن دار قطنی", hasEnglish: false, hasSanad: false, approxCount: 4752 },
  { id: 16, table: "tahavi", chaptersTable: "tahavi_chapters", name: "Al-Tahawi", urdu: "طحاوی", hasEnglish: false, hasSanad: false, approxCount: 7327 },
  { id: 17, table: "baihaqi", chaptersTable: "baihaqi_chapters", name: "Al-Bayhaqi", urdu: "سنن کبریٰ للبیہقی", hasEnglish: false, hasSanad: false, approxCount: 21818 },
  { id: 18, table: "shaiba", chaptersTable: "shaiba_chapters", name: "Ibn Abi Shaybah", urdu: "ابن ابی شیبہ", hasEnglish: false, hasSanad: false, approxCount: 39097 },
  { id: 19, table: "kanzulummal", chaptersTable: "kanzulummal_chapters", name: "Kanz al-Ummal", urdu: "کنزالعمال", hasEnglish: false, hasSanad: false, approxCount: 44554 },
  { id: 20, table: "silsila_sahiha", chaptersTable: "silsila_sahiha_chapters", name: "Silsila As-Sahiha", urdu: "السلسلة الصحيحة", hasEnglish: false, hasSanad: true, approxCount: 3704 },
];

export const HADITH_BOOK_MAP: Record<string, HadithBookMeta> = Object.fromEntries(
  HADITH_BOOKS.map((b) => [b.table, b])
);

export interface TranslationMeta {
  col: string;
  name: string;
  urdu: string;
  lang: "ur" | "en" | "hi";
}

export const TRANSLATIONS: TranslationMeta[] = [
  { col: "Jalandhary", name: "Fateh Muhammad Jalandhari", urdu: "مولانا فتح محمد جالندہری", lang: "ur" },
  { col: "Maududi", name: "Syed Abul Ala Maududi", urdu: "مولانا سید ابوالاعلی مودودی", lang: "ur" },
  { col: "Taqi", name: "Muhammad Taqi Usmani", urdu: "مفتی محمد تقی عثمانی", lang: "ur" },
  { col: "Junagarhi", name: "Muhammad Junagarhi", urdu: "مولانا محمد جوناگڑہی", lang: "ur" },
  { col: "AhmadRaza", name: "Ahmad Raza Khan", urdu: "امام احمد رضا خان", lang: "ur" },
  { col: "TahirulQadri", name: "Tahir ul Qadri", urdu: "علامہ طاہر القادری", lang: "ur" },
  { col: "AbdusSalam", name: "Abdus Salam Bhutvi", urdu: "مولانا عبد السلام بھٹوی", lang: "ur" },
  { col: "Kilani", name: "Abdur Rahman Kilani", urdu: "مولانا عبد الرحمٰن کیلانی", lang: "ur" },
  { col: "Islahi", name: "Amin Ahsan Islahi", urdu: "مولانا امین احسن اصلاحی", lang: "ur" },
  { col: "Israr", name: "Dr. Israr Ahmed", urdu: "ڈاکٹر اسرار احمد", lang: "ur" },
  { col: "Aslam", name: "Dr. Aslam Siddiqui", urdu: "ڈاکٹر محمد اسلم صدیقی", lang: "ur" },
  { col: "Jawadi", name: "Syed Zeeshan Haider Jawadi", urdu: "علامہ جوادی", lang: "ur" },
  { col: "Najafi", name: "Muhammad Hussain Najafi", urdu: "محمد حسین نجفی", lang: "ur" },
  { col: "Riffat", name: "Riffat Aijaz", urdu: "محترمہ رفعت اعجاز", lang: "ur" },
  { col: "HindiNadwi", name: "Suhel Farooq Khan & Nadwi (HI)", urdu: "हिंदी · सुहेल फ़ारूक़ ख़ान", lang: "hi" },
  { col: "HindiFarooq", name: "Muhammad Farooq Khan (HI)", urdu: "हिंदी · मुहम्मद फ़ारूक़ ख़ान", lang: "hi" },
  { col: "Transliteration", name: "Transliteration", urdu: "Transliteration", lang: "en" },
  { col: "MaududiEn", name: "Syed Abul Ala Maududi (EN)", urdu: "Maududi English", lang: "en" },
  { col: "TaqiEnglish", name: "Muhammad Taqi Usmani (EN)", urdu: "Taqi Usmani English", lang: "en" },
  { col: "Mubarakpuri", name: "Safi-ur-Rahman al-Mubarakpuri", urdu: "Mubarakpuri", lang: "en" },
  { col: "Pickthall", name: "Muhammed William Pickthall", urdu: "Pickthall", lang: "en" },
  { col: "SaheehInternational", name: "Saheeh International", urdu: "Saheeh International", lang: "en" },
  { col: "Sarwar", name: "Muhammad Sarwar", urdu: "Sarwar", lang: "en" },
  { col: "Shakir", name: "Muhammad Habib Shakir", urdu: "Shakir", lang: "en" },
  { col: "YousufAli", name: "Abdullah Yusuf Ali", urdu: "Yusuf Ali", lang: "en" },
];

export interface TafseerMeta {
  table: string;
  name: string;
  urdu: string;
  author: string;
  lang: "ur" | "en";
  introTable: string;
}

export const TAFSEERS: TafseerMeta[] = [
  { table: "ibnekaseer", name: "Tafseer Ibn-e-Kaseer", urdu: "تفسیر ابنِ کثیر", author: "مولانا محمد جوناگڑہی", lang: "ur", introTable: "" },
  { table: "tafheemulquran", name: "Tafheem ul Quran", urdu: "تفہیم القرآن", author: "مولانا سید ابو الاعلیٰ مودودی", lang: "ur", introTable: "tafheemulquranintro" },
  { table: "maarifulquran", name: "Maarif ul Quran", urdu: "معارف القرآن", author: "مفتی محمد شفیع", lang: "ur", introTable: "" },
  { table: "tafseeralquran", name: "Tafseer Al-Quran", urdu: "تفسیر القرآن الکریم", author: "حافظ عبدالسلام بھٹوی", lang: "ur", introTable: "" },
  { table: "bayanulquran", name: "Bayan ul Quran", urdu: "بیان القرآن", author: "ڈاکٹر اسرار احمد", lang: "ur", introTable: "bayanulquranintro" },
  { table: "taiseerulquran", name: "Taiseer ul Quran", urdu: "تیسیر القرآن", author: "مولانا عبد الرحمٰن کیلانی", lang: "ur", introTable: "" },
  { table: "ahsanulbayan", name: "Ahsan ul Bayan", urdu: "احسن البیان", author: "مولانا صلاح الدین یوسف", lang: "ur", introTable: "" },
  { table: "aasanquran", name: "Aasan Quran", urdu: "آسان قرآن", author: "مفتی محمد تقی عثمانی", lang: "ur", introTable: "aasanquranintro" },
  { table: "ibnekaseerenglish", name: "Ibn-e-Kaseer (EN)", urdu: "تفسیر ابنِ کثیر", author: "Hafiz Ibn Kathir", lang: "en", introTable: "" },
  { table: "tafheemenglish", name: "Tafheem ul Quran (EN)", urdu: "تفہیم القرآن", author: "Syed Abul Ala Maududi", lang: "en", introTable: "tafheemenglishintro" },
  { table: "maarifulquranenglish", name: "Maarif ul Quran (EN)", urdu: "معارف القرآن", author: "Mufti Muhammad Shafi", lang: "en", introTable: "" },
];

export type ExtraBookKey = "tareekh" | "hayatussahaba" | "deeniyat" | "poetry";

export const EXTRA_BOOKS: Record<ExtraBookKey, { name: string; urdu: string; author: string; count: number }> = {
  tareekh: { name: "Tareekh-e-Islam", urdu: "تاریخِ اسلام", author: "مولانا اکبر شاہ نجیب آبادی", count: 1332 },
  hayatussahaba: { name: "Hayat-us-Sahaba", urdu: "حیاۃ الصحابہ ؓ", author: "مولانا محمد یوسف کاندھلوی", count: 859 },
  deeniyat: { name: "Deeniyat", urdu: "دینیات", author: "مولانا سید ابوالاعلیٰ مودودی", count: 46 },
  poetry: { name: "Iqbal Poetry", urdu: "کلامِ اقبال", author: "ڈاکٹر علامہ محمد اقبال", count: 627 },
};
