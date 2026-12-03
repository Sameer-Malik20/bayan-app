export type OfflinePackKey =
  | "core"
  | "tafseerLib"
  | "knowledge"
  | "hadith1"
  | "hadith2"
  | "rijal"
  | "sharh";

export class OfflinePackRequiredError extends Error {
  code = "OFFLINE_PACK_REQUIRED" as const;
  packKey: OfflinePackKey;
  packLabel: string;

  constructor(packKey: OfflinePackKey, packLabel: string) {
    super(
      `Offline data pack "${packLabel}" is not downloaded yet. Please go to Home → Settings → Offline Data Packs and download "${packLabel}".`
    );
    this.name = "OfflinePackRequiredError";
    this.packKey = packKey;
    this.packLabel = packLabel;
  }
}

export function getPackMissingMessage(err: unknown): string | null {
  if (!err) return null;
  if (err instanceof OfflinePackRequiredError) return err.message;
  if (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: string }).code === "OFFLINE_PACK_REQUIRED" &&
    typeof (err as { message?: unknown }).message === "string"
  ) {
    return (err as { message: string }).message;
  }
  if (err instanceof Error && /Offline data pack|Offline language model/i.test(err.message)) {
    return err.message;
  }
  return null;
}
