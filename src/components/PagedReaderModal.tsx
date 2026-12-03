import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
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
import { HADITH_BOOKS } from "../db/catalog";
import { HadithRow } from "../db/database";
import { formatRijalGrade, getHadithInsightsAsync, HadithInsights } from "../services/hadithInsightService";
import { GlassBackground, GlassButton, GlassCard, GlassPill } from "./Glass";
import { ActionableItem, ItemActionModal } from "./ItemActionModal";
import { OfflineTranslateBox } from "./OfflineTranslatePanel";

const { width: SCREEN_W } = Dimensions.get("window");

export interface PagedReaderItem {
  key: string;
  tabLabel: string;
  badgeLabel: string;
  title: string;
  subtitle?: string;
  sanad?: string | null;
  arabic?: string;
  urdu?: string;
  english?: string;
  rawHadith?: HadithRow;
  actionable: ActionableItem;
}

const ReaderPageBody: React.FC<{
  item: PagedReaderItem;
  palette: ThemePalette;
  showArabic: boolean;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  onTapContent: (item: PagedReaderItem) => void;
}> = React.memo(({ item, palette, showArabic, arabicFontFamily, urduFontFamily, onTapContent }) => {
  const [insights, setInsights] = useState<HadithInsights>({
    raavis: [],
    usool: [],
    sharh: null,
    extraGrade: null,
  });
  const [expandedTab, setExpandedTab] = useState<"raavis" | "usool" | "sharh" | null>(null);
  const [expandedDetailKey, setExpandedDetailKey] = useState<string | null>(null);
  const [translateTarget, setTranslateTarget] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!item.rawHadith) return;
    getHadithInsightsAsync(item.rawHadith)
      .then((res) => {
        if (active) setInsights(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [item.rawHadith]);

  const effectiveGrade = item.sanad || insights.extraGrade;
  const gradeColor =
    effectiveGrade && /ضعیف|ضعيف|da'if|daif|weak/i.test(effectiveGrade)
      ? palette.danger
      : effectiveGrade && /صحیح|صحيح|sahih/i.test(effectiveGrade)
      ? palette.accent
      : palette.gold;

  return (
    <ScrollView
      style={{ width: SCREEN_W }}
      contentContainerStyle={styles.pageScroll}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity activeOpacity={0.92} onPress={() => onTapContent(item)}>
        <GlassCard palette={palette}>
          <View style={styles.metaHeader}>
            <TouchableOpacity
              onPress={() => setTranslateTarget((prev) => (prev === "main" ? null : "main"))}
              style={{ padding: 4 }}
            >
              <Ionicons
                name="language-outline"
                size={19}
                color={translateTarget === "main" ? palette.accent : palette.gold}
              />
            </TouchableOpacity>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "flex-end", flex: 1 }}>
              {effectiveGrade ? (
                <GlassPill palette={palette} label={`حکم: ${effectiveGrade}`} active color={gradeColor} />
              ) : null}
              <GlassPill palette={palette} label={item.badgeLabel} active color={palette.gold} />
            </View>
          </View>

          {item.title ? (
            <Text style={[styles.titleText, { color: palette.gold, fontFamily: urduFontFamily }]}>
              {item.title}
            </Text>
          ) : null}

          {item.subtitle ? (
            <Text style={[styles.subText, { color: palette.textMuted, fontFamily: urduFontFamily }]}>
              {item.subtitle}
            </Text>
          ) : null}

          {showArabic && item.arabic ? (
            <Text selectable style={[styles.arabicText, { color: palette.text, fontFamily: arabicFontFamily }]}>
              {item.arabic}
            </Text>
          ) : null}

          {item.urdu ? (
            <Text selectable style={[styles.urduText, { color: palette.text, fontFamily: urduFontFamily }]}>
              {item.urdu}
            </Text>
          ) : null}

          {item.english ? (
            <Text selectable style={[styles.englishText, { color: palette.textMuted }]}>
              {item.english}
            </Text>
          ) : null}

          <OfflineTranslateBox
            open={translateTarget === "main"}
            sourceText={item.arabic || item.urdu || item.english || ""}
            audioKey={`reader-tr-${item.key}`}
            audioTitle={item.title || item.badgeLabel}
            palette={palette}
            urduFontFamily={urduFontFamily}
            onClose={() => setTranslateTarget(null)}
          />

          <Text style={{ color: palette.textMuted, fontSize: 10, textAlign: "center", marginTop: 10, opacity: 0.7 }}>
            Tap text for Copy · Share · Notes · Collections · Audio
          </Text>
        </GlassCard>
      </TouchableOpacity>

      {insights.raavis.length > 0 || insights.usool.length > 0 || insights.sharh ? (
        <GlassCard palette={palette} style={{ marginTop: 12 }}>
          <View style={styles.insightPills}>
            {insights.raavis.length > 0 ? (
              <GlassPill
                palette={palette}
                label={`👤 ${insights.raavis.length} Raavis`}
                active={expandedTab === "raavis"}
                color={palette.cyan}
                onPress={() => setExpandedTab((t) => (t === "raavis" ? null : "raavis"))}
              />
            ) : null}
            {insights.usool.length > 0 ? (
              <GlassPill
                palette={palette}
                label={`⚖️ ${insights.usool.length} Usool`}
                active={expandedTab === "usool"}
                color={effectiveGrade && /ضعیف|ضعيف/.test(effectiveGrade) ? palette.danger : palette.violet}
                onPress={() => setExpandedTab((t) => (t === "usool" ? null : "usool"))}
              />
            ) : null}
            {insights.sharh ? (
              <GlassPill
                palette={palette}
                label="📖 Sharh / Tafseer"
                active={expandedTab === "sharh"}
                color={palette.accent}
                onPress={() => setExpandedTab((t) => (t === "sharh" ? null : "sharh"))}
              />
            ) : null}
          </View>

          {expandedTab === "raavis" ? (
            <View style={{ gap: 6, marginTop: 10 }}>
              {insights.raavis.map((rv) => {
                const isOpen = expandedDetailKey === rv.key;
                return (
                  <TouchableOpacity
                    key={rv.key}
                    activeOpacity={0.8}
                    onPress={() => setExpandedDetailKey((k) => (k === rv.key ? null : rv.key))}
                    style={[styles.insightRow, { borderColor: palette.glassBorder, backgroundColor: palette.glassFill }]}
                  >
                    <Text style={{ color: palette.cyan, fontSize: 11, fontWeight: "800" }}>
                      {isOpen ? "Hide" : "Bio"}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: palette.text, fontSize: 14, fontWeight: "700", textAlign: "right", fontFamily: urduFontFamily }}>
                        {rv.name}
                      </Text>
                      <Text style={{ color: palette.gold, fontSize: 11, textAlign: "right" }}>
                        {formatRijalGrade(rv.gradeEn, rv.gradeAr)}
                        {rv.death ? ` · وفات: ${rv.death}` : ""}
                      </Text>
                      {isOpen ? (
                        <View style={{ marginTop: 4, gap: 2 }}>
                          {rv.kunya ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>کنیت: {rv.kunya}</Text> : null}
                          {rv.laqab ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>لقب: {rv.laqab}</Text> : null}
                          {rv.nasab ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>نسب: {rv.nasab}</Text> : null}
                          {rv.tabaqat ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>طبقہ: {rv.tabaqat}</Text> : null}
                          {rv.dhahabi ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>الذہبی: {rv.dhahabi}</Text> : null}
                        </View>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {expandedTab === "usool" ? (
            <View style={{ gap: 6, marginTop: 10 }}>
              {insights.usool.map((us) => {
                const isOpen = expandedDetailKey === us.key;
                return (
                  <TouchableOpacity
                    key={us.key}
                    activeOpacity={0.8}
                    onPress={() => setExpandedDetailKey((k) => (k === us.key ? null : us.key))}
                    style={[styles.insightRow, { borderColor: palette.glassBorder, backgroundColor: palette.glassFill, flexDirection: "column", alignItems: "stretch" }]}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Text style={{ color: palette.violet, fontSize: 11, fontWeight: "800" }}>
                        {isOpen ? "Hide" : "Detail"}
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: palette.text, fontSize: 14, fontWeight: "700", textAlign: "right", fontFamily: urduFontFamily }}>
                          {us.label}
                        </Text>
                        <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>
                          {us.reason}
                        </Text>
                      </View>
                    </View>
                    {isOpen ? (
                      <View style={{ marginTop: 6, gap: 6 }}>
                        <Text style={{ color: palette.text, fontSize: 12, textAlign: "right", fontFamily: urduFontFamily }}>
                          {us.detail}
                        </Text>
                        {us.books.map((bk) => {
                          const bkKey = `usool-${us.key}-${bk.bookName}`;
                          return (
                          <View key={bkKey} style={{ paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.glassBorder }}>
                            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                              <TouchableOpacity
                                onPress={() => setTranslateTarget((prev) => (prev === bkKey ? null : bkKey))}
                                style={{ padding: 2 }}
                              >
                                <Ionicons
                                  name="language-outline"
                                  size={16}
                                  color={translateTarget === bkKey ? palette.accent : palette.gold}
                                />
                              </TouchableOpacity>
                              <Text style={{ color: palette.violet, fontSize: 11, fontWeight: "700", textAlign: "right", flex: 1 }}>
                                {bk.bookName} · {bk.sectionTitle}
                              </Text>
                            </View>
                            <Text selectable style={{ color: palette.text, fontSize: 14, lineHeight: 24, textAlign: "right", fontFamily: arabicFontFamily, marginTop: 2 }}>
                              {bk.content}
                            </Text>
                            <OfflineTranslateBox
                              open={translateTarget === bkKey}
                              sourceText={bk.content}
                              sourceLang="ar"
                              audioKey={`reader-${item.key}-${bkKey}`}
                              audioTitle={bk.bookName}
                              palette={palette}
                              urduFontFamily={urduFontFamily}
                              onClose={() => setTranslateTarget(null)}
                            />
                          </View>
                          );
                        })}
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {expandedTab === "sharh" && insights.sharh ? (
            <View style={{ marginTop: 10, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.glassBorder }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <TouchableOpacity
                  onPress={() => setTranslateTarget((prev) => (prev === "sharh" ? null : "sharh"))}
                  style={{ padding: 2 }}
                >
                  <Ionicons
                    name="language-outline"
                    size={17}
                    color={translateTarget === "sharh" ? palette.accent : palette.gold}
                  />
                </TouchableOpacity>
                <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700", textAlign: "right", flex: 1 }}>
                  {insights.sharh.source}
                </Text>
              </View>
              <Text selectable style={{ color: palette.text, fontSize: 15, lineHeight: 26, textAlign: "right", fontFamily: arabicFontFamily }}>
                {insights.sharh.text}
              </Text>
              <OfflineTranslateBox
                open={translateTarget === "sharh"}
                sourceText={insights.sharh.text}
                sourceLang="ar"
                audioKey={`reader-${item.key}-sharh`}
                audioTitle={insights.sharh.source}
                palette={palette}
                urduFontFamily={urduFontFamily}
                onClose={() => setTranslateTarget(null)}
              />
            </View>
          ) : null}
        </GlassCard>
      ) : null}
    </ScrollView>
  );
});
ReaderPageBody.displayName = "ReaderPageBody";

export const PagedReaderModal: React.FC<{
  visible: boolean;
  items: PagedReaderItem[];
  initialIndex: number;
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  bookmarkedKeys: Set<string>;
  currentBookTable?: string;
  onClose: () => void;
  onToggleBookmark: (item: PagedReaderItem) => Promise<void>;
  onOpenSearch?: () => void;
  onJumpToHadith?: (bookTable: string, hadithNumber: number) => Promise<void>;
  onNotify?: (msg: string) => void;
  onOpenInChapter?: (bookTable: string, chapterId: number, chapterTitle: string | null) => void;
}> = ({
  visible,
  items,
  initialIndex,
  palette,
  arabicFontFamily,
  urduFontFamily,
  bookmarkedKeys,
  currentBookTable,
  onClose,
  onToggleBookmark,
  onOpenSearch,
  onJumpToHadith,
  onNotify,
  onOpenInChapter,
}) => {
  const listRef = useRef<FlatList<PagedReaderItem> | null>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [showArabic, setShowArabic] = useState(false);
  const [actionItem, setActionItem] = useState<ActionableItem | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [findBook, setFindBook] = useState(currentBookTable || HADITH_BOOKS[0].table);
  const [findBookPickerOpen, setFindBookPickerOpen] = useState(false);
  const [findNumber, setFindNumber] = useState("");

  useEffect(() => {
    if (visible) {
      const clamped = Math.max(0, Math.min(items.length - 1, initialIndex));
      setCurrentIndex(clamped);
      setShowArabic(false);
      if (currentBookTable) setFindBook(currentBookTable);
      setTimeout(() => {
        if (items.length > 0) {
          listRef.current?.scrollToIndex({ index: clamped, animated: false });
        }
      }, 40);
    }
  }, [visible, initialIndex, items.length, currentBookTable]);

  const currentItem = items[currentIndex] ?? null;
  const hasArabic = Boolean(currentItem?.arabic && currentItem.arabic.trim());
  const isBm = currentItem ? bookmarkedKeys.has(currentItem.actionable.refKey) : false;

  const selectedBookMeta = useMemo(
    () => HADITH_BOOKS.find((b) => b.table === findBook) ?? HADITH_BOOKS[0],
    [findBook]
  );

  const handleViewableChanged = useRef(
    ({ viewableItems }: { viewableItems: { index: number | null }[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const jumpIndex = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= items.length) return;
      setCurrentIndex(idx);
      listRef.current?.scrollToIndex({ index: idx, animated: true });
    },
    [items.length]
  );

  const submitFind = async () => {
    const num = Number(findNumber.trim());
    if (!Number.isFinite(num) || num <= 0 || !onJumpToHadith) return;
    setFindOpen(false);
    await onJumpToHadith(findBook, num);
  };

  if (!visible || items.length === 0) return null;

  const prevItem = currentIndex > 0 ? items[currentIndex - 1] : null;
  const nextItem = currentIndex < items.length - 1 ? items[currentIndex + 1] : null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GlassBackground palette={palette}>
        {/* Top Toolbar */}
        <View style={[styles.topBar, { borderBottomColor: palette.glassBorder }]}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          {onOpenSearch ? (
            <TouchableOpacity
              onPress={() => {
                onClose();
                onOpenSearch();
              }}
              style={styles.iconBtn}
            >
              <Ionicons name="search-outline" size={21} color={palette.cyan} />
            </TouchableOpacity>
          ) : null}
          {onJumpToHadith ? (
            <TouchableOpacity onPress={() => setFindOpen(true)} style={styles.iconBtn}>
              <Ionicons name="navigate-outline" size={21} color={palette.accent} />
            </TouchableOpacity>
          ) : null}
          {currentItem ? (
            <TouchableOpacity onPress={() => void onToggleBookmark(currentItem)} style={styles.iconBtn}>
              <Ionicons
                name={isBm ? "bookmark" : "bookmark-outline"}
                size={21}
                color={isBm ? palette.gold : palette.text}
              />
            </TouchableOpacity>
          ) : null}
          {hasArabic ? (
            <TouchableOpacity
              onPress={() => setShowArabic((v) => !v)}
              style={[
                styles.aBtn,
                {
                  borderColor: showArabic ? palette.accent : palette.glassBorder,
                  backgroundColor: showArabic ? palette.accentSoft : palette.glassFill,
                },
              ]}
            >
              <Text style={{ color: showArabic ? palette.accent : palette.text, fontWeight: "900", fontSize: 13 }}>
                A
              </Text>
            </TouchableOpacity>
          ) : null}
          {currentItem ? (
            <TouchableOpacity onPress={() => setActionItem(currentItem.actionable)} style={styles.iconBtn}>
              <Ionicons name="ellipsis-vertical" size={20} color={palette.text} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Ascending Right-to-Left Strip (e.g. 3 | 2 | 1) */}
        <View style={[styles.stripBar, { borderBottomColor: palette.glassBorder }]}>
          <TouchableOpacity
            disabled={!nextItem}
            onPress={() => jumpIndex(currentIndex + 1)}
            style={styles.stripSide}
          >
            <Text style={{ color: palette.textMuted, fontSize: 12 }} numberOfLines={1}>
              {nextItem ? nextItem.tabLabel : ""}
            </Text>
          </TouchableOpacity>
          <View style={[styles.stripCenter, { borderBottomColor: palette.accent }]}>
            <Text style={{ color: palette.text, fontSize: 13, fontWeight: "800" }} numberOfLines={1}>
              {currentItem?.tabLabel ?? ""}
            </Text>
          </View>
          <TouchableOpacity
            disabled={!prevItem}
            onPress={() => jumpIndex(currentIndex - 1)}
            style={[styles.stripSide, { alignItems: "flex-end" }]}
          >
            <Text style={{ color: palette.textMuted, fontSize: 12 }} numberOfLines={1}>
              {prevItem ? prevItem.tabLabel : ""}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Horizontal RTL Pager (inverted so index 0 is on the right -> 3, 2, 1) */}
        <FlatList
          ref={listRef}
          data={items}
          horizontal
          pagingEnabled
          inverted
          showsHorizontalScrollIndicator={false}
          keyExtractor={(it) => it.key}
          getItemLayout={(_, index) => ({ length: SCREEN_W, offset: SCREEN_W * index, index })}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={3}
          onViewableItemsChanged={handleViewableChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              listRef.current?.scrollToIndex({ index: info.index, animated: false });
            }, 80);
          }}
          renderItem={({ item }) => (
            <ReaderPageBody
              item={item}
              palette={palette}
              showArabic={showArabic}
              arabicFontFamily={arabicFontFamily}
              urduFontFamily={urduFontFamily}
              onTapContent={(it) => setActionItem(it.actionable)}
            />
          )}
        />

        {/* Find Hadith Modal (Screenshot #2) */}
        <Modal visible={findOpen} transparent animationType="fade" onRequestClose={() => setFindOpen(false)}>
          <View style={styles.modalBackdrop}>
            <GlassCard palette={palette} style={styles.findCard}>
              <Text style={{ color: palette.text, fontSize: 18, fontWeight: "900", marginBottom: 12 }}>
                Find Hadith
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 12, marginBottom: 6 }}>Select Book:</Text>
              <TouchableOpacity
                onPress={() => setFindBookPickerOpen((v) => !v)}
                style={[styles.bookSelect, { borderColor: palette.glassBorder, backgroundColor: palette.glassFill }]}
              >
                <Text style={{ color: palette.text, fontSize: 14, flex: 1 }} numberOfLines={1}>
                  {selectedBookMeta.id}. {selectedBookMeta.name} {selectedBookMeta.urdu}
                </Text>
                <Ionicons name="chevron-down" size={18} color={palette.textMuted} />
              </TouchableOpacity>

              {findBookPickerOpen ? (
                <ScrollView style={{ maxHeight: 190, marginTop: 6, borderRadius: 10, borderWidth: 1, borderColor: palette.glassBorder }}>
                  {HADITH_BOOKS.map((b) => (
                    <TouchableOpacity
                      key={b.table}
                      onPress={() => {
                        setFindBook(b.table);
                        setFindBookPickerOpen(false);
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 9,
                        backgroundColor: b.table === findBook ? palette.accentSoft : "transparent",
                      }}
                    >
                      <Text style={{ color: palette.text, fontSize: 13 }}>
                        {b.id}. {b.name} {b.urdu}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : null}

              <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 12, marginBottom: 4 }}>
                Enter Hadith Number
              </Text>
              <TextInput
                value={findNumber}
                onChangeText={setFindNumber}
                keyboardType="number-pad"
                placeholder="e.g. 1327"
                placeholderTextColor={palette.textMuted}
                onSubmitEditing={() => void submitFind()}
                style={[styles.numInput, { color: palette.text, borderBottomColor: palette.accent }]}
              />

              <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
                <GlassButton palette={palette} label="CANCEL" onPress={() => setFindOpen(false)} />
                <GlassButton palette={palette} label="FIND" primary onPress={() => void submitFind()} />
              </View>
            </GlassCard>
          </View>
        </Modal>

        <ItemActionModal
          visible={actionItem !== null}
          item={actionItem}
          palette={palette}
          arabicFontFamily={arabicFontFamily}
          urduFontFamily={urduFontFamily}
          onClose={() => setActionItem(null)}
          onNotify={onNotify}
          onOpenInChapter={onOpenInChapter}
        />
      </GlassBackground>
    </Modal>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 46,
    paddingHorizontal: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    gap: 4,
  },
  iconBtn: { padding: 8 },
  aBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 2,
  },
  stripBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  stripSide: { flex: 1, paddingVertical: 8 },
  stripCenter: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 2,
  },
  pageScroll: { padding: 14, paddingBottom: 40 },
  metaHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  titleText: { fontSize: 17, fontWeight: "800", textAlign: "center", marginBottom: 4 },
  subText: { fontSize: 12, textAlign: "center", marginBottom: 12 },
  arabicText: {
    fontSize: 22,
    lineHeight: 40,
    textAlign: "right",
    writingDirection: "rtl",
    marginBottom: 12,
  },
  urduText: {
    fontSize: 18,
    lineHeight: 34,
    textAlign: "right",
    writingDirection: "rtl",
  },
  englishText: { fontSize: 14, lineHeight: 22, marginTop: 10 },
  insightPills: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  insightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    padding: 20,
  },
  findCard: { padding: 18 },
  bookSelect: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  numInput: {
    borderBottomWidth: 2,
    fontSize: 16,
    paddingVertical: 6,
  },
});
