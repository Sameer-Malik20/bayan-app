import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemePalette } from "../theme/tokens";
import {
  getScienceArticles,
  getScienceCategories,
  ScienceArticleRow,
  ScienceBlock,
  ScienceCategoryRow,
} from "../db/knowledgeDb";
import { GlassBackground, GlassCard, GlassPill } from "../components/Glass";
import { AudioPlayerBar } from "../components/AudioPlayerBar";
import { OfflineTranslateBox } from "../components/OfflineTranslatePanel";
import { MissingPackCard } from "../components/MissingPackCard";
import { getPackMissingMessage } from "../db/packErrors";
import {
  AudioSpeechLang,
  getPreferredAudioLang,
  setPreferredAudioLang,
  speakOfflineAudio,
  subscribePreferredAudioLang,
} from "../services/urduSpeech";
import { useResponsive } from "../utils/responsive";

const LEVEL_COLORS: Record<string, string> = {
  simple: "#10B981",
  beginner: "#10B981",
  intermediate: "#0EA5E9",
  advanced: "#8B5CF6",
};

interface ScienceCardItemProps {
  item: ScienceArticleRow;
  catUr?: string;
  translateOpen: boolean;
  palette: ThemePalette;
  urduFontFamily?: string;
  onPressArticle: (item: ScienceArticleRow) => void;
  onToggleTranslate: (slug: string) => void;
  onCloseTranslate: () => void;
  onOpenAyah: (surah: number, ayah: number) => void;
}

