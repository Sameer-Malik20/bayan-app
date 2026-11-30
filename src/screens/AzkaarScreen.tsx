import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { ThemePalette } from "../theme/tokens";
import {
  DuaCategoryRow,
  DuaRow,
  getBookmarkedRefSet,
  getDuaCategories,
  getDuas,
  subscribeBookmarks,
  toggleUserBookmark,
} from "../db/database";
import { stripHtml } from "../utils/formatters";
import { speakUrduText } from "../services/urduSpeech";
import { GlassButton, GlassCard, GlassPill } from "../components/Glass";
import { HighlightText } from "../components/HighlightText";
import { ActionableItem, ItemActionModal } from "../components/ItemActionModal";
import {
  animateLayout,
  BookmarkPopView,
  FadeSlideIn,
} from "../components/AnimatedViews";

export const AzkaarScreen: React.FC<{
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  registerBackHandler?: (fn: (() => boolean) | null) => void;
  jumpTarget?: { book: string; duaId: number; ts: number } | null;
}> = ({ palette, arabicFontFamily, urduFontFamily, registerBackHandler, jumpTarget }) => {
  const [cats, setCats] = useState<DuaCategoryRow[]>([]);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [queryDraft, setQueryDraft] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [duas, setDuas] = useState<DuaRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");
  const [actionItem, setActionItem] = useState<ActionableItem | null>(null);
  const [bookmarkedRefs, setBookmarkedRefs] = useState<Set<string>>(new Set());
  const duaListRef = useRef<FlatList<DuaRow> | null>(null);
  const pendingDuaIdRef = useRef<number | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 1600);
  };

  useEffect(() => {
    const sync = () => {
      getBookmarkedRefSet("dua").then(setBookmarkedRefs).catch(() => { });
    };
    sync();
    return subscribeBookmarks(sync);
  }, []);

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (activeQuery.trim()) {
        animateLayout();
        setQueryDraft("");
        setActiveQuery("");
        return true;
      }
      if (selectedCat !== null) {
        animateLayout();
        setSelectedCat(null);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, selectedCat, activeQuery]);

  useEffect(() => {
    setLoading(true);
    getDuaCategories(activeQuery)
      .then(setCats)
      .finally(() => setLoading(false));
  }, [activeQuery]);

  useEffect(() => {
    if (selectedCat === null && !activeQuery.trim()) {
      setDuas([]);
      return;
    }
    setLoading(true);
    getDuas(selectedCat, activeQuery)
      .then(setDuas)
      .finally(() => setLoading(false));
  }, [selectedCat, activeQuery]);

  useEffect(() => {
    if (!jumpTarget) return;
    pendingDuaIdRef.current = jumpTarget.duaId;
    setQueryDraft("");
    setActiveQuery("");
    setSelectedCat(jumpTarget.book);
  }, [jumpTarget]);

  useEffect(() => {
    const targetId = pendingDuaIdRef.current;
    if (targetId == null || duas.length === 0) return;
    const idx = duas.findIndex((d) => d.id === targetId);
    if (idx < 0) return;
    pendingDuaIdRef.current = null;
    const timer = setTimeout(() => {
      duaListRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0.1 });
    }, 150);
    return () => clearTimeout(timer);
  }, [duas]);

  const runSearch = () => {
    animateLayout();
    setActiveQuery(queryDraft.trim());
  };

  const showingList = selectedCat === null && !activeQuery.trim();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {!showingList ? (
            <TouchableOpacity
              onPress={() => {
                animateLayout();
                if (activeQuery.trim()) {
                  setQueryDraft("");
                  setActiveQuery("");
                } else {
                  setSelectedCat(null);
                }
              }}
              style={{ padding: 4 }}
            >
              <Ionicons name="arrow-back" size={21} color={palette.text} />
            </TouchableOpacity>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={[styles.heading, { color: palette.text }]}>
              {selectedCat ? selectedCat : "Duas & Azkaar"}
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>
              {selectedCat
                ? `${duas.length} Authentic Duas`
                : activeQuery
                  ? `${duas.length} Search matches across Azkaar`
                  : "13 Collections · Tap a chapter to read"}
            </Text>
          </View>
          {toast ? <Text style={{ color: palette.accent, fontWeight: "700", fontSize: 12 }}>{toast}</Text> : null}
        </View>

        <GlassCard palette={palette} rounded="pill" style={{ marginTop: 10 }}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={palette.cyan} />
            <TextInput
              value={queryDraft}
              onChangeText={(txt) => {
                setQueryDraft(txt);
                if (!txt.trim()) setActiveQuery("");
              }}
              onSubmitEditing={runSearch}
              placeholder="Search Duas (Arabic, Urdu, Title)..."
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
            <GlassButton palette={palette} label="Search" primary onPress={runSearch} />
          </View>
        </GlassCard>
      </View>

      {showingList ? (
        <FadeSlideIn triggerKey="azkaar-cats" style={{ flex: 1 }}>
          <FlatList
            data={cats}
            keyExtractor={(c) => `${c.id}-${c.book}`}
            contentContainerStyle={styles.listPad}
            initialNumToRender={14}
            removeClippedSubviews
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  animateLayout();
                  setSelectedCat(item.book);
                }}
              >
                <GlassCard palette={palette} style={{ marginBottom: 10 }}>
                  <View style={styles.catRow}>
                    <View style={[styles.catBadge, { backgroundColor: palette.accentSoft }]}>
                      <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 13 }}>
                        {index + 1}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.catTitle,
                          { color: palette.text, fontFamily: urduFontFamily },
                        ]}
                      >
                        {stripHtml(item.book)}
                      </Text>
                      <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>
                        {item.count} {item.count === 1 ? "Dua" : "Duas"}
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
        <FadeSlideIn triggerKey={`duas-${selectedCat ?? activeQuery}`} style={{ flex: 1 }}>
          <FlatList
            ref={duaListRef}
            data={duas}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listPad}
            initialNumToRender={12}
            maxToRenderPerBatch={8}
            windowSize={7}
            removeClippedSubviews
            onScrollToIndexFailed={(info) => {
              setTimeout(() => {
                duaListRef.current?.scrollToIndex({ index: info.index, animated: true });
              }, 220);
            }}
            ListEmptyComponent={
              !loading ? (
                <GlassCard palette={palette}>
                  <Text style={{ color: palette.textMuted }}>No Duas matched your search.</Text>
                </GlassCard>
              ) : null
            }
            renderItem={({ item }) => {
              const cleanBook = stripHtml(item.book);
              const cleanTitle = stripHtml(item.title);
              const cleanIntro = stripHtml(item.intro);
              const cleanArabic = stripHtml(item.arabic_text);
              const cleanTrans = stripHtml(item.translation);
              const cleanVirtues = stripHtml(item.virtues);
              const refKey = String(item.id);
              const isBm = bookmarkedRefs.has(refKey);
              const speechBody = [cleanTitle, cleanIntro, cleanTrans, cleanVirtues].filter(Boolean).join("۔ ");

              return (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() =>
                    setActionItem({
                      itemType: "dua",
                      refKey,
                      title: cleanTitle || cleanBook,
                      subtitle: cleanBook,
                      originalText: cleanArabic,
                      translationText: [cleanIntro, cleanTrans, cleanVirtues].filter(Boolean).join("\n\n"),
                      urduSpeechText: speechBody,
                    })
                  }
                >
                  <GlassCard palette={palette} style={{ marginBottom: 12 }}>
                    <View style={styles.topRow}>
                      <GlassPill palette={palette} label={cleanBook} active color={palette.cyan} />
                      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                        {speechBody ? (
                          <TouchableOpacity
                            onPress={() =>
                              void speakUrduText(`dua:${refKey}`, cleanTitle || cleanBook, speechBody)
                            }
                          >
                            <Ionicons name="volume-high-outline" size={19} color={palette.cyan} />
                          </TouchableOpacity>
                        ) : null}
                        <TouchableOpacity
                          onPress={async () => {
                            await Clipboard.setStringAsync(`${cleanTitle}\n${cleanArabic}\n${cleanTrans}`);
                            notify("Dua copied");
                          }}
                        >
                          <Ionicons name="copy-outline" size={18} color={palette.cyan} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={async () => {
                            const saved = await toggleUserBookmark(
                              "dua",
                              refKey,
                              cleanTitle,
                              cleanBook,
                              cleanArabic.slice(0, 120)
                            );
                            notify(saved ? "Saved to Bookmarks" : "Removed from Bookmarks");
                          }}
                        >
                          <BookmarkPopView active={isBm}>
                            <Ionicons
                              name={isBm ? "bookmark" : "bookmark-outline"}
                              size={19}
                              color={palette.gold}
                            />
                          </BookmarkPopView>
                        </TouchableOpacity>
                        <Ionicons name="ellipsis-vertical" size={17} color={palette.textMuted} />
                      </View>
                    </View>

                    {cleanTitle ? (
                      <HighlightText
                        text={cleanTitle}
                        query={activeQuery}
                        palette={palette}
                        style={[styles.titleUr, { color: palette.gold, fontFamily: urduFontFamily }]}
                      />
                    ) : null}

                    {cleanIntro ? (
                      <HighlightText
                        text={cleanIntro}
                        query={activeQuery}
                        palette={palette}
                        style={[styles.urduTxt, { color: palette.textMuted, fontFamily: urduFontFamily, fontSize: 14 }]}
                      />
                    ) : null}

                    {cleanArabic ? (
                      <HighlightText
                        text={cleanArabic}
                        query={activeQuery}
                        palette={palette}
                        style={[styles.arabicTxt, { color: palette.text, fontFamily: arabicFontFamily }]}
                      />
                    ) : null}

                    {cleanTrans ? (
                      <HighlightText
                        text={cleanTrans}
                        query={activeQuery}
                        palette={palette}
                        style={[styles.urduTxt, { color: palette.text, fontFamily: urduFontFamily }]}
                      />
                    ) : null}

                    {cleanVirtues ? (
                      <HighlightText
                        text={cleanVirtues}
                        query={activeQuery}
                        palette={palette}
                        style={[styles.urduTxt, { color: palette.accent, fontFamily: urduFontFamily, fontSize: 14, marginTop: 6 }]}
                      />
                    ) : null}
                  </GlassCard>
                </TouchableOpacity>
              );
            }}
          />
        </FadeSlideIn>
      )}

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
  catRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  catBadge: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  catTitle: { fontSize: 17, fontWeight: "800", textAlign: "right", writingDirection: "rtl" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  titleUr: { fontSize: 17, fontWeight: "800", textAlign: "right", writingDirection: "rtl", marginBottom: 4 },
  arabicTxt: { fontSize: 23, lineHeight: 42, textAlign: "right", writingDirection: "rtl", marginVertical: 8 },
  urduTxt: { fontSize: 16, lineHeight: 30, textAlign: "right", writingDirection: "rtl" },
});
