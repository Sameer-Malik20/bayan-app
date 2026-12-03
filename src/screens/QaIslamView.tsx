import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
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
  getQaCategories,
  QaAudience,
  QaEntryRow,
  ScienceArticleRow,
  searchQaAndKnowledge,
} from "../db/knowledgeDb";
import { LibraryKind } from "./SeerahLibraryScreen";
import {
  AudioSpeechLang,
  getPreferredAudioLang,
  setPreferredAudioLang,
  speakOfflineAudio,
  subscribePreferredAudioLang,
} from "../services/urduSpeech";
import {
  isVoiceRecognitionAvailable,
  startVoiceQuestionCapture,
  VoiceLangCode,
} from "../services/voiceInput";
import { GlassBackground, GlassCard, GlassPill } from "../components/Glass";
import { AudioPlayerBar } from "../components/AudioPlayerBar";
import { OfflineTranslateBox } from "../components/OfflineTranslatePanel";
import { MissingPackCard } from "../components/MissingPackCard";
import { getPackMissingMessage } from "../db/packErrors";
import { useResponsive } from "../utils/responsive";

const QUICK_PROMPTS = [
  "Water cycle rain",
  "Islam peace 9:5",
  "Muddy spring 18:86",
  "Hinduism & Tawhid",
  "Women & Hijab",
  "Jesus in Islam",
  "Fly wing hadith",
  "Why no idols?",
  "5 Pillars",
  "بارش اور آبی چکر",
];

interface QaCardItemProps {
  item: QaEntryRow;
  isOpen: boolean;
  translateOpen: boolean;
  langMode: "both" | "en" | "ur";
  audioLang: AudioSpeechLang;
  palette: ThemePalette;
  urduFontFamily?: string;
  onToggleExpand: (id: number) => void;
  onToggleTranslate: (id: number) => void;
  onCloseTranslate: () => void;
  onOpenAyah: (surah: number, ayah: number) => void;
}

