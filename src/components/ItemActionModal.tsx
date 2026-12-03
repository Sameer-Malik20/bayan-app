import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import { Ionicons } from "@expo/vector-icons";
import { ThemePalette } from "../theme/tokens";
import {
  addUserBookmark,
  createCollection,
  getCollectionsWithCounts,
  getItemNote,
  isItemBookmarked,
  saveItemNote,
  setManualLastRead,
  toggleUserBookmark,
  UserCollectionRow,
} from "../db/database";
import { GlassButton, GlassCard, GlassPill } from "./Glass";
import { BayanLogo } from "./BayanLogo";
import { FadeSlideIn } from "./AnimatedViews";
import { speakUrduText } from "../services/urduSpeech";

export interface ActionableItem {
  itemType: "hadith" | "dua" | "seerah" | "fiqh" | "usool" | "sharh" | "rijal" | "istilahat" | "tareekh" | "hayatussahaba" | "deeniyat" | "poetry" | "ayah";
  refKey: string;
  title: string;
  subtitle: string;
  originalText?: string;
  translationText?: string;
  urduSpeechText?: string;
  extraText?: string;
  bookTable?: string;
  chapterId?: number;
  chapterTitle?: string | null;
}

export const ItemActionModal: React.FC<{
  visible: boolean;
  item: ActionableItem | null;
  palette: ThemePalette;
  arabicFontFamily?: string;
  urduFontFamily?: string;
  onClose: () => void;
  onNotify?: (msg: string) => void;
  onOpenInChapter?: (bookTable: string, chapterId: number, chapterTitle: string | null) => void;
}> = ({
  visible,
  item,
  palette,
  arabicFontFamily,
  urduFontFamily,
  onClose,
  onNotify,
  onOpenInChapter,
}) => {
    const [subView, setSubView] = useState<"menu" | "collection" | "note" | "image">("menu");
    const [collections, setCollections] = useState<UserCollectionRow[]>([]);
    const [newCollectionName, setNewCollectionName] = useState("");
    const [pendingCollection, setPendingCollection] = useState<string | null>(null);
    const [collectionNoteDraft, setCollectionNoteDraft] = useState("");
    const [noteDraft, setNoteDraft] = useState("");
    const [bookmarked, setBookmarked] = useState(false);
    const [busy, setBusy] = useState(false);
    const shotRef = useRef<View | null>(null);

    useEffect(() => {
      if (!visible || !item) return;
      setSubView("menu");
      setNewCollectionName("");
      setPendingCollection(null);
      setCollectionNoteDraft("");
      getCollectionsWithCounts().then(setCollections).catch(() => { });
      getItemNote(item.itemType, item.refKey).then(setNoteDraft).catch(() => setNoteDraft(""));
      isItemBookmarked(item.itemType, item.refKey).then(setBookmarked).catch(() => setBookmarked(false));
    }, [visible, item]);

    if (!item) return null;

    const fullText = [
      item.title,
      item.subtitle,
      item.originalText,
      item.translationText,
      item.extraText,
    ]
      .filter(Boolean)
      .join("\n\n");

    const done = (msg: string) => {
      onNotify?.(msg);
      onClose();
    };

    const handleCopy = async (kind: "translation" | "original" | "full") => {
      const val =
        kind === "original"
          ? item.originalText || item.translationText || item.title
          : kind === "translation"
            ? item.translationText || item.extraText || item.title
            : fullText;
      await Clipboard.setStringAsync(val);
      done(
        kind === "original"
          ? "Original text copied"
          : kind === "translation"
            ? "Translation copied"
            : "Full text copied"
      );
    };

    const handleShareText = async () => {
      await Share.share({ message: `${fullText}\n\n— Bayan (بَيَان)` });
    };

    const handleCaptureImage = async () => {
      if (!shotRef.current) return;
      setBusy(true);
      try {
        const uri = await captureRef(shotRef.current, {
          format: "png",
          quality: 0.95,
        });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, {
            mimeType: "image/png",
            dialogTitle: item.title,
          });
        } else {
          await Share.share({ url: uri, message: item.title });
        }
        onNotify?.("Image ready to share");
      } catch {
        onNotify?.("Could not generate image on this device");
      } finally {
        setBusy(false);
      }
    };

    const handleBookmark = async () => {
      const savedNow = await toggleUserBookmark(
        item.itemType,
        item.refKey,
        item.title,
        item.subtitle,
        (item.translationText || item.originalText || "").slice(0, 160),
        "Favorites"
      );
      setBookmarked(savedNow);
      done(savedNow ? "Saved to Bookmarks" : "Removed from Bookmarks");
    };

    const handleManualLastRead = async () => {
      const slotKey = item.itemType === "hadith" ? "hadith_manual" : `${item.itemType}_manual`;
      await setManualLastRead(slotKey, item.itemType, item.refKey, item.title, item.subtitle);
      done("Set as Manual Last Read");
    };

    const handleAddToCollection = async (colName: string, optionalNote = "") => {
      const preview = (item.translationText || item.originalText || "").slice(0, 160);
      const cleanOpt = optionalNote.trim();
      const noteBody = cleanOpt
        ? `Note: ${cleanOpt}${preview ? `\n\n${preview}` : ""}`
        : preview;
      await addUserBookmark(
        item.itemType,
        item.refKey,
        item.title,
        item.subtitle,
        noteBody,
        colName
      );
      done(cleanOpt ? `Added to "${colName}" with note` : `Added to "${colName}"`);
    };

    const handleCreateAndSelect = async () => {
      const name = newCollectionName.trim();
      if (!name) return;
      await createCollection(name);
      getCollectionsWithCounts().then(setCollections).catch(() => { });
      setNewCollectionName("");
      setPendingCollection(name);
    };

    const handleSaveNote = async () => {
      await saveItemNote(item.itemType, item.refKey, item.title, noteDraft);
      done("Study note saved");
    };

    const canOpenChapter =
      item.itemType === "hadith" &&
      Boolean(item.bookTable) &&
      typeof item.chapterId === "number" &&
      Boolean(onOpenInChapter);

    const actionRows: {
      key: string;
      icon: keyof typeof Ionicons.glyphMap;
      label: string;
      color: string;
      show?: boolean;
      onPress: () => void;
    }[] = [
        {
          key: "open_chapter",
          icon: "folder-open-outline",
          label: "Open in Chapter",
          color: palette.accent,
          show: canOpenChapter,
          onPress: () => {
            if (item.bookTable && typeof item.chapterId === "number") {
              onClose();
              onOpenInChapter?.(item.bookTable, item.chapterId, item.chapterTitle ?? item.subtitle);
            }
          },
        },
        {
          key: "listen_urdu",
          icon: "volume-high-outline",
          label: "Listen (Urdu Audio)",
          color: palette.cyan,
          show: Boolean(item.urduSpeechText || item.translationText),
          onPress: async () => {
            const txt = item.urduSpeechText || item.translationText || "";
            onClose();
            await speakUrduText(`${item.itemType}:${item.refKey}`, item.title, txt);
          },
        },
        {
          key: "last_read",
          icon: "flag-outline",
          label: "Set Manual Last Read",
          color: palette.gold,
          onPress: handleManualLastRead,
        },
        {
          key: "collection",
          icon: "albums-outline",
          label: "Add to Collection",
          color: palette.cyan,
          onPress: () => setSubView("collection"),
        },
        {
          key: "bookmark",
          icon: bookmarked ? "bookmark" : "bookmark-outline",
          label: bookmarked ? "Bookmarked ✓ (Tap to Remove)" : "Save Bookmark",
          color: palette.gold,
          onPress: handleBookmark,
        },
        {
          key: "note",
          icon: "create-outline",
          label: noteDraft ? "Edit Note" : "Create Note",
          color: palette.violet,
          onPress: () => setSubView("note"),
        },
        {
          key: "copy_trans",
          icon: "copy-outline",
          label: "Copy Translation",
          color: palette.cyan,
          show: Boolean(item.translationText),
          onPress: () => handleCopy("translation"),
        },
        {
          key: "copy_orig",
          icon: "language-outline",
          label: "Copy Original (Arabic)",
          color: palette.accent,
          show: Boolean(item.originalText),
          onPress: () => handleCopy("original"),
        },
        {
          key: "copy_full",
          icon: "document-text-outline",
          label: item.itemType === "hadith" ? "Copy Full Hadith" : "Copy Full Text",
          color: palette.text,
          onPress: () => handleCopy("full"),
        },
        {
          key: "share_text",
          icon: "share-social-outline",
          label: "Share as Text",
          color: palette.accentBright,
          onPress: handleShareText,
        },
        {
          key: "share_image",
          icon: "image-outline",
          label: "Share as Image",
          color: palette.gold,
          onPress: () => setSubView("image"),
        },
      ];

    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
          <GlassCard palette={palette} variant="inset" style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.accent, fontSize: 11, fontWeight: "700" }}>
                  {item.itemType.toUpperCase()} OPTIONS
                </Text>
                <Text style={{ color: palette.text, fontSize: 15, fontWeight: "800" }} numberOfLines={1}>
                  {item.title}
                </Text>
              </View>
              {subView !== "menu" ? (
                <TouchableOpacity
                  onPress={() => {
                    if (subView === "collection" && pendingCollection) {
                      setPendingCollection(null);
                    } else {
                      setPendingCollection(null);
                      setSubView("menu");
                    }
                  }}
                  style={styles.iconBtn}
                >
                  <Ionicons name="arrow-back" size={18} color={palette.text} />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
                <Ionicons name="close" size={18} color={palette.textMuted} />
              </TouchableOpacity>
            </View>

            {subView === "menu" ? (
              <FadeSlideIn triggerKey={`menu-${item.refKey}`}>
                <ScrollView style={{ maxHeight: 420 }}>
                  {actionRows
                    .filter((r) => r.show !== false)
                    .map((row) => (
                      <TouchableOpacity
                        key={row.key}
                        onPress={row.onPress}
                        style={[styles.menuRow, { borderBottomColor: palette.glassBorder }]}
                      >
                        <View style={[styles.menuIconBox, { backgroundColor: `${row.color}20` }]}>
                          <Ionicons name={row.icon} size={18} color={row.color} />
                        </View>
                        <Text style={{ color: palette.text, fontSize: 14, fontWeight: "700", flex: 1 }}>
                          {row.label}
                        </Text>
                        <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
                      </TouchableOpacity>
                    ))}
                </ScrollView>
              </FadeSlideIn>
            ) : null}

            {subView === "collection" ? (
              pendingCollection ? (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <Text style={{ color: palette.text, fontSize: 13, fontWeight: "800" }}>
                      Collection: &quot;{pendingCollection}&quot;
                    </Text>
                    <TouchableOpacity onPress={() => setPendingCollection(null)}>
                      <Text style={{ color: palette.cyan, fontSize: 12, fontWeight: "700" }}>Change</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                    Optional note for this saved item (leave blank to skip):
                  </Text>
                  <TextInput
                    value={collectionNoteDraft}
                    onChangeText={setCollectionNoteDraft}
                    multiline
                    numberOfLines={4}
                    placeholder="Optional note (e.g. reason saved, reference, reminder)..."
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.noteBox,
                      { color: palette.text, borderColor: palette.glassBorder, backgroundColor: palette.glassFill },
                    ]}
                  />
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <GlassButton
                      palette={palette}
                      label={collectionNoteDraft.trim() ? "Save with Note" : "Add to Collection"}
                      primary
                      style={{ flex: 1 }}
                      onPress={() => void handleAddToCollection(pendingCollection, collectionNoteDraft)}
                    />
                  </View>
                </View>
              ) : (
                <View style={{ gap: 10 }}>
                  <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                    Select a collection (then add an optional note):
                  </Text>
                  <View style={styles.rowGap}>
                    <TextInput
                      value={newCollectionName}
                      onChangeText={setNewCollectionName}
                      placeholder="New collection name..."
                      placeholderTextColor={palette.textMuted}
                      style={[
                        styles.input,
                        { color: palette.text, borderColor: palette.glassBorder, backgroundColor: palette.glassFill },
                      ]}
                    />
                    <GlassButton palette={palette} label="Create" primary onPress={handleCreateAndSelect} />
                  </View>
                  <ScrollView style={{ maxHeight: 240 }}>
                    {collections.map((col) => (
                      <TouchableOpacity
                        key={col.id}
                        onPress={() => setPendingCollection(col.name)}
                        style={[styles.menuRow, { borderBottomColor: palette.glassBorder }]}
                      >
                        <Ionicons name="folder-outline" size={18} color={palette.cyan} />
                        <Text style={{ color: palette.text, fontWeight: "700", flex: 1, marginLeft: 10 }}>
                          {col.name}
                        </Text>
                        <GlassPill palette={palette} label={`${col.count}`} color={palette.accent} />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )
            ) : null}

            {subView === "note" ? (
              <View style={{ gap: 10 }}>
                <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                  Offline personal note for {item.title}:
                </Text>
                <TextInput
                  value={noteDraft}
                  onChangeText={setNoteDraft}
                  multiline
                  numberOfLines={5}
                  placeholder="Write study reflection, chain note, or reminder..."
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.noteBox,
                    { color: palette.text, borderColor: palette.glassBorder, backgroundColor: palette.glassFill },
                  ]}
                />
                <GlassButton palette={palette} label="Save Note" primary onPress={handleSaveNote} />
              </View>
            ) : null}

            {subView === "image" ? (
              <ScrollView style={{ maxHeight: 440 }}>
                <View ref={shotRef} collapsable={false} style={styles.shareCard}>
                  <View style={styles.shareCardTop}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <BayanLogo size={28} />
                      <Text style={styles.shareBrand}>Bayan · بَيَان</Text>
                    </View>
                    <Text style={styles.shareRef}>{item.title}</Text>
                  </View>
                  {item.subtitle ? (
                    <Text style={[styles.shareSub, { fontFamily: urduFontFamily }]}>{item.subtitle}</Text>
                  ) : null}
                  {item.originalText ? (
                    <Text style={[styles.shareArabic, { fontFamily: arabicFontFamily }]}>
                      {item.originalText.slice(0, 420)}
                    </Text>
                  ) : null}
                  {item.translationText ? (
                    <Text style={[styles.shareTrans, { fontFamily: urduFontFamily }]}>
                      {item.translationText.slice(0, 520)}
                    </Text>
                  ) : null}
                  <Text style={styles.shareFooter}>100% Offline Quran · Hadith · Tafseer</Text>
                </View>

                <View style={{ marginTop: 12, gap: 8 }}>
                  {busy ? (
                    <ActivityIndicator size="small" color={palette.accent} />
                  ) : (
                    <GlassButton palette={palette} label="Export & Share PNG Image" primary onPress={handleCaptureImage} />
                  )}
                </View>
              </ScrollView>
            ) : null}
          </GlassCard>
        </View>
      </Modal>
    );
  };

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(5, 10, 24, 0.72)",
    justifyContent: "flex-end",
    padding: 12,
    paddingBottom: 24,
  },
  sheet: {
    maxHeight: "88%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  iconBtn: {
    padding: 6,
    borderRadius: 10,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  menuIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rowGap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  noteBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 110,
    textAlignVertical: "top",
    fontSize: 14,
  },
  shareCard: {
    backgroundColor: "#0B162C",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.45)",
  },
  shareCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  shareBrand: {
    color: "#F8FAFC",
    fontWeight: "800",
    fontSize: 13,
  },
  shareRef: {
    color: "#F59E0B",
    fontWeight: "800",
    fontSize: 12,
  },
  shareSub: {
    color: "#38BDF8",
    fontSize: 12,
    textAlign: "right",
    marginBottom: 8,
  },
  shareArabic: {
    color: "#FFFFFF",
    fontSize: 20,
    lineHeight: 34,
    textAlign: "right",
    writingDirection: "rtl",
    marginBottom: 10,
  },
  shareTrans: {
    color: "#E2E8F0",
    fontSize: 15,
    lineHeight: 26,
    textAlign: "right",
    writingDirection: "rtl",
  },
  shareFooter: {
    color: "#10B981",
    fontSize: 10,
    fontWeight: "700",
    marginTop: 12,
    textAlign: "center",
  },
});
