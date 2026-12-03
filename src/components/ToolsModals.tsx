import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Location from "expo-location";
import * as Sharing from "expo-sharing";
import { Magnetometer } from "expo-sensors";
import { Ionicons } from "@expo/vector-icons";
import { ThemeMode, ThemePalette } from "../theme/tokens";
import { EXTRA_BOOKS, ExtraBookKey, HADITH_BOOKS, TAFSEERS, TRANSLATIONS } from "../db/catalog";
import {
  addUserBookmark,
  createCollection,
  deleteCollection,
  deleteItemNote,
  deleteUserBookmark,
  downloadOfflinePack,
  exportBackupPayload,
  getAllNotes,
  getCollectionItems,
  getCollectionsWithCounts,
  getDuaById,
  getLastReadList,
  getOfflinePacksStatus,
  getUserBookmarks,
  globalSearch,
  GlobalSearchResults,
  importBackupPayload,
  OfflinePackKey,
  OfflinePackStatus,
  renameCollection,
  resolveHadithTarget,
  resolveLibraryTarget,
  UserBookmarkRow,
  UserCollectionRow,
  UserLastReadRow,
  UserNoteRow,
} from "../db/database";
import {
  computePrayerTimes,
  getHijriDateString,
  PrayerTimesResult,
  stripHtml,
} from "../utils/formatters";
import { GlassBackground, GlassButton, GlassCard, GlassPill } from "./Glass";
import { MissingPackCard } from "./MissingPackCard";
import { getPackMissingMessage } from "../db/packErrors";
import { FadeSlideIn } from "./AnimatedViews";
import { AudioPlayerBar } from "./AudioPlayerBar";
import { HadithCard } from "./HadithCard";
import { HighlightText } from "./HighlightText";
import {
  AudioSpeechLang,
  getPreferredAudioLang,
  setPreferredAudioLang,
  speakUrduText,
  subscribePreferredAudioLang,
} from "../services/urduSpeech";
import {
  deleteTranslationModel,
  downloadTranslationModel,
  getDownloadedTranslationModels,
  isOfflineTranslatorNativeAvailable,
  OfflineTranslateLang,
} from "../services/offlineTranslator";

export interface DeepLinkCallbacks {
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenInChapter?: (
    bookTable: string,
    chapterId: number,
    chapterTitle: string | null,
    hadithNumber?: number,
    offset?: number
  ) => void;
  onOpenDua?: (book: string, duaId: number) => void;
  onOpenLibrary?: (kind: "seerah" | "fiqh" | ExtraBookKey, subBook: string | null, chapterKey: string) => void;
}

const LIBRARY_ITEM_TYPES = new Set<string>(["seerah", "fiqh", ...Object.keys(EXTRA_BOOKS)]);

function canOpenSavedItem(itemType: string, refKey: string): boolean {
  if (itemType === "ayah" && refKey.includes(":")) return true;
  if (itemType === "hadith" && refKey.includes(":")) return true;
  if (itemType === "dua" && /^\d+$/.test(refKey)) return true;
  if (LIBRARY_ITEM_TYPES.has(itemType) && refKey.includes(":")) return true;
  return false;
}

function openButtonLabel(itemType: string): string {
  if (itemType === "ayah") return "Open Ayah";
  if (itemType === "dua") return "Open Dua";
  if (LIBRARY_ITEM_TYPES.has(itemType)) return "Open Chapter";
  return "Open Book";
}

async function openSavedItem(
  itemType: string,
  refKey: string,
  title: string,
  onClose: () => void,
  callbacks: DeepLinkCallbacks
): Promise<void> {
  if (itemType === "ayah" && refKey.includes(":")) {
    const [s, a] = refKey.split(":").map(Number);
    if (s && a) {
      onClose();
      callbacks.onOpenAyah(s, a);
    }
    return;
  }
  if (itemType === "hadith" && refKey.includes(":") && callbacks.onOpenInChapter) {
    const [bookTbl, numStr] = refKey.split(":");
    const hadithNum = Number(numStr);
    const resolved = Number.isFinite(hadithNum)
      ? await resolveHadithTarget(bookTbl, hadithNum)
      : null;
    onClose();
    if (resolved) {
      callbacks.onOpenInChapter(
        resolved.bookTable,
        resolved.chapterId,
        resolved.chapterTitle ?? title,
        resolved.hadithNumber,
        resolved.offset
      );
    } else {
      callbacks.onOpenInChapter(bookTbl, 1, title);
    }
    return;
  }
  if (itemType === "dua" && callbacks.onOpenDua) {
    const dua = await getDuaById(Number(refKey));
    if (dua) {
      onClose();
      callbacks.onOpenDua(dua.book, dua.id);
    }
    return;
  }
  if (LIBRARY_ITEM_TYPES.has(itemType) && refKey.includes(":") && callbacks.onOpenLibrary) {
    const [kindStr, idStr] = refKey.split(":");
    const resolved = await resolveLibraryTarget(
      kindStr as "seerah" | "fiqh" | ExtraBookKey,
      Number(idStr)
    );
    if (resolved) {
      onClose();
      callbacks.onOpenLibrary(resolved.kind, resolved.subBook, resolved.chapterKey);
    }
  }
}

