import React, { useEffect, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { ThemePalette } from "../theme/tokens";
import { TRANSLATIONS } from "../db/catalog";
import {
  AyahDeepDetail,
  getAyahDeepDetail,
  isItemBookmarked,
  subscribeBookmarks,
  toggleUserBookmark,
} from "../db/database";
import { stripHtml } from "../utils/formatters";
import { GlassBackground, GlassCard, GlassPill } from "./Glass";
import { BookmarkPopView, FadeSlideIn } from "./AnimatedViews";
import { AudioPlayerBar } from "./AudioPlayerBar";
import { speakUrduText } from "../services/urduSpeech";

export const AyahDetailModal: React.FC<{
  visible: boolean;
  surahNumber: number;
  ayahNumber: number;
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  onClose: () => void;
}> = ({
  visible,
  surahNumber,
  ayahNumber,
  palette,
  arabicFontFamily,
  urduFontFamily,
  onClose,
}) => {
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<AyahDeepDetail | null>(null);
  const [section, setSection] = useState<"hadiths" | "translations" | "tafsirs" | "words">("hadiths");
  const [savedMsg, setSavedMsg] = useState("");
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const refKey = `${surahNumber}:${ayahNumber}`;
    const syncBm = () => {
      isItemBookmarked("ayah", refKey)
        .then((v) => {
          if (active) setBookmarked(v);
        })
        .catch(() => {});
    };
    syncBm();
    const unsub = subscribeBookmarks(syncBm);
    return () => {
      active = false;
      unsub();
    };
  }, [visible, surahNumber, ayahNumber]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setLoading(true);
    setSavedMsg("");
    getAyahDeepDetail(surahNumber, ayahNumber)
      .then((res) => {
        if (active) {
          setDetail(res);
          setSection(res && res.hadiths.length > 0 ? "hadiths" : "translations");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, surahNumber, ayahNumber]);

  const handleBookmark = async () => {
    if (!detail) return;
    const savedNow = await toggleUserBookmark(
      "ayah",
      `${surahNumber}:${ayahNumber}`,
      `${detail.surah.NameEnglish} (${surahNumber}:${ayahNumber})`,
      detail.ayah.AyahTextPlain,
      detail.translations.SaheehInternational ?? ""
    );
    setBookmarked(savedNow);
    setSavedMsg(savedNow ? "Saved to Bookmarks" : "Removed from Bookmarks");
  };

  const handleCopy = async () => {
    if (!detail) return;
    const text = `${detail.ayah.AyahTextQalam || detail.ayah.AyahTextPlain}\n(${detail.surah.NameEnglish} ${surahNumber}:${ayahNumber})\n${detail.translations.Maududi ?? ""}\n${detail.translations.SaheehInternational ?? ""}`;
    await Clipboard.setStringAsync(text);
    setSavedMsg("Copied Ayah");
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GlassBackground palette={palette}>
        <View style={[styles.header, { borderBottomColor: palette.glassBorder }]}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: palette.text }]}>
              {detail ? `${detail.surah.NameEnglish} (${surahNumber}:${ayahNumber})` : `Ayah ${surahNumber}:${ayahNumber}`}
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>
              {detail ? `${detail.hadiths.length} Attached Hadiths · 23 Translations · 11 Tafsirs` : "Loading..."}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              if (!detail) return;
              const urduTxt =
                detail.translations.Maududi ??
                detail.translations.Jalandhary ??
                detail.translations.Taqi ??
                detail.translations.Junagarhi ??
                "";
              if (urduTxt) {
                void speakUrduText(`ayah:${surahNumber}:${ayahNumber}`, `${detail.surah.NameEnglish} ${surahNumber}:${ayahNumber}`, urduTxt);
              }
            }}
            style={styles.iconBtn}
          >
            <Ionicons name="volume-high-outline" size={20} color={palette.cyan} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleCopy} style={styles.iconBtn}>
            <Ionicons name="copy-outline" size={20} color={palette.cyan} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleBookmark} style={styles.iconBtn}>
            <BookmarkPopView active={bookmarked}>
              <Ionicons
                name={bookmarked ? "bookmark" : "bookmark-outline"}
                size={21}
                color={palette.gold}
              />
            </BookmarkPopView>
          </TouchableOpacity>
        </View>

        {savedMsg ? (
          <View style={[styles.toast, { backgroundColor: palette.accentSoft }]}>
            <Text style={{ color: palette.accent, fontWeight: "700", fontSize: 12 }}>{savedMsg}</Text>
          </View>
        ) : null}

        {!loading && !detail ? (
          <View style={styles.center}>
            <Text style={{ color: palette.textMuted }}>Ayah not found.</Text>
          </View>
        ) : detail ? (
          <FadeSlideIn triggerKey={`ayah-${surahNumber}-${ayahNumber}`} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.scroll}>
            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <Text
                style={[
                  styles.arabicAyah,
                  { color: palette.text, fontFamily: arabicFontFamily },
                ]}
              >
                {detail.ayah.AyahTextQalam || detail.ayah.AyahTextPlain}
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 6 }}>
                Parah {detail.ayah.ParahNumber} · Ruku {detail.ayah.Ruku} {detail.ayah.Sajda ? "· Sajda" : ""}
              </Text>
            </GlassCard>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              <View style={styles.tabRow}>
                <GlassPill
                  palette={palette}
                  label={`Hadiths (${detail.hadiths.length})`}
                  active={section === "hadiths"}
                  color={palette.gold}
                  onPress={() => setSection("hadiths")}
                />
                <GlassPill
                  palette={palette}
                  label="23 Translations"
                  active={section === "translations"}
                  color={palette.accent}
                  onPress={() => setSection("translations")}
                />
                <GlassPill
                  palette={palette}
                  label={`11 Tafsirs`}
                  active={section === "tafsirs"}
                  color={palette.cyan}
                  onPress={() => setSection("tafsirs")}
                />
                <GlassPill
                  palette={palette}
                  label={`Words (${detail.words.length})`}
                  active={section === "words"}
                  color={palette.violet}
                  onPress={() => setSection("words")}
                />
              </View>
            </ScrollView>

            {section === "hadiths" && (
              <>
                {detail.hadiths.length === 0 ? (
                  <GlassCard palette={palette}>
                    <Text style={{ color: palette.textMuted }}>
                      Is Ayah par direct verified Hadith match nahi hai. Tafseer tab me commentary narrations check karein.
                    </Text>
                  </GlassCard>
                ) : (
                  detail.hadiths.map((h, idx) => {
                    const sanadColor =
                      h.Sanad === "صحیح"
                        ? palette.accent
                        : h.Sanad === "ضعیف"
                        ? palette.danger
                        : palette.gold;
                    const urduHadith = stripHtml(h.Urdu);
                    return (
                    <GlassCard key={`${h.book_table}-${h.hadith_number}-${idx}`} palette={palette} style={{ marginBottom: 12 }}>
                      <View style={styles.hadithHead}>
                        <GlassPill palette={palette} label={`${h.book_name} #${h.hadith_number}`} active color={palette.gold} />
                        {h.Sanad ? <GlassPill palette={palette} label={`حکم: ${h.Sanad}`} active color={sanadColor} /> : null}
                        <Text style={{ color: palette.textMuted, fontSize: 11, flex: 1 }}>
                          {h.match_source} · {h.confidence_score}%
                        </Text>
                        {urduHadith ? (
                          <TouchableOpacity
                            onPress={() =>
                              void speakUrduText(
                                `hadith:${h.book_table}:${h.hadith_number}`,
                                `${h.book_name} #${h.hadith_number}`,
                                [stripHtml(h.Chapter), urduHadith].filter(Boolean).join("۔ ")
                              )
                            }
                          >
                            <Ionicons name="volume-high-outline" size={19} color={palette.cyan} />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                      {h.Chapter ? (
                        <Text style={[styles.urduText, { color: palette.cyan, fontFamily: urduFontFamily, fontSize: 15 }]}>
                          {h.Chapter}
                        </Text>
                      ) : null}
                      {h.Arabic ? (
                        <Text style={[styles.arabicBody, { color: palette.text, fontFamily: arabicFontFamily }]}>
                          {stripHtml(h.Arabic)}
                        </Text>
                      ) : null}
                      {h.Urdu ? (
                        <Text style={[styles.urduText, { color: palette.text, fontFamily: urduFontFamily }]}>
                          {urduHadith}
                        </Text>
                      ) : null}
                      {h.English ? (
                        <Text style={{ color: palette.textMuted, fontSize: 13, marginTop: 8, lineHeight: 20 }}>
                          {h.English}
                        </Text>
                      ) : null}
                    </GlassCard>
                    );
                  })
                )}
              </>
            )}

            {section === "translations" &&
              TRANSLATIONS.map((t) => {
                const val = detail.translations[t.col];
                if (!val) return null;
                const cleanVal = stripHtml(val);
                return (
                  <GlassCard key={t.col} palette={palette} style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <Text style={{ color: palette.accent, fontWeight: "700", fontSize: 12, flex: 1 }}>
                        {t.name} ({t.urdu})
                      </Text>
                      {t.lang === "ur" ? (
                        <TouchableOpacity
                          onPress={() =>
                            void speakUrduText(
                              `trans:${surahNumber}:${ayahNumber}:${t.col}`,
                              `${t.name} (${surahNumber}:${ayahNumber})`,
                              cleanVal
                            )
                          }
                        >
                          <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        t.lang === "ur" ? [styles.urduText, { fontFamily: urduFontFamily }] : { fontSize: 14, lineHeight: 21 },
                        { color: palette.text },
                      ]}
                    >
                      {cleanVal}
                    </Text>
                  </GlassCard>
                );
              })}

            {section === "tafsirs" &&
              detail.tafsirs.map((tf) => {
                const cleanTf = stripHtml(tf.tafseer);
                return (
                <GlassCard key={tf.table} palette={palette} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ color: palette.cyan, fontWeight: "800", fontSize: 14, flex: 1 }}>
                      {tf.name} · {tf.urdu}
                    </Text>
                    {tf.lang === "ur" && cleanTf ? (
                      <TouchableOpacity
                        onPress={() =>
                          void speakUrduText(
                            `tafseer:${surahNumber}:${ayahNumber}:${tf.table}`,
                            `${tf.name} (${surahNumber}:${ayahNumber})`,
                            cleanTf
                          )
                        }
                      >
                        <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <Text style={{ color: palette.textMuted, fontSize: 12, marginBottom: 8 }}>{tf.author}</Text>
                  <Text
                    style={[
                      tf.lang === "ur" ? [styles.urduText, { fontFamily: urduFontFamily }] : { fontSize: 14, lineHeight: 22 },
                      { color: palette.text },
                    ]}
                  >
                    {cleanTf}
                  </Text>
                </GlassCard>
                );
              })}

            <FadeSlideIn triggerKey={section}>
              {section === "words" && (
                <View style={styles.wordWrap}>
                  {detail.words.map((w) => (
                    <GlassCard key={w.Word} palette={palette} style={styles.wordChip}>
                      <Text style={{ color: palette.text, fontSize: 22, textAlign: "center", fontFamily: arabicFontFamily }}>
                        {w.Arabic}
                      </Text>
                      <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: "center", marginTop: 4 }}>
                        {w.English}
                      </Text>
                    </GlassCard>
                  ))}
                </View>
              )}
            </FadeSlideIn>
          </ScrollView>
          </FadeSlideIn>
        ) : null}
        <AudioPlayerBar palette={palette} insideModal />
      </GlassBackground>
    </Modal>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 46,
    paddingBottom: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  iconBtn: {
    padding: 6,
    borderRadius: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
  },
  toast: {
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 8,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    padding: 14,
    paddingBottom: 40,
  },
  arabicAyah: {
    fontSize: 28,
    lineHeight: 48,
    textAlign: "right",
    writingDirection: "rtl",
  },
  arabicBody: {
    fontSize: 20,
    lineHeight: 36,
    textAlign: "right",
    writingDirection: "rtl",
    marginTop: 8,
  },
  urduText: {
    fontSize: 17,
    lineHeight: 32,
    textAlign: "right",
    writingDirection: "rtl",
    marginTop: 6,
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
  },
  hadithHead: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  wordWrap: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
  },
  wordChip: {
    minWidth: 96,
    maxWidth: 150,
  },
});
