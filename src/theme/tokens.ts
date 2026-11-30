export type ThemeMode = "radiant" | "daylight";

export interface ThemePalette {
  mode: ThemeMode;
  bgGradient: [string, string, string];
  orbPrimary: string;
  orbSecondary: string;
  orbGold: string;
  glassFill: string;
  glassFillStrong: string;
  glassBorder: string;
  glassHighlight: string;
  surfaceWhite: string;
  surfaceInk: string;
  surfaceInkMuted: string;
  text: string;
  textMuted: string;
  accent: string;
  accentBright: string;
  accentSoft: string;
  cyan: string;
  gold: string;
  goldSoft: string;
  violet: string;
  danger: string;
  navBg: string;
  navBorder: string;
  statusBarStyle: "light" | "dark";
}

export const PALETTES: Record<ThemeMode, ThemePalette> = {
  radiant: {
    mode: "radiant",
    bgGradient: ["#091326", "#0F1E3A", "#13294B"],
    orbPrimary: "rgba(16, 185, 129, 0.14)",
    orbSecondary: "rgba(14, 165, 233, 0.12)",
    orbGold: "rgba(245, 158, 11, 0.10)",
    glassFill: "rgba(255, 255, 255, 0.08)",
    glassFillStrong: "rgba(15, 30, 58, 0.88)",
    glassBorder: "rgba(255, 255, 255, 0.14)",
    glassHighlight: "rgba(255, 255, 255, 0.12)",
    surfaceWhite: "#FFFFFF",
    surfaceInk: "#0F172A",
    surfaceInkMuted: "#475569",
    text: "#F8FAFC",
    textMuted: "#94A3B8",
    accent: "#10B981",
    accentBright: "#34D399",
    accentSoft: "rgba(16, 185, 129, 0.16)",
    cyan: "#38BDF8",
    gold: "#F59E0B",
    goldSoft: "rgba(245, 158, 11, 0.16)",
    violet: "#818CF8",
    danger: "#FB7185",
    navBg: "rgba(13, 25, 50, 0.90)",
    navBorder: "rgba(255, 255, 255, 0.16)",
    statusBarStyle: "light",
  },
  daylight: {
    mode: "daylight",
    bgGradient: ["#EEF4F8", "#E6F3EE", "#F6F3EB"],
    orbPrimary: "rgba(5, 150, 105, 0.10)",
    orbSecondary: "rgba(2, 132, 199, 0.09)",
    orbGold: "rgba(217, 119, 6, 0.08)",
    glassFill: "rgba(255, 255, 255, 0.86)",
    glassFillStrong: "rgba(255, 255, 255, 0.96)",
    glassBorder: "rgba(15, 23, 42, 0.09)",
    glassHighlight: "rgba(255, 255, 255, 0.95)",
    surfaceWhite: "#FFFFFF",
    surfaceInk: "#0F172A",
    surfaceInkMuted: "#475569",
    text: "#0F172A",
    textMuted: "#475569",
    accent: "#059669",
    accentBright: "#10B981",
    accentSoft: "rgba(5, 150, 105, 0.12)",
    cyan: "#0284C7",
    gold: "#D97706",
    goldSoft: "rgba(217, 119, 6, 0.13)",
    violet: "#4F46E5",
    danger: "#E11D48",
    navBg: "rgba(255, 255, 255, 0.92)",
    navBorder: "rgba(15, 23, 42, 0.10)",
    statusBarStyle: "dark",
  },
};