export const GlobalSearchModal: React.FC<{
  visible: boolean;
  initialQuery: string;
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  onClose: () => void;
  onOpenSettings?: () => void;
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenInChapter?: (bookTable: string, chapterId: number, chapterTitle: string | null) => void;
}> = ({
  visible,
  initialQuery,
  palette,
  arabicFontFamily,
  urduFontFamily,
  onClose,
  onOpenSettings,
  onOpenAyah,
  onOpenInChapter,
}) => {
    const [query, setQuery] = useState(initialQuery);
    const [scope, setScope] = useState<"all" | "quran" | "hadith" | "dua" | "books">("all");
    const [hadithBook, setHadithBook] = useState("all");
    const [exact, setExact] = useState(false);
    const [loading, setLoading] = useState(false);
    const [res, setRes] = useState<GlobalSearchResults | null>(null);
    const [missingPackMsg, setMissingPackMsg] = useState<string | null>(null);
    const [toast, setToast] = useState("");

    const notify = (msg: string) => {
      setToast(msg);
      setTimeout(() => setToast(""), 1600);
    };

    const run = async (qStr = query) => {
      if (!qStr.trim()) return;
      setLoading(true);
      setMissingPackMsg(null);
      try {
        const r = await globalSearch(qStr, scope, hadithBook, exact);
        setRes(r);
      } catch (err) {
        setRes(null);
        setMissingPackMsg(getPackMissingMessage(err));
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      if (visible) {
        setQuery(initialQuery);
        if (initialQuery.trim()) run(initialQuery);
      }
    }, [visible, initialQuery]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <GlassBackground palette={palette}>
          <View style={[styles.header, { borderBottomColor: palette.glassBorder }]}>
            <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
              <Ionicons name="arrow-back" size={22} color={palette.text} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: palette.text, flex: 1 }]}>
              Global Search (AND &amp; / OR +)
            </Text>
            {toast ? <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700" }}>{toast}</Text> : null}
          </View>

          <View style={{ padding: 14, gap: 8 }}>
            <GlassCard palette={palette} rounded="pill">
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  onSubmitEditing={() => run()}
                  placeholder="Query (e.g. 2:255, mercy, نماز & روزہ)"
                  placeholderTextColor={palette.textMuted}
                  style={{ flex: 1, color: palette.text, fontSize: 14 }}
                />
                <GlassButton palette={palette} label={loading ? "..." : "Search"} primary onPress={() => run()} />
              </View>
            </GlassCard>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {(["all", "quran", "hadith", "dua", "books"] as const).map((sc) => (
                  <GlassPill
                    key={sc}
                    palette={palette}
                    label={sc.toUpperCase()}
                    active={scope === sc}
                    color={palette.accent}
                    onPress={() => setScope(sc)}
                  />
                ))}
                <GlassPill
                  palette={palette}
                  label={exact ? "Exact" : "Partial"}
                  active={exact}
                  color={palette.gold}
                  onPress={() => setExact((v) => !v)}
                />
              </View>
            </ScrollView>

            {scope === "hadith" ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <GlassPill
                    palette={palette}
                    label="All 20 Books"
                    active={hadithBook === "all"}
                    color={palette.cyan}
                    onPress={() => setHadithBook("all")}
                  />
                  {HADITH_BOOKS.map((b) => (
                    <GlassPill
                      key={b.table}
                      palette={palette}
                      label={b.name}
                      active={hadithBook === b.table}
                      color={palette.cyan}
                      onPress={() => setHadithBook(b.table)}
                    />
                  ))}
                </View>
              </ScrollView>
            ) : null}
          </View>

          <FadeSlideIn triggerKey={`gs-${res ? "ready" : "empty"}-${query}`} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.scroll}>
              {missingPackMsg ? (
                <MissingPackCard
                  palette={palette}
                  message={missingPackMsg}
                  onOpenSettings={onOpenSettings ? () => { onClose(); onOpenSettings(); } : undefined}
                />
              ) : null}
              {res?.ayahs.map((a) => (
                <TouchableOpacity
                  key={`${a.SurahNumber}:${a.AyahNumber}`}
                  onPress={() => {
                    onClose();
                    onOpenAyah(a.SurahNumber, a.AyahNumber);
                  }}
                >
                  <GlassCard palette={palette} style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                      <GlassPill
                        palette={palette}
                        label={`Quran ${a.SurahNumber}:${a.AyahNumber} · ${a.NameEnglish}`}
                        active
                        color={palette.accent}
                      />
                      {a.HadithCount > 0 ? (
                        <GlassPill palette={palette} label={`${a.HadithCount} Hadiths`} active color={palette.gold} />
                      ) : null}
                    </View>
                    <HighlightText
                      text={a.AyahTextQalam}
                      query={query}
                      palette={palette}
                      style={[styles.arabic, { color: palette.text, fontFamily: arabicFontFamily }]}
                    />
                    <HighlightText
                      text={stripHtml(a.Translation)}
                      query={query}
                      palette={palette}
                      style={{ color: palette.textMuted, fontSize: 13, marginTop: 6 }}
                    />
                  </GlassCard>
                </TouchableOpacity>
              ))}

              {res?.hadiths.map((h, i) => (
                <HadithCard
                  key={`${h.BookTable}-${h.HadithNumber}-${i}`}
                  hadith={h}
                  palette={palette}
                  arabicFontFamily={arabicFontFamily}
                  urduFontFamily={urduFontFamily}
                  highlightQuery={query}
                  onNotify={notify}
                  onOpenInChapter={(bt, chId, chTitle) => {
                    onClose();
                    onOpenInChapter?.(bt, chId, chTitle);
                  }}
                />
              ))}

              {res?.duas.map((d) => (
                <GlassCard key={`d-${d.id}`} palette={palette} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <GlassPill palette={palette} label={`Dua · ${stripHtml(d.title)}`} active color={palette.cyan} />
                    <TouchableOpacity
                      onPress={() =>
                        void speakUrduText(`gs-dua-${d.id}`, stripHtml(d.title), stripHtml(d.translation))
                      }
                    >
                      <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
                    </TouchableOpacity>
                  </View>
                  <HighlightText
                    text={stripHtml(d.arabic_text)}
                    query={query}
                    palette={palette}
                    style={[styles.arabic, { color: palette.text, fontFamily: arabicFontFamily }]}
                  />
                  <HighlightText
                    text={stripHtml(d.translation)}
                    query={query}
                    palette={palette}
                    style={[styles.urdu, { color: palette.textMuted, fontFamily: urduFontFamily }]}
                  />
                </GlassCard>
              ))}

              {res?.library.map((l, i) => (
                <GlassCard key={`l-${i}`} palette={palette} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <GlassPill
                      palette={palette}
                      label={`${l.Source} · ${stripHtml(l.Chapter ?? l.Book ?? "")}`}
                      active
                      color={palette.violet}
                    />
                    <TouchableOpacity
                      onPress={() =>
                        void speakUrduText(
                          `gs-lib-${i}-${l.Id}`,
                          stripHtml(l.Chapter ?? l.Book ?? l.Source),
                          stripHtml(l.Text)
                        )
                      }
                    >
                      <Ionicons name="volume-high-outline" size={18} color={palette.cyan} />
                    </TouchableOpacity>
                  </View>
                  <HighlightText
                    text={stripHtml(l.Text).slice(0, 360)}
                    query={query}
                    palette={palette}
                    style={[styles.urdu, { color: palette.text, fontFamily: urduFontFamily }]}
                  />
                </GlassCard>
              ))}
            </ScrollView>
          </FadeSlideIn>
          <AudioPlayerBar palette={palette} insideModal />
        </GlassBackground>
      </Modal>
    );
  };