const ScienceCardItem: React.FC<ScienceCardItemProps> = React.memo(function ScienceCardItem({
    item,
    catUr,
    translateOpen,
    palette,
    urduFontFamily,
    onPressArticle,
    onToggleTranslate,
    onCloseTranslate,
    onOpenAyah,
  }) {
    const refs = (() => {
      try {
        return JSON.parse(item.ayah_refs_json) as string[];
      } catch {
        return [];
      }
    })();
    const lvlColor = LEVEL_COLORS[item.level] ?? palette.cyan;

    return (
      <TouchableOpacity activeOpacity={0.85} onPress={() => onPressArticle(item)}>
        <GlassCard palette={palette} style={{ marginBottom: 10 }}>
          <View style={styles.cardMetaRow}>
            <GlassPill palette={palette} label={item.category.toUpperCase()} active color={lvlColor} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              {catUr ? (
                <Text style={{ color: palette.gold, fontSize: 12, fontFamily: urduFontFamily }}>
                  {catUr}
                </Text>
              ) : null}
              <TouchableOpacity
                onPress={() => onToggleTranslate(item.slug)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons
                  name="language-outline"
                  size={18}
                  color={translateOpen ? palette.accent : palette.gold}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  void speakOfflineAudio({
                    key: `sci-${item.slug}`,
                    title: item.title,
                    ur: catUr ? `${catUr}۔ ${item.title}` : null,
                    en: [item.title, item.claim, item.lead || item.summary].filter(Boolean).join(". "),
                  })
                }
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
              </TouchableOpacity>
            </View>
          </View>
          <Text style={[styles.cardTitle, { color: palette.text }]}>{item.title}</Text>
          {item.claim ? (
            <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700", marginTop: 3 }}>
              {item.claim}
            </Text>
          ) : null}
          {item.lead || item.summary ? (
            <Text style={{ color: palette.textMuted, fontSize: 13, lineHeight: 19, marginTop: 5 }} numberOfLines={3}>
              {item.lead || item.summary}
            </Text>
          ) : null}
          <OfflineTranslateBox
            open={translateOpen}
            sourceText={[item.title, item.claim, item.lead || item.summary].filter(Boolean).join("\n")}
            sourceLang="en"
            audioKey={`sci-tr-${item.slug}`}
            audioTitle={item.title}
            palette={palette}
            urduFontFamily={urduFontFamily}
            onClose={onCloseTranslate}
          />
          {refs.length > 0 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 9 }}>
              {refs.slice(0, 5).map((r) => {
                const [sStr, aStr] = r.split(":");
                return (
                  <TouchableOpacity
                    key={r}
                    onPress={() => onOpenAyah(Number(sStr), Number(aStr))}
                    style={[styles.ayahChip, { borderColor: palette.accent, backgroundColor: palette.accentSoft }]}
                  >
                    <Ionicons name="book-outline" size={12} color={palette.accent} />
                    <Text style={{ color: palette.accent, fontSize: 11, fontWeight: "800" }}>
                      Quran {r}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}
        </GlassCard>
      </TouchableOpacity>
    );
});

interface ScienceExplorerBodyProps {
  palette: ThemePalette;
  urduFontFamily?: string;
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenSettings?: () => void;
  onClose?: () => void;
  embedded?: boolean;
}

export const ScienceExplorerView: React.FC<ScienceExplorerBodyProps> = ({
  palette,
  urduFontFamily,
  onOpenAyah,
  onOpenSettings,
  onClose,
  embedded = false,
}) => {
  const insets = useSafeAreaInsets();
  const resp = useResponsive();

  const [categories, setCategories] = useState<ScienceCategoryRow[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [articles, setArticles] = useState<ScienceArticleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingPackMsg, setMissingPackMsg] = useState<string | null>(null);
  const [pageLimit, setPageLimit] = useState(50);
  const [activeArticle, setActiveArticle] = useState<ScienceArticleRow | null>(null);
  const [translateSlug, setTranslateSlug] = useState<string | null>(null);
  const [detailTranslateOpen, setDetailTranslateOpen] = useState(false);
  const [audioLang, setAudioLang] = useState<AudioSpeechLang>(() => getPreferredAudioLang());

  useEffect(() => subscribePreferredAudioLang(setAudioLang), []);

  const catUrMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.id, c.title_ur);
    }
    return map;
  }, [categories]);

  const loadCategories = useCallback(async () => {
    try {
      const cats = await getScienceCategories();
      setMissingPackMsg(null);
      setCategories(cats);
    } catch (err) {
      setCategories([]);
      const pm = getPackMissingMessage(err);
      if (pm) setMissingPackMsg(pm);
    }
  }, []);

  useEffect(() => {
    setPageLimit(50);
  }, [selectedCat, query]);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await getScienceArticles(selectedCat, query, query.trim() ? 100 : pageLimit);
      setMissingPackMsg(null);
      setArticles(rows);
    } catch (err) {
      setArticles([]);
      const pm = getPackMissingMessage(err);
      if (pm) setMissingPackMsg(pm);
    } finally {
      setLoading(false);
    }
  }, [selectedCat, query, pageLimit]);

  const handlePressArticle = useCallback((item: ScienceArticleRow) => {
    setDetailTranslateOpen(false);
    setActiveArticle(item);
  }, []);

  const handleToggleTranslate = useCallback((slug: string) => {
    setTranslateSlug((prev) => (prev === slug ? null : slug));
  }, []);

  const handleCloseTranslate = useCallback(() => setTranslateSlug(null), []);

  const keyExtractor = useCallback((item: ScienceArticleRow) => item.slug, []);

  const renderScienceItem = useCallback(
    ({ item }: { item: ScienceArticleRow }) => (
      <ScienceCardItem
        item={item}
        catUr={catUrMap.get(item.category)}
        translateOpen={translateSlug === item.slug}
        palette={palette}
        urduFontFamily={urduFontFamily}
        onPressArticle={handlePressArticle}
        onToggleTranslate={handleToggleTranslate}
        onCloseTranslate={handleCloseTranslate}
        onOpenAyah={onOpenAyah}
      />
    ),
    [catUrMap, translateSlug, palette, urduFontFamily, handlePressArticle, handleToggleTranslate, handleCloseTranslate, onOpenAyah]
  );

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadArticles();
    }, 140);
    return () => clearTimeout(t);
  }, [loadArticles]);

  const parsedBlocks: ScienceBlock[] = activeArticle
    ? (() => {
        try {
          return JSON.parse(activeArticle.blocks_json) as ScienceBlock[];
        } catch {
          return [];
        }
      })()
    : [];

  const parsedAyahRefs: string[] = activeArticle
    ? (() => {
        try {
          return JSON.parse(activeArticle.ayah_refs_json) as string[];
        } catch {
          return [];
        }
      })()
    : [];

  return (
    <View style={[styles.root, { paddingTop: embedded ? 6 : Math.max(insets.top, 14) }]}>
      <View style={[styles.containerWrap, { maxWidth: resp.maxContentWidth, paddingHorizontal: resp.horizontalPad }]}>
        {!embedded ? (
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={22} color={palette.text} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={[styles.heading, { color: palette.text, fontSize: resp.isCompact ? 18 : 20 }]}>
                Quran & Science Proofs
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 12 }} numberOfLines={1}>
                287 Scientific &amp; Tafsir Proofs · 16 Disciplines · Verse-by-Verse Links
              </Text>
            </View>
          </View>
        ) : null}

        {/* Responsive Search Box + Offline Audio Lang Selector */}
        <GlassCard palette={palette} rounded="pill" style={{ marginBottom: 8 }}>
          <View style={styles.searchRow}>
            <Ionicons name="flask-outline" size={17} color={palette.cyan} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search water cycle, 21:30, embryology, big bang..."
              placeholderTextColor={palette.textMuted}
              style={{ flex: 1, color: palette.text, fontSize: 13, paddingVertical: 2 }}
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={18} color={palette.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        </GlassCard>

        {/* Category Filter Pills (minHeight + flexShrink: 0 prevents vertical clipping) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0, minHeight: 46, marginBottom: 6 }}
          contentContainerStyle={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingVertical: 5,
            paddingRight: 14,
          }}
        >
          <GlassPill
            palette={palette}
            label={`All (${categories.reduce((s, c) => s + c.article_count, 0) || 287})`}
            active={selectedCat === "all"}
            color={palette.accent}
            onPress={() => setSelectedCat("all")}
          />
          {categories.map((c) => (
            <GlassPill
              key={c.id}
              palette={palette}
              label={`${c.title} (${c.article_count})`}
              active={selectedCat === c.id}
              color={LEVEL_COLORS[c.level] ?? palette.cyan}
              onPress={() => setSelectedCat(c.id)}
            />
          ))}
        </ScrollView>

        <View style={styles.audioBarRow}>
          <Ionicons name="volume-high-outline" size={14} color={palette.cyan} />
          <Text style={{ color: palette.textMuted, fontSize: 11, fontWeight: "700" }}>Offline Audio:</Text>
          {(["ur", "hi", "en"] as AudioSpeechLang[]).map((l) => (
            <TouchableOpacity
              key={l}
              onPress={() => setPreferredAudioLang(l)}
              style={[
                styles.langChip,
                {
                  borderColor: audioLang === l ? palette.accent : palette.glassBorder,
                  backgroundColor: audioLang === l ? palette.accentSoft : "transparent",
                },
              ]}
            >
              <Text style={{ color: audioLang === l ? palette.accent : palette.textMuted, fontSize: 10.5, fontWeight: "800" }}>
                {l === "ur" ? "اردو" : l === "hi" ? "हिंदी" : "ENG"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FlatList
          data={articles}
          keyExtractor={keyExtractor}
          extraData={translateSlug}
          contentContainerStyle={{ paddingBottom: embedded ? 120 : Math.max(insets.bottom, 24) + 24 }}
          initialNumToRender={7}
          maxToRenderPerBatch={5}
          updateCellsBatchingPeriod={50}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          ListEmptyComponent={
            missingPackMsg ? (
              <MissingPackCard
                palette={palette}
                message={missingPackMsg}
                onOpenSettings={onOpenSettings}
              />
            ) : !loading ? (
              <GlassCard palette={palette}>
                <Text style={{ color: palette.textMuted }}>
                  No science articles matched &quot;{query}&quot;. Try &quot;rain&quot;, &quot;iron&quot;, or &quot;universe&quot;.
                </Text>
              </GlassCard>
            ) : null
          }
          ListFooterComponent={
            !query.trim() && articles.length >= pageLimit ? (
              <TouchableOpacity
                onPress={() => setPageLimit((p) => p + 50)}
                style={{
                  borderWidth: 1,
                  borderColor: palette.accent,
                  backgroundColor: palette.accentSoft,
                  borderRadius: 12,
                  paddingVertical: 11,
                  alignItems: "center",
                  marginTop: 4,
                }}
              >
                <Text style={{ color: palette.accent, fontSize: 13, fontWeight: "800" }}>
                  Load More Proofs ({articles.length} shown) ↓
                </Text>
              </TouchableOpacity>
            ) : null
          }
          renderItem={renderScienceItem}
        />
      </View>

      {/* Article Full Research & Scientific Proof Detail Modal */}
      <Modal
        visible={activeArticle !== null}
        animationType="slide"
        onRequestClose={() => setActiveArticle(null)}
      >
        <GlassBackground palette={palette}>
          <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top, 14), borderBottomColor: palette.glassBorder }]}>
            <TouchableOpacity onPress={() => setActiveArticle(null)} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={22} color={palette.text} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.text, fontSize: 17, fontWeight: "900" }} numberOfLines={2}>
                {activeArticle?.title}
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 11 }}>
                {activeArticle?.category.toUpperCase()} · {activeArticle?.level}
              </Text>
            </View>
            {activeArticle ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <TouchableOpacity
                  onPress={() => setDetailTranslateOpen((v) => !v)}
                  style={styles.iconBtn}
                >
                  <Ionicons
                    name="language-outline"
                    size={21}
                    color={detailTranslateOpen ? palette.accent : palette.gold}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    void speakOfflineAudio({
                      key: `sci-det-${activeArticle.slug}`,
                      title: activeArticle.title,
                      en: [
                        activeArticle.title,
                        activeArticle.claim,
                        activeArticle.lead,
                        ...parsedBlocks
                          .filter((b) => b.kind !== "claim" && b.text)
                          .map((b) => b.text!),
                      ]
                        .filter(Boolean)
                        .join(". "),
                    })
                  }
                  style={styles.iconBtn}
                >
                  <Ionicons name="volume-high-outline" size={21} color={palette.cyan} />
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          <ScrollView contentContainerStyle={{ padding: resp.horizontalPad, paddingBottom: Math.max(insets.bottom, 24) + 24 }}>
            <View style={{ maxWidth: resp.maxContentWidth, width: "100%", alignSelf: "center" }}>
              {activeArticle && detailTranslateOpen ? (
                <View style={{ marginBottom: 12 }}>
                  <OfflineTranslateBox
                    open
                    sourceText={[
                      activeArticle.title,
                      activeArticle.claim,
                      activeArticle.lead,
                      ...parsedBlocks
                        .filter((b) => b.kind !== "claim" && b.kind !== "ayah" && b.text)
                        .map((b) => b.text!),
                    ]
                      .filter(Boolean)
                      .join("\n\n")}
                    sourceLang="en"
                    audioKey={`sci-det-tr-${activeArticle.slug}`}
                    audioTitle={activeArticle.title}
                    palette={palette}
                    urduFontFamily={urduFontFamily}
                    onClose={() => setDetailTranslateOpen(false)}
                  />
                </View>
              ) : null}
              {parsedAyahRefs.length > 0 ? (
                <GlassCard palette={palette} style={{ marginBottom: 12 }}>
                  <Text style={{ color: palette.gold, fontSize: 12, fontWeight: "800", marginBottom: 8 }}>
                    TAP ANY AYAH TO READ FULL ARABIC, URDU/ENGLISH TARJUMA & TAFSEER
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {parsedAyahRefs.map((r) => {
                      const [sStr, aStr] = r.split(":");
                      return (
                        <TouchableOpacity
                          key={r}
                          onPress={() => onOpenAyah(Number(sStr), Number(aStr))}
                          style={[styles.ayahChipLarge, { borderColor: palette.accent, backgroundColor: palette.accentSoft }]}
                        >
                          <Ionicons name="book" size={14} color={palette.accent} />
                          <Text style={{ color: palette.accent, fontSize: 13, fontWeight: "800" }}>
                            Surah {sStr} : Ayah {aStr} ↗
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </GlassCard>
              ) : null}

              {parsedBlocks.map((b, idx) => {
                if (b.kind === "claim") {
                  return (
                    <GlassCard key={idx} palette={palette} style={{ marginBottom: 10 }}>
                      <Text style={{ color: palette.accent, fontSize: 11, fontWeight: "800" }}>KEY SCIENTIFIC FACT</Text>
                      <Text style={{ color: palette.text, fontSize: 16, fontWeight: "800", marginTop: 4 }}>
                        {b.text}
                      </Text>
                    </GlassCard>
                  );
                }
                if (b.kind === "quote") {
                  return (
                    <GlassCard key={idx} palette={palette} style={{ marginBottom: 10, borderLeftWidth: 3, borderLeftColor: palette.cyan }}>
                      <Text style={{ color: palette.cyan, fontSize: 11, fontWeight: "800", marginBottom: 4 }}>
                        SCIENTIFIC SOURCE / RESEARCH EVIDENCE
                      </Text>
                      <Text style={{ color: palette.text, fontSize: 13.5, lineHeight: 21 }}>{b.text}</Text>
                      {b.sourceLabel ? (
                        <TouchableOpacity
                          disabled={!b.sourceUrl}
                          onPress={() => {
                            if (b.sourceUrl) void Linking.openURL(b.sourceUrl);
                          }}
                          style={{ marginTop: 6 }}
                        >
                          <Text style={{ color: palette.gold, fontSize: 11.5, fontWeight: "700" }}>
                            Source: {b.sourceLabel} {b.sourceUrl ? "↗" : ""}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </GlassCard>
                  );
                }
                if (b.kind === "ayah" && b.surah && b.ayah) {
                  const refLabel =
                    b.endAyah && b.endAyah > b.ayah
                      ? `${b.surah}:${b.ayah}-${b.endAyah}`
                      : `${b.surah}:${b.ayah}`;
                  return (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.85}
                      onPress={() => onOpenAyah(b.surah!, b.ayah!)}
                    >
                      <GlassCard palette={palette} style={{ marginBottom: 10, borderColor: palette.accent }}>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                            <Ionicons name="book" size={16} color={palette.accent} />
                            <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 13 }}>
                              Quranic Verse {refLabel}
                            </Text>
                          </View>
                          <Text style={{ color: palette.cyan, fontSize: 12, fontWeight: "700" }}>
                            Open Ayah & Tarjuma ↗
                          </Text>
                        </View>
                        {b.text ? (
                          <Text style={{ color: palette.text, fontSize: 14, lineHeight: 21, marginTop: 6 }}>
                            {b.text}
                          </Text>
                        ) : null}
                      </GlassCard>
                    </TouchableOpacity>
                  );
                }
                if (b.kind === "hadith" && b.book && b.number) {
                  return (
                    <GlassCard key={idx} palette={palette} style={{ marginBottom: 10, borderColor: palette.gold }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Ionicons name="library" size={16} color={palette.gold} />
                        <Text style={{ color: palette.gold, fontWeight: "800", fontSize: 13 }}>
                          Verified Hadith Reference: {b.book.toUpperCase()} #{b.number}
                        </Text>
                      </View>
                    </GlassCard>
                  );
                }
                if (!b.text) return null;
                return (
                  <GlassCard key={idx} palette={palette} style={{ marginBottom: 10 }}>
                    <Text style={{ color: palette.text, fontSize: 14.5, lineHeight: 23 }}>{b.text}</Text>
                  </GlassCard>
                );
              })}
            </View>
          </ScrollView>
          <AudioPlayerBar palette={palette} insideModal />
        </GlassBackground>
      </Modal>
    </View>
  );
};

export const ScienceExplorerModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  urduFontFamily?: string;
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenSettings?: () => void;
  onClose: () => void;
}> = ({ visible, palette, urduFontFamily, onOpenAyah, onOpenSettings, onClose }) => (
  <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <GlassBackground palette={palette}>
      <ScienceExplorerView
        palette={palette}
        urduFontFamily={urduFontFamily}
        onOpenAyah={onOpenAyah}
        onOpenSettings={onOpenSettings ? () => { onClose(); onOpenSettings(); } : undefined}
        onClose={onClose}
      />
      <AudioPlayerBar palette={palette} insideModal />
    </GlassBackground>
  </Modal>
);

const styles = StyleSheet.create({
  root: { flex: 1 },
  containerWrap: { flex: 1, width: "100%", alignSelf: "center" },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  audioBarRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  langChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  iconBtn: { padding: 6 },
  heading: { fontWeight: "900" },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardMetaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  cardTitle: { fontSize: 16, fontWeight: "800" },
  ayahChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  ayahChipLarge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
});
