import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemePalette } from "../theme/tokens";
import { TAFSEERS, TRANSLATIONS } from "../db/catalog";
import {
  AyahViewRow,
  getBookmarkedRefSet,
  getParahs,
  getParahStartSurah,
  getSingleHadith,
  getSurahAyahs,
  getSurahs,
  HadithRow,
  ParahRow,
  QuranSearchHit,
  searchQuran,
  subscribeBookmarks,
  SurahRow,
  toggleUserBookmark,
} from "../db/database";
import { hasArabicOrUrdu, stripHtml } from "../utils/formatters";
import { GlassBackground, GlassButton, GlassCard, GlassPill } from "../components/Glass";
import { HadithCard } from "../components/HadithCard";
import {
  animateLayout,
  BookmarkPopView,
  FadeSlideIn,
} from "../components/AnimatedViews";
import { speakUrduText } from "../services/urduSpeech";

export const QuranScreen: React.FC<{
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  trans1: string;
  trans2: string;
  tafseerTable: string;
  onChangePrefs: (t1: string, t2: string, tf: string) => void;
  onOpenAyah: (surah: number, ayah: number) => void;
  registerBackHandler?: (fn: (() => boolean) | null) => void;
}> = ({
  palette,
  arabicFontFamily,
  urduFontFamily,
  trans1,
  trans2,
  tafseerTable,
  onChangePrefs,
  onOpenAyah,
  registerBackHandler,
}) => {
  const [indexMode, setIndexMode] = useState<"surah" | "parah">("surah");
  const [surahs, setSurahs] = useState<SurahRow[]>([]);
  const [parahs, setParahs] = useState<ParahRow[]>([]);
  const [filterQ, setFilterQ] = useState("");
  const [selectedSurah, setSelectedSurah] = useState<SurahRow | null>(null);
  const [ayahs, setAyahs] = useState<AyahViewRow[]>([]);
  const [intros, setIntros] = useState<{ Heading: string; Text: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [onlyWithHadiths, setOnlyWithHadiths] = useState(false);
  const [mushafMode, setMushafMode] = useState(false);
  const [pickerModal, setPickerModal] = useState<"t1" | "t2" | "tf" | null>(null);
  const [quickHadith, setQuickHadith] = useState<HadithRow | null>(null);

  // Quran Search (Surah:Ayah, Arabic, Translations, Tafseer, + loading progress)
  const [searchMode, setSearchMode] = useState<"all" | "arabic" | "translation" | "tafseer">("all");
  const [exactMatch, setExactMatch] = useState(false);
  const [searching, setSearching] = useState(false);
  const [quranHits, setQuranHits] = useState<QuranSearchHit[] | null>(null);

  // Inside-Surah search / Ayah # jump
  const [surahQuery, setSurahQuery] = useState("");
  const [bookmarkedAyahs, setBookmarkedAyahs] = useState<Set<string>>(new Set());
  const ayahListRef = useRef<FlatList<AyahViewRow> | null>(null);

  useEffect(() => {
    const syncBm = () => {
      getBookmarkedRefSet("ayah").then(setBookmarkedAyahs).catch(() => {});
    };
    syncBm();
    return subscribeBookmarks(syncBm);
  }, []);

  // Hierarchical Android hardware back support
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (quickHadith !== null) {
        setQuickHadith(null);
        return true;
      }
      if (pickerModal !== null) {
        setPickerModal(null);
        return true;
      }
      if (quranHits !== null) {
        setQuranHits(null);
        setFilterQ("");
        return true;
      }
      if (selectedSurah !== null) {
        setSelectedSurah(null);
        setSurahQuery("");
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, quickHadith, pickerModal, quranHits, selectedSurah]);

  useEffect(() => {
    Promise.all([getSurahs(), getParahs()])
      .then(([s, p]) => {
        setSurahs(s);
        setParahs(p);
      })
      .finally(() => setLoading(false));
  }, []);

  const openSurah = useCallback(
    async (surah: SurahRow) => {
      animateLayout();
      setSelectedSurah(surah);
      setSurahQuery("");
      setLoading(true);
      try {
        const res = await getSurahAyahs(surah.SurahNumber, trans1, trans2, tafseerTable);
        setAyahs(res.ayahs);
        setIntros(res.intros);
      } finally {
        setLoading(false);
      }
    },
    [trans1, trans2, tafseerTable]
  );

  useEffect(() => {
    if (selectedSurah) {
      openSurah(selectedSurah);
    }
  }, [trans1, trans2, tafseerTable]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenParah = async (p: ParahRow) => {
    const start = await getParahStartSurah(p.ParahNumber);
    const match = surahs.find((s) => s.SurahNumber === start.SurahNumber) ?? surahs[0];
    if (match) openSurah(match);
  };

  const handleTapHadithBadge = async (bookTable: string, hadithNumber: number) => {
    const h = await getSingleHadith(bookTable, hadithNumber);
    if (h) setQuickHadith(h);
  };

  const runGlobalQuranSearch = async () => {
    const q = filterQ.trim();
    if (!q) {
      setQuranHits(null);
      return;
    }
    setSearching(true);
    try {
      const hits = await searchQuran({
        query: q,
        source: searchMode,
        translationCol: trans1,
        tafseerTable,
        exact: exactMatch,
        limit: 60,
      });
      animateLayout();
      setQuranHits(hits);
    } finally {
      setSearching(false);
    }
  };

  const filteredSurahs = surahs.filter((s) =>
    `${s.SurahNumber} ${s.NameEnglish} ${s.NameMeaning} ${s.NameArabic}`
      .toLowerCase()
      .includes(filterQ.toLowerCase())
  );

  // Filter / jump inside an open Surah
  const trimmedSQ = surahQuery.trim();
  const jumpAyahNum = /^\d{1,3}$/.test(trimmedSQ) ? Number(trimmedSQ) : null;
  const baseAyahs = onlyWithHadiths ? ayahs.filter((a) => a.hadithLinks.length > 0) : ayahs;
  const visibleAyahs = trimmedSQ
    ? jumpAyahNum !== null
      ? baseAyahs.filter((a) => a.AyahNumber === jumpAyahNum)
      : baseAyahs.filter((a) =>
          `${a.AyahTextPlain} ${a.T1Text ?? ""} ${a.T2Text ?? ""} ${a.TafseerText ?? ""}`
            .toLowerCase()
            .includes(trimmedSQ.toLowerCase())
        )
    : baseAyahs;

  // SURAH & PARAH INDEX + QURAN SEARCH
  if (!selectedSurah) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.heading, { color: palette.text }]}>Al-Quran Al-Kareem</Text>
          <Text style={{ color: palette.textMuted, fontSize: 12 }}>
            114 Surahs · 30 Parahs · Ayah &amp; Tafseer Search · Attached Hadiths
          </Text>
          <View style={styles.pillRow}>
            <GlassPill
              palette={palette}
              label="114 Surahs"
              active={indexMode === "surah"}
              color={palette.accent}
              onPress={() => {
                setIndexMode("surah");
                setQuranHits(null);
              }}
            />
            <GlassPill
              palette={palette}
              label="30 Parahs"
              active={indexMode === "parah"}
              color={palette.cyan}
              onPress={() => {
                setIndexMode("parah");
                setQuranHits(null);
              }}
            />
          </View>

          <GlassCard palette={palette} rounded="pill" style={{ marginTop: 10 }}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={palette.cyan} />
              <TextInput
                value={filterQ}
                onChangeText={(txt) => {
                  setFilterQ(txt);
                  if (!txt.trim()) setQuranHits(null);
                }}
                onSubmitEditing={runGlobalQuranSearch}
                placeholder="Filter Surah OR Search Ayah (2:255, رحمٰن, mercy)..."
                placeholderTextColor={palette.textMuted}
                style={{ flex: 1, color: palette.text, fontSize: 13 }}
              />
              {filterQ.length > 0 || quranHits !== null ? (
                <TouchableOpacity
                  onPress={() => {
                    setFilterQ("");
                    setQuranHits(null);
                  }}
                >
                  <Ionicons name="close-circle" size={18} color={palette.textMuted} />
                </TouchableOpacity>
              ) : null}
              <GlassButton palette={palette} label={searching ? "..." : "Search"} primary onPress={runGlobalQuranSearch} />
            </View>
          </GlassCard>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {(
                [
                  ["all", "All Quran"],
                  ["arabic", "Arabic"],
                  ["translation", "Translation"],
                  ["tafseer", "Tafseer"],
                ] as const
              ).map(([k, lbl]) => (
                <GlassPill
                  key={k}
                  palette={palette}
                  label={lbl}
                  active={searchMode === k}
                  color={palette.cyan}
                  onPress={() => setSearchMode(k)}
                />
              ))}
              <GlassPill
                palette={palette}
                label={exactMatch ? "Exact ✓" : "Partial"}
                active={exactMatch}
                color={palette.violet}
                onPress={() => setExactMatch((v) => !v)}
              />
            </View>
          </ScrollView>
        </View>

        {quranHits !== null ? (
          <FlatList
            data={quranHits}
            keyExtractor={(item, i) => `${item.SurahNumber}:${item.AyahNumber}-${i}`}
            contentContainerStyle={styles.listPad}
            initialNumToRender={6}
            maxToRenderPerBatch={4}
            updateCellsBatchingPeriod={60}
            windowSize={5}
            removeClippedSubviews
            ListHeaderComponent={
              <View style={styles.searchResultBar}>
                <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 13 }}>
                  Found {quranHits.length} Ayah match{quranHits.length === 1 ? "" : "es"}
                </Text>
                <GlassPill
                  palette={palette}
                  label="Back to 114 Surahs"
                  color={palette.gold}
                  onPress={() => {
                    setQuranHits(null);
                    setFilterQ("");
                  }}
                />
              </View>
            }
            ListEmptyComponent={
              <GlassCard palette={palette}>
                <Text style={{ color: palette.textMuted }}>
                  No Ayahs found for &quot;{filterQ}&quot;. Try Partial mode or switch between Arabic / Translation / Tafseer.
                </Text>
              </GlassCard>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => onOpenAyah(item.SurahNumber, item.AyahNumber)}
              >
                <GlassCard palette={palette} style={{ marginBottom: 10 }}>
                  <View style={styles.ayahTop}>
                    <GlassPill
                      palette={palette}
                      label={`${item.NameEnglish} ${item.SurahNumber}:${item.AyahNumber}`}
                      active
                      color={palette.accent}
                    />
                    <View style={{ flexDirection: "row", gap: 6 }}>
                      {item.HadithCount > 0 ? (
                        <GlassPill
                          palette={palette}
                          label={`${item.HadithCount} Hadith${item.HadithCount > 1 ? "s" : ""}`}
                          active
                          color={palette.gold}
                        />
                      ) : null}
                      <GlassPill palette={palette} label={item.SourceLabel} color={palette.cyan} />
                    </View>
                  </View>
                  <Text style={[styles.arabicAyah, { color: palette.text, fontFamily: arabicFontFamily }]}>
                    {item.AyahTextQalam}
                  </Text>
                  {item.MatchedText ? (
                    <Text
                      numberOfLines={4}
                      style={[
                        hasArabicOrUrdu(item.MatchedText)
                          ? [styles.urduText, { fontFamily: urduFontFamily }]
                          : { fontSize: 13, lineHeight: 20, marginTop: 6 },
                        { color: palette.textMuted },
                      ]}
                    >
                      {stripHtml(item.MatchedText)}
                    </Text>
                  ) : null}
                </GlassCard>
              </TouchableOpacity>
            )}
          />
        ) : indexMode === "surah" ? (
          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => String(item.SurahNumber)}
            contentContainerStyle={styles.listPad}
            initialNumToRender={12}
            maxToRenderPerBatch={8}
            windowSize={7}
            removeClippedSubviews
            renderItem={({ item }) => (
              <TouchableOpacity activeOpacity={0.8} onPress={() => openSurah(item)}>
                <GlassCard palette={palette} style={{ marginBottom: 10 }}>
                  <View style={styles.surahRow}>
                    <View style={[styles.numBadge, { backgroundColor: palette.accentSoft, borderColor: palette.accent }]}>
                      <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 13 }}>
                        {item.SurahNumber}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>
                        {item.NameEnglish}
                      </Text>
                      <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                        {item.NameMeaning} · {item.Type} · {item.AyahCount} Ayahs
                      </Text>
                    </View>
                    <Text style={{ color: palette.gold, fontSize: 22, fontFamily: arabicFontFamily }}>
                      {item.NameArabic}
                    </Text>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            )}
          />
        ) : (
          <FlatList
            data={parahs}
            keyExtractor={(item) => String(item.ParahNumber)}
            contentContainerStyle={styles.listPad}
            initialNumToRender={10}
            maxToRenderPerBatch={8}
            windowSize={5}
            removeClippedSubviews
            renderItem={({ item }) => (
              <TouchableOpacity activeOpacity={0.8} onPress={() => handleOpenParah(item)}>
                <GlassCard palette={palette} style={{ marginBottom: 10 }}>
                  <View style={styles.surahRow}>
                    <View style={[styles.numBadge, { backgroundColor: `${palette.cyan}24`, borderColor: palette.cyan }]}>
                      <Text style={{ color: palette.cyan, fontWeight: "800", fontSize: 13 }}>
                        {item.ParahNumber}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>
                        {item.NameEnglish}
                      </Text>
                      <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                        {item.AyahCount} Ayahs
                      </Text>
                    </View>
                    <Text style={{ color: palette.gold, fontSize: 20, fontFamily: arabicFontFamily }}>
                      {item.Parah}
                    </Text>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    );
  }

  // SELECTED SURAH READER + AYAH # / TEXT SEARCH
  return (
    <View style={styles.container}>
      <View style={styles.readerHeader}>
        <TouchableOpacity
          onPress={() => {
            setSelectedSurah(null);
            setSurahQuery("");
          }}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color={palette.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: palette.text, fontSize: 18 }]}>
            {selectedSurah.SurahNumber}. {selectedSurah.NameEnglish}
          </Text>
          <Text style={{ color: palette.textMuted, fontSize: 11 }}>
            {selectedSurah.AyahCount} Ayahs · {ayahs.filter((a) => a.hadithLinks.length > 0).length} Ayahs with Hadiths
          </Text>
        </View>
        <Text style={{ color: palette.gold, fontSize: 22, fontFamily: arabicFontFamily }}>
          {selectedSurah.NameArabic}
        </Text>
      </View>

      <View style={{ paddingHorizontal: 14, marginBottom: 8 }}>
        <GlassCard palette={palette}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={palette.cyan} />
            <TextInput
              value={surahQuery}
              onChangeText={setSurahQuery}
              placeholder={`Jump to Ayah # (1–${selectedSurah.AyahCount}) or search in Surah...`}
              placeholderTextColor={palette.textMuted}
              style={{ flex: 1, color: palette.text, fontSize: 13 }}
            />
            {surahQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSurahQuery("")}>
                <Ionicons name="close-circle" size={18} color={palette.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        </GlassCard>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.toolbarScroll}
        contentContainerStyle={styles.toolbarContent}
      >
        <GlassPill palette={palette} label={`T1: ${trans1}`} active color={palette.accent} onPress={() => setPickerModal("t1")} />
        <GlassPill palette={palette} label={`T2: ${trans2}`} active color={palette.cyan} onPress={() => setPickerModal("t2")} />
        <GlassPill palette={palette} label={`Tafseer: ${tafseerTable}`} active color={palette.violet} onPress={() => setPickerModal("tf")} />
        <GlassPill
          palette={palette}
          label={onlyWithHadiths ? "With Hadiths ✓" : "With Hadiths"}
          active={onlyWithHadiths}
          color={palette.gold}
          onPress={() => setOnlyWithHadiths((v) => !v)}
        />
        <GlassPill
          palette={palette}
          label={mushafMode ? "Mushaf View ✓" : "Mushaf View"}
          active={mushafMode}
          color={palette.accentBright}
          onPress={() => setMushafMode((v) => !v)}
        />
      </ScrollView>

      <FadeSlideIn triggerKey={`surah-${selectedSurah.SurahNumber}`} style={{ flex: 1 }}>
        <FlatList
          ref={ayahListRef}
          data={visibleAyahs}
          keyExtractor={(item) => `${item.SurahNumber}:${item.AyahNumber}`}
          contentContainerStyle={styles.listPad}
          initialNumToRender={5}
          maxToRenderPerBatch={4}
          updateCellsBatchingPeriod={60}
          windowSize={5}
          removeClippedSubviews
          ListHeaderComponent={
            intros.length > 0 && !mushafMode && !trimmedSQ ? (
              <GlassCard palette={palette} style={{ marginBottom: 12 }}>
                <Text style={{ color: palette.cyan, fontWeight: "800", fontSize: 13, marginBottom: 4 }}>
                  Surah Introduction ({intros[0].Heading})
                </Text>
                <Text style={{ color: palette.textMuted, fontSize: 13, lineHeight: 20 }} numberOfLines={5}>
                  {stripHtml(intros[0].Text)}
                </Text>
              </GlassCard>
            ) : null
          }
          ListEmptyComponent={
            !loading ? (
              <GlassCard palette={palette}>
                <Text style={{ color: palette.textMuted }}>
                  No Ayahs match &quot;{surahQuery}&quot; in this Surah.
                </Text>
              </GlassCard>
            ) : null
          }
            renderItem={({ item }) => {
              const refKey = `${item.SurahNumber}:${item.AyahNumber}`;
              const isBm = bookmarkedAyahs.has(refKey);
              return (
                <GlassCard palette={palette} style={{ marginBottom: 12 }}>
                  <View style={styles.ayahTop}>
                    <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                      <GlassPill palette={palette} label={refKey} active color={palette.accent} />
                      {item.hadithLinks.length > 0 ? (
                        <GlassPill
                          palette={palette}
                          label={`${item.hadithLinks.length} Hadith${item.hadithLinks.length > 1 ? "s" : ""}`}
                          active
                          color={palette.gold}
                          onPress={() => onOpenAyah(item.SurahNumber, item.AyahNumber)}
                        />
                      ) : null}
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      {(hasArabicOrUrdu(item.T1Text) || hasArabicOrUrdu(item.T2Text)) ? (
                        <TouchableOpacity
                          onPress={() => {
                            const urduTxt = hasArabicOrUrdu(item.T1Text) ? item.T1Text : item.T2Text;
                            if (urduTxt) {
                              void speakUrduText(
                                `ayah:${refKey}`,
                                `${selectedSurah.NameEnglish} ${refKey}`,
                                urduTxt
                              );
                            }
                          }}
                        >
                          <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        onPress={async () => {
                          await toggleUserBookmark(
                            "ayah",
                            refKey,
                            `${selectedSurah.NameEnglish} (${refKey})`,
                            item.AyahTextPlain,
                            stripHtml(item.T1Text ?? "")
                          );
                        }}
                      >
                        <BookmarkPopView active={isBm}>
                          <Ionicons
                            name={isBm ? "bookmark" : "bookmark-outline"}
                            size={18}
                            color={palette.gold}
                          />
                        </BookmarkPopView>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => onOpenAyah(item.SurahNumber, item.AyahNumber)}>
                        <Text style={{ color: palette.cyan, fontSize: 12, fontWeight: "700" }}>
                          Open Full View ↗
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

              <TouchableOpacity activeOpacity={0.8} onPress={() => onOpenAyah(item.SurahNumber, item.AyahNumber)}>
                <Text style={[styles.arabicAyah, { color: palette.text, fontFamily: arabicFontFamily }]}>
                  {item.AyahTextQalam || item.AyahTextPlain}
                </Text>
              </TouchableOpacity>

              {!mushafMode && item.T1Text ? (
                <Text
                  style={[
                    hasArabicOrUrdu(item.T1Text)
                      ? [styles.urduText, { fontFamily: urduFontFamily }]
                      : { fontSize: 14, lineHeight: 21, marginTop: 6 },
                    { color: palette.text },
                  ]}
                >
                  {stripHtml(item.T1Text)}
                </Text>
              ) : null}

              {!mushafMode && trans2 !== trans1 && item.T2Text ? (
                <Text
                  style={[
                    hasArabicOrUrdu(item.T2Text)
                      ? [styles.urduText, { fontFamily: urduFontFamily }]
                      : { fontSize: 13, lineHeight: 20, marginTop: 6 },
                    { color: palette.textMuted },
                  ]}
                >
                  {stripHtml(item.T2Text)}
                </Text>
              ) : null}

              {!mushafMode && item.TafseerText ? (
                <TouchableOpacity
                  onPress={() => onOpenAyah(item.SurahNumber, item.AyahNumber)}
                  style={[styles.tafseerBox, { borderTopColor: palette.glassBorder }]}
                >
                  <Text style={{ color: palette.violet, fontSize: 11, fontWeight: "800", marginBottom: 2 }}>
                    Tafseer Preview (tap to expand):
                  </Text>
                  <Text
                    numberOfLines={3}
                    style={[
                      hasArabicOrUrdu(item.TafseerText)
                        ? [styles.urduText, { fontFamily: urduFontFamily, fontSize: 15, lineHeight: 26 }]
                        : { fontSize: 12, lineHeight: 18 },
                      { color: palette.textMuted },
                    ]}
                  >
                    {stripHtml(item.TafseerText)}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {item.hadithLinks.length > 0 ? (
                <View style={[styles.hadithStrip, { borderTopColor: palette.glassBorder }]}>
                  {item.hadithLinks.slice(0, 6).map((hl, idx) => (
                    <GlassPill
                      key={`${hl.book_table}-${hl.hadith_number}-${idx}`}
                      palette={palette}
                      label={`${hl.book_name} #${hl.hadith_number}`}
                      active
                      color={palette.gold}
                      onPress={() => handleTapHadithBadge(hl.book_table, hl.hadith_number)}
                    />
                  ))}
                  {item.hadithLinks.length > 6 ? (
                    <GlassPill
                      palette={palette}
                      label={`+${item.hadithLinks.length - 6} more`}
                      color={palette.cyan}
                      onPress={() => onOpenAyah(item.SurahNumber, item.AyahNumber)}
                    />
                  ) : null}
                </View>
              ) : null}
            </GlassCard>
              );
            }}
          />
      </FadeSlideIn>

      {/* Picker Modal for Translations / Tafseer */}
      <Modal visible={pickerModal !== null} animationType="slide" transparent onRequestClose={() => setPickerModal(null)}>
        <View style={styles.modalBackdrop}>
          <GlassCard palette={palette} style={styles.pickerCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <Text style={{ color: palette.text, fontWeight: "800", fontSize: 16 }}>
                {pickerModal === "tf" ? "Select Tafseer (11)" : "Select Translation (23)"}
              </Text>
              <TouchableOpacity onPress={() => setPickerModal(null)}>
                <Ionicons name="close" size={22} color={palette.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 420 }}>
              {pickerModal === "tf"
                ? TAFSEERS.map((tf) => (
                    <TouchableOpacity
                      key={tf.table}
                      onPress={() => {
                        onChangePrefs(trans1, trans2, tf.table);
                        setPickerModal(null);
                      }}
                      style={[styles.pickRow, { borderBottomColor: palette.glassBorder }]}
                    >
                      <Text style={{ color: tf.table === tafseerTable ? palette.accent : palette.text, fontWeight: "700" }}>
                        {tf.name} · {tf.urdu}
                      </Text>
                      <Text style={{ color: palette.textMuted, fontSize: 11 }}>{tf.author}</Text>
                    </TouchableOpacity>
                  ))
                : TRANSLATIONS.map((t) => {
                    const active = (pickerModal === "t1" ? trans1 : trans2) === t.col;
                    return (
                      <TouchableOpacity
                        key={t.col}
                        onPress={() => {
                          onChangePrefs(
                            pickerModal === "t1" ? t.col : trans1,
                            pickerModal === "t2" ? t.col : trans2,
                            tafseerTable
                          );
                          setPickerModal(null);
                        }}
                        style={[styles.pickRow, { borderBottomColor: palette.glassBorder }]}
                      >
                        <Text style={{ color: active ? palette.accent : palette.text, fontWeight: "700" }}>
                          {t.name}
                        </Text>
                        <Text style={{ color: palette.textMuted, fontSize: 12 }}>{t.urdu}</Text>
                      </TouchableOpacity>
                    );
                  })}
            </ScrollView>
          </GlassCard>
        </View>
      </Modal>

      {/* Quick Hadith Modal when tapping an Ayah's Hadith badge */}
      <Modal visible={quickHadith !== null} animationType="slide" onRequestClose={() => setQuickHadith(null)}>
        <GlassBackground palette={palette}>
          <View style={[styles.readerHeader, { borderBottomWidth: 1, borderBottomColor: palette.glassBorder }]}>
            <TouchableOpacity onPress={() => setQuickHadith(null)} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={palette.text} />
            </TouchableOpacity>
            <Text style={[styles.heading, { color: palette.text, fontSize: 17 }]}>
              {quickHadith ? `${quickHadith.BookName} #${quickHadith.HadithNumber}` : ""}
            </Text>
          </View>
          <ScrollView contentContainerStyle={styles.listPad}>
            {quickHadith ? (
              <HadithCard
                hadith={quickHadith}
                palette={palette}
                arabicFontFamily={arabicFontFamily}
                urduFontFamily={urduFontFamily}
              />
            ) : null}
          </ScrollView>
        </GlassBackground>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 50, paddingHorizontal: 16, paddingBottom: 8 },
  readerHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 48,
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 10,
  },
  backBtn: { padding: 6 },
  heading: { fontSize: 22, fontWeight: "900" },
  pillRow: { flexDirection: "row", gap: 8, marginTop: 8, alignItems: "center" },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchResultBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  listPad: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 120 },
  surahRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  numBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  toolbarScroll: { flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  toolbarContent: { paddingHorizontal: 14, paddingVertical: 4, flexDirection: "row", gap: 8, alignItems: "center" },
  ayahTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  arabicAyah: { fontSize: 25, lineHeight: 44, textAlign: "right", writingDirection: "rtl" },
  urduText: { fontSize: 17, lineHeight: 32, textAlign: "right", writingDirection: "rtl", marginTop: 6 },
  tafseerBox: { marginTop: 10, paddingTop: 8, borderTopWidth: 1 },
  hadithStrip: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", padding: 18 },
  pickerCard: { maxHeight: "82%" },
  pickRow: { paddingVertical: 12, borderBottomWidth: 1 },
});