export const CollectionsModal: React.FC<{
  visible: boolean;
  initialCollectionName?: string | null;
  palette: ThemePalette;
  onClose: () => void;
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenInChapter?: DeepLinkCallbacks["onOpenInChapter"];
  onOpenDua?: DeepLinkCallbacks["onOpenDua"];
  onOpenLibrary?: DeepLinkCallbacks["onOpenLibrary"];
  onChanged?: () => void;
}> = ({
  visible,
  initialCollectionName = null,
  palette,
  onClose,
  onOpenAyah,
  onOpenInChapter,
  onOpenDua,
  onOpenLibrary,
  onChanged,
}) => {
    const [collections, setCollections] = useState<UserCollectionRow[]>([]);
    const [selectedCol, setSelectedCol] = useState<string | null>(initialCollectionName);
    const [items, setItems] = useState<UserBookmarkRow[]>([]);
    const [newName, setNewName] = useState("");
    const [editingCol, setEditingCol] = useState<string | null>(null);
    const [renameDraft, setRenameDraft] = useState("");
    const [customTitle, setCustomTitle] = useState("");
    const [customNote, setCustomNote] = useState("");

    const refresh = async (targetCol: string | null = selectedCol) => {
      const cols = await getCollectionsWithCounts();
      setCollections(cols);
      if (targetCol) {
        const list = await getCollectionItems(targetCol);
        setItems(list);
      }
      onChanged?.();
    };

    useEffect(() => {
      if (visible) {
        setSelectedCol(initialCollectionName ?? null);
        setEditingCol(null);
        refresh(initialCollectionName ?? null);
      }
    }, [visible, initialCollectionName]); // eslint-disable-line react-hooks/exhaustive-deps

    const openCollection = async (name: string) => {
      setSelectedCol(name);
      const list = await getCollectionItems(name);
      setItems(list);
    };

    const handleCreate = async () => {
      if (!newName.trim()) return;
      await createCollection(newName.trim());
      setNewName("");
      await refresh();
    };

    const handleAddCustomItem = async () => {
      if (!selectedCol || !customTitle.trim()) return;
      await addUserBookmark(
        "note",
        `custom:${Date.now()}`,
        customTitle.trim(),
        selectedCol,
        customNote.trim(),
        selectedCol
      );
      setCustomTitle("");
      setCustomNote("");
      await refresh();
    };

    return (
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <GlassBackground palette={palette}>
          <View style={[styles.header, { borderBottomColor: palette.glassBorder }]}>
            <TouchableOpacity
              onPress={() => {
                if (selectedCol) {
                  setSelectedCol(null);
                } else {
                  onClose();
                }
              }}
              style={{ padding: 6 }}
            >
              <Ionicons name="arrow-back" size={22} color={palette.text} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: palette.text, flex: 1 }]}>
              {selectedCol ? selectedCol : "Collections"}
            </Text>
          </View>

          {!selectedCol ? (
            <ScrollView contentContainerStyle={styles.scroll}>
              <GlassCard palette={palette} style={{ marginBottom: 14 }}>
                <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>
                  Create New Collection
                </Text>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                  <TextInput
                    value={newName}
                    onChangeText={setNewName}
                    placeholder="e.g. Friday Khutbah, Duas, Tafseer..."
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.textInput,
                      { color: palette.text, borderColor: palette.glassBorder, backgroundColor: palette.glassFill },
                    ]}
                  />
                  <GlassButton palette={palette} label="Create" primary onPress={handleCreate} />
                </View>
              </GlassCard>

              {collections.map((c) => (
                <GlassCard key={c.id} palette={palette} style={{ marginBottom: 10 }}>
                  {editingCol === c.name ? (
                    <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                      <TextInput
                        value={renameDraft}
                        onChangeText={setRenameDraft}
                        style={[
                          styles.textInput,
                          { color: palette.text, borderColor: palette.glassBorder },
                        ]}
                      />
                      <GlassButton
                        palette={palette}
                        label="Save"
                        primary
                        onPress={async () => {
                          await renameCollection(c.name, renameDraft);
                          setEditingCol(null);
                          await refresh();
                        }}
                      />
                    </View>
                  ) : (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => openCollection(c.name)}
                      style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
                    >
                      <View style={[styles.colIcon, { backgroundColor: palette.accentSoft }]}>
                        <Ionicons name="folder-open" size={20} color={palette.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: palette.text, fontWeight: "800", fontSize: 15 }}>
                          {c.name}
                        </Text>
                        <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                          {c.count} {c.count === 1 ? "saved item" : "saved items"}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingCol(c.name);
                          setRenameDraft(c.name);
                        }}
                        style={{ padding: 6 }}
                      >
                        <Ionicons name="pencil-outline" size={17} color={palette.cyan} />
                      </TouchableOpacity>
                      {c.name !== "Favorites" ? (
                        <TouchableOpacity
                          onPress={async () => {
                            await deleteCollection(c.name);
                            await refresh();
                          }}
                          style={{ padding: 6 }}
                        >
                          <Ionicons name="trash-outline" size={17} color={palette.danger} />
                        </TouchableOpacity>
                      ) : null}
                      <Ionicons name="chevron-forward" size={17} color={palette.textMuted} />
                    </TouchableOpacity>
                  )}
                </GlassCard>
              ))}
            </ScrollView>
          ) : (
            <ScrollView contentContainerStyle={styles.scroll}>
              <GlassCard palette={palette} style={{ marginBottom: 14 }}>
                <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 6 }}>
                  Quick Add Note / Reference to {selectedCol}
                </Text>
                <TextInput
                  value={customTitle}
                  onChangeText={setCustomTitle}
                  placeholder="Title (e.g. Surah Kahf Reminder)"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.textInput, { color: palette.text, borderColor: palette.glassBorder, marginBottom: 8 }]}
                />
                <TextInput
                  value={customNote}
                  onChangeText={setCustomNote}
                  placeholder="Details or Ayah/Hadith quote..."
                  placeholderTextColor={palette.textMuted}
                  multiline
                  style={[styles.textInput, { color: palette.text, borderColor: palette.glassBorder, minHeight: 56, marginBottom: 8 }]}
                />
                <GlassButton palette={palette} label="Add to Collection" primary onPress={handleAddCustomItem} />
              </GlassCard>

              {items.length === 0 ? (
                <GlassCard palette={palette}>
                  <Text style={{ color: palette.textMuted }}>
                    No items in &quot;{selectedCol}&quot; yet. Tap any Hadith, Ayah, Dua, or Library entry and choose &quot;Add to Collection&quot;.
                  </Text>
                </GlassCard>
              ) : (
                items.map((b) => (
                  <GlassCard key={b.id} palette={palette} style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <GlassPill
                        palette={palette}
                        label={`${b.item_type.toUpperCase()} · ${b.title}`}
                        active
                        color={palette.accent}
                      />
                      <TouchableOpacity
                        onPress={async () => {
                          await deleteUserBookmark(b.id);
                          await refresh();
                        }}
                      >
                        <Ionicons name="trash-outline" size={18} color={palette.danger} />
                      </TouchableOpacity>
                    </View>
                    {b.subtitle ? (
                      <Text style={{ color: palette.cyan, fontSize: 13, marginTop: 6 }}>{b.subtitle}</Text>
                    ) : null}
                    {b.note ? (
                      <Text style={{ color: palette.text, fontSize: 13, marginTop: 4 }}>{b.note}</Text>
                    ) : null}
                    {canOpenSavedItem(b.item_type, b.ref_key) ? (
                      <GlassButton
                        palette={palette}
                        label={openButtonLabel(b.item_type)}
                        primary={b.item_type === "ayah"}
                        style={{ marginTop: 8, alignSelf: "flex-start" }}
                        onPress={() =>
                          void openSavedItem(b.item_type, b.ref_key, b.title, onClose, {
                            onOpenAyah,
                            onOpenInChapter,
                            onOpenDua,
                            onOpenLibrary,
                          })
                        }
                      />
                    ) : null}
                  </GlassCard>
                ))
              )}
            </ScrollView>
          )}
          <AudioPlayerBar palette={palette} insideModal />
        </GlassBackground>
      </Modal>
    );
  };