const QaCardItem: React.FC<QaCardItemProps> = React.memo(function QaCardItem({
    item,
    isOpen,
    translateOpen,
    langMode,
    audioLang,
    palette,
    urduFontFamily,
    onToggleExpand,
    onToggleTranslate,
    onCloseTranslate,
    onOpenAyah,
  }) {
    const ayahRefs = (() => {
      try {
        return JSON.parse(item.ayah_refs_json) as string[];
      } catch {
        return [];
      }
    })();
    const hadithRefs = (() => {
      try {
        return JSON.parse(item.hadith_refs_json) as { book: string; number: number }[];
      } catch {
        return [];
      }
    })();

    return (
      <TouchableOpacity activeOpacity={0.88} onPress={() => onToggleExpand(item.id)}>
        <GlassCard palette={palette} style={{ marginBottom: 10 }}>
          <View style={styles.cardTop}>
            <GlassPill
              palette={palette}
              label={
                item.audience === "non_muslim"
                  ? `Q&A · ${item.category}`
                  : item.audience === "islamic_qa"
                    ? `Faith Bank · ${item.category}`
                    : item.category
              }
              active
              color={
                item.audience === "non_muslim"
                  ? palette.cyan
                  : item.audience === "islamic_qa"
                    ? palette.violet
                    : palette.gold
              }
            />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <TouchableOpacity
                onPress={() => onToggleTranslate(item.id)}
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
                    key: `qa-${item.id}`,
                    title: audioLang === "en" || !item.question_ur ? item.question_en : item.question_ur,
                    ur: item.answer_ur ? `${item.question_ur}۔ ${item.answer_ur}` : `${item.question_en}. ${item.answer_en}`,
                    en: `${item.question_en}. ${item.answer_en}`,
                  })
                }
              >
                <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
              </TouchableOpacity>
              <Ionicons name={isOpen ? "chevron-up" : "chevron-down"} size={18} color={palette.textMuted} />
            </View>
          </View>

          {langMode !== "ur" || !item.question_ur ? (
            <Text style={[styles.qEn, { color: palette.text }]}>{item.question_en}</Text>
          ) : null}
          {langMode !== "en" && item.question_ur ? (
            <Text style={[styles.qUr, { color: palette.gold, fontFamily: urduFontFamily }]}>
              {item.question_ur}
            </Text>
          ) : null}

          <Text style={{ color: palette.accent, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>
            {item.short_summary}
          </Text>

          {isOpen ? (
            <View style={[styles.answerWrap, { borderTopColor: palette.glassBorder }]}>
              {langMode !== "ur" || !item.answer_ur ? (
                <Text style={[styles.ansEn, { color: palette.text }]}>{item.answer_en}</Text>
              ) : null}
              {langMode === "ur" && !item.answer_ur ? (
                <Text style={{ color: palette.gold, fontSize: 11.5, marginBottom: 6 }}>
                  Tip: Tap the 🌐 icon above for Offline Urdu / Hindi translation.
                </Text>
              ) : null}
              {langMode !== "en" && item.answer_ur ? (
                <Text style={[styles.ansUr, { color: palette.text, fontFamily: urduFontFamily }]}>
                  {item.answer_ur}
                </Text>
              ) : null}

              <OfflineTranslateBox
                open={translateOpen}
                sourceText={`${item.question_en}\n\n${item.answer_en}`}
                sourceLang="en"
                audioKey={`qa-tr-${item.id}`}
                audioTitle={item.question_en}
                palette={palette}
                urduFontFamily={urduFontFamily}
                onClose={onCloseTranslate}
              />

              {(ayahRefs.length > 0 || hadithRefs.length > 0) ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 10 }}>
                  {ayahRefs.map((ref) => {
                    const [s, a] = ref.split(":");
                    return (
                      <TouchableOpacity
                        key={ref}
                        onPress={() => onOpenAyah(Number(s), Number(a))}
                        style={[styles.refChip, { borderColor: palette.accent, backgroundColor: palette.accentSoft }]}
                      >
                        <Ionicons name="book-outline" size={12} color={palette.accent} />
                        <Text style={{ color: palette.accent, fontSize: 11.5, fontWeight: "800" }}>
                          Quran {ref} ↗
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  {hadithRefs.map((hr, i) => (
                    <View
                      key={`${hr.book}-${hr.number}-${i}`}
                      style={[styles.refChip, { borderColor: palette.gold, backgroundColor: palette.goldSoft }]}
                    >
                      <Ionicons name="library-outline" size={12} color={palette.gold} />
                      <Text style={{ color: palette.gold, fontSize: 11.5, fontWeight: "800" }}>
                        {hr.book} #{hr.number}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </GlassCard>
      </TouchableOpacity>
    );
});

interface QaIslamViewProps {
  palette: ThemePalette;
  urduFontFamily?: string;
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenLibraryKind?: (kind: LibraryKind) => void;
  onOpenScience?: () => void;
  onOpenSettings?: () => void;
  onClose?: () => void;
  embedded?: boolean;
}

export const QaIslamView: React.FC<QaIslamViewProps> = ({
  palette,
  urduFontFamily,
  onOpenAyah,
  onOpenLibraryKind,
  onOpenScience,
  onOpenSettings,
  onClose,
  embedded = false,
}) => {
  const insets = useSafeAreaInsets();
  const resp = useResponsive();
  const inputRef = useRef<TextInput | null>(null);
  const stopVoiceRef = useRef<(() => void) | null>(null);

  const [audience, setAudience] = useState<QaAudience>("all");
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [langMode, setLangMode] = useState<"both" | "en" | "ur">("both");
  const [audioLang, setAudioLang] = useState<AudioSpeechLang>(() => getPreferredAudioLang());
  const [voiceLang, setVoiceLang] = useState<VoiceLangCode>("en-IN");

  useEffect(() => subscribePreferredAudioLang(setAudioLang), []);
  const [listening, setListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState("");
  const [loading, setLoading] = useState(true);
  const [qaResults, setQaResults] = useState<QaEntryRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pageLimit, setPageLimit] = useState(60);
  const [relatedSci, setRelatedSci] = useState<ScienceArticleRow[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [translateQaId, setTranslateQaId] = useState<number | null>(null);
  const [missingPackMsg, setMissingPackMsg] = useState<string | null>(null);

  useEffect(() => {
    setPageLimit(60);
    getQaCategories(audience)
      .then((cats) => {
        setMissingPackMsg(null);
        setCategories(cats);
        setSelectedCategory("all");
      })
      .catch((err) => {
        setCategories([]);
        const pm = getPackMissingMessage(err);
        if (pm) setMissingPackMsg(pm);
      });
  }, [audience]);

  useEffect(() => {
    setPageLimit(60);
  }, [selectedCategory, query]);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await searchQaAndKnowledge(query, audience, selectedCategory, pageLimit);
      setMissingPackMsg(null);
      setQaResults(res.qaResults);
      setTotalCount(res.totalCount);
      setRelatedSci(res.relatedScience);
      if (res.qaResults.length > 0 && query.trim().length > 0) {
        setExpandedId(res.qaResults[0].id);
      }
    } catch (err) {
      setQaResults([]);
      setTotalCount(0);
      setRelatedSci([]);
      const pm = getPackMissingMessage(err);
      if (pm) setMissingPackMsg(pm);
    } finally {
      setLoading(false);
    }
  }, [query, audience, selectedCategory, pageLimit]);

  useEffect(() => {
    const t = setTimeout(() => {
      void runSearch();
    }, 150);
    return () => clearTimeout(t);
  }, [runSearch]);

  useEffect(() => {
    return () => {
      stopVoiceRef.current?.();
    };
  }, []);

  const handleToggleVoice = async () => {
    if (listening) {
      stopVoiceRef.current?.();
      stopVoiceRef.current = null;
      setListening(false);
      return;
    }

    if (!isVoiceRecognitionAvailable()) {
      setVoiceHint(
        "Direct mic needs a native APK/AAB build — tap the Mic icon on your phone keyboard below to speak in Urdu, Hindi, or English!"
      );
      inputRef.current?.focus();
      return;
    }

    setVoiceHint(`Listening (${voiceLang === "ur-PK" ? "Urdu" : voiceLang === "hi-IN" ? "Hindi" : "English"})... Speak your question`);
    setListening(true);
    const stopFn = await startVoiceQuestionCapture({
      lang: voiceLang,
      onStart: () => setListening(true),
      onResult: (transcript, isFinal) => {
        setQuery(transcript);
        if (isFinal) {
          setListening(false);
          setVoiceHint("");
        }
      },
      onError: (msg) => {
        setListening(false);
        setVoiceHint(msg);
        inputRef.current?.focus();
      },
      onEnd: () => {
        setListening(false);
        setVoiceHint("");
      },
    });
    stopVoiceRef.current = stopFn;
    if (!stopFn) {
      setListening(false);
    }
  };

  const handleToggleExpand = useCallback((id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const handleToggleTranslate = useCallback((id: number) => {
    setExpandedId(id);
    setTranslateQaId((prev) => (prev === id ? null : id));
  }, []);

  const handleCloseTranslate = useCallback(() => setTranslateQaId(null), []);

  const keyExtractor = useCallback((item: QaEntryRow) => String(item.id), []);

  const renderQaItem = useCallback(
    ({ item }: { item: QaEntryRow }) => (
      <QaCardItem
        item={item}
        isOpen={expandedId === item.id}
        translateOpen={translateQaId === item.id}
        langMode={langMode}
        audioLang={audioLang}
        palette={palette}
        urduFontFamily={urduFontFamily}
        onToggleExpand={handleToggleExpand}
        onToggleTranslate={handleToggleTranslate}
        onCloseTranslate={handleCloseTranslate}
        onOpenAyah={onOpenAyah}
      />
    ),
    [expandedId, translateQaId, langMode, audioLang, palette, urduFontFamily, handleToggleExpand, handleToggleTranslate, handleCloseTranslate, onOpenAyah]
  );

  return (
    <View style={[styles.root, { paddingTop: embedded ? 6 : Math.max(insets.top, 14) }]}>
      <View style={[styles.containerWrap, { maxWidth: resp.maxContentWidth, paddingHorizontal: resp.horizontalPad }]}>
        {!embedded ? (
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={22} color={palette.text} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={[styles.heading, { color: palette.text, fontSize: resp.isCompact ? 17 : 20 }]}>
                Ask Islam & Non-Muslim Q&A
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 12 }} numberOfLines={1}>
                Speak or Type · Bilingual (EN + Urdu) · Quran & Hadith Proofs
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setLangMode((m) => (m === "both" ? "ur" : m === "ur" ? "en" : "both"))}
              style={[styles.langBtn, { borderColor: palette.glassBorder, backgroundColor: palette.glassFill }]}
            >
              <Text style={{ color: palette.gold, fontSize: 11, fontWeight: "800" }}>
                {langMode === "both" ? "EN+UR" : langMode === "ur" ? "URDU" : "ENG"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Voice + Text Smart Question Input */}
        <GlassCard palette={palette} style={{ marginBottom: 10 }}>
          <View style={styles.searchRow}>
            <Ionicons name="help-circle-outline" size={19} color={palette.accent} />
            <TextInput
              ref={inputRef}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => void runSearch()}
              placeholder="Ask any question (English / اردو)..."
              placeholderTextColor={palette.textMuted}
              style={{ flex: 1, color: palette.text, fontSize: 13.5, paddingVertical: 4 }}
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={18} color={palette.textMuted} />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              onPress={() => void handleToggleVoice()}
              style={[
                styles.micBtn,
                {
                  backgroundColor: listening ? palette.danger : palette.accent,
                },
              ]}
            >
              <Ionicons name={listening ? "stop" : "mic"} size={17} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.voiceMetaRow}>
            <Text style={{ color: palette.textMuted, fontSize: 11 }}>Voice:</Text>
            {(["en-IN", "ur-PK", "hi-IN"] as VoiceLangCode[]).map((vc) => (
              <TouchableOpacity
                key={vc}
                onPress={() => setVoiceLang(vc)}
                style={[
                  styles.smallLangPill,
                  {
                    backgroundColor: voiceLang === vc ? palette.accentSoft : "transparent",
                    borderColor: voiceLang === vc ? palette.accent : palette.glassBorder,
                  },
                ]}
              >
                <Text style={{ color: voiceLang === vc ? palette.accent : palette.textMuted, fontSize: 10.5, fontWeight: "700" }}>
                  {vc === "en-IN" ? "EN" : vc === "ur-PK" ? "UR" : "HI"}
                </Text>
              </TouchableOpacity>
            ))}
            <Text style={{ color: palette.textMuted, fontSize: 11, marginLeft: 4 }}>Audio:</Text>
            {(["ur", "hi", "en"] as AudioSpeechLang[]).map((al) => (
              <TouchableOpacity
                key={al}
                onPress={() => setPreferredAudioLang(al)}
                style={[
                  styles.smallLangPill,
                  {
                    backgroundColor: audioLang === al ? palette.goldSoft : "transparent",
                    borderColor: audioLang === al ? palette.gold : palette.glassBorder,
                  },
                ]}
              >
                <Text style={{ color: audioLang === al ? palette.gold : palette.textMuted, fontSize: 10.5, fontWeight: "700" }}>
                  {al === "ur" ? "اردو" : al === "hi" ? "हिंदी" : "ENG"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {voiceHint ? (
            <Text style={{ color: listening ? palette.danger : palette.cyan, fontSize: 11.5, marginTop: 6 }}>
              {voiceHint}
            </Text>
          ) : null}
        </GlassCard>

        {/* Audience & Category Filter Bar (flexShrink: 0 + minHeight: 46 prevents clipping) */}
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
            label="All Topics"
            active={audience === "all"}
            color={palette.accent}
            onPress={() => setAudience("all")}
          />
          <GlassPill
            palette={palette}
            label="Non-Muslims Q&A"
            active={audience === "non_muslim"}
            color={palette.cyan}
            onPress={() => setAudience("non_muslim")}
          />
          <GlassPill
            palette={palette}
            label="Understand Islam"
            active={audience === "understand_islam"}
            color={palette.gold}
            onPress={() => setAudience("understand_islam")}
          />
          <GlassPill
            palette={palette}
            label="Knowledge Bank"
            active={audience === "islamic_qa"}
            color={palette.violet}
            onPress={() => setAudience("islamic_qa")}
          />
          {categories.map((cat) => (
            <GlassPill
              key={cat}
              palette={palette}
              label={cat}
              active={selectedCategory === cat}
              color={palette.violet}
              onPress={() => setSelectedCategory((prev) => (prev === cat ? "all" : cat))}
            />
          ))}
        </ScrollView>

        {/* Quick Tap Suggestion Chips */}
        {!query.trim() ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0, minHeight: 40, marginBottom: 8 }}
            contentContainerStyle={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingVertical: 4,
              paddingRight: 14,
            }}
          >
            {QUICK_PROMPTS.map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setQuery(p)}
                style={[styles.suggestChip, { borderColor: palette.glassBorder, backgroundColor: palette.glassFill }]}
              >
                <Ionicons name="sparkles-outline" size={12} color={palette.gold} />
                <Text style={{ color: palette.text, fontSize: 11.5 }}>{p}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        <FlatList
          data={qaResults}
          keyExtractor={keyExtractor}
          extraData={`${expandedId ?? ""}-${translateQaId ?? ""}-${langMode}-${audioLang}`}
          initialNumToRender={7}
          maxToRenderPerBatch={5}
          updateCellsBatchingPeriod={50}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          contentContainerStyle={{ paddingBottom: embedded ? 120 : Math.max(insets.bottom, 24) + 24 }}
          ListHeaderComponent={
            audience === "understand_islam" && onOpenLibraryKind && !query.trim() ? (
              <TouchableOpacity activeOpacity={0.85} onPress={() => onOpenLibraryKind("deeniyat")}>
                <GlassCard palette={palette} style={{ marginBottom: 10, borderColor: palette.gold }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <Ionicons name="book" size={22} color={palette.gold} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: palette.gold, fontSize: 13, fontWeight: "800" }}>
                        Complete Urdu Book: Deeniyat (دینیات — 46 Chapters)
                      </Text>
                      <Text style={{ color: palette.textMuted, fontSize: 11.5 }}>
                        Tap to read Maulana Maududi&apos;s complete Urdu introduction to Islam offline ↗
                      </Text>
                    </View>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            ) : null
          }
          ListEmptyComponent={
            missingPackMsg ? (
              <MissingPackCard
                palette={palette}
                message={missingPackMsg}
                onOpenSettings={onOpenSettings}
              />
            ) : !loading ? (
              <GlassCard palette={palette} style={{ marginBottom: 10 }}>
                <Text style={{ color: palette.text, fontWeight: "700" }}>
                  No direct Q&A matched &quot;{query}&quot;.
                </Text>
                <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 4 }}>
                  Try simpler keywords like &quot;god&quot;, &quot;women&quot;, &quot;peace&quot;, &quot;water&quot;, or check Related Science Proofs below.
                </Text>
              </GlassCard>
            ) : null
          }
          ListFooterComponent={
            <View style={{ marginTop: 8, gap: 10 }}>
              {!query.trim() && qaResults.length < totalCount ? (
                <TouchableOpacity
                  onPress={() => setPageLimit((p) => p + 60)}
                  style={{
                    borderWidth: 1,
                    borderColor: palette.accent,
                    backgroundColor: palette.accentSoft,
                    borderRadius: 12,
                    paddingVertical: 11,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: palette.accent, fontSize: 13, fontWeight: "800" }}>
                    Load More Q&As ({qaResults.length} / {totalCount}) ↓
                  </Text>
                </TouchableOpacity>
              ) : null}
              {relatedSci.length > 0 ? (
                <View>
                  <View style={styles.footerHead}>
                    <Text style={{ color: palette.cyan, fontSize: 13, fontWeight: "800" }}>
                      Related Quran & Science Research ({relatedSci.length})
                    </Text>
                    {onOpenScience ? (
                      <TouchableOpacity onPress={onOpenScience}>
                        <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700" }}>Open All ↗</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  {relatedSci.map((s) => (
                    <GlassCard key={s.slug} palette={palette} style={{ marginBottom: 8 }}>
                      <Text style={{ color: palette.text, fontWeight: "800", fontSize: 14 }}>{s.title}</Text>
                      <Text style={{ color: palette.textMuted, fontSize: 12.5, marginTop: 3 }} numberOfLines={3}>
                        {s.claim || s.lead || s.summary}
                      </Text>
                    </GlassCard>
                  ))}
                </View>
              ) : null}
            </View>
          }
          renderItem={renderQaItem}
        />
      </View>
    </View>
  );
};

export const QaIslamModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  urduFontFamily?: string;
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenLibraryKind?: (kind: LibraryKind) => void;
  onOpenScience?: () => void;
  onOpenSettings?: () => void;
  onClose: () => void;
}> = ({ visible, palette, urduFontFamily, onOpenAyah, onOpenLibraryKind, onOpenScience, onOpenSettings, onClose }) => (
  <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <GlassBackground palette={palette}>
      <QaIslamView
        palette={palette}
        urduFontFamily={urduFontFamily}
        onOpenAyah={onOpenAyah}
        onOpenLibraryKind={onOpenLibraryKind}
        onOpenScience={onOpenScience}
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
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  iconBtn: { padding: 6 },
  heading: { fontWeight: "900" },
  langBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  micBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  voiceMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, flexWrap: "wrap" },
  smallLangPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  suggestChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  qEn: { fontSize: 15, fontWeight: "800", lineHeight: 21 },
  qUr: { fontSize: 16, fontWeight: "700", textAlign: "right", writingDirection: "rtl", marginTop: 4, lineHeight: 27 },
  answerWrap: { marginTop: 10, paddingTop: 10, borderTopWidth: 1 },
  ansEn: { fontSize: 13.5, lineHeight: 21 },
  ansUr: { fontSize: 15, lineHeight: 27, textAlign: "right", writingDirection: "rtl", marginTop: 10 },
  refChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  footerHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
});
