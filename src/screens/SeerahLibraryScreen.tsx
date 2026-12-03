import React, { useCallback, useEffect, useMemo, useState } from "react";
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
import { EXTRA_BOOKS } from "../db/catalog";
import {
  getBookmarkedRefSet,
  getLibraryChapters,
  getLibraryItems,
  LibraryAllKind,
  LibraryChapterRow,
  LibraryItemRow,
  subscribeBookmarks,
  toggleUserBookmark,
} from "../db/database";
import { stripHtml } from "../utils/formatters";
import { speakUrduText } from "../services/urduSpeech";
import { GlassButton, GlassCard, GlassPill } from "../components/Glass";
import { HighlightText } from "../components/HighlightText";
import { ActionableItem, ItemActionModal } from "../components/ItemActionModal";
import { PagedReaderItem, PagedReaderModal } from "../components/PagedReaderModal";
import { BookmarkPopView, FadeSlideIn } from "../components/AnimatedViews";
import { AyahDetailSection } from "../components/AyahDetailModal";
import { ScienceExplorerView } from "./ScienceExplorerView";
import { QaIslamView } from "./QaIslamView";
import { OfflineTranslateBox } from "../components/OfflineTranslatePanel";
import { MissingPackCard } from "../components/MissingPackCard";
import { getPackMissingMessage } from "../db/packErrors";
import { useResponsive } from "../utils/responsive";

export type LibraryKind = LibraryAllKind | "science" | "qa";