export const BackupRestoreModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  onClose: () => void;
  onRestored?: () => void;
}> = ({ visible, palette, onClose, onRestored }) => {
  const [statusMsg, setStatusMsg] = useState("");
  const [pasteDraft, setPasteDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const handleBackupFile = async () => {
    setBusy(true);
    setStatusMsg("");
    try {
      const json = await exportBackupPayload();
      const stamp = new Date().toISOString().slice(0, 10);
      const dir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
      const uri = `${dir}Bayan_Backup_${stamp}.json`;
      await FileSystem.writeAsStringAsync(uri, json, { encoding: FileSystem.EncodingType.UTF8 });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/json",
          dialogTitle: "Save Bayan Backup File",
        });
        setStatusMsg(`Backup exported: Bayan_Backup_${stamp}.json`);
      } else {
        await Clipboard.setStringAsync(json);
        setStatusMsg("Backup copied to clipboard.");
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Backup failed");
    } finally {
      setBusy(false);
    }
  };

  const handleCopyBackup = async () => {
    setBusy(true);
    try {
      const json = await exportBackupPayload();
      await Clipboard.setStringAsync(json);
      setStatusMsg("Full JSON backup copied to clipboard.");
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = async () => {
    setBusy(true);
    setStatusMsg("");
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ["application/json", "text/plain", "*/*"],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) {
        setBusy(false);
        return;
      }
      const raw = await FileSystem.readAsStringAsync(res.assets[0].uri);
      const counts = await importBackupPayload(raw);
      setStatusMsg(
        `Restored ${counts.collections} collections, ${counts.bookmarks} bookmarks, ${counts.notes} notes, ${counts.lastRead} last-read markers.`
      );
      onRestored?.();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Restore failed");
    } finally {
      setBusy(false);
    }
  };

  const handleRestorePaste = async () => {
    if (!pasteDraft.trim()) return;
    setBusy(true);
    setStatusMsg("");
    try {
      const counts = await importBackupPayload(pasteDraft);
      setStatusMsg(
        `Restored ${counts.collections} collections, ${counts.bookmarks} bookmarks, ${counts.notes} notes.`
      );
      setPasteDraft("");
      onRestored?.();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Invalid backup JSON");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GlassBackground palette={palette}>
        <View style={[styles.header, { borderBottomColor: palette.glassBorder }]}>
          <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: palette.text }]}>Backup &amp; Restore Data</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <GlassCard palette={palette} style={{ marginBottom: 14 }}>
            <Text style={{ color: palette.text, fontWeight: "800", fontSize: 16 }}>
              Create Offline Backup
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 4, marginBottom: 12 }}>
              Exports all Collections, Bookmarks, Personal Notes, and Manual Last Read markers into a portable file.
            </Text>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              <GlassButton palette={palette} label="Export Backup File" primary onPress={handleBackupFile} />
              <GlassButton palette={palette} label="Copy JSON" onPress={handleCopyBackup} />
            </View>
          </GlassCard>

          <GlassCard palette={palette} style={{ marginBottom: 14 }}>
            <Text style={{ color: palette.text, fontWeight: "800", fontSize: 16 }}>
              Restore Backup
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 4, marginBottom: 12 }}>
              Pick a previously saved Bayan backup file or paste JSON below.
            </Text>
            <GlassButton palette={palette} label="Choose Backup File (.json)" primary onPress={handleRestoreFile} />
            <TextInput
              value={pasteDraft}
              onChangeText={setPasteDraft}
              multiline
              placeholder="Or paste backup JSON text here..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.textInput,
                {
                  color: palette.text,
                  borderColor: palette.glassBorder,
                  minHeight: 90,
                  marginTop: 12,
                  marginBottom: 10,
                  textAlignVertical: "top",
                },
              ]}
            />
            <GlassButton palette={palette} label="Restore from Pasted Text" onPress={handleRestorePaste} />
          </GlassCard>

          {busy ? <ActivityIndicator size="small" color={palette.accent} /> : null}

          {statusMsg ? (
            <GlassCard palette={palette}>
              <Text style={{ color: palette.accent, fontWeight: "700", fontSize: 13 }}>{statusMsg}</Text>
            </GlassCard>
          ) : null}
        </ScrollView>
      </GlassBackground>
    </Modal>
  );
};

