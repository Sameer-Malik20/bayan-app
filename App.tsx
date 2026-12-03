import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, PanResponder, Platform, StyleSheet, Text, ToastAndroid, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Font from "expo-font";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PALETTES, ThemeMode } from "./src/theme/tokens";
import {
  DbInitProgress,
  getAppStateFlag,
  getDbProgress,
  initCoreDatabase,
  initRemainingDatabasesInBackground,
  setAppStateFlag,
  subscribeDbProgress,
} from "./src/db/database";
import { GlassBackground, GlassCard } from "./src/components/Glass";
import { BayanLogo } from "./src/components/BayanLogo";
import { FadeSlideIn, animateLayout } from "./src/components/AnimatedViews";
import { GlassBottomBar, MainTab } from "./src/components/GlassBottomBar";
import { GlassProgressBar } from "./src/components/GlassProgressBar";
import { AudioPlayerBar } from "./src/components/AudioPlayerBar";
import { AyahDetailModal, AyahDetailSection } from "./src/components/AyahDetailModal";
import { FeedbackModal } from "./src/components/FeedbackModal";
import { OnboardingTourModal } from "./src/components/OnboardingTourModal";
import { ScienceExplorerModal } from "./src/screens/ScienceExplorerView";
import { QaIslamModal } from "./src/screens/QaIslamView";
import {
  BackupRestoreModal,
  BookmarksModal,
  CollectionsModal,
  GlobalSearchModal,
  PrayerQiblaModal,
  SettingsModal,
  TasbeehModal,
} from "./src/components/ToolsModals";
import { HomeScreen, ToolModalType } from "./src/screens/HomeScreen";
import { QuranScreen } from "./src/screens/QuranScreen";
import { HadithScreen } from "./src/screens/HadithScreen";
import { AzkaarScreen } from "./src/screens/AzkaarScreen";
import { LibraryKind, SeerahLibraryScreen } from "./src/screens/SeerahLibraryScreen";

const TAB_ORDER: MainTab[] = ["azkaar", "hadith", "home", "quran", "seerah"];

