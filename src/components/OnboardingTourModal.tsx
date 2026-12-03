import React, { useEffect, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemePalette } from "../theme/tokens";
import { GlassBackground, GlassButton, GlassCard } from "./Glass";
import { BayanLogo } from "./BayanLogo";

interface TourSlide {
  icon: keyof typeof Ionicons.glyphMap;
  colorKey: "accent" | "cyan" | "gold" | "violet";
  title: string;
  subtitle: string;
  body: string;
  bullets: string[];
}

const TOUR_SLIDES: TourSlide[] = [
  {
    icon: "book",
    colorKey: "accent",
    title: "Welcome to Bayan (بَيَان)",
    subtitle: "Complete Offline Quran & Duas Ready Immediately",
    body: "Bayan opens fast (~48 MB) with the full 114-Surah Quran, Arabic scripts, Urdu/English translations, word-by-word meanings, and 310 Duas & Azkaar built right in.",
    bullets: [
      "Read Quran & Duas offline immediately after installation.",
      "Swipe horizontally or use the bottom navigation bar to switch tabs.",
      "Tap any Ayah to view translations, word-by-word meanings, and bookmarks.",
    ],
  },
  {
    icon: "cloud-download-outline",
    colorKey: "cyan",
    title: "Optional Offline Data Packs",
    subtitle: "Zero Automatic Background Downloads",
    body: "Heavy books & datasets never download automatically behind your back. You stay 100% in control of your storage and mobile data.",
    bullets: [
      "Go to Home → Settings → Offline Data Packs to download what you need:",
      "• Hadith Part 1 & 2 (20 books, 196,953 Hadiths)",
      "• 12 Tafseers & Islamic Library (Seerah, Fiqh, Tareekh, Sahaba, Deeniyat, Iqbal)",
      "• Science (287 Proofs), Non-Muslim Q&A (2,810) & Istilahat",
      "• Asma-ur-Rijal (115,735 narrators) & Hadith Sharh / Usool",
    ],
  },
  {
    icon: "language-outline",
    colorKey: "gold",
    title: "Offline Translation, Voice & Audio",
    subtitle: "Multilingual Reading & Study Tools",
    body: "Listen to Ayahs, Hadiths, Duas, and Science proofs offline in Urdu, Hindi, or English, or translate text offline using Google ML Kit.",
    bullets: [
      "Download ~30 MB Urdu/Hindi/English/Arabic translation models once in Home → Settings.",
      "Tap the 🌐 icon on Science, Q&A, Sharh, or Usool cards to translate offline.",
      "Use Voice Search in Ask Islam & Non-Muslim Q&A to speak questions naturally.",
    ],
  },
  {
    icon: "heart-outline",
    colorKey: "violet",
    title: "Bookmarks, Privacy & Accuracy",
    subtitle: "Verify & Share Feedback Anytime",
    body: "All your Bookmarks, Collections, Personal Notes, and Tasbeeh counts stay private on your device with JSON Backup/Restore.",
    bullets: [
      "Note: Automated offline translations and compiled texts may occasionally contain mistakes — always verify critical religious matters with qualified scholars.",
      "Notice any translation or data issue? Tap Feedback on Home or inside Settings to report it directly to us!",
    ],
  },
];

export const OnboardingTourModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  onFinish: () => void;
  onOpenSettings?: () => void;
}> = ({ visible, palette, onFinish, onOpenSettings }) => {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (visible) setStep(0);
  }, [visible]);

  const slide = TOUR_SLIDES[step] ?? TOUR_SLIDES[0];
  const color = palette[slide.colorKey];
  const isLast = step === TOUR_SLIDES.length - 1;

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onFinish}>
      <GlassBackground palette={palette}>
        <View
          style={[
            styles.root,
            {
              paddingTop: Math.max(insets.top, 16) + 8,
              paddingBottom: Math.max(insets.bottom, 16) + 10,
            },
          ]}
        >
          <View style={styles.topBar}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <BayanLogo size={34} />
              <Text style={{ color: palette.text, fontSize: 16, fontWeight: "800" }}>
                Quick App Tour ({step + 1}/{TOUR_SLIDES.length})
              </Text>
            </View>
            <TouchableOpacity onPress={onFinish} style={{ padding: 6 }}>
              <Text style={{ color: palette.textMuted, fontSize: 13, fontWeight: "700" }}>Skip</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scroll}>
            <GlassCard palette={palette} style={{ paddingVertical: 20 }}>
              <View style={[styles.heroBadge, { backgroundColor: `${color}22`, borderColor: color }]}>
                <Ionicons name={slide.icon} size={34} color={color} />
              </View>
              <Text style={[styles.title, { color: palette.text }]}>{slide.title}</Text>
              <Text style={{ color, fontSize: 13, fontWeight: "800", textAlign: "center", marginTop: 4 }}>
                {slide.subtitle}
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 13.5, lineHeight: 20, marginTop: 14 }}>
                {slide.body}
              </Text>

              <View style={{ marginTop: 14, gap: 8 }}>
                {slide.bullets.map((b, i) => (
                  <View
                    key={i}
                    style={[
                      styles.bulletRow,
                      { borderColor: palette.glassBorder, backgroundColor: palette.glassFill },
                    ]}
                  >
                    <Text style={{ color: palette.text, fontSize: 12.8, lineHeight: 19 }}>{b}</Text>
                  </View>
                ))}
              </View>

              {step === 1 && onOpenSettings ? (
                <GlassButton
                  palette={palette}
                  label="Go to Settings → Offline Data Packs ↗"
                  onPress={() => {
                    onFinish();
                    onOpenSettings();
                  }}
                  style={{ marginTop: 14, alignSelf: "center" }}
                />
              ) : null}
            </GlassCard>
          </ScrollView>

          {/* Progress Dots */}
          <View style={styles.dotsRow}>
            {TOUR_SLIDES.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  {
                    width: i === step ? 22 : 8,
                    backgroundColor: i === step ? palette.accent : palette.glassBorder,
                  },
                ]}
              />
            ))}
          </View>

          <View style={styles.footerBtns}>
            <GlassButton
              palette={palette}
              label="Previous"
              onPress={() => setStep((s) => Math.max(0, s - 1))}
              style={{ opacity: step === 0 ? 0.45 : 1, flex: 1 }}
            />
            <GlassButton
              palette={palette}
              label={isLast ? "Get Started" : "Next →"}
              primary
              onPress={() => {
                if (isLast) {
                  onFinish();
                } else {
                  setStep((s) => Math.min(TOUR_SLIDES.length - 1, s + 1));
                }
              }}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </GlassBackground>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16 },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  scroll: { flexGrow: 1, justifyContent: "center", paddingVertical: 8 },
  heroBadge: {
    width: 68,
    height: 68,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 12,
  },
  title: { fontSize: 20, fontWeight: "900", textAlign: "center" },
  bulletRow: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  dotsRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginVertical: 12 },
  dot: { height: 8, borderRadius: 999 },
  footerBtns: { flexDirection: "row", gap: 10 },
});