export const PrayerQiblaModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  onClose: () => void;
}> = ({ visible, palette, onClose }) => {
  const [coords, setCoords] = useState<{ lat: number; lon: number; label: string }>({
    lat: 21.4225,
    lon: 39.8262,
    label: "Makkah (Default) — Tap Locate Me",
  });
  const [hanafi, setHanafi] = useState(true);
  const [heading, setHeading] = useState(0);
  const [times, setTimes] = useState<PrayerTimesResult>(() =>
    computePrayerTimes(21.4225, 39.8262, new Date(), true)
  );

  useEffect(() => {
    setTimes(computePrayerTimes(coords.lat, coords.lon, new Date(), hanafi));
  }, [coords, hanafi]);

  useEffect(() => {
    if (!visible) return;
    Magnetometer.setUpdateInterval(200);
    const sub = Magnetometer.addListener((data) => {
      const angle = Math.atan2(data.y, data.x) * (180 / Math.PI);
      setHeading(Math.round(((angle >= 0 ? angle : angle + 360) % 360)));
    });
    return () => sub.remove();
  }, [visible]);

  const locateMe = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const loc = await Location.getCurrentPositionAsync({});
      setCoords({
        lat: loc.coords.latitude,
        lon: loc.coords.longitude,
        label: `GPS: ${loc.coords.latitude.toFixed(3)}, ${loc.coords.longitude.toFixed(3)}`,
      });
    } catch {
      // ignore if sensor unavailable
    }
  };

  const qiblaDelta = (times.qiblaBearing - heading + 360) % 360;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GlassBackground palette={palette}>
        <View style={[styles.header, { borderBottomColor: palette.glassBorder }]}>
          <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: palette.text }]}>Prayer Times &amp; Qibla Compass</Text>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <GlassCard palette={palette} style={{ marginBottom: 14 }}>
            <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 13 }}>{getHijriDateString()}</Text>
            <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 4 }}>{coords.label}</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <GlassButton palette={palette} label="Locate Me (GPS)" primary onPress={locateMe} />
              <GlassPill
                palette={palette}
                label={hanafi ? "Asr: Hanafi" : "Asr: Shafi"}
                active
                color={palette.cyan}
                onPress={() => setHanafi((v) => !v)}
              />
            </View>
          </GlassCard>

          <GlassCard palette={palette} style={{ marginBottom: 14, alignItems: "center" }}>
            <Text style={{ color: palette.gold, fontWeight: "800", fontSize: 14, marginBottom: 10 }}>
              Qibla Direction: {times.qiblaBearing}° · Compass Heading: {heading}°
            </Text>
            <View
              style={[
                styles.compassRing,
                { borderColor: palette.accent, backgroundColor: palette.accentSoft },
              ]}
            >
              <Ionicons
                name="navigate"
                size={46}
                color={palette.gold}
                style={{ transform: [{ rotate: `${qiblaDelta}deg` }] }}
              />
            </View>
          </GlassCard>

          <GlassCard palette={palette}>
            {(
              [
                ["Fajr", times.fajr],
                ["Sunrise", times.sunrise],
                ["Dhuhr", times.dhuhr],
                ["Asr", times.asr],
                ["Maghrib", times.maghrib],
                ["Isha", times.isha],
              ] as const
            ).map(([name, val]) => (
              <View key={name} style={[styles.prayerRow, { borderBottomColor: palette.glassBorder }]}>
                <Text style={{ color: palette.text, fontWeight: "700", fontSize: 15 }}>{name}</Text>
                <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 15 }}>{val}</Text>
              </View>
            ))}
          </GlassCard>
        </ScrollView>
      </GlassBackground>
    </Modal>
  );
};

export const TasbeehModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  onClose: () => void;
}> = ({ visible, palette, onClose }) => {
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState(33);
  const [phrase, setPhrase] = useState("سُبْحَانَ اللّٰهِ");
  const phrases = ["سُبْحَانَ اللّٰهِ", "اَلْحَمْدُ لِلّٰهِ", "اَللّٰهُ اَكْبَرُ", "لَا إِلٰهَ إِلَّا اللّٰهُ", "أَسْتَغْفِرُ اللّٰهَ"];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GlassBackground palette={palette}>
        <View style={[styles.header, { borderBottomColor: palette.glassBorder }]}>
          <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: palette.text }]}>Digital Tasbeeh</Text>
        </View>
        <View style={[styles.scroll, { alignItems: "center", flex: 1, justifyContent: "center" }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, marginBottom: 20 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {phrases.map((p) => (
                <GlassPill key={p} palette={palette} label={p} active={phrase === p} color={palette.gold} onPress={() => setPhrase(p)} />
              ))}
            </View>
          </ScrollView>

          <Text style={{ color: palette.gold, fontSize: 32, marginBottom: 20 }}>{phrase}</Text>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setCount((c) => c + 1)}
            style={[styles.tasbeehOrb, { borderColor: palette.accentBright, backgroundColor: palette.accentSoft }]}
          >
            <Text style={{ color: palette.text, fontSize: 54, fontWeight: "900" }}>{count}</Text>
            <Text style={{ color: palette.textMuted, fontSize: 13 }}>Target: {target} · Tap to Count</Text>
          </TouchableOpacity>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 24 }}>
            <GlassPill palette={palette} label="33" active={target === 33} color={palette.cyan} onPress={() => setTarget(33)} />
            <GlassPill palette={palette} label="99" active={target === 99} color={palette.cyan} onPress={() => setTarget(99)} />
            <GlassPill palette={palette} label="100" active={target === 100} color={palette.cyan} onPress={() => setTarget(100)} />
            <GlassButton palette={palette} label="Reset" onPress={() => setCount(0)} />
          </View>
        </View>
      </GlassBackground>
    </Modal>
  );
};

