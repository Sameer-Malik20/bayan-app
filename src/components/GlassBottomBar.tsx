import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemePalette } from "../theme/tokens";

export type MainTab = "azkaar" | "hadith" | "home" | "quran" | "seerah";

interface TabDef {
  key: MainTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}

const TABS: TabDef[] = [
  { key: "azkaar", label: "Azkaar", icon: "sunny-outline", activeIcon: "sunny" },
  { key: "hadith", label: "Hadith", icon: "library-outline", activeIcon: "library" },
  { key: "home", label: "Home", icon: "grid-outline", activeIcon: "grid" },
  { key: "quran", label: "Quran", icon: "book-outline", activeIcon: "book" },
  { key: "seerah", label: "Library", icon: "albums-outline", activeIcon: "albums" },
];

export const GlassBottomBar: React.FC<{
  palette: ThemePalette;
  activeTab: MainTab;
  onSelect: (tab: MainTab) => void;
}> = ({ palette, activeTab, onSelect }) => {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  const barContent = (
    <View style={styles.row}>
      {TABS.map((t) => {
        const isCenter = t.key === "home";
        const isActive = activeTab === t.key;
        if (isCenter) {
          return (
            <TouchableOpacity
              key={t.key}
              activeOpacity={0.85}
              onPress={() => onSelect("home")}
              style={styles.centerWrap}
            >
              <View
                style={[
                  styles.centerPill,
                  {
                    backgroundColor: isActive ? palette.surfaceWhite : palette.accent,
                    borderColor: isActive ? palette.surfaceWhite : palette.glassBorder,
                  },
                ]}
              >
                <Ionicons
                  name={isActive ? "home" : "home-outline"}
                  size={20}
                  color={isActive ? palette.surfaceInk : "#FFFFFF"}
                />
              </View>
              <Text
                style={[
                  styles.label,
                  { color: isActive ? palette.accent : palette.textMuted, marginTop: 3 },
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        }

        return (
          <TouchableOpacity
            key={t.key}
            activeOpacity={0.75}
            onPress={() => onSelect(t.key)}
            style={styles.tabBtn}
          >
            <View
              style={[
                styles.tabIconWrap,
                isActive
                  ? { backgroundColor: palette.surfaceWhite }
                  : null,
              ]}
            >
              <Ionicons
                name={isActive ? t.activeIcon : t.icon}
                size={19}
                color={isActive ? palette.surfaceInk : palette.textMuted}
              />
            </View>
            <Text style={[styles.label, { color: isActive ? palette.accent : palette.textMuted }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={[styles.wrapper, { paddingBottom: bottomPad }]}>
      {Platform.OS === "web" ? (
        <View
          style={[
            styles.bar,
            { backgroundColor: palette.navBg, borderColor: palette.navBorder },
            // @ts-expect-error backdropFilter for web
            { backdropFilter: "blur(22px)" },
          ]}
        >
          {barContent}
        </View>
      ) : (
        <BlurView
          intensity={38}
          tint={palette.mode === "radiant" ? "dark" : "light"}
          style={[styles.bar, { backgroundColor: palette.navBg, borderColor: palette.navBorder }]}
        >
          {barContent}
        </BlurView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 0,
    zIndex: 50,
  },
  bar: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 2,
    gap: 2,
  },
  tabIconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 16,
  },
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 2,
  },
  centerPill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
    fontWeight: "700",
  },
});
