import Uppy from "@uppy/core";
import Dropbox from "@uppy/dropbox";
import GoogleDrive from "@uppy/google-drive";
import Tus from "@uppy/tus";
import { toast } from "sonner";
import { isPermissionDenied } from "../../../lib/api-errors";

export const DEFAULT_MAX_UPLOAD_SIZE_BYTES = 1024 * 1024 * 1024;

/**
 * Video uploads are intentionally extension-restricted to MP4 until the
 * backend compression pipeline can safely normalize other video containers.
 * Consumers whose backend policy differs (e.g. reach allows QuickTime) pass
 * their own list via `AssetsUploadConfig.allowedFileTypes`.
 */
export const ALLOWED_ASSET_UPLOAD_FILE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  ".mp4",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

interface UploadMessages {
  fileUploadedSuccessfully: string;
  filesWillAppear: string;
  pleaseTryAgain: string;
  processingUploads: string;
  uploadFailed: string;
  /**
   * Shown instead of uploadFailed when the server refuses the upload (403).
   * Optional so existing callers keep working; they get uploadFailed.
   */
  noUploadPermission?: string;
}

interface CreateAssetUploaderOptions {
  accessToken: string;
  /** Without one, Google Drive and Dropbox are left out. */
  companionUrl?: string;
  currentFolderUuid?: string;
  messages: UploadMessages;
  onClose: () => void;
  onUploadComplete: () => void;
  spaceUuid: string;
  uploadEndpoint: string;
  maxFileSize?: number;
  allowedFileTypes?: string[];
  /**
   * Set by a caller that shows its own queue (the upload modal). Failures are
   * then left to that queue: a batch with a failed file doesn't close the
   * modal, and a failure isn't also announced in a toast. A refused upload
   * (403) still gets its one permission toast.
   */
  inlineQueue?: boolean;
}

/**
 * Creates the configured asset uploader used by the upload modal.
 *
 * Keeping restrictions and transport configuration together ensures local,
 * Dropbox, and Google Drive selections all follow the same upload policy.
 */
export function createAssetUploader({
  accessToken,
  companionUrl,
  currentFolderUuid,
  messages,
  onClose,
  onUploadComplete,
  spaceUuid,
  uploadEndpoint,
  maxFileSize,
  allowedFileTypes,
  inlineQueue = false,
}: CreateAssetUploaderOptions): Uppy {
  const uppy = new Uppy({
    autoProceed: true,
    allowMultipleUploadBatches: true,
    restrictions: {
      maxFileSize: maxFileSize ?? DEFAULT_MAX_UPLOAD_SIZE_BYTES,
      allowedFileTypes: allowedFileTypes ?? [...ALLOWED_ASSET_UPLOAD_FILE_TYPES],
    },
  });
  if (companionUrl) {
    uppy.use(Dropbox, { companionUrl }).use(GoogleDrive, { companionUrl });
  }

  return uppy
    .use(Tus, {
      endpoint: uploadEndpoint,
      chunkSize: 5 * 1024 * 1024,
      headers: {
        authorization: `Bearer ${accessToken}`,
        "X-Space-Uuid": spaceUuid,
        "X-Folder-Uuid": currentFolderUuid ?? "root",
      },
      removeFingerprintOnSuccess: true,
      retryDelays: [0, 1000, 3000, 5000],
      allowedMetaFields: true,
    })
    .on("upload-success", (file) => {
      // The modal's queue already marks the file as uploaded.
      if (inlineQueue) return;
      toast.success(
        `${file?.name ?? "File"} ${messages.fileUploadedSuccessfully}`,
      );
    })
    .on("complete", (result) => {
      const uploaded = (result.successful ?? []).length;
      const failed = (result.failed ?? []).length;

      if (uploaded > 0) {
        toast.loading(messages.processingUploads, {
          id: "upload-processing",
          description: messages.filesWillAppear,
        });
        window.setTimeout(() => toast.dismiss("upload-processing"), 2000);
      }

      if (inlineQueue) {
        // Refresh for what did upload; stay open while anything failed so the
        // queue can show it and offer Retry.
        if (uploaded > 0) onUploadComplete();
        if (failed === 0 && uploaded > 0) onClose();
        return;
      }

      onUploadComplete();
      onClose();
    })
    .on("error", (error) => {
      if (isPermissionDenied(error)) {
        // One toast however many files were refused.
        toast.error(messages.noUploadPermission ?? messages.uploadFailed, {
          id: "upload-permission-denied",
        });
        return;
      }
      if (inlineQueue) return;
      toast.error(messages.uploadFailed, {
        description: error.message || messages.pleaseTryAgain,
      });
    });
}