export const BookmarksModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  onClose: () => void;
  onOpenAyah: (surah: number, ayah: number) => void;
  onOpenInChapter?: DeepLinkCallbacks["onOpenInChapter"];
  onOpenDua?: DeepLinkCallbacks["onOpenDua"];
  onOpenLibrary?: DeepLinkCallbacks["onOpenLibrary"];
}> = ({ visible, palette, onClose, onOpenAyah, onOpenInChapter, onOpenDua, onOpenLibrary }) => {
  const [tab, setTab] = useState<"bookmarks" | "notes" | "lastread">("bookmarks");
  const [items, setItems] = useState<UserBookmarkRow[]>([]);
  const [notes, setNotes] = useState<UserNoteRow[]>([]);
  const [lastReads, setLastReads] = useState<UserLastReadRow[]>([]);

  const load = async () => {
    const [bms, nts, lrs] = await Promise.all([
      getUserBookmarks(),
      getAllNotes(),
      getLastReadList(),
    ]);
    setItems(bms);
    setNotes(nts);
    setLastReads(lrs);
  };

  useEffect(() => {
    if (visible) load();
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GlassBackground palette={palette}>
        <View style={[styles.header, { borderBottomColor: palette.glassBorder }]}>
          <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: palette.text }]}>Bookmarks, Notes &amp; Last Read</Text>
        </View>

        <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 14, paddingTop: 10 }}>
          <GlassPill palette={palette} label={`Bookmarks (${items.length})`} active={tab === "bookmarks"} color={palette.accent} onPress={() => setTab("bookmarks")} />
          <GlassPill palette={palette} label={`Notes (${notes.length})`} active={tab === "notes"} color={palette.violet} onPress={() => setTab("notes")} />
          <GlassPill palette={palette} label={`Last Read (${lastReads.length})`} active={tab === "lastread"} color={palette.gold} onPress={() => setTab("lastread")} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {tab === "bookmarks" ? (
            items.length === 0 ? (
              <GlassCard palette={palette}>
                <Text style={{ color: palette.textMuted }}>
                  No bookmarks yet. Tap any Ayah, Hadith, or Dua to save it offline.
                </Text>
              </GlassCard>
            ) : (
              items.map((b) => (
                <GlassCard key={b.id} palette={palette} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <GlassPill
                      palette={palette}
                      label={`${b.collection_name} · ${b.title}`}
                      active
                      color={palette.accent}
                    />
                    <TouchableOpacity
                      onPress={async () => {
                        await deleteUserBookmark(b.id);
                        load();
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color={palette.danger} />
                    </TouchableOpacity>
                  </View>
                  {b.subtitle ? (
                    <Text style={{ color: palette.text, fontSize: 14, marginTop: 6 }}>{b.subtitle}</Text>
                  ) : null}
                  {b.note ? (
                    <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 4 }}>{b.note}</Text>
                  ) : null}
                  {canOpenSavedItem(b.item_type, b.ref_key) ? (
                    <GlassButton
                      palette={palette}
                      label={openButtonLabel(b.item_type)}
                      primary={b.item_type === "ayah"}
                      style={{ marginTop: 8, alignSelf: "flex-start" }}
                      onPress={() =>
                        void openSavedItem(b.item_type, b.ref_key, b.title, onClose, {
                          onOpenAyah,
                          onOpenInChapter,
                          onOpenDua,
                          onOpenLibrary,
                        })
                      }
                    />
                  ) : null}
                </GlassCard>
              ))
            )
          ) : null}

          {tab === "notes" ? (
            notes.length === 0 ? (
              <GlassCard palette={palette}>
                <Text style={{ color: palette.textMuted }}>
                  No notes yet. Open any Hadith or Dua menu and tap &quot;Create Note&quot;.
                </Text>
              </GlassCard>
            ) : (
              notes.map((n) => (
                <GlassCard key={n.id} palette={palette} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <GlassPill palette={palette} label={n.title} active color={palette.violet} />
                    <TouchableOpacity
                      onPress={async () => {
                        await deleteItemNote(n.id);
                        load();
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color={palette.danger} />
                    </TouchableOpacity>
                  </View>
                  <Text style={{ color: palette.text, fontSize: 14, marginTop: 8, lineHeight: 22 }}>{n.note}</Text>
                </GlassCard>
              ))
            )
          ) : null}

          {tab === "lastread" ? (
            lastReads.length === 0 ? (
              <GlassCard palette={palette}>
                <Text style={{ color: palette.textMuted }}>
                  No manual last-read markers yet. Tap &quot;Set Manual Last Read&quot; inside any Hadith or item.
                </Text>
              </GlassCard>
            ) : (
              lastReads.map((lr) => (
                <GlassCard key={lr.id} palette={palette} style={{ marginBottom: 10 }}>
                  <GlassPill palette={palette} label={lr.title} active color={palette.gold} />
                  {lr.subtitle ? (
                    <Text style={{ color: palette.textMuted, fontSize: 13, marginTop: 6 }}>{lr.subtitle}</Text>
                  ) : null}
                  {canOpenSavedItem(lr.item_type, lr.ref_key) ? (
                    <GlassButton
                      palette={palette}
                      label={openButtonLabel(lr.item_type)}
                      style={{ marginTop: 8, alignSelf: "flex-start" }}
                      onPress={() =>
                        void openSavedItem(lr.item_type, lr.ref_key, lr.title, onClose, {
                          onOpenAyah,
                          onOpenInChapter,
                          onOpenDua,
                          onOpenLibrary,
                        })
                      }
                    />
                  ) : null}
                </GlassCard>
              ))
            )
          ) : null}
        </ScrollView>
      </GlassBackground>
    </Modal>
  );
};

