import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemePalette } from "../theme/tokens";
import {
  AudioSpeechLang,
  getPreferredAudioLang,
  getUrduAudioState,
  setPreferredAudioLang,
  stopUrduSpeech,
  subscribePreferredAudioLang,
  subscribeUrduAudio,
  toggleUrduPauseResume,
  UrduAudioState,
} from "../services/urduSpeech";
import { FadeSlideIn } from "./AnimatedViews";

export const AudioPlayerBar: React.FC<{
  palette: ThemePalette;
  insideModal?: boolean;
}> = ({ palette, insideModal = false }) => {
  const [audio, setAudio] = useState<UrduAudioState>(() => getUrduAudioState());
  const [prefLang, setPrefLang] = useState<AudioSpeechLang>(() => getPreferredAudioLang());
  const insets = useSafeAreaInsets();

  useEffect(() => subscribeUrduAudio(setAudio), []);
  useEffect(() => subscribePreferredAudioLang(setPrefLang), []);

  if (audio.status === "idle") return null;

  const pct = Math.max(4, Math.min(100, Math.round(audio.progress * 100)));
  const bottomOffset = insideModal
    ? Math.max(insets.bottom, 12) + 6
    : Math.max(insets.bottom, 10) + 74;

  return (
    <View style={[styles.wrap, { bottom: bottomOffset }]} pointerEvents="box-none">
      <FadeSlideIn triggerKey={audio.activeKey ?? "audio"} offsetY={12}>
        <View
          style={[
            styles.bar,
            {
              backgroundColor: palette.glassFillStrong,
              borderColor: palette.glassBorder,
            },
          ]}
        >
          {/* Progress Line */}
          <View style={[styles.lineTrack, { backgroundColor: palette.glassFill }]}>
            <View
              style={[
                styles.lineFill,
                {
                  width: `${pct}%`,
                  backgroundColor: palette.accent,
                },
              ]}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: palette.accentSoft }]}>
              <Ionicons name="volume-high" size={16} color={palette.accent} />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.text, fontSize: 12, fontWeight: "700" }} numberOfLines={1}>
                {audio.title}
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 10 }} numberOfLines={1}>
                {audio.voiceMissingWarning
                  ? `${audio.langLabel} TTS voice not installed on phone`
                  : audio.status === "paused"
                  ? `Paused · ${audio.chunkIndex + 1}/${audio.totalChunks}`
                  : `${audio.langLabel} · ${audio.chunkIndex + 1}/${audio.totalChunks}`}
              </Text>
            </View>

            <View style={{ flexDirection: "row", gap: 4 }}>
              {(["ur", "hi", "en"] as AudioSpeechLang[]).map((l) => (
                <TouchableOpacity
                  key={l}
                  onPress={() => setPreferredAudioLang(l)}
                  style={{
                    paddingHorizontal: 6,
                    paddingVertical: 3,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: prefLang === l ? palette.accent : palette.glassBorder,
                    backgroundColor: prefLang === l ? palette.accentSoft : "transparent",
                  }}
                >
                  <Text
                    style={{
                      color: prefLang === l ? palette.accent : palette.textMuted,
                      fontSize: 9.5,
                      fontWeight: "800",
                    }}
                  >
                    {l.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => void toggleUrduPauseResume()}
              style={[styles.ctrlBtn, { backgroundColor: palette.accent }]}
            >
              <Ionicons
                name={audio.status === "playing" ? "pause" : "play"}
                size={15}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => void stopUrduSpeech()}
              style={[styles.closeBtn, { backgroundColor: palette.glassFill }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={15} color={palette.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </FadeSlideIn>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 60,
  },
  bar: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  lineTrack: {
    width: "100%",
    height: 3,
  },
  lineFill: {
    height: "100%",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  ctrlBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
});
