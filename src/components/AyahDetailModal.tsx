import React, { useEffect, useState } from "react";
import {
  Linking,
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
  getTafseerLibDbOptional,
  isItemBookmarked,
  subscribeBookmarks,
  toggleUserBookmark,
} from "../db/database";
import {
  AyahScienceBundle,
  getScienceByAyah,
  isKnowledgeDbReady,
  ScienceBlock,
} from "../db/knowledgeDb";
import { MissingPackCard } from "./MissingPackCard";
import { useResponsive } from "../utils/responsive";
import { stripHtml } from "../utils/formatters";
import { GlassBackground, GlassCard, GlassPill } from "./Glass";
import { BookmarkPopView, FadeSlideIn } from "./AnimatedViews";
import { AudioPlayerBar } from "./AudioPlayerBar";
import { OfflineTranslateBox } from "./OfflineTranslatePanel";
import {
  AudioSpeechLang,
  getPreferredAudioLang,
  setPreferredAudioLang,
  speakOfflineAudio,
  subscribePreferredAudioLang,
} from "../services/urduSpeech";

export type AyahDetailSection = "hadiths" | "translations" | "tafsirs" | "words" | "science";

export const AyahDetailModal: React.FC<{
  visible: boolean;
  surahNumber: number;
  ayahNumber: number;
  initialSection?: AyahDetailSection;
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  onOpenSettings?: () => void;
  onClose: () => void;
}> = ({
  visible,
  surahNumber,
  ayahNumber,
  initialSection,
  palette,
  arabicFontFamily,
  urduFontFamily,
  onOpenSettings,
  onClose,
}) => {
  const resp = useResponsive();
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<AyahDeepDetail | null>(null);
  const [science, setScience] = useState<AyahScienceBundle | null>(null);
  const [tafseerReady, setTafseerReady] = useState(false);
  const [knowledgeReady, setKnowledgeReady] = useState(false);
  const [section, setSection] = useState<AyahDetailSection>(initialSection ?? "hadiths");
  const [savedMsg, setSavedMsg] = useState("");
  const [bookmarked, setBookmarked] = useState(false);
  const [translateKey, setTranslateKey] = useState<string | null>(null);
  const [audioLang, setAudioLang] = useState<AudioSpeechLang>(() => getPreferredAudioLang());

  useEffect(() => subscribePreferredAudioLang(setAudioLang), []);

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
    Promise.all([
      getAyahDeepDetail(surahNumber, ayahNumber),
      getScienceByAyah(surahNumber, ayahNumber).catch(() => null),
      getTafseerLibDbOptional().then(Boolean).catch(() => false),
      isKnowledgeDbReady().catch(() => false),
    ])
      .then(([res, sci, tfReady, knReady]) => {
        if (active) {
          setDetail(res);
          setScience(sci);
          setTafseerReady(tfReady);
          setKnowledgeReady(knReady);
          if (initialSection) {
            setSection(initialSection);
          } else {
            setSection(res && res.hadiths.length > 0 ? "hadiths" : "translations");
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, surahNumber, ayahNumber, initialSection]);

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
              {detail ? `${detail.hadiths.length} Hadiths · 25 Translations (UR/HI/EN) · 11 Tafsirs` : "Loading..."}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              const next: AudioSpeechLang = audioLang === "ur" ? "hi" : audioLang === "hi" ? "en" : "ur";
              setPreferredAudioLang(next);
            }}
            style={{
              paddingHorizontal: 7,
              paddingVertical: 4,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: palette.accent,
              backgroundColor: palette.accentSoft,
            }}
          >
            <Text style={{ color: palette.accent, fontSize: 10, fontWeight: "800" }}>
              {audioLang.toUpperCase()}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              if (!detail) return;
              const urduTxt =
                detail.translations.Maududi ??
                detail.translations.Jalandhary ??
                detail.translations.Taqi ??
                detail.translations.Junagarhi ??
                "";
              const hiTxt = detail.translations.HindiNadwi ?? detail.translations.HindiFarooq ?? "";
              const enTxt = detail.translations.SaheehInternational ?? detail.translations.Pickthall ?? "";
              void speakOfflineAudio({
                key: `ayah:${surahNumber}:${ayahNumber}`,
                title: `${detail.surah.NameEnglish} ${surahNumber}:${ayahNumber}`,
                ur: urduTxt,
                hi: hiTxt,
                en: enTxt,
              });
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
            <ScrollView contentContainerStyle={[styles.scroll, { maxWidth: resp.maxContentWidth, alignSelf: "center", width: "100%" }]}>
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
                  label="25 Translations"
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
                <GlassPill
                  palette={palette}
                  label={`Science (${(science?.articles.length ?? 0) + (science?.exegesis.length ?? 0) + (science?.ontologyTopics.length ?? 0)})`}
                  active={section === "science"}
                  color="#10B981"
                  onPress={() => setSection("science")}
                />
              </View>
            </ScrollView>

            {section === "hadiths" && (
              <>
                {detail.hadiths.length === 0 ? (
                  !tafseerReady ? (
                    <MissingPackCard
                      palette={palette}
                      message='Linked Hadith & Tafseer data requires downloading "12 Tafseers & Islamic Library (Seerah, Fiqh, Tareekh)". Please go to Home → Settings → Offline Data Packs and download it.'
                      onOpenSettings={onOpenSettings ? () => { onClose(); onOpenSettings(); } : undefined}
                    />
                  ) : (
                    <GlassCard palette={palette}>
                      <Text style={{ color: palette.textMuted }}>
                        No direct verified Hadith link mapped for this Ayah. Check the Tafseer tab for narration commentary.
                      </Text>
                    </GlassCard>
                  )
                ) : (
                  detail.hadiths.map((h, idx) => {
                    const sanadColor =
                      h.Sanad === "صحیح"
                        ? palette.accent
                        : h.Sanad === "ضعیف"
                        ? palette.danger
                        : palette.gold;
                    const urduHadith = stripHtml(h.Urdu);
                    const hKey = `h-${h.book_table}-${h.hadith_number}-${idx}`;
                    return (
                    <GlassCard key={hKey} palette={palette} style={{ marginBottom: 12 }}>
                      <View style={styles.hadithHead}>
                        <GlassPill palette={palette} label={`${h.book_name} #${h.hadith_number}`} active color={palette.gold} />
                        {h.Sanad ? <GlassPill palette={palette} label={`حکم: ${h.Sanad}`} active color={sanadColor} /> : null}
                        <Text style={{ color: palette.textMuted, fontSize: 11, flex: 1 }}>
                          {h.match_source} · {h.confidence_score}%
                        </Text>
                        <TouchableOpacity
                          onPress={() => setTranslateKey((prev) => (prev === hKey ? null : hKey))}
                        >
                          <Ionicons
                            name="language-outline"
                            size={18}
                            color={translateKey === hKey ? palette.accent : palette.gold}
                          />
                        </TouchableOpacity>
                        {urduHadith || h.English ? (
                          <TouchableOpacity
                            onPress={() =>
                              void speakOfflineAudio({
                                key: `hadith:${h.book_table}:${h.hadith_number}`,
                                title: `${h.book_name} #${h.hadith_number}`,
                                ur: [stripHtml(h.Chapter), urduHadith].filter(Boolean).join("۔ "),
                                en: stripHtml(h.English),
                              })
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
                      <OfflineTranslateBox
                        open={translateKey === hKey}
                        sourceText={stripHtml(h.Arabic || h.Urdu || h.English)}
                        sourceLang={h.Arabic ? "ar" : h.Urdu ? "ur" : "en"}
                        audioKey={`ayah-hadith-${hKey}`}
                        audioTitle={`${h.book_name} #${h.hadith_number}`}
                        palette={palette}
                        urduFontFamily={urduFontFamily}
                        onClose={() => setTranslateKey(null)}
                      />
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
                      <TouchableOpacity
                        onPress={() =>
                          void speakOfflineAudio({
                            key: `trans:${surahNumber}:${ayahNumber}:${t.col}`,
                            title: `${t.name} (${surahNumber}:${ayahNumber})`,
                            ur: t.lang === "ur" ? cleanVal : null,
                            hi: t.lang === "hi" ? cleanVal : null,
                            en: t.lang === "en" ? cleanVal : null,
                            langOverride: t.lang,
                          })
                        }
                      >
                        <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
                      </TouchableOpacity>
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
              (detail.tafsirs.length === 0 && !tafseerReady ? (
                <MissingPackCard
                  palette={palette}
                  message='Offline data pack "12 Tafseers & Islamic Library (Seerah, Fiqh, Tareekh)" is not downloaded yet. Please go to Home → Settings → Offline Data Packs and download it.'
                  onOpenSettings={onOpenSettings ? () => { onClose(); onOpenSettings(); } : undefined}
                />
              ) : (
                detail.tafsirs.map((tf) => {
                const cleanTf = stripHtml(tf.tafseer);
                const tfKey = `tf-${tf.table}`;
                return (
                <GlassCard key={tf.table} palette={palette} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <Text style={{ color: palette.cyan, fontWeight: "800", fontSize: 14, flex: 1 }}>
                      {tf.name} · {tf.urdu}
                    </Text>
                    {cleanTf ? (
                      <TouchableOpacity
                        onPress={() => setTranslateKey((prev) => (prev === tfKey ? null : tfKey))}
                      >
                        <Ionicons
                          name="language-outline"
                          size={18}
                          color={translateKey === tfKey ? palette.accent : palette.gold}
                        />
                      </TouchableOpacity>
                    ) : null}
                    {cleanTf ? (
                      <TouchableOpacity
                        onPress={() =>
                          void speakOfflineAudio({
                            key: `tafseer:${surahNumber}:${ayahNumber}:${tf.table}`,
                            title: `${tf.name} (${surahNumber}:${ayahNumber})`,
                            ur: tf.lang === "ur" ? cleanTf : null,
                            en: tf.lang === "en" ? cleanTf : null,
                            langOverride: tf.lang,
                          })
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
                  {cleanTf ? (
                    <OfflineTranslateBox
                      open={translateKey === tfKey}
                      sourceText={cleanTf}
                      sourceLang={tf.lang === "ur" ? "ur" : "en"}
                      audioKey={`ayah-tf-${tfKey}`}
                      audioTitle={tf.name}
                      palette={palette}
                      urduFontFamily={urduFontFamily}
                      onClose={() => setTranslateKey(null)}
                    />
                  ) : null}
                </GlassCard>
                );
              })
              ))}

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

              {section === "science" && (
                <View style={{ gap: 10 }}>
                  {!knowledgeReady ? (
                    <MissingPackCard
                      palette={palette}
                      message='Offline data pack "Science, Non-Muslim Q&A & Istilahat" is not downloaded yet. Please go to Home → Settings → Offline Data Packs and download it.'
                      onOpenSettings={onOpenSettings ? () => { onClose(); onOpenSettings(); } : undefined}
                    />
                  ) : !science ||
                  (science.articles.length === 0 &&
                    science.processNodes.length === 0 &&
                    science.exegesis.length === 0 &&
                    science.ontologyTopics.length === 0) ? (
                    <GlassCard palette={palette}>
                      <Text style={{ color: palette.textMuted }}>
                        No mapped scientific proof for this Ayah yet. Open Home → Explore Library → Quran &amp; Science to browse all 287 topics.
                      </Text>
                    </GlassCard>
                  ) : (
                    <>
                      {science.articles.map((art) => {
                        const sciKey = `sci-${art.slug}`;
                        const blocks: ScienceBlock[] = (() => {
                          try {
                            return JSON.parse(art.blocks_json) as ScienceBlock[];
                          } catch {
                            return [];
                          }
                        })();
                        const sciText = [
                          art.title,
                          art.claim,
                          ...blocks.filter((b) => b.kind !== "claim" && b.text).map((b) => b.text!),
                        ]
                          .filter(Boolean)
                          .join("\n");
                        return (
                          <GlassCard key={art.slug} palette={palette} style={{ borderColor: "#10B981" }}>
                            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                              <GlassPill palette={palette} label={art.category.toUpperCase()} active color="#10B981" />
                              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                                <Text style={{ color: palette.textMuted, fontSize: 11 }}>{art.level}</Text>
                                <TouchableOpacity
                                  onPress={() => setTranslateKey((prev) => (prev === sciKey ? null : sciKey))}
                                >
                                  <Ionicons
                                    name="language-outline"
                                    size={18}
                                    color={translateKey === sciKey ? palette.accent : palette.gold}
                                  />
                                </TouchableOpacity>
                                <TouchableOpacity
                                  onPress={() =>
                                    void speakOfflineAudio({
                                      key: `ayah-sci-${art.slug}`,
                                      title: art.title,
                                      en: [art.title, art.claim, art.lead || art.summary].filter(Boolean).join(". "),
                                    })
                                  }
                                >
                                  <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
                                </TouchableOpacity>
                              </View>
                            </View>
                            <Text style={{ color: palette.text, fontSize: 17, fontWeight: "800", marginTop: 4 }}>
                              {art.title}
                            </Text>
                            {art.claim ? (
                              <Text style={{ color: palette.accent, fontSize: 13, fontWeight: "700", marginTop: 4 }}>
                                {art.claim}
                              </Text>
                            ) : null}
                            <OfflineTranslateBox
                              open={translateKey === sciKey}
                              sourceText={sciText}
                              sourceLang="en"
                              audioKey={`ayah-sci-tr-${art.slug}`}
                              audioTitle={art.title}
                              palette={palette}
                              urduFontFamily={urduFontFamily}
                              onClose={() => setTranslateKey(null)}
                            />
                            {blocks.map((b, bi) => {
                              if (!b.text || b.kind === "claim") return null;
                              if (b.kind === "quote") {
                                return (
                                  <View
                                    key={bi}
                                    style={{
                                      marginTop: 8,
                                      paddingLeft: 10,
                                      borderLeftWidth: 3,
                                      borderLeftColor: palette.cyan,
                                    }}
                                  >
                                    <Text style={{ color: palette.text, fontSize: 13, lineHeight: 20 }}>{b.text}</Text>
                                    {b.sourceLabel ? (
                                      <TouchableOpacity
                                        disabled={!b.sourceUrl}
                                        onPress={() => {
                                          if (b.sourceUrl) void Linking.openURL(b.sourceUrl);
                                        }}
                                      >
                                        <Text style={{ color: palette.gold, fontSize: 11, fontWeight: "700", marginTop: 3 }}>
                                          Source: {b.sourceLabel} {b.sourceUrl ? "↗" : ""}
                                        </Text>
                                      </TouchableOpacity>
                                    ) : null}
                                  </View>
                                );
                              }
                              return (
                                <Text key={bi} style={{ color: palette.textMuted, fontSize: 13.5, lineHeight: 21, marginTop: 7 }}>
                                  {b.text}
                                </Text>
                              );
                            })}
                          </GlassCard>
                        );
                      })}

                      {science.processNodes.length > 0 ? (
                        <GlassCard palette={palette}>
                          <Text style={{ color: palette.cyan, fontSize: 12, fontWeight: "800", marginBottom: 6 }}>
                            SCIENTIFIC PROCESS CHAIN ({science.processNodes[0].topic_id.replace(/_/g, " ")})
                          </Text>
                          {science.processNodes.map((pn) => (
                            <View
                              key={pn.id}
                              style={{
                                paddingVertical: 7,
                                borderTopWidth: 1,
                                borderTopColor: palette.glassBorder,
                              }}
                            >
                              <Text style={{ color: palette.gold, fontSize: 12, fontWeight: "800" }}>
                                Step {pn.logical_order} · {pn.keywords_en} ({pn.quranic_term_ar}) [{pn.surah_number}:{pn.ayah_number}]
                              </Text>
                              <Text style={{ color: palette.text, fontSize: 13, lineHeight: 20, marginTop: 2 }}>
                                {pn.tafsir_summary}
                              </Text>
                            </View>
                          ))}
                        </GlassCard>
                      ) : null}

                      {science.exegesis.map((ex) => {
                        const exKey = `ex-${ex.id}`;
                        return (
                        <GlassCard key={ex.id} palette={palette}>
                          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                            <Text style={{ color: palette.violet, fontSize: 11.5, fontWeight: "800" }}>
                              {ex.source_book}
                            </Text>
                            <TouchableOpacity
                              onPress={() => setTranslateKey((prev) => (prev === exKey ? null : exKey))}
                            >
                              <Ionicons
                                name="language-outline"
                                size={18}
                                color={translateKey === exKey ? palette.accent : palette.gold}
                              />
                            </TouchableOpacity>
                          </View>
                          <Text style={{ color: palette.text, fontSize: 13.5, lineHeight: 21 }}>{ex.text_en}</Text>
                          {ex.text_ar ? (
                            <Text style={[styles.arabicBody, { color: palette.textMuted, fontFamily: arabicFontFamily, fontSize: 17 }]}>
                              {ex.text_ar}
                            </Text>
                          ) : null}
                          <OfflineTranslateBox
                            open={translateKey === exKey}
                            sourceText={ex.text_ar || ex.text_en}
                            sourceLang={ex.text_ar ? "ar" : "en"}
                            audioKey={`ayah-ex-${ex.id}`}
                            audioTitle={ex.source_book}
                            palette={palette}
                            urduFontFamily={urduFontFamily}
                            onClose={() => setTranslateKey(null)}
                          />
                        </GlassCard>
                        );
                      })}
                    </>
                  )}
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
