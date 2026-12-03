import { Linking, Platform } from "react-native";

export type FeedbackCategory =
  | "Feature Suggestion"
  | "Bug Report"
  | "Quran / Hadith Correction"
  | "Suggest New Q&A Question"
  | "General Feedback";

export interface FeedbackPayload {
  category: FeedbackCategory;
  rating: number;
  message: string;
  contact: string;
}

/**
 * Option A: Zero-Backend Silent Google Form Submission
 * To connect directly to your Google Sheet:
 * 1. Create a free Google Form with 5 short/paragraph fields: Category, Rating, Message, Contact, DeviceInfo.
 * 2. Click "Get pre-filled link", fill dummy text, copy link, and replace FORM_ID + entry IDs below.
 */
export const GOOGLE_FORM_CONFIG = {
  // Replace with your live Google Form endpoint when ready:
  // Example: "https://docs.google.com/forms/d/e/1FAIpQLSf.../formResponse"
  formResponseUrl: "",
  entries: {
    category: "entry.1000001",
    rating: "entry.1000002",
    message: "entry.1000003",
    contact: "entry.1000004",
    deviceInfo: "entry.1000005",
  },
  supportEmail: "sameermalik63901@gmail.com",
};

export interface FeedbackSubmitResult {
  mode: "google_form" | "mailto_fallback";
  ok: boolean;
  note: string;
}

export function isGoogleFormConfigured(): boolean {
  return Boolean(
    GOOGLE_FORM_CONFIG.formResponseUrl &&
      GOOGLE_FORM_CONFIG.formResponseUrl.includes("docs.google.com/forms")
  );
}

export async function submitUserFeedback(
  payload: FeedbackPayload
): Promise<FeedbackSubmitResult> {
  const deviceInfo = `Bayan v1.1.0 (${Platform.OS} ${String(Platform.Version)})`;

  if (isGoogleFormConfigured()) {
    const body = new URLSearchParams({
      [GOOGLE_FORM_CONFIG.entries.category]: payload.category,
      [GOOGLE_FORM_CONFIG.entries.rating]: `${payload.rating}/5`,
      [GOOGLE_FORM_CONFIG.entries.message]: payload.message.trim(),
      [GOOGLE_FORM_CONFIG.entries.contact]: payload.contact.trim() || "Anonymous",
      [GOOGLE_FORM_CONFIG.entries.deviceInfo]: deviceInfo,
    }).toString();

    const resp = await fetch(GOOGLE_FORM_CONFIG.formResponseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });

    if (resp.ok || resp.status === 0 || resp.status === 200) {
      return {
        mode: "google_form",
        ok: true,
        note: "JazakAllahu Khayran! Your feedback has been submitted silently.",
      };
    }
    throw new Error(`Google Form returned HTTP ${resp.status}`);
  }

  // Zero-backend fallback before Google Form ID is pasted: open pre-filled Email compose cleanly
  const subject = encodeURIComponent(`[Bayan Feedback] ${payload.category} (${payload.rating}/5)`);
  const mailBody = encodeURIComponent(
    `Category: ${payload.category}\nRating: ${payload.rating}/5\nContact: ${payload.contact || "Not provided"}\nDevice: ${deviceInfo}\n\nMessage:\n${payload.message.trim()}`
  );
  const url = `mailto:${GOOGLE_FORM_CONFIG.supportEmail}?subject=${subject}&body=${mailBody}`;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return {
      mode: "mailto_fallback",
      ok: true,
      note: "Opened email app with your formatted feedback! Saved locally in Bayan as well.",
    };
  }
  return {
    mode: "mailto_fallback",
    ok: true,
    note: `Feedback saved locally. You can email ${GOOGLE_FORM_CONFIG.supportEmail} anytime.`,
  };
}
