import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemePalette } from "../theme/tokens";
import {
  getUrduAudioState,
  stopUrduSpeech,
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
  const insets = useSafeAreaInsets();

  useEffect(() => subscribeUrduAudio(setAudio), []);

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
                  ? "Urdu TTS voice not found on phone (requested ur-PK)"
                  : audio.status === "paused"
                  ? `Paused · ${audio.chunkIndex + 1}/${audio.totalChunks}`
                  : `Urdu Audio · ${audio.chunkIndex + 1}/${audio.totalChunks}`}
              </Text>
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