export default function App() {
  const [ready, setReady] = useState(false);
  const [nastaleeqLoaded, setNastaleeqLoaded] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [dbProgress, setDbProgress] = useState<DbInitProgress>(() => getDbProgress());
  const [themeMode, setThemeMode] = useState<ThemeMode>("daylight");
  const [activeTab, setActiveTab] = useState<MainTab>("home");
  const [libraryKind, setLibraryKind] = useState<LibraryKind>("seerah");

  const [trans1, setTrans1] = useState("Maududi");
  const [trans2, setTrans2] = useState("SaheehInternational");
  const [tafseerTable, setTafseerTable] = useState("ibnekaseer");

  const [ayahModal, setAyahModal] = useState<{
    surah: number;
    ayah: number;
    section?: AyahDetailSection;
  } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchSeed, setSearchSeed] = useState("");
  const [activeToolModal, setActiveToolModal] = useState<ToolModalType | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [selectedCollectionName, setSelectedCollectionName] = useState<string | null>(null);
  const [hadithJump, setHadithJump] = useState<{
    bookTable: string;
    chapterId: number;
    hadithNumber?: number;
    offset?: number;
    ts: number;
  } | null>(null);
  const [azkaarJump, setAzkaarJump] = useState<{ book: string; duaId: number; ts: number } | null>(null);
  const [libraryJump, setLibraryJump] = useState<{
    kind: LibraryKind;
    subBook: string | null;
    chapterKey: string;
    ts: number;
  } | null>(null);
  const [collectionsTick, setCollectionsTick] = useState(0);

  const screenBackRef = useRef<(() => boolean) | null>(null);
  const lastBackPressRef = useRef<number>(0);
  const activeTabRef = useRef<MainTab>(activeTab);
  activeTabRef.current = activeTab;

  const tabSwipeResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, g) =>
        Math.abs(g.dx) > 28 && Math.abs(g.dx) > Math.abs(g.dy) * 1.7,
      onPanResponderRelease: (_evt, g) => {
        if (Math.abs(g.dx) < 55 && Math.abs(g.vx) < 0.45) return;
        const curIdx = TAB_ORDER.indexOf(activeTabRef.current);
        if (curIdx < 0) return;
        // Swipe finger left (dx < 0) -> next tab right; swipe finger right (dx > 0) -> previous tab left
        const nextIdx = g.dx < 0 ? curIdx + 1 : curIdx - 1;
        if (nextIdx >= 0 && nextIdx < TAB_ORDER.length) {
          animateLayout();
          setActiveTab(TAB_ORDER[nextIdx]);
        }
      },
    })
  ).current;

  const registerBackHandler = useCallback((fn: (() => boolean) | null) => {
    screenBackRef.current = fn;
  }, []);

  const palette = PALETTES[themeMode];

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (tourOpen) {
        setTourOpen(false);
        void setAppStateFlag("tour_done_v1", "1");
        return true;
      }
      if (ayahModal) {
        setAyahModal(null);
        return true;
      }
      if (searchOpen) {
        setSearchOpen(false);
        return true;
      }
      if (activeToolModal !== null) {
        setActiveToolModal(null);
        return true;
      }
      if (screenBackRef.current && screenBackRef.current()) {
        return true;
      }
      if (activeTab !== "home") {
        setActiveTab("home");
        return true;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        return false; // exit app on double-back
      }
      lastBackPressRef.current = now;
      ToastAndroid.show("Press back again to exit Bayan", ToastAndroid.SHORT);
      return true;
    });
    return () => sub.remove();
  }, [tourOpen, ayahModal, searchOpen, activeToolModal, activeTab]);

  useEffect(() => {
    const unsub = subscribeDbProgress(setDbProgress);
    let active = true;

    (async () => {
      try {
        // Load lightweight Arabic font immediately
        await Font.loadAsync({
          AlQalam: require("./assets/fonts/AlQalam.ttf"),
        });

        // Load heavy Nastaleeq Urdu font in background so startup is not delayed in Expo Go
        Font.loadAsync({
          Nastaleeq: require("./assets/fonts/Nastaleeq.ttf"),
        })
          .then(() => {
            if (active) setNastaleeqLoaded(true);
          })
          .catch(() => { });

        if (Platform.OS !== "web") {
          await initCoreDatabase();
          const done = await getAppStateFlag("tour_done_v1").catch(() => null);
          if (active) {
            setReady(true);
            if (done !== "1") setTourOpen(true);
          }
          // Pre-open only already-downloaded Hadith shards (no auto-downloads)
          initRemainingDatabasesInBackground().catch(() => { });
        } else {
          if (active) setReady(true);
        }
      } catch (err) {
        if (active) setInitError(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const urduFont = nastaleeqLoaded ? "Nastaleeq" : undefined;

  if (!ready) {
    return (
      <SafeAreaProvider>
        <GlassBackground palette={palette}>
          <StatusBar style={palette.statusBarStyle} />
          <View style={styles.splash}>
            <BayanLogo size={84} />
            <Text style={{ color: palette.gold, fontSize: 38, fontWeight: "800", marginTop: 14 }}>بَيَان</Text>
            <Text style={{ color: palette.text, fontSize: 28, fontWeight: "800", marginTop: 2 }}>
              Bayan
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 13, marginBottom: 24 }}>
              Quran · Duas · Optional Offline Packs
            </Text>
            {initError ? (
              <GlassCard palette={palette} style={{ width: "100%", maxWidth: 360 }}>
                <Text style={{ color: palette.danger, fontWeight: "700" }}>{initError}</Text>
              </GlassCard>
            ) : (
              <GlassCard palette={palette} style={{ width: "100%", maxWidth: 360 }}>
                <GlassProgressBar
                  palette={palette}
                  percent={dbProgress.corePercent}
                  label={dbProgress.stage}
                  sublabel={`Core DB (${dbProgress.corePercent}%) · First launch caches offline data; next opens are instant!`}
                />
              </GlassCard>
            )}
          </View>
        </GlassBackground>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <GlassBackground palette={palette}>
        <StatusBar style={palette.statusBarStyle} />

        {Platform.OS === "web" ? (
          <View style={styles.splash}>
            <GlassCard palette={palette} style={{ maxWidth: 460 }}>
              <Text style={{ color: palette.gold, fontSize: 26, fontWeight: "900" }}>Bayan · بَيَان</Text>
              <Text style={{ color: palette.text, marginTop: 8, lineHeight: 22 }}>
                The full 642 MB offline SQLite database (196,953 Hadiths, 6,236 Ayahs, 11 Tafsirs, 23 Translations, and 5,423 Ayah-Hadith links) runs natively on Android &amp; iOS via Expo SDK 53 (`expo-sqlite`).
              </Text>
            </GlassCard>
          </View>
        ) : (
          <>
            {dbProgress.stage.startsWith("Downloading") ? (
              <View style={styles.bgSyncBanner}>
                <GlassCard palette={palette}>
                  <GlassProgressBar
                    palette={palette}
                    compact
                    percent={dbProgress.percent}
                    label={`${dbProgress.stage} (${dbProgress.loadedMB}/${dbProgress.totalMB} MB)`}
                  />
                </GlassCard>
              </View>
            ) : null}

            <View style={{ flex: 1 }} {...tabSwipeResponder.panHandlers}>
              <FadeSlideIn triggerKey={activeTab} style={{ flex: 1 }}>
                {activeTab === "home" && (
                  <HomeScreen
                    palette={palette}
                    arabicFontFamily="AlQalam"
                    urduFontFamily={urduFont}
                    hadithReady={dbProgress.hadith1Ready}
                    collectionsTick={collectionsTick}
                    onNavigateTab={(t) => {
                      animateLayout();
                      setActiveTab(t);
                    }}
                    onOpenAyah={(surah, ayah) => setAyahModal({ surah, ayah })}
                    onOpenSearch={(q) => {
                      setSearchSeed(q ?? "");
                      setSearchOpen(true);
                    }}
                    onOpenLibraryKind={(kind: LibraryKind) => {
                      animateLayout();
                      setLibraryKind(kind);
                      setActiveTab("seerah");
                    }}
                    onOpenModal={(m) => {
                      if (m === "collections") setSelectedCollectionName(null);
                      setActiveToolModal(m);
                    }}
                    onOpenCollectionDirect={(colName) => {
                      setSelectedCollectionName(colName);
                      setActiveToolModal("collections");
                    }}
                    onToggleTheme={() => {
                      animateLayout();
                      setThemeMode((m) => (m === "radiant" ? "daylight" : "radiant"));
                    }}
                  />
                )}

                {activeTab === "quran" && (
                  <QuranScreen
                    palette={palette}
                    arabicFontFamily="AlQalam"
                    urduFontFamily={urduFont}
                    trans1={trans1}
                    trans2={trans2}
                    tafseerTable={tafseerTable}
                    onChangePrefs={(t1, t2, tf) => {
                      setTrans1(t1);
                      setTrans2(t2);
                      setTafseerTable(tf);
                    }}
                    onOpenAyah={(surah, ayah, section) => setAyahModal({ surah, ayah, section })}
                    onOpenSettings={() => setActiveToolModal("settings")}
                    registerBackHandler={registerBackHandler}
                  />
                )}

                {activeTab === "hadith" && (
                  <HadithScreen
                    palette={palette}
                    arabicFontFamily="AlQalam"
                    urduFontFamily={urduFont}
                    onOpenSettings={() => setActiveToolModal("settings")}
                    registerBackHandler={registerBackHandler}
                    jumpTarget={hadithJump}
                  />
                )}

                {activeTab === "azkaar" && (
                  <AzkaarScreen
                    palette={palette}
                    arabicFontFamily="AlQalam"
                    urduFontFamily={urduFont}
                    registerBackHandler={registerBackHandler}
                    jumpTarget={azkaarJump}
                  />
                )}

                {activeTab === "seerah" && (
                  <SeerahLibraryScreen
                    palette={palette}
                    arabicFontFamily="AlQalam"
                    urduFontFamily={urduFont}
                    initialKind={libraryKind}
                    onOpenAyah={(surah, ayah, section) => setAyahModal({ surah, ayah, section })}
                    onOpenSettings={() => setActiveToolModal("settings")}
                    registerBackHandler={registerBackHandler}
                    jumpTarget={libraryJump}
                  />
                )}
              </FadeSlideIn>
            </View>

            <AudioPlayerBar palette={palette} />

            <GlassBottomBar
              palette={palette}
              activeTab={activeTab}
              onSelect={(t) => {
                animateLayout();
                setActiveTab(t);
              }}
            />

            {ayahModal ? (
              <AyahDetailModal
                visible
                surahNumber={ayahModal.surah}
                ayahNumber={ayahModal.ayah}
                initialSection={ayahModal.section}
                palette={palette}
                arabicFontFamily="AlQalam"
                urduFontFamily={urduFont}
                onOpenSettings={() => setActiveToolModal("settings")}
                onClose={() => setAyahModal(null)}
              />
            ) : null}

            <GlobalSearchModal
              visible={searchOpen}
              initialQuery={searchSeed}
              palette={palette}
              arabicFontFamily="AlQalam"
              urduFontFamily={urduFont}
              onClose={() => setSearchOpen(false)}
              onOpenSettings={() => setActiveToolModal("settings")}
              onOpenAyah={(surah, ayah) => setAyahModal({ surah, ayah })}
              onOpenInChapter={(bookTable, chapterId) => {
                setActiveTab("hadith");
                setHadithJump({ bookTable, chapterId, ts: Date.now() });
              }}
            />

            <CollectionsModal
              visible={activeToolModal === "collections"}
              initialCollectionName={selectedCollectionName}
              palette={palette}
              onClose={() => {
                setActiveToolModal(null);
                setSelectedCollectionName(null);
              }}
              onOpenAyah={(surah, ayah) => setAyahModal({ surah, ayah })}
              onOpenInChapter={(bookTable, chapterId, _chTitle, hadithNumber, offset) => {
                setActiveTab("hadith");
                setHadithJump({ bookTable, chapterId, hadithNumber, offset, ts: Date.now() });
              }}
              onOpenDua={(book, duaId) => {
                setActiveTab("azkaar");
                setAzkaarJump({ book, duaId, ts: Date.now() });
              }}
              onOpenLibrary={(kind, subBook, chapterKey) => {
                setLibraryKind(kind);
                setActiveTab("seerah");
                setLibraryJump({ kind, subBook, chapterKey, ts: Date.now() });
              }}
              onChanged={() => setCollectionsTick((t) => t + 1)}
            />

            <BackupRestoreModal
              visible={activeToolModal === "backup"}
              palette={palette}
              onClose={() => setActiveToolModal(null)}
              onRestored={() => setCollectionsTick((t) => t + 1)}
            />

            <ScienceExplorerModal
              visible={activeToolModal === "science"}
              palette={palette}
              urduFontFamily={urduFont}
              onOpenAyah={(surah, ayah) => {
                setAyahModal({ surah, ayah, section: "science" });
              }}
              onOpenSettings={() => setActiveToolModal("settings")}
              onClose={() => setActiveToolModal(null)}
            />

            <QaIslamModal
              visible={activeToolModal === "qa"}
              palette={palette}
              urduFontFamily={urduFont}
              onOpenAyah={(surah, ayah) => {
                setAyahModal({ surah, ayah });
              }}
              onOpenLibraryKind={(k) => {
                setActiveToolModal(null);
                animateLayout();
                setLibraryKind(k);
                setActiveTab("seerah");
              }}
              onOpenScience={() => setActiveToolModal("science")}
              onOpenSettings={() => setActiveToolModal("settings")}
              onClose={() => setActiveToolModal(null)}
            />

            <FeedbackModal
              visible={activeToolModal === "feedback"}
              palette={palette}
              onClose={() => setActiveToolModal(null)}
            />

            <PrayerQiblaModal
              visible={activeToolModal === "prayer"}
              palette={palette}
              onClose={() => setActiveToolModal(null)}
            />

            <TasbeehModal
              visible={activeToolModal === "tasbeeh"}
              palette={palette}
              onClose={() => setActiveToolModal(null)}
            />

            <BookmarksModal
              visible={activeToolModal === "bookmarks"}
              palette={palette}
              onClose={() => setActiveToolModal(null)}
              onOpenAyah={(surah, ayah) => setAyahModal({ surah, ayah })}
              onOpenInChapter={(bookTable, chapterId, _chTitle, hadithNumber, offset) => {
                setActiveTab("hadith");
                setHadithJump({ bookTable, chapterId, hadithNumber, offset, ts: Date.now() });
              }}
              onOpenDua={(book, duaId) => {
                setActiveTab("azkaar");
                setAzkaarJump({ book, duaId, ts: Date.now() });
              }}
              onOpenLibrary={(kind, subBook, chapterKey) => {
                setLibraryKind(kind);
                setActiveTab("seerah");
                setLibraryJump({ kind, subBook, chapterKey, ts: Date.now() });
              }}
            />

            <SettingsModal
              visible={activeToolModal === "settings"}
              palette={palette}
              themeMode={themeMode}
              trans1={trans1}
              tafseerTable={tafseerTable}
              onChangeTheme={setThemeMode}
              onChangeDefaults={(t1, tf) => {
                setTrans1(t1);
                setTafseerTable(tf);
              }}
              onOpenFeedback={() => setActiveToolModal("feedback")}
              onOpenTour={() => setTourOpen(true)}
              onClose={() => setActiveToolModal(null)}
            />

            <OnboardingTourModal
              visible={tourOpen}
              palette={palette}
              onFinish={() => {
                setTourOpen(false);
                void setAppStateFlag("tour_done_v1", "1");
              }}
              onOpenSettings={() => setActiveToolModal("settings")}
            />
          </>
        )}
      </GlassBackground>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  bgSyncBanner: {
    paddingTop: 42,
    paddingHorizontal: 14,
    paddingBottom: 4,
    zIndex: 30,
  },
});
