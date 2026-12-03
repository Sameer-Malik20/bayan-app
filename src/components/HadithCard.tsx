import React, { useEffect, useState } from "react";
import { InteractionManager, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { ThemePalette } from "../theme/tokens";
import { HadithRow, toggleUserBookmark } from "../db/database";
import { stripHtml } from "../utils/formatters";
import { speakOfflineAudio } from "../services/urduSpeech";
import {
  formatRijalGrade,
  getHadithInsightsAsync,
  HadithInsights,
} from "../services/hadithInsightService";
import { GlassCard, GlassPill } from "./Glass";
import { HighlightText } from "./HighlightText";
import { ActionableItem, ItemActionModal } from "./ItemActionModal";
import { BookmarkPopView } from "./AnimatedViews";
import { OfflineTranslateBox } from "./OfflineTranslatePanel";

interface HadithCardProps {
  hadith: HadithRow;
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  highlightQuery?: string;
  isBookmarked?: boolean;
  isSpeaking?: boolean;
  onNotify?: (msg: string) => void;
  onOpenMenu?: (actionable: ActionableItem) => void;
  onOpenInChapter?: (bookTable: string, chapterId: number, chapterTitle: string | null) => void;
}

const HadithCardInner: React.FC<HadithCardProps> = ({
  hadith,
  palette,
  arabicFontFamily,
  urduFontFamily,
  highlightQuery,
  isBookmarked,
  isSpeaking = false,
  onNotify,
  onOpenMenu,
  onOpenInChapter,
}) => {
  const [fallbackMenuOpen, setFallbackMenuOpen] = useState(false);
  const [localBookmarked, setLocalBookmarked] = useState<boolean>(Boolean(isBookmarked));
  const [expandedTab, setExpandedTab] = useState<"raavis" | "usool" | "sharh" | null>(null);
  const [expandedDetailKey, setExpandedDetailKey] = useState<string | null>(null);
  const [translateTarget, setTranslateTarget] = useState<string | null>(null);
  const [insights, setInsights] = useState<HadithInsights>({ raavis: [], usool: [], sharh: null, extraGrade: null });
  const bookmarked = isBookmarked !== undefined ? isBookmarked : localBookmarked;

  useEffect(() => {
    let active = true;
    const task = InteractionManager.runAfterInteractions(() => {
      getHadithInsightsAsync(hadith)
        .then((computed) => {
          if (!active) return;
          if (computed.raavis.length > 0 || computed.usool.length > 0 || computed.sharh || computed.extraGrade) {
            setInsights(computed);
          }
        })
        .catch(() => {});
    });
    return () => {
      active = false;
      task.cancel();
    };
  }, [hadith]);

  const refKey = `${hadith.BookTable ?? "hadith"}:${hadith.HadithNumber}`;
  const audioKey = `hadith:${refKey}`;
  const bookLabel = hadith.BookName ?? hadith.BookTable ?? "Hadith";
  const arabicClean = stripHtml(hadith.Arabic);
  const urduClean = stripHtml(hadith.Urdu);
  const englishClean = stripHtml(hadith.English);

  const sanadColor =
    hadith.Sanad === "صحیح"
      ? palette.accent
      : hadith.Sanad === "ضعیف"
      ? palette.danger
      : palette.gold;

  const actionable: ActionableItem = {
    itemType: "hadith",
    refKey,
    title: `${bookLabel} #${hadith.HadithNumber}`,
    subtitle: hadith.Chapter ?? "",
    originalText: arabicClean,
    translationText: [urduClean, englishClean].filter(Boolean).join("\n\n"),
    urduSpeechText: [stripHtml(hadith.Chapter), urduClean].filter(Boolean).join("۔ "),
    bookTable: hadith.BookTable,
    chapterId: hadith.ChapterId,
    chapterTitle: hadith.Chapter,
  };

  const openActionSheet = () => {
    if (onOpenMenu) {
      onOpenMenu(actionable);
    } else {
      setFallbackMenuOpen(true);
    }
  };

  const handleCopy = async () => {
    const txt = `${bookLabel} #${hadith.HadithNumber}\n${arabicClean}\n${urduClean}\n${englishClean}`.trim();
    await Clipboard.setStringAsync(txt);
    onNotify?.("Hadith copied");
  };

  const handleBookmark = async () => {
    const savedNow = await toggleUserBookmark(
      "hadith",
      refKey,
      `${bookLabel} #${hadith.HadithNumber}`,
      hadith.Chapter ?? "",
      urduClean.slice(0, 140)
    );
    setLocalBookmarked(savedNow);
    onNotify?.(savedNow ? "Saved to Bookmarks" : "Removed from Bookmarks");
  };

  const handleAudio = async () => {
    const speechBody = [stripHtml(hadith.Chapter), urduClean].filter(Boolean).join("۔ ");
    const enBody = stripHtml(hadith.English);
    if (!speechBody && !enBody) {
      onNotify?.("No text available for offline audio");
      return;
    }
    await speakOfflineAudio({
      key: audioKey,
      title: `${bookLabel} #${hadith.HadithNumber}`,
      ur: speechBody,
      en: enBody,
    });
  };

  return (
    <>
      <TouchableOpacity activeOpacity={0.9} onPress={openActionSheet}>
        <GlassCard palette={palette} style={{ marginBottom: 12 }}>
          <View style={styles.head}>
            <View style={styles.badges}>
              <GlassPill
                palette={palette}
                label={`${bookLabel} #${hadith.HadithNumber}`}
                active
                color={palette.gold}
              />
              {hadith.Sanad || insights.extraGrade ? (
                <GlassPill
                  palette={palette}
                  label={`حکم: ${hadith.Sanad || insights.extraGrade}`}
                  active
                  color={
                    /ضعیف|ضعيف|da'if|daif|weak/i.test(hadith.Sanad || insights.extraGrade || "")
                      ? palette.danger
                      : /صحیح|صحيح|sahih/i.test(hadith.Sanad || insights.extraGrade || "")
                      ? palette.accent
                      : sanadColor
                  }
                />
              ) : null}
            </View>
            <View style={styles.actions}>
              {(arabicClean || urduClean || englishClean) ? (
                <TouchableOpacity
                  onPress={() => setTranslateTarget((prev) => (prev === "main" ? null : "main"))}
                  style={styles.actionBtn}
                >
                  <Ionicons
                    name="language-outline"
                    size={18}
                    color={translateTarget === "main" ? palette.accent : palette.gold}
                  />
                </TouchableOpacity>
              ) : null}
              {(urduClean || englishClean) ? (
                <TouchableOpacity onPress={handleAudio} style={styles.actionBtn}>
                  <Ionicons
                    name={isSpeaking ? "volume-high" : "volume-high-outline"}
                    size={19}
                    color={isSpeaking ? palette.accent : palette.cyan}
                  />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity onPress={handleCopy} style={styles.actionBtn}>
                <Ionicons name="copy-outline" size={18} color={palette.cyan} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleBookmark} style={styles.actionBtn}>
                <BookmarkPopView active={bookmarked}>
                  <Ionicons
                    name={bookmarked ? "bookmark" : "bookmark-outline"}
                    size={19}
                    color={palette.gold}
                  />
                </BookmarkPopView>
              </TouchableOpacity>
              <TouchableOpacity onPress={openActionSheet} style={styles.actionBtn}>
                <Ionicons name="ellipsis-vertical" size={18} color={palette.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          {hadith.Chapter ? (
            <HighlightText
              text={stripHtml(hadith.Chapter)}
              query={highlightQuery}
              palette={palette}
              style={[styles.chapter, { color: palette.cyan, fontFamily: urduFontFamily }]}
            />
          ) : null}

          {arabicClean ? (
            <HighlightText
              text={arabicClean}
              query={highlightQuery}
              palette={palette}
              style={[styles.arabic, { color: palette.text, fontFamily: arabicFontFamily }]}
            />
          ) : null}

          {urduClean ? (
            <HighlightText
              text={urduClean}
              query={highlightQuery}
              palette={palette}
              style={[styles.urdu, { color: palette.text, fontFamily: urduFontFamily }]}
            />
          ) : null}

          {englishClean ? (
            <HighlightText
              text={englishClean}
              query={highlightQuery}
              palette={palette}
              style={[styles.english, { color: palette.textMuted }]}
            />
          ) : null}

          <OfflineTranslateBox
            open={translateTarget === "main"}
            sourceText={arabicClean || urduClean || englishClean}
            sourceLang={arabicClean ? "ar" : urduClean ? "ur" : "en"}
            audioKey={`hadith-tr-${refKey}`}
            audioTitle={`${bookLabel} #${hadith.HadithNumber}`}
            palette={palette}
            urduFontFamily={urduFontFamily}
            onClose={() => setTranslateTarget(null)}
          />

          {insights.raavis.length > 0 || insights.usool.length > 0 || insights.sharh ? (
            <View style={[styles.insightWrap, { borderTopColor: palette.glassBorder }]}>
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
                    color={hadith.Sanad === "ضعیف" ? palette.danger : palette.violet}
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
                <View style={styles.insightList}>
                  {insights.raavis.map((rv) => {
                    const isOpen = expandedDetailKey === rv.key;
                    const gradeLabel = formatRijalGrade(rv.gradeEn, rv.gradeAr);
                    const gradeColor =
                      rv.gradeEn === "weak" || rv.gradeEn === "abandoned" || rv.gradeEn === "fabricator"
                        ? palette.danger
                        : rv.gradeEn === "companion" || rv.gradeEn === "reliable"
                        ? palette.accent
                        : palette.gold;
                    return (
                      <TouchableOpacity
                        key={rv.key}
                        activeOpacity={0.8}
                        onPress={() => setExpandedDetailKey((k) => (k === rv.key ? null : rv.key))}
                        style={[styles.insightRow, { borderColor: palette.glassBorder, backgroundColor: palette.glassFill, flexDirection: "column", alignItems: "stretch" }]}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                          <Text style={{ color: palette.cyan, fontSize: 11, fontWeight: "800" }}>
                            {isOpen ? "Hide" : "Bio"}
                          </Text>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.insightTitle, { color: palette.text, fontFamily: urduFontFamily }]}>
                              {rv.name}
                            </Text>
                            <Text style={{ color: gradeColor, fontSize: 11, textAlign: "right", fontWeight: "700" }}>
                              {gradeLabel}
                              {rv.death ? ` · وفات: ${rv.death}` : ""}
                              {rv.isMudallis ? (rv.isAnan ? " · عن + مدلس" : " · مدلس") : ""}
                            </Text>
                          </View>
                        </View>
                        {isOpen ? (
                          <View style={{ marginTop: 6, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.glassBorder, gap: 2 }}>
                            {rv.kunya ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>کنیت: {rv.kunya}</Text> : null}
                            {rv.laqab ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>لقب: {rv.laqab}</Text> : null}
                            {rv.nasab ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>نسب: {rv.nasab}</Text> : null}
                            {rv.tabaqat ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>طبقہ: {rv.tabaqat}</Text> : null}
                            {rv.city ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>شہر: {rv.city}</Text> : null}
                            {rv.dhahabi ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>الذہبی: {rv.dhahabi}</Text> : null}
                            <Text style={{ color: palette.textMuted, fontSize: 10, textAlign: "right", opacity: 0.75 }}>
                              سند میں نام: {rv.matchedAs} (Itqan Rijal #{rv.id})
                            </Text>
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}

              {expandedTab === "usool" ? (
                <View style={styles.insightList}>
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
                            <Text style={[styles.insightTitle, { color: palette.text, fontFamily: urduFontFamily }]}>
                              {us.label}
                            </Text>
                            <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "right" }}>
                              {us.reason}
                            </Text>
                          </View>
                        </View>
                        {isOpen ? (
                          <View style={{ marginTop: 6, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.glassBorder, gap: 6 }}>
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
                                  audioKey={`${refKey}-${bkKey}`}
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
                <View style={[styles.insightRow, { borderColor: palette.glassBorder, backgroundColor: palette.glassFill, flexDirection: "column", alignItems: "stretch", marginTop: 8 }]}>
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
                  <Text
                    selectable
                    style={{ color: palette.text, fontSize: 15, lineHeight: 26, textAlign: "right", fontFamily: arabicFontFamily }}
                  >
                    {insights.sharh.text}
                  </Text>
                  <OfflineTranslateBox
                    open={translateTarget === "sharh"}
                    sourceText={insights.sharh.text}
                    sourceLang="ar"
                    audioKey={`${refKey}-sharh`}
                    audioTitle={insights.sharh.source}
                    palette={palette}
                    urduFontFamily={urduFontFamily}
                    onClose={() => setTranslateTarget(null)}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </GlassCard>
      </TouchableOpacity>

      {!onOpenMenu && fallbackMenuOpen ? (
        <ItemActionModal
          visible
          item={actionable}
          palette={palette}
          arabicFontFamily={arabicFontFamily}
          urduFontFamily={urduFontFamily}
          onClose={() => setFallbackMenuOpen(false)}
          onNotify={onNotify}
          onOpenInChapter={onOpenInChapter}
        />
      ) : null}
    </>
  );
};

export const HadithCard = React.memo(HadithCardInner, (prev, next) => {
  return (
    prev.hadith.Id === next.hadith.Id &&
    prev.hadith.HadithNumber === next.hadith.HadithNumber &&
    prev.hadith.BookTable === next.hadith.BookTable &&
    prev.isBookmarked === next.isBookmarked &&
    prev.isSpeaking === next.isSpeaking &&
    prev.highlightQuery === next.highlightQuery &&
    prev.palette === next.palette &&
    prev.arabicFontFamily === next.arabicFontFamily &&
    prev.urduFontFamily === next.urduFontFamily
  );
});

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    padding: 4,
  },
  chapter: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "right",
    writingDirection: "rtl",
    marginBottom: 6,
  },
  arabic: {
    fontSize: 21,
    lineHeight: 38,
    textAlign: "right",
    writingDirection: "rtl",
    marginBottom: 8,
  },
  urdu: {
    fontSize: 17,
    lineHeight: 32,
    textAlign: "right",
    writingDirection: "rtl",
  },
  english: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  insightWrap: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  insightPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  insightList: {
    gap: 6,
  },
  insightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
    writingDirection: "rtl",
  },
});
