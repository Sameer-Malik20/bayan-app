import React, { useCallback, useEffect, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemePalette } from "../theme/tokens";
import {
  FeedbackCategory,
  submitUserFeedback,
} from "../services/feedbackService";
import {
  getUserFeedbackLogs,
  saveUserFeedbackLog,
  UserFeedbackRow,
} from "../db/database";
import { GlassBackground, GlassButton, GlassCard, GlassPill } from "./Glass";
import { useResponsive } from "../utils/responsive";

const CATEGORIES: FeedbackCategory[] = [
  "Feature Suggestion",
  "Suggest New Q&A Question",
  "Quran / Hadith Correction",
  "Bug Report",
  "General Feedback",
];

export const FeedbackModal: React.FC<{
  visible: boolean;
  palette: ThemePalette;
  onClose: () => void;
}> = ({ visible, palette, onClose }) => {
  const insets = useSafeAreaInsets();
  const resp = useResponsive();

  const [category, setCategory] = useState<FeedbackCategory>("Feature Suggestion");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [history, setHistory] = useState<UserFeedbackRow[]>([]);

  const loadHistory = useCallback(async () => {
    try {
      const rows = await getUserFeedbackLogs();
      setHistory(rows);
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      setStatusMsg("");
      void loadHistory();
    }
  }, [visible, loadHistory]);

  const handleSubmit = async () => {
    if (!message.trim()) {
      setStatusMsg("Please enter your message or suggestion first.");
      return;
    }
    setSubmitting(true);
    setStatusMsg("");
    try {
      const res = await submitUserFeedback({ category, rating, message, contact });
      await saveUserFeedbackLog(
        category,
        rating,
        message.trim(),
        contact.trim(),
        res.mode === "google_form" ? "Sent" : "Sent / Local Log"
      );
      setStatusMsg(res.note);
      setMessage("");
      void loadHistory();
    } catch (err) {
      await saveUserFeedbackLog(category, rating, message.trim(), contact.trim(), "Saved Offline");
      setStatusMsg(
        err instanceof Error
          ? `Saved offline (${err.message}). We preserved it in your feedback log below.`
          : "Saved offline in your local feedback log."
      );
      void loadHistory();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GlassBackground palette={palette}>
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 14), borderBottomColor: palette.glassBorder }]}>
          <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
            <Ionicons name="arrow-back" size={22} color={palette.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontSize: 18, fontWeight: "900" }}>
              Feedback & Suggestions
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 11.5 }}>
              Help improve Bayan · Suggest Q&As, features, or report issues
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: resp.horizontalPad, paddingBottom: Math.max(insets.bottom, 24) + 24 }}>
          <View style={{ maxWidth: resp.maxContentWidth, width: "100%", alignSelf: "center" }}>
            <GlassCard palette={palette} style={{ marginBottom: 12 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>
                1. Experience Rating
              </Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity key={star} onPress={() => setRating(star)} style={{ padding: 4 }}>
                    <Ionicons
                      name={star <= rating ? "star" : "star-outline"}
                      size={28}
                      color={star <= rating ? palette.gold : palette.textMuted}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </GlassCard>

            <GlassCard palette={palette} style={{ marginBottom: 12 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>
                2. Feedback Category
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
                {CATEGORIES.map((c) => (
                  <GlassPill
                    key={c}
                    palette={palette}
                    label={c}
                    active={category === c}
                    color={palette.accent}
                    onPress={() => setCategory(c)}
                  />
                ))}
              </View>
            </GlassCard>

            <GlassCard palette={palette} style={{ marginBottom: 12 }}>
              <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>
                3. Your Message / Question Suggestion
              </Text>
              <TextInput
                value={message}
                onChangeText={setMessage}
                multiline
                numberOfLines={4}
                placeholder="Write your feedback, suggestion, or new Non-Muslim Q&A topic here (EN / Urdu)..."
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.textArea,
                  {
                    color: palette.text,
                    borderColor: palette.glassBorder,
                    backgroundColor: palette.glassFill,
                  },
                ]}
              />

              <Text style={{ color: palette.textMuted, fontSize: 12, marginTop: 10, marginBottom: 6 }}>
                Your Name or Email (Optional)
              </Text>
              <TextInput
                value={contact}
                onChangeText={setContact}
                placeholder="e.g. name@example.com (optional)"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.singleInput,
                  {
                    color: palette.text,
                    borderColor: palette.glassBorder,
                    backgroundColor: palette.glassFill,
                  },
                ]}
              />

              {statusMsg ? (
                <Text style={{ color: palette.accent, fontSize: 12.5, fontWeight: "700", marginTop: 10 }}>
                  {statusMsg}
                </Text>
              ) : null}

              <View style={{ marginTop: 14 }}>
                <GlassButton
                  palette={palette}
                  label={submitting ? "Submitting..." : "Submit Feedback"}
                  primary
                  onPress={() => void handleSubmit()}
                />
              </View>
            </GlassCard>

            {history.length > 0 ? (
              <GlassCard palette={palette}>
                <Text style={{ color: palette.text, fontWeight: "800", marginBottom: 8 }}>
                  Recent Submitted Feedback
                </Text>
                {history.map((h) => (
                  <View
                    key={h.id}
                    style={{
                      paddingVertical: 8,
                      borderTopWidth: 1,
                      borderTopColor: palette.glassBorder,
                    }}
                  >
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <Text style={{ color: palette.gold, fontSize: 12, fontWeight: "700" }}>
                        {h.category} · {"★".repeat(h.rating)}
                      </Text>
                      <Text style={{ color: palette.accent, fontSize: 11, fontWeight: "700" }}>
                        {h.status}
                      </Text>
                    </View>
                    <Text style={{ color: palette.text, fontSize: 13, marginTop: 3 }}>{h.message}</Text>
                  </View>
                ))}
              </GlassCard>
            ) : null}
          </View>
        </ScrollView>
      </GlassBackground>
    </Modal>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  textArea: {
    minHeight: 110,
    textAlignVertical: "top",
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 13.5,
  },
  singleInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
});