export const SeerahLibraryScreen: React.FC<{
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  initialKind?: LibraryKind;
  onOpenAyah?: (surah: number, ayah: number, initialSection?: AyahDetailSection) => void;
  onOpenSettings?: () => void;
  registerBackHandler?: (fn: (() => boolean) | null) => void;
  jumpTarget?: {
    kind: LibraryKind;
    subBook: string | null;
    chapterKey: string;
    ts: number;
  } | null;
}> = ({ palette, arabicFontFamily, urduFontFamily, initialKind = "seerah", onOpenAyah, onOpenSettings, registerBackHandler, jumpTarget }) => {
  const resp = useResponsive();
  const [kind, setKind] = useState<LibraryKind>(initialKind);
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null);
  const [chapters, setChapters] = useState<LibraryChapterRow[]>([]);
  const [items, setItems] = useState<LibraryItemRow[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [queryDraft, setQueryDraft] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [missingPackMsg, setMissingPackMsg] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [actionItem, setActionItem] = useState<ActionableItem | null>(null);
  const [readerIndex, setReaderIndex] = useState<number | null>(null);
  const [bookmarkedRefs, setBookmarkedRefs] = useState<Set<string>>(new Set());
  const [translateRefKey, setTranslateRefKey] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 1600);
  }, []);

  useEffect(() => {
    const sync = () => {
      getBookmarkedRefSet(kind).then(setBookmarkedRefs).catch(() => { });
    };
    sync();
    return subscribeBookmarks(sync);
  }, [kind]);

  useEffect(() => {
    setKind(initialKind);
    setSelectedBook(null);
    setSelectedChapter(null);
    setQueryDraft("");
    setActiveQuery("");
    setOffset(0);
  }, [initialKind]);

  useEffect(() => {
    if (!jumpTarget) return;
    setKind(jumpTarget.kind);
    setQueryDraft("");
    setActiveQuery("");
    setOffset(0);
    setSelectedBook(jumpTarget.subBook);
    setSelectedChapter(jumpTarget.chapterKey);
  }, [jumpTarget]);

  // Hierarchical Android hardware back: content -> chapter -> book -> seerah -> Home
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (activeQuery.trim()) {
        setQueryDraft("");
        setActiveQuery("");
        return true;
      }
      if (selectedChapter !== null) {
        setSelectedChapter(null);
        setOffset(0);
        return true;
      }
      if (selectedBook !== null) {
        setSelectedBook(null);
        setOffset(0);
        return true;
      }
      if (kind !== "seerah") {
        setKind("seerah");
        setOffset(0);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, activeQuery, selectedChapter, selectedBook, kind]);

  const isCustomKind = kind === "science" || kind === "qa";
  const showingItems = !isCustomKind && (Boolean(activeQuery.trim()) || selectedChapter !== null);

  const hasSubBooks = kind === "seerah" || kind === "usool";

  useEffect(() => {
    if (isCustomKind || showingItems) return;
    setLoading(true);
    setMissingPackMsg(null);
    getLibraryChapters(kind, hasSubBooks ? selectedBook : null, queryDraft)
      .then((res) => {
        setMissingPackMsg(null);
        setChapters(res);
      })
      .catch((err) => {
        setChapters([]);
        setMissingPackMsg(getPackMissingMessage(err));
      })
      .finally(() => setLoading(false));
  }, [kind, isCustomKind, hasSubBooks, selectedBook, showingItems, queryDraft]);

  useEffect(() => {
    if (isCustomKind || !showingItems) return;
    setLoading(true);
    setMissingPackMsg(null);
    getLibraryItems(
      kind,
      hasSubBooks ? selectedBook : null,
      offset,
      20,
      selectedChapter,
      activeQuery
    )
      .then((res) => {
        setMissingPackMsg(null);
        setItems(res.items);
        setTotal(res.total);
      })
      .catch((err) => {
        setItems([]);
        setTotal(0);
        setMissingPackMsg(getPackMissingMessage(err));
      })
      .finally(() => setLoading(false));
  }, [isCustomKind, showingItems, kind, hasSubBooks, selectedBook, selectedChapter, offset, activeQuery]);

  const tabs: { key: LibraryKind; label: string }[] = [
    { key: "science", label: "Quran & Science (287)" },
    { key: "qa", label: "Non-Muslim Q&A (2,810)" },
    { key: "istilahat", label: "اصطلاحاتِ حدیث (186)" },
    { key: "seerah", label: "Seerah (34 Books)" },
    { key: "usool", label: "Usool-e-Hadith (2 Books)" },
    { key: "sharh", label: "Hadith Sharh (7 Books)" },
    { key: "rijal", label: "Asma-ur-Rijal (115,735)" },
    { key: "fiqh", label: "Fiqh (300)" },
    { key: "tareekh", label: "Tareekh (1,332)" },
    { key: "hayatussahaba", label: "Sahaba (859)" },
    { key: "deeniyat", label: "Deeniyat (46)" },
    { key: "poetry", label: "Iqbal Poetry (627)" },
  ];

  const readerItems = useMemo<PagedReaderItem[]>(
    () =>
      items.map((it, idx) => {
        const cleanBook = stripHtml(it.Book || it.Chapter || `#${it.Id}`);
        const cleanTitle = stripHtml(it.Title || (it.Book && it.Chapter ? it.Chapter : ""));
        const cleanBody = stripHtml(it.Text);
        const refKey = `${kind}:${it.Id}`;
        const speechBody = [cleanTitle || cleanBook, cleanBody].filter(Boolean).join("۔ ");
        return {
          key: `${refKey}-${idx}`,
          tabLabel: `${cleanBook} #${offset + idx + 1}`,
          badgeLabel: cleanBook,
          title: cleanTitle || cleanBook,
          urdu: cleanBody,
          actionable: {
            itemType: kind === "science" || kind === "qa" ? "deeniyat" : kind,
            refKey,
            title: cleanTitle || cleanBook,
            subtitle: cleanBook,
            translationText: cleanBody,
            urduSpeechText: speechBody,
          },
        };
      }),
    [items, kind, offset]
  );

  const handleBack = () => {
    if (activeQuery.trim()) {
      setQueryDraft("");
      setActiveQuery("");
      return;
    }
    if (selectedChapter !== null) {
      setSelectedChapter(null);
      setOffset(0);
      return;
    }
    if (selectedBook !== null) {
      setSelectedBook(null);
      setOffset(0);
    }
  };

  const canGoBack = Boolean(activeQuery.trim()) || selectedChapter !== null || selectedBook !== null;

  const headingSub =
    kind === "science"
      ? "287 Quran & Science Proofs · 16 Disciplines · Verse-Linked"
      : kind === "qa"
        ? "2,810 Q&As · Non-Muslim + Islamic Faith · Voice & Text Search"
        : kind === "istilahat"
          ? "اردو اصطلاحاتِ حدیث و علوم الحدیث — IslamicUrduBooks"
          : kind === "seerah"
            ? selectedBook
              ? selectedChapter
                ? `${selectedBook} · Reading Chapter`
                : `${selectedBook} · Chapters`
              : "34 Seerah Books · Tap any book for chapters"
            : kind === "usool"
              ? selectedBook
                ? selectedChapter
                  ? `${selectedBook} · Reading Chapter`
                  : `${selectedBook} · Chapters`
                : "Muqaddimah Ibn al-Salah & Nukhbat al-Fikar"
              : kind === "sharh"
                ? "7 Classical Hadith Sharh Commentaries (15,611 entries)"
                : kind === "rijal"
                  ? "115,735 Narrator Profiles · Browse by grade or search name"
                  : kind === "fiqh"
                    ? "300 Fiqh Chapters · Tap any topic to read"
                    : `${EXTRA_BOOKS[kind].name} — ${EXTRA_BOOKS[kind].author}`;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {canGoBack ? (
            <TouchableOpacity onPress={handleBack} style={{ padding: 4 }}>
              <Ionicons name="arrow-back" size={21} color={palette.text} />
            </TouchableOpacity>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={[styles.heading, { color: palette.text }]}>
              {selectedBook && !selectedChapter ? selectedBook : "Islamic Library"}
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 12 }} numberOfLines={1}>
              {headingSub}
            </Text>
          </View>
          {toast ? <Text style={{ color: palette.accent, fontWeight: "700", fontSize: 12 }}>{toast}</Text> : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: 10, flexGrow: 0, flexShrink: 0, minHeight: 44 }}
          contentContainerStyle={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4, paddingRight: 12 }}
        >
          {tabs.map((t) => (
            <GlassPill
              key={t.key}
              palette={palette}
              label={t.label}
              active={kind === t.key}
              color={palette.accent}
              onPress={() => {
                setKind(t.key);
                setSelectedBook(null);
                setSelectedChapter(null);
                setQueryDraft("");
                setActiveQuery("");
                setOffset(0);
              }}
            />
          ))}
        </ScrollView>

        {!isCustomKind ? (
        <GlassCard palette={palette} rounded="pill" style={{ marginTop: 10 }}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={palette.cyan} />
            <TextInput
              value={queryDraft}
              onChangeText={(txt) => {
                setQueryDraft(txt);
                if (!txt.trim()) setActiveQuery("");
              }}
              onSubmitEditing={() => {
                setOffset(0);
                setActiveQuery(queryDraft.trim());
              }}
              placeholder={
                showingItems
                  ? `Search inside ${kind} (Urdu/English)...`
                  : `Filter chapters or press Search for full text...`
              }
              placeholderTextColor={palette.textMuted}
              style={{ flex: 1, color: palette.text, fontSize: 13, paddingVertical: 2 }}
            />
            {queryDraft ? (
              <TouchableOpacity
                onPress={() => {
                  setQueryDraft("");
                  setActiveQuery("");
                }}
              >
                <Ionicons name="close-circle" size={17} color={palette.textMuted} />
              </TouchableOpacity>
            ) : null}
            <GlassButton
              palette={palette}
              label="Search"
              primary
              onPress={() => {
                setOffset(0);
                setActiveQuery(queryDraft.trim());
              }}
            />
          </View>
        </GlassCard>
        ) : null}
      </View>

      {kind === "science" ? (
        <ScienceExplorerView
          palette={palette}
          urduFontFamily={urduFontFamily}
          embedded
          onOpenAyah={(s, a) => onOpenAyah?.(s, a, "science")}
          onOpenSettings={onOpenSettings}
        />
      ) : kind === "qa" ? (
        <QaIslamView
          palette={palette}
          urduFontFamily={urduFontFamily}
          embedded
          onOpenAyah={(s, a) => onOpenAyah?.(s, a)}
          onOpenLibraryKind={(lk) => setKind(lk)}
          onOpenScience={() => setKind("science")}
          onOpenSettings={onOpenSettings}
        />
      ) : !showingItems ? (
        <FadeSlideIn triggerKey={`lib-ch-${kind}-${selectedBook ?? "root"}`} style={{ flex: 1 }}>
          <FlatList
            data={chapters}
            keyExtractor={(c, idx) => `${kind}-${c.key}-${idx}`}
            contentContainerStyle={[styles.listPad, { maxWidth: resp.maxContentWidth, width: "100%", alignSelf: "center" }]}
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews
            ListEmptyComponent={
              missingPackMsg ? (
                <MissingPackCard palette={palette} message={missingPackMsg} onOpenSettings={onOpenSettings} />
              ) : !loading ? (
                <GlassCard palette={palette}>
                  <Text style={{ color: palette.textMuted }}>No books or chapters matched.</Text>
                </GlassCard>
              ) : null
            }
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  if (hasSubBooks && selectedBook === null) {
                    setSelectedBook(item.key);
                    setQueryDraft("");
                    setActiveQuery("");
                  } else {
                    setSelectedChapter(item.key);
                    setOffset(0);
                  }
                }}
              >
                <GlassCard palette={palette} style={{ marginBottom: 8 }}>
                  <View style={styles.listRow}>
                    <View style={[styles.badge, { backgroundColor: palette.goldSoft }]}>
                      <Text style={{ color: palette.gold, fontWeight: "800", fontSize: 12 }}>
                        {index + 1}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <HighlightText
                        text={stripHtml(item.title)}
                        query={queryDraft}
                        palette={palette}
                        style={[
                          styles.chapterTitle,
                          { color: palette.text, fontFamily: urduFontFamily },
                        ]}
                      />
                      <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right", marginTop: 2 }}>
                        {hasSubBooks && !selectedBook
                          ? `${item.count} Chapters`
                          : item.count > 1
                            ? `${item.count} Entries`
                            : "Open to read"}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
                  </View>
                </GlassCard>
              </TouchableOpacity>
            )}
          />
        </FadeSlideIn>
      ) : (
        <FadeSlideIn triggerKey={`lib-items-${kind}-${selectedChapter ?? activeQuery}-${offset}`} style={{ flex: 1 }}>
          <FlatList
            data={items}
            keyExtractor={(item) => `${kind}-${item.Id}`}
            contentContainerStyle={[styles.listPad, { maxWidth: resp.maxContentWidth, width: "100%", alignSelf: "center" }]}
            initialNumToRender={5}
            maxToRenderPerBatch={3}
            updateCellsBatchingPeriod={100}
            windowSize={4}
            removeClippedSubviews
            ListEmptyComponent={
              missingPackMsg ? (
                <MissingPackCard palette={palette} message={missingPackMsg} onOpenSettings={onOpenSettings} />
              ) : !loading ? (
                <GlassCard palette={palette}>
                  <Text style={{ color: palette.textMuted }}>No entries matched your search.</Text>
                </GlassCard>
              ) : null
            }
            renderItem={({ item, index }) => {
              const cleanBook = stripHtml(item.Book || item.Chapter || `#${item.Id}`);
              const cleanTitle = stripHtml(item.Title || (item.Book && item.Chapter ? item.Chapter : ""));
              const cleanBody = stripHtml(item.Text);
              const refKey = `${kind}:${item.Id}`;
              const isBm = bookmarkedRefs.has(refKey);
              const speechBody = [cleanTitle || cleanBook, cleanBody].filter(Boolean).join("۔ ");
              return (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => setReaderIndex(index)}
                >
                  <GlassCard palette={palette} style={{ marginBottom: 12 }}>
                    <View style={styles.cardTop}>
                      <GlassPill palette={palette} label={cleanBook} active color={palette.gold} />
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        {cleanBody ? (
                          <TouchableOpacity
                            onPress={() => setTranslateRefKey((prev) => (prev === refKey ? null : refKey))}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          >
                            <Ionicons
                              name="language-outline"
                              size={18}
                              color={translateRefKey === refKey ? palette.accent : palette.gold}
                            />
                          </TouchableOpacity>
                        ) : null}
                        {speechBody ? (
                          <TouchableOpacity
                            onPress={() =>
                              void speakUrduText(refKey, cleanTitle || cleanBook, speechBody)
                            }
                          >
                            <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
                          </TouchableOpacity>
                        ) : null}
                        <TouchableOpacity
                          onPress={async () => {
                            const saved = await toggleUserBookmark(
                              kind,
                              refKey,
                              cleanTitle || cleanBook,
                              cleanBook,
                              cleanBody.slice(0, 140)
                            );
                            notify(saved ? "Saved to Bookmarks" : "Removed from Bookmarks");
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
                        <Text style={{ color: palette.textMuted, fontSize: 11 }}>#{item.Id}</Text>
                        <Ionicons name="ellipsis-vertical" size={16} color={palette.textMuted} />
                      </View>
                    </View>
                    {cleanTitle ? (
                      <HighlightText
                        text={cleanTitle}
                        query={activeQuery}
                        palette={palette}
                        style={[styles.titleUr, { color: palette.cyan, fontFamily: urduFontFamily }]}
                      />
                    ) : null}
                    <HighlightText
                      text={cleanBody}
                      query={activeQuery}
                      palette={palette}
                      style={[styles.bodyUr, { color: palette.text, fontFamily: urduFontFamily }]}
                    />
                    <OfflineTranslateBox
                      open={translateRefKey === refKey}
                      sourceText={cleanBody}
                      sourceLang={kind === "sharh" || kind === "usool" || kind === "rijal" ? "ar" : undefined}
                      audioKey={`lib-tr-${refKey}`}
                      audioTitle={cleanTitle || cleanBook}
                      palette={palette}
                      urduFontFamily={urduFontFamily}
                      onClose={() => setTranslateRefKey(null)}
                    />
                  </GlassCard>
                </TouchableOpacity>
              );
            }}
            ListFooterComponent={
              total > 20 ? (
                <View style={styles.pager}>
                  <GlassButton
                    palette={palette}
                    label="← Prev"
                    onPress={() => setOffset(Math.max(0, offset - 20))}
                  />
                  <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                    {offset + 1}–{Math.min(offset + 20, total)} / {total}
                  </Text>
                  <GlassButton
                    palette={palette}
                    label="Next →"
                    primary
                    onPress={() => {
                      if (offset + 20 < total) setOffset(offset + 20);
                    }}
                  />
                </View>
              ) : null
            }
          />
        </FadeSlideIn>
      )}

      <PagedReaderModal
        visible={readerIndex !== null}
        items={readerItems}
        initialIndex={readerIndex ?? 0}
        palette={palette}
        arabicFontFamily={arabicFontFamily}
        urduFontFamily={urduFontFamily}
        bookmarkedKeys={bookmarkedRefs}
        onClose={() => setReaderIndex(null)}
        onToggleBookmark={async (it) => {
          const saved = await toggleUserBookmark(
            kind,
            it.actionable.refKey,
            it.actionable.title,
            it.actionable.subtitle,
            (it.urdu || it.arabic || "").slice(0, 140)
          );
          notify(saved ? "Saved to Bookmarks" : "Removed from Bookmarks");
        }}
        onNotify={notify}
      />

      <ItemActionModal
        visible={actionItem !== null}
        item={actionItem}
        palette={palette}
        arabicFontFamily={arabicFontFamily}
        urduFontFamily={urduFontFamily}
        onClose={() => setActionItem(null)}
        onNotify={notify}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 50, paddingHorizontal: 16, paddingBottom: 8 },
  heading: { fontSize: 21, fontWeight: "900" },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8 },
  listPad: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 120 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  badge: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  chapterTitle: { fontSize: 16, fontWeight: "800", textAlign: "right", writingDirection: "rtl" },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  titleUr: { fontSize: 17, fontWeight: "800", textAlign: "right", writingDirection: "rtl", marginBottom: 6 },
  bodyUr: { fontSize: 16, lineHeight: 30, textAlign: "right", writingDirection: "rtl" },
  pager: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12 },
});