export const SettingsModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  themeMode: ThemeMode;
  trans1: string;
  tafseerTable: string;
  onChangeTheme: (m: ThemeMode) => void;
  onChangeDefaults: (t1: string, tf: string) => void;
  onOpenFeedback?: () => void;
  onOpenTour?: () => void;
  onClose: () => void;
}> = ({
  visible,
  palette,
  themeMode,
  trans1,
  tafseerTable,
  onChangeTheme,
  onChangeDefaults,
  onOpenFeedback,
  onOpenTour,
  onClose,
}) => {
    const [packs, setPacks] = useState<OfflinePackStatus[]>([]);
    const [downloadingKey, setDownloadingKey] = useState<OfflinePackKey | null>(null);
    const [downloadPct, setDownloadPct] = useState(0);
    const [packError, setPackError] = useState("");
    const [audioLang, setAudioLang] = useState<AudioSpeechLang>(() => getPreferredAudioLang());
    const [mlModels, setMlModels] = useState<OfflineTranslateLang[]>([]);
    const [dlLang, setDlLang] = useState<OfflineTranslateLang | null>(null);
    const [mlError, setMlError] = useState("");

    useEffect(() => subscribePreferredAudioLang(setAudioLang), []);

    const refreshPacks = () => {
      getOfflinePacksStatus().then(setPacks).catch(() => { });
      getDownloadedTranslationModels().then(setMlModels).catch(() => { });
    };

    useEffect(() => {
      if (visible) {
        setPackError("");
        refreshPacks();
      }
    }, [visible]);

    const handleDownloadPack = async (key: OfflinePackKey) => {
      if (downloadingKey) return;
      setPackError("");
      setDownloadingKey(key);
      setDownloadPct(0);
      try {
        await downloadOfflinePack(key, setDownloadPct);
        refreshPacks();
      } catch (e: unknown) {
        setPackError(e instanceof Error ? e.message : "Download failed");
      } finally {
        setDownloadingKey(null);
        setDownloadPct(0);
      }
    };

    return (
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <GlassBackground palette={palette}>
          <View style={[styles.header, { borderBottomColor: palette.glassBorder }]}>
            <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
              <Ionicons name="arrow-back" size={22} color={palette.text} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: palette.text }]}>Bayan Settings</Text>
          </View>
          <ScrollView contentContainerStyle={styles.scroll}>
            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 4 }}>Offline Data Packs</Text>
              <Text style={{ color: palette.textMuted, fontSize: 12, marginBottom: 10 }}>
                Zero auto-downloads: packs only download when you tap Download below.
              </Text>
              {packError ? (
                <Text style={{ color: palette.danger, fontSize: 12, marginBottom: 8 }}>{packError}</Text>
              ) : null}
              <View style={{ gap: 8 }}>
                {packs.map((pk) => {
                  const isBusy = downloadingKey === pk.key;
                  return (
                    <View
                      key={pk.key}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                        paddingVertical: 8,
                        paddingHorizontal: 10,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: palette.glassBorder,
                        backgroundColor: palette.glassFill,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: palette.text, fontWeight: "700", fontSize: 13 }}>{pk.label}</Text>
                        <Text style={{ color: palette.textMuted, fontSize: 11 }}>{pk.sizeMB} MB</Text>
                      </View>
                      {pk.downloaded ? (
                        <GlassPill palette={palette} label="Downloaded" active color={palette.accent} />
                      ) : (
                        <GlassButton
                          palette={palette}
                          label={isBusy ? `${downloadPct}%` : "Download"}
                          primary
                          onPress={() => void handleDownloadPack(pk.key)}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            </GlassCard>

            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 4 }}>Offline Text Translation Models (ML Kit)</Text>
              <Text style={{ color: palette.textMuted, fontSize: 12, marginBottom: 10 }}>
                Download ~30 MB models once to translate Science, Hadith Sharh, and Usool into Urdu, Hindi, or English offline.
              </Text>
              {mlError ? (
                <Text style={{ color: palette.danger, fontSize: 12, marginBottom: 8 }}>{mlError}</Text>
              ) : null}
              <View style={{ gap: 8 }}>
                {([
                  { code: "ar", label: "Arabic (عربي)" },
                  { code: "ur", label: "Urdu (اردو)" },
                  { code: "hi", label: "Hindi (हिंदी)" },
                  { code: "en", label: "English" },
                ] as { code: OfflineTranslateLang; label: string }[]).map((m) => {
                  const hasModel = mlModels.includes(m.code);
                  const busy = dlLang === m.code;
                  return (
                    <View
                      key={m.code}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                        paddingVertical: 8,
                        paddingHorizontal: 10,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: palette.glassBorder,
                        backgroundColor: palette.glassFill,
                      }}
                    >
                      <Text style={{ color: palette.text, fontWeight: "700", fontSize: 13, flex: 1 }}>
                        {m.label}
                      </Text>
                      {hasModel ? (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <GlassPill palette={palette} label="Ready ✓" active color={palette.accent} />
                          <TouchableOpacity
                            onPress={() => {
                              void deleteTranslationModel(m.code).then(() => refreshPacks());
                            }}
                          >
                            <Ionicons name="trash-outline" size={16} color={palette.textMuted} />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <GlassButton
                          palette={palette}
                          label={busy ? "..." : isOfflineTranslatorNativeAvailable() ? "Download" : "APK Only"}
                          primary={isOfflineTranslatorNativeAvailable()}
                          onPress={() => {
                            if (dlLang) return;
                            setMlError("");
                            setDlLang(m.code);
                            downloadTranslationModel(m.code)
                              .then(() => refreshPacks())
                              .catch((err) => setMlError(err instanceof Error ? err.message : "Download failed"))
                              .finally(() => setDlLang(null));
                          }}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            </GlassCard>

            {/* Translation & Data Accuracy Disclaimer + Feedback + Quick Tour */}
            <GlassCard palette={palette} style={{ marginBottom: 14, borderColor: palette.gold }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <Ionicons name="warning-outline" size={18} color={palette.gold} />
                <Text style={{ color: palette.gold, fontWeight: "800", fontSize: 13.5 }}>
                  Translation &amp; Data Accuracy Notice
                </Text>
              </View>
              <Text style={{ color: palette.text, fontSize: 12.5, lineHeight: 19 }}>
                Offline AI text translations (Urdu / Hindi / English) and compiled books or Q&amp;A datasets may occasionally contain translation or data mistakes. For important religious rulings, please verify with the original Arabic text or qualified scholars.
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 12, lineHeight: 18, marginTop: 4 }}>
                If you spot any error in translation, text, or references, please let us know through Feedback so we can fix it!
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                {onOpenFeedback ? (
                  <GlassButton
                    palette={palette}
                    label="Send Feedback / Report Mistake"
                    primary
                    onPress={() => {
                      onClose();
                      onOpenFeedback();
                    }}
                  />
                ) : null}
                {onOpenTour ? (
                  <GlassButton
                    palette={palette}
                    label="Replay App Tour"
                    onPress={() => {
                      onClose();
                      onOpenTour();
                    }}
                  />
                ) : null}
              </View>
            </GlassCard>

            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>Glassmorphism Theme</Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <GlassPill
                  palette={palette}
                  label="Midnight Slate Glass"
                  active={themeMode === "radiant"}
                  color={palette.accent}
                  onPress={() => onChangeTheme("radiant")}
                />
                <GlassPill
                  palette={palette}
                  label="Bright Daylight Glass"
                  active={themeMode === "daylight"}
                  color={palette.cyan}
                  onPress={() => onChangeTheme("daylight")}
                />
              </View>
            </GlassCard>

            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>Default Offline Audio Language</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {(["ur", "hi", "en"] as AudioSpeechLang[]).map((l) => (
                  <GlassPill
                    key={l}
                    palette={palette}
                    label={l === "ur" ? "Urdu (اردو)" : l === "hi" ? "Hindi (हिंदी)" : "English"}
                    active={audioLang === l}
                    color={palette.cyan}
                    onPress={() => setPreferredAudioLang(l)}
                  />
                ))}
              </View>
            </GlassCard>

            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>Default Primary Translation (UR / HI / EN)</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {TRANSLATIONS.map((t) => (
                  <GlassPill
                    key={t.col}
                    palette={palette}
                    label={t.col}
                    active={trans1 === t.col}
                    color={palette.accent}
                    onPress={() => onChangeDefaults(t.col, tafseerTable)}
                  />
                ))}
              </View>
            </GlassCard>

            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>Default Tafseer</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {TAFSEERS.map((tf) => (
                  <GlassPill
                    key={tf.table}
                    palette={palette}
                    label={tf.name}
                    active={tafseerTable === tf.table}
                    color={palette.violet}
                    onPress={() => onChangeDefaults(trans1, tf.table)}
                  />
                ))}
              </View>
            </GlassCard>

            {/* Sadaqah Jariyah Card */}
            <GlassCard palette={palette} style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <Ionicons name="heart" size={18} color={palette.accent} />
                <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 14 }}>
                  Built as Sadaqah Jariyah (صدقہ جاریہ)
                </Text>
              </View>
              <Text
                style={{
                  color: palette.text,
                  fontSize: 15,
                  lineHeight: 26,
                  textAlign: "right",
                  writingDirection: "rtl",
                  marginBottom: 6,
                }}
              >
                رسول اللہ ﷺ نے فرمایا: جب انسان مر جاتا ہے تو تین اعمال کے علاوہ تمام اعمال منقطع ہو جاتے ہیں: صدقہ جاریہ، یا وہ علم جس سے نفع اٹھایا جائے، یا نیک اولاد جو اس کے لیے دعا کرے۔
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: 12, lineHeight: 18 }}>
                &quot;When a person dies, all their deeds come to an end except three: Sadaqah Jariyah (ongoing charity), beneficial knowledge, or a righteous child who prays for them.&quot;
              </Text>
              <Text style={{ color: palette.gold, fontSize: 12, fontWeight: "800", marginTop: 8 }}>
                Sahih Muslim · Hadith #4223 (also Tirmidhi #1376, Abu Dawud #2880, Nasa&apos;i #3681)
              </Text>
            </GlassCard>

            {/* Developer Info Footer */}
            <GlassCard palette={palette}>
              <Text style={{ color: palette.textMuted, fontSize: 11, fontWeight: "700", marginBottom: 4 }}>
                DEVELOPED BY
              </Text>
              <Text style={{ color: palette.text, fontSize: 18, fontWeight: "800", marginBottom: 10 }}>
                Mohd Sameer
              </Text>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <TouchableOpacity
                  onPress={() => Linking.openURL("https://www.linkedin.com/in/sameer-malik-67ab45217/")}
                  style={[styles.socialIconBtn, { backgroundColor: palette.accentSoft, borderColor: palette.accent }]}
                >
                  <Ionicons name="logo-linkedin" size={22} color="#0A66C2" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => Linking.openURL("http://github.com/sameer-Malik20")}
                  style={[styles.socialIconBtn, { backgroundColor: palette.glassFill, borderColor: palette.glassBorder }]}
                >
                  <Ionicons name="logo-github" size={22} color={palette.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => Linking.openURL("mailto:sameermalik63901@gmail.com")}
                  style={[styles.socialIconBtn, { backgroundColor: palette.goldSoft, borderColor: palette.gold }]}
                >
                  <Ionicons name="mail" size={21} color={palette.gold} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => Linking.openURL("mailto:sameermalik63901@gmail.com")}
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <Ionicons name="mail-outline" size={15} color={palette.cyan} />
                <Text style={{ color: palette.cyan, fontSize: 13, fontWeight: "700" }}>
                  sameermalik63901@gmail.com
                </Text>
              </TouchableOpacity>
            </GlassCard>
          </ScrollView>
        </GlassBackground>
      </Modal>
    );
  };

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  title: { fontSize: 17, fontWeight: "800" },
  scroll: { padding: 14, paddingBottom: 40 },
  arabic: { fontSize: 22, lineHeight: 38, textAlign: "right", writingDirection: "rtl", marginTop: 6 },
  urdu: { fontSize: 16, lineHeight: 30, textAlign: "right", writingDirection: "rtl", marginTop: 6 },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  colIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  compassRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  prayerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  tasbeehOrb: {
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  socialIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
