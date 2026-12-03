import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { ThemePalette } from "../theme/tokens";

export const GlassBackground: React.FC<{
  palette: ThemePalette;
  children: React.ReactNode;
}> = ({ palette, children }) => {
  return (
    <LinearGradient colors={palette.bgGradient} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={styles.root}>
      {/* Subtle architectural tone wash */}
      <View
        pointerEvents="none"
        style={[styles.orb, { top: -90, right: -60, width: 260, height: 260, backgroundColor: palette.orbPrimary }]}
      />
      <View
        pointerEvents="none"
        style={[styles.orb, { bottom: 60, left: -80, width: 240, height: 240, backgroundColor: palette.orbSecondary }]}
      />
      {children}
    </LinearGradient>
  );
};

export const GlassCard: React.FC<{
  palette: ThemePalette;
  children: React.ReactNode;
  style?: ViewStyle;
  intensity?: number;
  variant?: "glass" | "elevated" | "inset";
  rounded?: "card" | "pill";
  useBlur?: boolean;
}> = ({ palette, children, style, intensity = 24, variant = "glass", rounded = "card", useBlur = false }) => {
  const isElevated = variant === "elevated";
  const isInset = variant === "inset";
  const isPill = rounded === "pill";

  const containerStyle: ViewStyle = {
    borderRadius: isPill ? 999 : 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: isElevated
      ? "rgba(15, 23, 42, 0.08)"
      : isInset
      ? palette.glassHighlight
      : palette.glassBorder,
    backgroundColor: isElevated
      ? palette.surfaceWhite
      : isInset
      ? palette.glassFillStrong
      : palette.glassFill,
    shadowColor: "#000",
    shadowOpacity: isElevated ? 0.14 : palette.mode === "radiant" ? 0.16 : 0.05,
    shadowRadius: isElevated ? 16 : 10,
    shadowOffset: { width: 0, height: isElevated ? 6 : 3 },
    elevation: isElevated ? 5 : 1,
    ...style,
  };

  if (isElevated || Platform.OS === "web" || (!useBlur && !isInset)) {
    return (
      <View
        style={[
          containerStyle,
          !isElevated && Platform.OS === "web"
            ? // @ts-expect-error backdropFilter works in RN Web
              { backdropFilter: "blur(16px)" }
            : null,
        ]}
      >
        <View style={isPill ? styles.pillCardInner : styles.cardInner}>{children}</View>
      </View>
    );
  }

  return (
    <BlurView
      intensity={intensity}
      tint={palette.mode === "radiant" ? "dark" : "light"}
      style={containerStyle}
    >
      <View style={isPill ? styles.pillCardInner : styles.cardInner}>{children}</View>
    </BlurView>
  );
};

export const GlassPill: React.FC<{
  palette: ThemePalette;
  label: string;
  active?: boolean;
  color?: string;
  onPress?: () => void;
}> = ({ palette, label, active, color, onPress }) => {
  const tint = color || palette.accent;
  const content = (
    <View
      style={[
        styles.pill,
        {
          borderColor: active ? tint : palette.glassBorder,
          backgroundColor: active ? `${tint}22` : palette.glassFill,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={{
          color: active ? tint : palette.text,
          fontSize: 12,
          lineHeight: 17,
          fontWeight: "700",
        }}
      >
        {label}
      </Text>
    </View>
  );

  if (!onPress) return content;
  return (
    <TouchableOpacity activeOpacity={0.75} onPress={onPress}>
      {content}
    </TouchableOpacity>
  );
};

export const GlassButton: React.FC<{
  palette: ThemePalette;
  label: string;
  onPress: () => void;
  primary?: boolean;
  style?: ViewStyle;
}> = ({ palette, label, onPress, primary, style }) => (
  <TouchableOpacity
    activeOpacity={0.82}
    onPress={onPress}
    style={[
      styles.btn,
      {
        backgroundColor: primary ? palette.accent : palette.glassFill,
        borderColor: primary ? palette.accentBright : palette.glassBorder,
      },
      style,
    ]}
  >
    <Text
      style={{
        color: primary ? "#FFFFFF" : palette.text,
        fontWeight: "700",
        fontSize: 13,
      }}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: "relative",
  },
  orb: {
    position: "absolute",
    borderRadius: 999,
  },
  cardInner: {
    padding: 16,
  },
  pillCardInner: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    minHeight: 34,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: "flex-start",
    alignItems: "center",
    justifyContent: "center",
  },
  btn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
