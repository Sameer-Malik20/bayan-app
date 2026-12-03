import React, { useCallback, useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemePalette } from "../theme/tokens";
import {
  getCollectionsWithCounts,
  getHomeMoments,
  getLastReadList,
  HomeMoments,
  UserCollectionRow,
  UserLastReadRow,
} from "../db/database";
import { getHijriDateString, stripHtml } from "../utils/formatters";
import { GlassCard, GlassPill } from "../components/Glass";
import { BayanLogo } from "../components/BayanLogo";
import { MainTab } from "../components/GlassBottomBar";
import { LibraryKind } from "./SeerahLibraryScreen";
import { animateLayout, FadeSlideIn } from "../components/AnimatedViews";
import { speakOfflineAudio, speakUrduText } from "../services/urduSpeech";
import { useResponsive } from "../utils/responsive";

interface QuickTile {
  id: string;
  label: string;
  sub: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  action: () => void;
}

export type ToolModalType =
  | "prayer"
  | "bookmarks"
  | "settings"
  | "tasbeeh"
  | "collections"
  | "backup"
  | "science"
  | "qa"
  | "feedback";

export const HomeScreen: React.FC<{
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  hadithReady?: boolean;
  collectionsTick?: number;
  onNavigateTab: (tab: MainTab) => void;
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenSearch: (initialQuery?: string) => void;
  onOpenLibraryKind: (kind: LibraryKind) => void;
  onOpenModal: (modal: ToolModalType) => void;
  onOpenCollectionDirect?: (collectionName: string) => void;
  onToggleTheme: () => void;
}> = ({
  palette,
  arabicFontFamily,
  urduFontFamily,
  hadithReady,
  collectionsTick = 0,
  onNavigateTab,
  onOpenAyah,
  onOpenSearch,
  onOpenLibraryKind,
  onOpenModal,
  onOpenCollectionDirect,
  onToggleTheme,
}) => {
    const resp = useResponsive();
    const [moments, setMoments] = useState<HomeMoments | null>(null);
    const [collections, setCollections] = useState<UserCollectionRow[]>([]);
    const [lastReads, setLastReads] = useState<UserLastReadRow[]>([]);
    const [searchDraft, setSearchDraft] = useState("");
    const [loading, setLoading] = useState(true);
    const [expandedGrid, setExpandedGrid] = useState(false);

    const load = useCallback(async () => {
      setLoading(true);
      try {
        const [m, cols, lrs] = await Promise.all([
          getHomeMoments(),
          getCollectionsWithCounts(),
          getLastReadList(),
        ]);
        setMoments(m);
        setCollections(cols);
        setLastReads(lrs);
      } finally {
        setLoading(false);
      }
    }, []);

    useEffect(() => {
      load();
    }, [load, hadithReady, collectionsTick]);

    // Core Explore Library boxes visible immediately (Science, Non-Muslim Q&A, Deeniyat, Istilahat, Feedback + More)
    const collapsedTiles: QuickTile[] = [
      {
        id: "science",
        label: "Quran & Science",
        sub: "287 Proofs",
        icon: "flask-outline",
        color: "#10B981",
        action: () => onOpenModal("science"),
      },
      {
        id: "qa",
        label: "Non-Muslim Q&A",
        sub: "2,810+ Q&A",
        icon: "chatbubbles-outline",
        color: palette.cyan,
        action: () => onOpenModal("qa"),
      },
      {
        id: "deeniyat",
        label: "Deeniyat",
        sub: "Understand Islam",
        icon: "book-outline",
        color: palette.accent,
        action: () => onOpenLibraryKind("deeniyat"),
      },
      {
        id: "istilahat",
        label: "Istilahat",
        sub: "اصطلاحاتِ حدیث",
        icon: "school-outline",
        color: palette.gold,
        action: () => onOpenLibraryKind("istilahat"),
      },
      {
        id: "feedback",
        label: "Feedback",
        sub: "Share Ideas",
        icon: "paper-plane-outline",
        color: palette.violet,
        action: () => onOpenModal("feedback"),
      },
      {
        id: "more",
        label: "More",
        sub: "10+ Books & Tools",
        icon: "grid-outline",
        color: palette.gold,
        action: () => {
          animateLayout();
          setExpandedGrid(true);
        },
      },
    ];

    const expandedTiles: QuickTile[] = [
      ...collapsedTiles.slice(0, 5),
      {
        id: "fiqh",
        label: "Fiqh",
        sub: "300 Topics",
        icon: "scale-outline",
        color: palette.cyan,
        action: () => onOpenLibraryKind("fiqh"),
      },
      {
        id: "tareekh",
        label: "Tareekh",
        sub: "99 Chapters",
        icon: "time-outline",
        color: palette.gold,
        action: () => onOpenLibraryKind("tareekh"),
      },
      {
        id: "sahaba",
        label: "Sahaba",
        sub: "55 Chapters",
        icon: "people-outline",
        color: palette.violet,
        action: () => onOpenLibraryKind("hayatussahaba"),
      },
      {
        id: "collections",
        label: "Collections",
        sub: `${collections.length} Folders`,
        icon: "albums-outline",
        color: palette.accentBright,
        action: () => onOpenModal("collections"),
      },
      {
        id: "poetry",
        label: "Iqbal",
        sub: "4 Books",
        icon: "journal-outline",
        color: palette.accentBright,
        action: () => onOpenLibraryKind("poetry"),
      },
      {
        id: "backup",
        label: "Backup",
        sub: "Save & Restore",
        icon: "cloud-upload-outline",
        color: palette.cyan,
        action: () => onOpenModal("backup"),
      },
      {
        id: "prayer",
        label: "Prayer & Qibla",
        sub: "Times + Compass",
        icon: "compass-outline",
        color: palette.accent,
        action: () => onOpenModal("prayer"),
      },
      {
        id: "tasbeeh",
        label: "Tasbeeh",
        sub: "Dhikr Counter",
        icon: "radio-button-on-outline",
        color: palette.gold,
        action: () => onOpenModal("tasbeeh"),
      },
      {
        id: "bookmarks",
        label: "Bookmarks",
        sub: "Saved & Notes",
        icon: "bookmarks-outline",
        color: palette.violet,
        action: () => onOpenModal("bookmarks"),
      },
      {
        id: "seerah",
        label: "Seerah",
        sub: "34 Books",
        icon: "library-outline",
        color: palette.cyan,
        action: () => onOpenLibraryKind("seerah"),
      },
      {
        id: "less",
        label: "Less",
        sub: "Collapse",
        icon: "chevron-up-outline",
        color: palette.textMuted,
        action: () => {
          animateLayout();
          setExpandedGrid(false);
        },
      },
    ];

    const visibleTiles = expandedGrid ? expandedTiles : collapsedTiles;

    return (
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingHorizontal: resp.horizontalPad,
            maxWidth: resp.maxContentWidth,
            width: "100%",
            alignSelf: "center",
          },
        ]}
      >
        {/* Top Header with Custom Bayan Emblem */}
        <View style={styles.topRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <BayanLogo size={44} />
            <View>
              <Text style={{ color: palette.accent, fontSize: 11, fontWeight: "700" }}>
                {getHijriDateString()}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
                <Text style={[styles.brand, { color: palette.text }]}>Bayan</Text>
                <Text style={{ color: palette.gold, fontSize: 20, fontFamily: arabicFontFamily }}>
                  بَيَان
                </Text>
              </View>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={() => onOpenModal("backup")}
              style={[styles.circleBtn, { backgroundColor: palette.glassFill, borderColor: palette.glassBorder }]}
            >
              <Ionicons name="cloud-upload-outline" size={18} color={palette.cyan} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onToggleTheme}
              style={[styles.circleBtn, { backgroundColor: palette.glassFill, borderColor: palette.glassBorder }]}
            >
              <Ionicons
                name={palette.mode === "radiant" ? "sunny-outline" : "moon-outline"}
                size={18}
                color={palette.gold}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onOpenModal("settings")}
              style={[styles.circleBtn, { backgroundColor: palette.glassFill, borderColor: palette.glassBorder }]}
            >
              <Ionicons name="settings-outline" size={18} color={palette.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <GlassCard palette={palette} rounded="pill" style={{ marginBottom: 14 }}>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color={palette.cyan} />
            <TextInput
              value={searchDraft}
              onChangeText={setSearchDraft}
              onSubmitEditing={() => onOpenSearch(searchDraft)}
              placeholder="Search 196,953 Hadiths, 6,236 Ayahs, 2:255"
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
            />
            <TouchableOpacity
              onPress={() => onOpenSearch(searchDraft)}
              style={[styles.goBtn, { backgroundColor: palette.accent }]}
            >
              <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </GlassCard>

        {/* Verified Offline Metrics */}
        <View style={styles.statsRow}>
          <GlassPill palette={palette} label="6,236 Ayahs" active color={palette.accent} onPress={() => onNavigateTab("quran")} />
          <GlassPill palette={palette} label="196,953 Hadiths" active color={palette.cyan} onPress={() => onNavigateTab("hadith")} />
          <GlassPill
            palette={palette}
            label={`${moments?.stats.linkedAyahs ?? 1314} Linked Ayahs`}
            active
            color={palette.gold}
            onPress={() => onNavigateTab("quran")}
          />
        </View>

        {/* 6-Box + More Quick Grid (Dribbble ref_ui2 clean crisp surfaces) */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>Explore Library</Text>
          <TouchableOpacity
            onPress={() => {
              animateLayout();
              setExpandedGrid((v) => !v);
            }}
          >
            <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700" }}>
              {expandedGrid ? "Show 6" : "Show all tools"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          {visibleTiles.map((t) => (
            <TouchableOpacity
              key={t.id}
              activeOpacity={0.8}
              onPress={t.action}
              style={{ width: resp.tileWidthPercent }}
            >
              <View
                style={[
                  styles.tileBox,
                  {
                    backgroundColor: palette.glassFill,
                    borderColor: palette.glassBorder,
                  },
                ]}
              >
                <View style={[styles.tileIcon, { backgroundColor: `${t.color}20` }]}>
                  <Ionicons name={t.icon} size={18} color={t.color} />
                </View>
                <Text style={[styles.tileTitle, { color: palette.text }]} numberOfLines={1}>
                  {t.label}
                </Text>
                <Text style={{ color: palette.textMuted, fontSize: 10 }} numberOfLines={1}>
                  {t.sub}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Collections Section directly on Home Page */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>Your Collections</Text>
          <TouchableOpacity
            onPress={() => onOpenModal("collections")}
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <Ionicons name="albums-outline" size={15} color={palette.accent} />
            <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700" }}>View Full</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {collections.map((c) => (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.82}
                onPress={() =>
                  onOpenCollectionDirect ? onOpenCollectionDirect(c.name) : onOpenModal("collections")
                }
              >
                <View
                  style={[
                    styles.colCard,
                    {
                      backgroundColor: palette.glassFill,
                      borderColor: palette.glassBorder,
                    },
                  ]}
                >
                  <Ionicons name="folder-outline" size={18} color={palette.gold} />
                  <Text style={{ color: palette.text, fontWeight: "700", fontSize: 13 }} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text style={{ color: palette.textMuted, fontSize: 11 }}>{c.count} items</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Manual Last Read Pill if saved */}
        {lastReads.length > 0 ? (
          <TouchableOpacity activeOpacity={0.85} onPress={() => onOpenModal("bookmarks")}>
            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Ionicons name="flag" size={18} color={palette.gold} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: palette.textMuted, fontSize: 11, fontWeight: "700" }}>
                    MANUAL LAST READ
                  </Text>
                  <Text style={{ color: palette.text, fontWeight: "700", fontSize: 14 }} numberOfLines={1}>
                    {lastReads[0].title}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
              </View>
            </GlassCard>
          </TouchableOpacity>
        ) : null}

        {/* Daily Illumination */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>Daily Reading</Text>
          <TouchableOpacity onPress={load} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Ionicons name="refresh" size={15} color={palette.accent} />
            <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700" }}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {!loading && moments ? (
          <FadeSlideIn triggerKey={`moments-${moments.ayah.SurahNumber}-${moments.ayah.AyahNumber}`}>
            {/* Elevated crisp white signature hero card per Dribbble ref_ui2 */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => onOpenAyah(moments.ayah.SurahNumber, moments.ayah.AyahNumber)}
            >
              <GlassCard palette={palette} variant="elevated" style={{ marginBottom: 12 }}>
                <View style={[styles.cardMeta, { justifyContent: "space-between", alignItems: "center" }]}>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, flex: 1 }}>
                    <View style={[styles.lightBadge, { backgroundColor: "#ECFDF5" }]}>
                      <Text style={{ color: "#059669", fontSize: 11, fontWeight: "800" }}>
                        Ayah · {moments.ayah.SurahEnglish} {moments.ayah.SurahNumber}:{moments.ayah.AyahNumber}
                      </Text>
                    </View>
                    {moments.ayah.HadithCount > 0 ? (
                      <View style={[styles.lightBadge, { backgroundColor: "#FEF3C7" }]}>
                        <Text style={{ color: "#B45309", fontSize: 11, fontWeight: "800" }}>
                          {moments.ayah.HadithCount} Hadiths
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      void speakOfflineAudio({
                        key: `home-ayah-${moments.ayah.SurahNumber}:${moments.ayah.AyahNumber}`,
                        title: `Ayah ${moments.ayah.SurahNumber}:${moments.ayah.AyahNumber}`,
                        ur: moments.ayah.TranslationUrdu,
                        hi: moments.ayah.TranslationHindi,
                        en: moments.ayah.TranslationEnglish,
                      })
                    }
                  >
                    <Ionicons name="volume-high-outline" size={19} color="#059669" />
                  </TouchableOpacity>
                </View>
                <Text
                  style={[
                    styles.arabicTxt,
                    { color: palette.surfaceInk, fontFamily: arabicFontFamily },
                  ]}
                >
                  {moments.ayah.AyahTextQalam}
                </Text>
                <Text
                  style={[
                    styles.urduTxt,
                    { color: palette.surfaceInk, fontFamily: urduFontFamily },
                  ]}
                >
                  {stripHtml(moments.ayah.TranslationUrdu)}
                </Text>
                <Text style={{ color: palette.surfaceInkMuted, fontSize: 12, marginTop: 6 }}>
                  {stripHtml(moments.ayah.TranslationEnglish)}
                </Text>
                {moments.ayah.TranslationHindi ? (
                  <Text style={{ color: palette.surfaceInkMuted, fontSize: 12.5, marginTop: 4 }}>
                    {moments.ayah.TranslationHindi}
                  </Text>
                ) : null}
              </GlassCard>
            </TouchableOpacity>

            <GlassCard palette={palette} style={{ marginBottom: 12 }}>
              <View style={[styles.cardMeta, { justifyContent: "space-between", alignItems: "center" }]}>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, flex: 1 }}>
                  <GlassPill
                    palette={palette}
                    label={`Hadith · ${moments.hadith.BookName} #${moments.hadith.HadithNumber}`}
                    active
                    color={palette.gold}
                  />
                  {moments.hadith.Sanad ? (
                    <GlassPill
                      palette={palette}
                      label={`حکم: ${moments.hadith.Sanad}`}
                      active
                      color={moments.hadith.Sanad === "ضعیف" ? palette.danger : palette.accent}
                    />
                  ) : null}
                </View>
                <TouchableOpacity
                  onPress={() =>
                    void speakOfflineAudio({
                      key: `home-hadith-${moments.hadith.BookTable}-${moments.hadith.HadithNumber}`,
                      title: `${moments.hadith.BookName} #${moments.hadith.HadithNumber}`,
                      ur: stripHtml(moments.hadith.Urdu),
                      en: stripHtml(moments.hadith.English),
                    })
                  }
                >
                  <Ionicons name="volume-high-outline" size={19} color={palette.cyan} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.arabicTxt, { color: palette.text, fontFamily: arabicFontFamily, fontSize: 19 }]}>
                {stripHtml(moments.hadith.Arabic).slice(0, 260)}
              </Text>
              <Text style={[styles.urduTxt, { color: palette.textMuted, fontFamily: urduFontFamily }]}>
                {stripHtml(moments.hadith.Urdu).slice(0, 260)}
              </Text>
            </GlassCard>

            <GlassCard palette={palette} style={{ marginBottom: 12 }}>
              <View style={[styles.cardMeta, { justifyContent: "space-between", alignItems: "center" }]}>
                <GlassPill palette={palette} label={`Zikr · ${stripHtml(moments.zikr.title)}`} active color={palette.cyan} />
                <TouchableOpacity
                  onPress={() =>
                    void speakUrduText(
                      `home-zikr-${moments.zikr.id}`,
                      stripHtml(moments.zikr.title),
                      [stripHtml(moments.zikr.title), stripHtml(moments.zikr.translation)].join("۔ ")
                    )
                  }
                >
                  <Ionicons name="volume-high-outline" size={19} color={palette.cyan} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.arabicTxt, { color: palette.text, fontFamily: arabicFontFamily, fontSize: 20 }]}>
                {stripHtml(moments.zikr.arabic_text)}
              </Text>
              <Text style={[styles.urduTxt, { color: palette.textMuted, fontFamily: urduFontFamily }]}>
                {stripHtml(moments.zikr.translation)}
              </Text>
            </GlassCard>
          </FadeSlideIn>
        ) : null}
      </ScrollView>
    );
  };

const styles = StyleSheet.create({
  scroll: {
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 124,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  brand: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 2,
  },
  goBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 18,
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 18,
  },
  gridItem: {
    width: "31.7%",
  },
  tileBox: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  tileTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  colCard: {
    minWidth: 128,
    borderRadius: 22,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  cardMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 8,
  },
  lightBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  arabicTxt: {
    fontSize: 23,
    lineHeight: 40,
    textAlign: "right",
    writingDirection: "rtl",
    marginBottom: 8,
  },
  urduTxt: {
    fontSize: 16,
    lineHeight: 28,
    textAlign: "right",
    writingDirection: "rtl",
  },
});
