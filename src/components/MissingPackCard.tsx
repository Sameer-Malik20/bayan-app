import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemePalette } from "../theme/tokens";
import { GlassButton, GlassCard } from "./Glass";

export const MissingPackCard: React.FC<{
  palette: ThemePalette;
  title?: string;
  message: string;
  onOpenSettings?: () => void;
}> = ({ palette, title = "Offline Data Pack Required", message, onOpenSettings }) => (
  <GlassCard palette={palette} style={{ marginBottom: 12, borderColor: palette.gold }}>
    <View style={styles.row}>
      <View style={[styles.iconWrap, { backgroundColor: palette.goldSoft, borderColor: palette.gold }]}>
        <Ionicons name="cloud-download-outline" size={20} color={palette.gold} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.gold, fontSize: 13.5, fontWeight: "800" }}>{title}</Text>
        <Text style={{ color: palette.text, fontSize: 12.5, lineHeight: 19, marginTop: 4 }}>
          {message}
        </Text>
      </View>
    </View>
    {onOpenSettings ? (
      <GlassButton
        palette={palette}
        label="Open Settings → Offline Data Packs ↗"
        primary
        onPress={onOpenSettings}
        style={{ marginTop: 10, alignSelf: "flex-start" }}
      />
    ) : null}
  </GlassCard>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
});
