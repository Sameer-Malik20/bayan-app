import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemePalette } from "../theme/tokens";
import { HADITH_BOOK_MAP, HADITH_BOOKS, HadithBookMeta } from "../db/catalog";
import {
  getBookmarkedRefSet,
  getHadithByNumber,
  getHadithChapters,
  getHadithList,
  HadithChapterRow,
  HadithGradeFilter,
  HadithRow,
  searchHadiths,
  subscribeBookmarks,
  toggleUserBookmark,
} from "../db/database";
import { stripHtml } from "../utils/formatters";
import { subscribeUrduAudio } from "../services/urduSpeech";
import { GlassButton, GlassCard, GlassPill } from "../components/Glass";
import { HadithCard } from "../components/HadithCard";
import { HighlightText } from "../components/HighlightText";
import { getPackMissingMessage } from "../db/packErrors";
import { MissingPackCard } from "../components/MissingPackCard";
import { ActionableItem, ItemActionModal } from "../components/ItemActionModal";
import { PagedReaderItem, PagedReaderModal } from "../components/PagedReaderModal";
import { FadeSlideIn } from "../components/AnimatedViews";

type SearchField = "auto" | "urdu" | "english" | "arabic" | "chapter";

export const HadithScreen: React.FC<{
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  registerBackHandler?: (fn: (() => boolean) | null) => void;
  onOpenSettings?: () => void;
  jumpTarget?: { bookTable: string; chapterId: number; hadithNumber?: number; offset?: number; ts: number } | null;
}> = ({ palette, arabicFontFamily, urduFontFamily, registerBackHandler, onOpenSettings, jumpTarget }) => {
  const [selectedBook, setSelectedBook] = useState<HadithBookMeta | null>(null);
  const [viewMode, setViewMode] = useState<"chapters" | "hadiths">("chapters");
  const [chapters, setChapters] = useState<HadithChapterRow[]>([]);
  const [chapterQuery, setChapterQuery] = useState("");
  const [selectedChapterId, setSelectedChapterId] = useState<number | null>(null);
  const [selectedChapterTopic, setSelectedChapterTopic] = useState<string | null>(null);
  const [gradeFilter, setGradeFilter] = useState<HadithGradeFilter>("all");
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [missingPackMsg, setMissingPackMsg] = useState<string | null>(null);

  // Shared Bookmark + Audio + Modal state (lifted from HadithCard for 60fps FlatList perf!)
  const [bookmarkedRefs, setBookmarkedRefs] = useState<Set<string>>(new Set());
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const [actionItem, setActionItem] = useState<ActionableItem | null>(null);
  const [readerIndex, setReaderIndex] = useState<number | null>(null);

  // Browse state
  const [hadiths, setHadiths] = useState<HadithRow[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");
  const hadithListRef = useRef<FlatList<HadithRow> | null>(null);
  const pendingHadithScrollRef = useRef<number | null>(null);

  // Hadith Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchField, setSearchField] = useState<SearchField>("auto");
  const [exactMatch, setExactMatch] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<HadithRow[] | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 1600);
  }, []);

  useEffect(() => {
    const syncBm = () => {
      getBookmarkedRefSet("hadith").then(setBookmarkedRefs).catch(() => {});
    };
    syncBm();
    const unsubBm = subscribeBookmarks(syncBm);
    const unsubAu = subscribeUrduAudio((s) => {
      setActiveAudioKey(s.status !== "idle" ? s.activeKey : null);
    });
    return () => {
      unsubBm();
      unsubAu();
    };
  }, []);

  useEffect(() => {
    if (!jumpTarget) return;
    const meta = HADITH_BOOK_MAP[jumpTarget.bookTable];
    if (!meta) return;
    pendingHadithScrollRef.current = jumpTarget.hadithNumber ?? null;
    setSearchResults(null);
    setGradeFilter("all");
    setSelectedBook(meta);
    setSelectedChapterId(jumpTarget.chapterId);
    setViewMode("hadiths");
    setOffset(jumpTarget.offset ?? 0);
    setChaptersLoading(true);
    getHadithChapters(meta.table)
      .then((ch) => {
        setChapters(ch);
        const found = ch.find((c) => c.Id === jumpTarget.chapterId);
        setSelectedChapterTopic(found?.Topic ?? null);
      })
      .finally(() => setChaptersLoading(false));
  }, [jumpTarget]);

  useEffect(() => {
    const targetNum = pendingHadithScrollRef.current;
    if (targetNum == null || viewMode !== "hadiths" || hadiths.length === 0) return;
    const idx = hadiths.findIndex((h) => h.HadithNumber === targetNum);
    if (idx < 0) return;
    pendingHadithScrollRef.current = null;
    const timer = setTimeout(() => {
      hadithListRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0.1 });
    }, 150);
    return () => clearTimeout(timer);
  }, [hadiths, viewMode]);

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (actionItem !== null) {
        setActionItem(null);
        return true;
      }
      if (searchResults !== null) {
        setSearchResults(null);
        setSearchQuery("");
        return true;
      }
      if (selectedBook !== null && viewMode === "hadiths") {
        setViewMode("chapters");
        setSelectedChapterId(null);
        setSelectedChapterTopic(null);
        setOffset(0);
        return true;
      }
      if (selectedBook !== null) {
        setSelectedBook(null);
        setChapters([]);
        setChapterQuery("");
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, actionItem, searchResults, selectedBook, viewMode]);

  const loadHadiths = useCallback(
    async (book: HadithBookMeta, chId: number | null, grade: HadithGradeFilter, off: number) => {
      setLoading(true);
      setMissingPackMsg(null);
      try {
        const res = await getHadithList(book.table, chId, grade, off, 25);
        setHadiths(res.items);
        setTotal(res.total);
      } catch (err) {
        setHadiths([]);
        setTotal(0);
        setMissingPackMsg(getPackMissingMessage(err));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const openBook = useCallback(async (b: HadithBookMeta) => {
    setSearchResults(null);
    setSearchQuery("");
    setChapterQuery("");
    setMissingPackMsg(null);
    setSelectedBook(b);
    setSelectedChapterId(null);
    setSelectedChapterTopic(null);
    setOffset(0);
    setViewMode("chapters");
    setChaptersLoading(true);
    try {
      const ch = await getHadithChapters(b.table);
      setChapters(ch);
    } catch (err) {
      setChapters([]);
      setMissingPackMsg(getPackMissingMessage(err));
    } finally {
      setChaptersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedBook || viewMode !== "chapters") return;
    setChaptersLoading(true);
    setMissingPackMsg(null);
    getHadithChapters(selectedBook.table, chapterQuery)
      .then(setChapters)
      .catch((err) => {
        setChapters([]);
        setMissingPackMsg(getPackMissingMessage(err));
      })
      .finally(() => setChaptersLoading(false));
  }, [selectedBook, viewMode, chapterQuery]);

  useEffect(() => {
    if (selectedBook && viewMode === "hadiths" && searchResults === null) {
      loadHadiths(selectedBook, selectedChapterId, gradeFilter, offset);
    }
  }, [selectedBook, viewMode, selectedChapterId, gradeFilter, offset, searchResults, loadHadiths]);

  const runSearch = async () => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setMissingPackMsg(null);
      return;
    }
    setSearching(true);
    setMissingPackMsg(null);
    try {
      const hits = await searchHadiths({
        query: q,
        bookTable: selectedBook ? selectedBook.table : "all",
        field: searchField,
        exact: exactMatch,
        gradeFilter,
        limit: 60,
      });
      setSearchResults(hits);
    } catch (err) {
      setSearchResults([]);
      setMissingPackMsg(getPackMissingMessage(err));
    } finally {
      setSearching(false);
    }
  };

  const handleOpenInChapter = useCallback(
    async (bookTable: string, chapterId: number, chapterTitle: string | null) => {
      const meta = HADITH_BOOK_MAP[bookTable];
      if (!meta) return;
      setSearchResults(null);
      setMissingPackMsg(null);
      setSelectedBook(meta);
      setSelectedChapterId(chapterId);
      setSelectedChapterTopic(chapterTitle);
      setOffset(0);
      setViewMode("hadiths");
      try {
        const ch = await getHadithChapters(meta.table);
        setChapters(ch);
        const found = ch.find((c) => c.Id === chapterId);
        if (found?.Topic) setSelectedChapterTopic(found.Topic);
      } catch (err) {
        setChapters([]);
        setMissingPackMsg(getPackMissingMessage(err));
      }
    },
    []
  );

  const renderHadithRow = useCallback(
    ({ item, index }: { item: HadithRow; index: number }) => {
      const rKey = `${item.BookTable ?? "hadith"}:${item.HadithNumber}`;
      return (
        <HadithCard
          hadith={item}
          palette={palette}
          arabicFontFamily={arabicFontFamily}
          urduFontFamily={urduFontFamily}
          highlightQuery={searchResults !== null ? searchQuery : undefined}
          isBookmarked={bookmarkedRefs.has(rKey)}
          isSpeaking={activeAudioKey === `hadith:${rKey}`}
          onNotify={notify}
          onOpenMenu={() => setReaderIndex(index)}
          onOpenInChapter={handleOpenInChapter}
        />
      );
    },
    [
      palette,
      arabicFontFamily,
      urduFontFamily,
      searchResults,
      searchQuery,
      bookmarkedRefs,
      activeAudioKey,
      notify,
      handleOpenInChapter,
    ]
  );

  const handleJumpToHadith = useCallback(
    async (bookTable: string, hadithNumber: number) => {
      const meta = HADITH_BOOK_MAP[bookTable];
      if (!meta) return;
      const found = await getHadithByNumber(bookTable, hadithNumber);
      if (!found) {
        notify(`Hadith #${hadithNumber} not found in ${meta.name}`);
        return;
      }
      setSearchResults(null);
      setSelectedBook(meta);
      setSelectedChapterId(found.ChapterId);
      setSelectedChapterTopic(found.Chapter ?? null);
      setOffset(0);
      setViewMode("hadiths");
      const [res, ch] = await Promise.all([
        getHadithList(meta.table, found.ChapterId, "all", 0, 50),
        getHadithChapters(meta.table),
      ]);
      setChapters(ch);
      setHadiths(res.items);
      setTotal(res.total);
      const idx = res.items.findIndex((h) => h.HadithNumber === hadithNumber);
      if (idx >= 0) {
        setReaderIndex(idx);
      } else {
        setHadiths([found]);
        setTotal(1);
        setReaderIndex(0);
      }
    },
    [notify]
  );

  const readerSourceItems = searchResults !== null ? searchResults : hadiths;
  const readerItems = useMemo<PagedReaderItem[]>(
    () =>
      readerSourceItems.map((h) => {
        const rKey = `${h.BookTable ?? "hadith"}:${h.HadithNumber}`;
        const bLabel = h.BookName ?? h.BookTable ?? "Hadith";
        const bUrdu = h.BookUrdu || bLabel;
        const ar = stripHtml(h.Arabic);
        const ur = stripHtml(h.Urdu);
        const en = stripHtml(h.English);
        return {
          key: `${rKey}-${h.Id}`,
          tabLabel: `${bUrdu} ${h.HadithNumber}`,
          badgeLabel: `${bLabel} #${h.HadithNumber}`,
          title: h.Chapter ?? "",
          subtitle: `${bUrdu} حدیث نمبر: ${h.HadithNumber}`,
          sanad: h.Sanad,
          arabic: ar,
          urdu: ur,
          english: en,
          rawHadith: h,
          actionable: {
            itemType: "hadith",
            refKey: rKey,
            title: `${bLabel} #${h.HadithNumber}`,
            subtitle: h.Chapter ?? "",
            originalText: ar,
            translationText: [ur, en].filter(Boolean).join("\n\n"),
            urduSpeechText: [stripHtml(h.Chapter), ur].filter(Boolean).join("۔ "),
            bookTable: h.BookTable,
            chapterId: h.ChapterId,
            chapterTitle: h.Chapter,
          },
        };
      }),
    [readerSourceItems]
  );

  const renderSearchPanel = () => (
    <View style={{ marginBottom: 10, gap: 8 }}>
      <GlassCard palette={palette} rounded="pill">
        <View style={styles.searchRow}>
          <Ionicons name="search" size={17} color={palette.cyan} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={runSearch}
            placeholder={
              selectedBook
                ? `Search ${selectedBook.name} (# or Urdu/EN/AR, & / +)`
                : "Search Hadith # (4703) or Urdu words (نماز & روزہ)"
            }
            placeholderTextColor={palette.textMuted}
            style={{ flex: 1, color: palette.text, fontSize: 13, paddingVertical: 2 }}
          />
          {searchResults !== null || searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery("");
                setSearchResults(null);
              }}
              style={{ padding: 4 }}
            >
              <Ionicons name="close-circle" size={18} color={palette.textMuted} />
            </TouchableOpacity>
          ) : null}
          <GlassButton palette={palette} label={searching ? "..." : "Search"} primary onPress={runSearch} />
        </View>
      </GlassCard>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
        <View style={styles.pillRow}>
          {(
            [
              ["auto", "All Fields"],
              ["urdu", "Urdu"],
              ["english", "English"],
              ["arabic", "Arabic"],
              ["chapter", "Topic"],
            ] as const
          ).map(([k, lbl]) => (
            <GlassPill
              key={k}
              palette={palette}
              label={lbl}
              active={searchField === k}
              color={palette.cyan}
              onPress={() => setSearchField(k)}
            />
          ))}
          <GlassPill
            palette={palette}
            label={exactMatch ? "Exact" : "Partial"}
            active={exactMatch}
            color={palette.violet}
            onPress={() => setExactMatch((v) => !v)}
          />
          <GlassPill
            palette={palette}
            label={
              gradeFilter === "sahih"
                ? "حکم: صحیح"
                : gradeFilter === "daif"
                ? "حکم: ضعیف"
                : "All Grades (حکم)"
            }
            active={gradeFilter !== "all"}
            color={gradeFilter === "daif" ? palette.danger : palette.accent}
            onPress={() => {
              setOffset(0);
              setGradeFilter((g) => (g === "all" ? "sahih" : g === "sahih" ? "daif" : "all"));
            }}
          />
        </View>
      </ScrollView>
    </View>
  );

  // STAGE 1: MAIN 20-BOOK INDEX (or Global Hadith Search Results)
  if (!selectedBook) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={[styles.heading, { color: palette.text }]}>Hadith Collections</Text>
            {toast ? <Text style={{ color: palette.accent, fontWeight: "700", fontSize: 12 }}>{toast}</Text> : null}
          </View>
          <Text style={{ color: palette.textMuted, fontSize: 12, marginBottom: 10 }}>
            All 20 Books · 196,953 Hadiths · Tap a book for chapters or search globally
          </Text>
          {renderSearchPanel()}
        </View>

        {searchResults !== null ? (
          <FlatList
            data={searchResults}
            keyExtractor={(h, i) => `${h.BookTable}-${h.Id}-${h.HadithNumber}-${i}`}
            contentContainerStyle={styles.listPad}
            initialNumToRender={5}
            maxToRenderPerBatch={4}
            updateCellsBatchingPeriod={60}
            windowSize={5}
            removeClippedSubviews
            ListHeaderComponent={
              <View style={styles.searchResultBar}>
                <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 13 }}>
                  Found {searchResults.length} Hadith{searchResults.length === 1 ? "" : "s"}
                </Text>
                <GlassPill
                  palette={palette}
                  label="Back to 20 Books"
                  color={palette.gold}
                  onPress={() => {
                    setSearchResults(null);
                    setSearchQuery("");
                  }}
                />
              </View>
            }
            ListEmptyComponent={
              missingPackMsg ? (
                <MissingPackCard palette={palette} message={missingPackMsg} onOpenSettings={onOpenSettings} />
              ) : (
                <GlassCard palette={palette}>
                  <Text style={{ color: palette.textMuted }}>
                    No matching Hadiths found for &quot;{searchQuery}&quot;. Try Partial mode or check spelling.
                  </Text>
                </GlassCard>
              )
            }
            renderItem={renderHadithRow}
          />
        ) : (
          <FlatList
            data={HADITH_BOOKS}
            keyExtractor={(item) => item.table}
            contentContainerStyle={styles.listPad}
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            renderItem={({ item }) => (
              <TouchableOpacity activeOpacity={0.82} onPress={() => openBook(item)}>
                <GlassCard palette={palette} style={{ marginBottom: 10 }}>
                  <View style={styles.bookRow}>
                    <View style={[styles.numBadge, { backgroundColor: palette.goldSoft, borderColor: palette.gold }]}>
                      <Text style={{ color: palette.gold, fontWeight: "800" }}>{item.id}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>
                        {item.name}
                      </Text>
                      <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                        {item.approxCount.toLocaleString()} Hadiths {item.hasEnglish ? "· EN + UR + AR" : "· UR + AR"}
                      </Text>
                    </View>
                    <Text style={{ color: palette.cyan, fontSize: 18, fontFamily: urduFontFamily }}>
                      {item.urdu}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
                  </View>
                </GlassCard>
              </TouchableOpacity>
            )}
          />
        )}

        <ItemActionModal
          visible={actionItem !== null}
          item={actionItem}
          palette={palette}
          arabicFontFamily={arabicFontFamily}
          urduFontFamily={urduFontFamily}
          onClose={() => setActionItem(null)}
          onNotify={notify}
          onOpenInChapter={handleOpenInChapter}
        />
      </View>
    );
  }

  // STAGE 2: BOOK CHAPTERS LIST
  if (viewMode === "chapters" && searchResults === null) {
    return (
      <View style={styles.container}>
        <View style={styles.readerHeader}>
          <TouchableOpacity
            onPress={() => {
              setSelectedBook(null);
              setChapters([]);
              setChapterQuery("");
            }}
            style={{ padding: 6 }}
          >
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.heading, { color: palette.text, fontSize: 18 }]}>
              {selectedBook.name}
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 11 }}>
              {selectedBook.urdu} · {chapters.length} Chapters
            </Text>
          </View>
          <GlassPill
            palette={palette}
            label="All Hadiths"
            active
            color={palette.accent}
            onPress={() => {
              setSelectedChapterId(null);
              setSelectedChapterTopic(null);
              setOffset(0);
              setViewMode("hadiths");
            }}
          />
        </View>

        <View style={styles.controls}>
          {renderSearchPanel()}

          <GlassCard palette={palette}>
            <View style={styles.searchRow}>
              <Ionicons name="filter-outline" size={16} color={palette.gold} />
              <TextInput
                value={chapterQuery}
                onChangeText={setChapterQuery}
                placeholder="Filter chapters by name or Urdu topic..."
                placeholderTextColor={palette.textMuted}
                style={{ flex: 1, color: palette.text, fontSize: 13, paddingVertical: 2 }}
              />
              {chapterQuery ? (
                <TouchableOpacity onPress={() => setChapterQuery("")}>
                  <Ionicons name="close-circle" size={17} color={palette.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
          </GlassCard>
        </View>

        <FadeSlideIn triggerKey={`ch-${selectedBook.table}`} style={{ flex: 1 }}>
          <FlatList
            data={chapters}
            keyExtractor={(c) => String(c.Id)}
            contentContainerStyle={styles.listPad}
            initialNumToRender={14}
            maxToRenderPerBatch={12}
            windowSize={7}
            removeClippedSubviews
            ListEmptyComponent={
              missingPackMsg ? (
                <MissingPackCard palette={palette} message={missingPackMsg} onOpenSettings={onOpenSettings} />
              ) : !chaptersLoading ? (
                <GlassCard palette={palette}>
                  <Text style={{ color: palette.textMuted }}>No chapters matched &quot;{chapterQuery}&quot;.</Text>
                </GlassCard>
              ) : null
            }
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  setSearchResults(null);
                  setSelectedChapterId(item.Id);
                  setSelectedChapterTopic(item.Topic);
                  setOffset(0);
                  setViewMode("hadiths");
                }}
              >
                <GlassCard palette={palette} style={{ marginBottom: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <View style={[styles.chBadge, { backgroundColor: palette.accentSoft }]}>
                      <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 12 }}>
                        {index + 1}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <HighlightText
                        text={item.Topic}
                        query={chapterQuery}
                        palette={palette}
                        style={{
                          color: palette.text,
                          fontSize: 16,
                          fontWeight: "700",
                          textAlign: "right",
                          writingDirection: "rtl",
                          fontFamily: urduFontFamily,
                        }}
                      />
                      {item.HadithCount ? (
                        <Text style={{ color: palette.textMuted, fontSize: 11, marginTop: 3 }}>
                          {item.HadithCount} Hadiths
                        </Text>
                      ) : null}
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
                  </View>
                </GlassCard>
              </TouchableOpacity>
            )}
          />
        </FadeSlideIn>
      </View>
    );
  }

  // STAGE 3: CHAPTER HADITHS READER + BOOK SEARCH RESULTS
  const activeItems = searchResults !== null ? searchResults : hadiths;

  return (
    <View style={styles.container}>
      <View style={styles.readerHeader}>
        <TouchableOpacity
          onPress={() => {
            if (searchResults !== null) {
              setSearchResults(null);
              setSearchQuery("");
            } else {
              setViewMode("chapters");
              setSelectedChapterId(null);
              setSelectedChapterTopic(null);
              setOffset(0);
            }
          }}
          style={{ padding: 6 }}
        >
          <Ionicons name="arrow-back" size={22} color={palette.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: palette.text, fontSize: 17 }]} numberOfLines={1}>
            {selectedChapterTopic ? selectedChapterTopic : selectedBook.name}
          </Text>
          <Text style={{ color: palette.textMuted, fontSize: 11 }}>
            {selectedBook.name} ·{" "}
            {searchResults !== null ? `${searchResults.length} search hits` : `${total.toLocaleString()} Hadiths`}
          </Text>
        </View>
        {toast ? <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700" }}>{toast}</Text> : null}
      </View>

      <View style={styles.controls}>
        {renderSearchPanel()}

        <View style={styles.pillRow}>
          <GlassPill
            palette={palette}
            label={`All Chapters (${chapters.length})`}
            color={palette.cyan}
            onPress={() => {
              setSearchResults(null);
              setViewMode("chapters");
              setSelectedChapterId(null);
              setSelectedChapterTopic(null);
            }}
          />
          {selectedChapterId !== null ? (
            <GlassPill
              palette={palette}
              label="View Entire Book"
              color={palette.gold}
              onPress={() => {
                setSelectedChapterId(null);
                setSelectedChapterTopic(null);
                setOffset(0);
              }}
            />
          ) : null}
        </View>
      </View>

      <FadeSlideIn triggerKey={`h-${selectedBook.table}-${selectedChapterId ?? "all"}-${offset}`} style={{ flex: 1 }}>
        <FlatList
          ref={hadithListRef}
          data={activeItems}
          keyExtractor={(h) => `${h.BookTable ?? "h"}-${h.Id}-${h.HadithNumber}`}
          contentContainerStyle={styles.listPad}
          initialNumToRender={3}
          maxToRenderPerBatch={2}
          updateCellsBatchingPeriod={120}
          windowSize={3}
          removeClippedSubviews
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              hadithListRef.current?.scrollToIndex({ index: info.index, animated: true });
            }, 220);
          }}
          ListEmptyComponent={
            missingPackMsg ? (
              <MissingPackCard palette={palette} message={missingPackMsg} onOpenSettings={onOpenSettings} />
            ) : !loading ? (
              <GlassCard palette={palette}>
                <Text style={{ color: palette.textMuted }}>No Hadiths matched your filter.</Text>
              </GlassCard>
            ) : null
          }
          renderItem={renderHadithRow}
          ListFooterComponent={
            searchResults === null && total > 25 ? (
              <View style={styles.pager}>
                <GlassButton
                  palette={palette}
                  label="← Prev"
                  onPress={() => setOffset(Math.max(0, offset - 25))}
                />
                <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                  {offset + 1}–{Math.min(offset + 25, total)} / {total}
                </Text>
                <GlassButton
                  palette={palette}
                  label="Next →"
                  primary
                  onPress={() => {
                    if (offset + 25 < total) setOffset(offset + 25);
                  }}
                />
              </View>
            ) : null
          }
        />
      </FadeSlideIn>

      <PagedReaderModal
        visible={readerIndex !== null}
        items={readerItems}
        initialIndex={readerIndex ?? 0}
        palette={palette}
        arabicFontFamily={arabicFontFamily}
        urduFontFamily={urduFontFamily}
        bookmarkedKeys={bookmarkedRefs}
        currentBookTable={selectedBook?.table}
        onClose={() => setReaderIndex(null)}
        onToggleBookmark={async (it) => {
          const saved = await toggleUserBookmark(
            "hadith",
            it.actionable.refKey,
            it.actionable.title,
            it.actionable.subtitle,
            (it.urdu || it.english || "").slice(0, 140)
          );
          notify(saved ? "Saved to Bookmarks" : "Removed from Bookmarks");
        }}
        onJumpToHadith={handleJumpToHadith}
        onNotify={notify}
        onOpenInChapter={handleOpenInChapter}
      />

      <ItemActionModal
        visible={actionItem !== null}
        item={actionItem}
        palette={palette}
        arabicFontFamily={arabicFontFamily}
        urduFontFamily={urduFontFamily}
        onClose={() => setActionItem(null)}
        onNotify={notify}
        onOpenInChapter={handleOpenInChapter}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 50, paddingHorizontal: 16, paddingBottom: 4 },
  readerHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 48,
    paddingHorizontal: 14,
    paddingBottom: 8,
    gap: 8,
  },
  heading: { fontSize: 22, fontWeight: "900" },
  listPad: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 120 },
  bookRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  numBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chBadge: {
    minWidth: 32,
    height: 32,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  controls: { paddingHorizontal: 14, marginBottom: 6, gap: 6 },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchResultBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  pager: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
});
