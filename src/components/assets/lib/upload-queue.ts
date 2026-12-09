/**
 * Pure helpers for the upload modal's queue: what state a file is in, how a
 * batch is doing, and how the uploader's limits read to a person. Kept free of
 * React and Uppy imports so they can be tested on their own.
 */

export type UploadQueueStatus =
  | "waiting"
  | "uploading"
  | "paused"
  | "done"
  | "failed";

/** The parts of an Uppy file the queue reads. */
export interface UploadQueueFile {
  id: string;
  name?: string;
  size?: number | null;
  error?: string | null;
  isPaused?: boolean;
  progress?: {
    uploadStarted?: number | null;
    uploadComplete?: boolean;
    percentage?: number;
    bytesUploaded?: number | false;
    bytesTotal?: number | null;
  };
}

export function getUploadStatus(file: UploadQueueFile): UploadQueueStatus {
  if (file.error) return "failed";
  if (file.progress?.uploadComplete) return "done";
  if (file.isPaused) return "paused";
  if (file.progress?.uploadStarted) return "uploading";
  return "waiting";
}

/** 0 to 100, whole numbers, whatever the transport reports. */
export function getUploadPercent(file: UploadQueueFile): number {
  if (file.progress?.uploadComplete) return 100;
  const percentage = file.progress?.percentage;
  if (typeof percentage === "number" && Number.isFinite(percentage)) {
    return Math.min(100, Math.max(0, Math.round(percentage)));
  }
  const { bytesUploaded, bytesTotal } = file.progress ?? {};
  if (typeof bytesUploaded === "number" && typeof bytesTotal === "number" && bytesTotal > 0) {
    return Math.min(100, Math.max(0, Math.round((bytesUploaded / bytesTotal) * 100)));
  }
  return 0;
}

export interface UploadQueueSummary {
  total: number;
  done: number;
  failed: number;
  /** Waiting, uploading or paused. */
  active: number;
  /** Every file has finished, one way or the other. */
  settled: boolean;
}

export function summarizeUploads(files: UploadQueueFile[]): UploadQueueSummary {
  let done = 0;
  let failed = 0;
  for (const file of files) {
    const status = getUploadStatus(file);
    if (status === "done") done += 1;
    else if (status === "failed") failed += 1;
  }
  const total = files.length;
  const active = total - done - failed;
  return { total, done, failed, active, settled: total > 0 && active === 0 };
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/** "540 KB", "2.4 MB", "1 GB". Empty when the size isn't known. */
export function formatFileSize(bytes?: number | null): string {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) return "";
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = unit === 0 || value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${BYTE_UNITS[unit]}`;
}

const TYPE_LABELS: Record<string, string> = {
  "image/png": "PNG",
  "image/jpeg": "JPG",
  "image/jpg": "JPG",
  "image/gif": "GIF",
  "image/webp": "WEBP",
  "image/svg+xml": "SVG",
  "video/mp4": "MP4",
  "video/quicktime": "MOV",
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PPTX",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
};

/**
 * The uploader's allowed types as short labels a person recognises:
 * ["image/png", ".mp4", "application/pdf"] gives ["PNG", "MP4", "PDF"].
 * Unknown entries keep their own name, and repeats are dropped.
 */
export function describeAllowedTypes(allowedFileTypes: readonly string[]): string[] {
  const labels: string[] = [];
  for (const entry of allowedFileTypes) {
    const type = entry.trim().toLowerCase();
    if (!type) continue;
    let label = TYPE_LABELS[type];
    if (!label) {
      if (type.startsWith(".")) label = type.slice(1).toUpperCase();
      else if (type.endsWith("/*")) label = type.slice(0, -2);
      else label = (type.split("/").pop() ?? type).toUpperCase();
    }
    if (!labels.includes(label)) labels.push(label);
  }
  return labels;
}

/** The `accept` attribute for a file input, from the same list. */
export function toAcceptAttribute(allowedFileTypes: readonly string[]): string {
  return allowedFileTypes.map((entry) => entry.trim()).filter(Boolean).join(",");
}

export type UploadRejectionReason = "too_large" | "type" | "other";

/** Why the uploader refused a file before sending it. */
export function getRejectionReason(
  file: { size?: number | null } | undefined,
  maxFileSize: number,
): UploadRejectionReason {
  if (!file) return "other";
  if (typeof file.size === "number" && file.size > maxFileSize) return "too_large";
  return "type";
}
