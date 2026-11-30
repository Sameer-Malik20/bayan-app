import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ThemePalette } from "../theme/tokens";

export const GlassProgressBar: React.FC<{
  palette: ThemePalette;
  percent: number;
  label: string;
  sublabel?: string;
  compact?: boolean;
}> = ({ palette, percent, label, sublabel, compact = false }) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const anim = useRef(new Animated.Value(clamped)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: clamped,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [clamped, anim]);

  useEffect(() => {
    if (clamped >= 100) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [clamped, pulse]);

  const widthInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  });

  const sweepTranslate = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 240],
  });

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <View style={styles.topRow}>
        <Text style={[styles.label, { color: palette.text, fontSize: compact ? 11 : 13 }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.pct, { color: palette.accent, fontSize: compact ? 12 : 14 }]}>
          {clamped}%
        </Text>
      </View>

      <View
        style={[
          styles.track,
          {
            height: compact ? 7 : 10,
            backgroundColor: palette.glassFill,
            borderColor: palette.glassBorder,
          },
        ]}
      >
        <Animated.View style={[styles.fillWrap, { width: widthInterpolated }]}>
          <LinearGradient
            colors={[palette.accentBright, palette.cyan, palette.gold]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.fillGradient}
          />
          {clamped < 100 ? (
            <Animated.View
              style={[
                styles.shimmer,
                {
                  transform: [{ translateX: sweepTranslate }],
                },
              ]}
            />
          ) : null}
        </Animated.View>
      </View>

      {sublabel ? (
        <Text style={{ color: palette.textMuted, fontSize: 11, marginTop: 5, textAlign: "center" }}>
          {sublabel}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
  },
  wrapCompact: {
    paddingVertical: 2,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
    gap: 8,
  },
  label: {
    fontWeight: "700",
    flex: 1,
  },
  pct: {
    fontWeight: "900",
  },
  track: {
    width: "100%",
    borderRadius: 999,
    borderWidth: 1,
    overflow: "hidden",
  },
  fillWrap: {
    height: "100%",
    borderRadius: 999,
    overflow: "hidden",
    position: "relative",
  },
  fillGradient: {
    flex: 1,
  },
  shimmer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 48,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
  },
});
