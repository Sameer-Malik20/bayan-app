import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { ThemePalette } from "../theme/tokens";
import {
  detectTextLang,
  OfflineTranslateLang,
  translateOfflineText,
} from "../services/offlineTranslator";
import { speakOfflineAudio } from "../services/urduSpeech";

const TARGET_LANGS: { code: OfflineTranslateLang; label: string }[] = [
  { code: "ur", label: "اردو" },
  { code: "hi", label: "हिंदी" },
  { code: "en", label: "English" },
];

export const OfflineTranslateBox: React.FC<{
  open: boolean;
  sourceText: string;
  sourceLang?: OfflineTranslateLang;
  audioKey?: string;
  audioTitle?: string;
  palette: ThemePalette;
  urduFontFamily?: string;
  onClose: () => void;
}> = ({
  open,
  sourceText,
  sourceLang,
  audioKey,
  audioTitle,
  palette,
  urduFontFamily,
  onClose,
}) => {
  const [targetLang, setTargetLang] = useState<OfflineTranslateLang | null>(null);
  const [loading, setLoading] = useState(false);
  const [translated, setTranslated] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const detected = sourceLang ?? detectTextLang(sourceText);

  const runTranslate = async (lang: OfflineTranslateLang) => {
    setTargetLang(lang);
    setLoading(true);
    setError("");
    setCopied(false);
    try {
      const res = await translateOfflineText({
        text: sourceText,
        sourceLang: detected,
        targetLang: lang,
      });
      setTranslated(res.translated);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Translation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.box,
        {
          borderColor: palette.cyan,
          backgroundColor: palette.glassFillStrong,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Ionicons name="language-outline" size={15} color={palette.cyan} />
          <Text style={{ color: palette.cyan, fontSize: 11.5, fontWeight: "800" }}>
            Offline Translate:
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap", flex: 1 }}>
          {TARGET_LANGS.filter((l) => l.code !== detected).map((l) => {
            const active = targetLang === l.code;
            return (
              <TouchableOpacity
                key={l.code}
                onPress={() => void runTranslate(l.code)}
                style={[
                  styles.langBtn,
                  {
                    borderColor: active ? palette.accent : palette.glassBorder,
                    backgroundColor: active ? palette.accentSoft : palette.glassFill,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? palette.accent : palette.text,
                    fontSize: 11,
                    fontWeight: "800",
                  }}
                >
                  {l.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity onPress={onClose} style={{ padding: 2 }}>
          <Ionicons name="close" size={16} color={palette.textMuted} />
        </TouchableOpacity>
      </View>

      {!targetLang && !loading && !error ? (
        <Text style={{ color: palette.textMuted, fontSize: 11.5, marginTop: 6 }}>
          Tap Urdu, Hindi, or English above to translate offline (download required ~30 MB models once in Home → Settings).
        </Text>
      ) : null}

      {loading ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
          <ActivityIndicator size="small" color={palette.accent} />
          <Text style={{ color: palette.textMuted, fontSize: 12 }}>
            Translating offline...
          </Text>
        </View>
      ) : null}

      {error ? (
        <Text style={{ color: palette.danger, fontSize: 12, marginTop: 6, lineHeight: 17 }}>
          {error}
        </Text>
      ) : null}

      {!loading && translated ? (
        <View style={{ marginTop: 8 }}>
          <Text
            selectable
            style={[
              targetLang === "ur"
                ? {
                    fontSize: 16,
                    lineHeight: 28,
                    textAlign: "right",
                    writingDirection: "rtl",
                    fontFamily: urduFontFamily,
                  }
                : { fontSize: 13.5, lineHeight: 21 },
              { color: palette.text },
            ]}
          >
            {translated}
          </Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              onPress={() => {
                if (!targetLang) return;
                void speakOfflineAudio({
                  key: `${audioKey ?? "tr"}-${targetLang}`,
                  title: audioTitle ?? "Translated Text",
                  ur: targetLang === "ur" ? translated : null,
                  hi: targetLang === "hi" ? translated : null,
                  en: targetLang === "en" ? translated : null,
                  langOverride: targetLang === "ar" ? "ur" : targetLang,
                });
              }}
              style={styles.miniAction}
            >
              <Ionicons name="volume-high-outline" size={15} color={palette.cyan} />
              <Text style={{ color: palette.cyan, fontSize: 11, fontWeight: "700" }}>Listen</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                await Clipboard.setStringAsync(translated);
                setCopied(true);
              }}
              style={styles.miniAction}
            >
              <Ionicons name="copy-outline" size={14} color={palette.gold} />
              <Text style={{ color: palette.gold, fontSize: 11, fontWeight: "700" }}>
                {copied ? "Copied ✓" : "Copy"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    marginTop: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  langBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 14,
    marginTop: 8,
  },
  miniAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
