"use client";

import React, { useEffect, useState } from "react";
import type Uppy from "@uppy/core";
import { UppyContextProvider } from "@uppy/react";
import { useQueryClient } from "@tanstack/react-query";
import { FolderOpen, X } from "lucide-react";

import { DrawerDialog } from "../../../ui/drawer-dialog";
import { useNitxUiTranslation } from "../../../../i18n/nitxuilib";
import { isPermissionDenied } from "../../../../lib/api-errors";
import { useAssetsConfig } from "../../context";
import { useAssetsStore } from "../../hooks/use-assets-store";
import { assetKeys } from "../../hooks/use-assets-query";
import {
  ALLOWED_ASSET_UPLOAD_FILE_TYPES,
  DEFAULT_MAX_UPLOAD_SIZE_BYTES,
  createAssetUploader,
} from "../../lib/create-asset-uploader";
import {
  describeAllowedTypes,
  formatFileSize,
  getRejectionReason,
  type UploadRejectionReason,
} from "../../lib/upload-queue";
import { assetCardIconButtonClass } from "../../lib/card-styles";
import {
  RemoteSourceBrowser,
  UploadDropzone,
  UploadSourceTabs,
  type UploadSourceId,
} from "../upload/UploadSources";
import { UploadQueue, type UploadFailureKind } from "../upload/UploadQueue";

export interface AssetsUploadModalProps {
  open: boolean;
  onClose: () => void;
  /** Override the destination folder; defaults to the browser's current folder. */
  folderUuid?: string | null;
  /** Called after a successful upload batch, in addition to query invalidation. */
  onUploadComplete?: () => void;
}

/**
 * Controlled upload modal. All transport configuration (endpoint, token,
 * space, restrictions) comes from the AssetsProvider's `upload` config, so
 * consumers can also mount this outside the assets browser (e.g. reach's
 * email-builder flow) with just `open`/`onClose`.
 *
 * Uppy keeps doing the transport (tus, resumable, Google Drive and Dropbox
 * through Companion); every control on screen is drawn here.
 */
export function AssetsUploadModal({
  open,
  onClose,
  folderUuid,
  onUploadComplete,
}: AssetsUploadModalProps) {
  const { t } = useNitxUiTranslation();
  const { upload, spaceUuid } = useAssetsConfig();
  const queryClient = useQueryClient();
  const path = useAssetsStore((s) => s.path);
  const [uploader, setUploader] = useState<Uppy | null>(null);
  const [source, setSource] = useState<UploadSourceId>("device");
  const [failures, setFailures] = useState<Record<string, UploadFailureKind>>({});
  const [rejected, setRejected] = useState<
    { key: number; name: string; reason: UploadRejectionReason }[]
  >([]);

  const currentFolder = path[path.length - 1];
  const currentFolderUuid =
    folderUuid !== undefined ? folderUuid : currentFolder?.id ?? null;
  const maxFileSize = upload?.maxFileSize ?? DEFAULT_MAX_UPLOAD_SIZE_BYTES;
  const allowedFileTypes = upload?.allowedFileTypes ?? [...ALLOWED_ASSET_UPLOAD_FILE_TYPES];

  // Where the files will go, in words. A folder the caller names itself isn't
  // on the breadcrumb, so it has no name to show.
  const destination =
    currentFolderUuid === null
      ? t("assets.uploadModal.rootFolder")
      : folderUuid === undefined || folderUuid === currentFolder?.id
        ? currentFolder?.label
        : undefined;

  useEffect(() => {
    if (!open || !upload || !spaceUuid) {
      return;
    }

    const accessToken = upload.getAccessToken();
    if (!accessToken) {
      return;
    }

    let rejectionKey = 0;
    const nextUploader = createAssetUploader({
      uploadEndpoint: upload.endpoint,
      accessToken,
      spaceUuid,
      currentFolderUuid: currentFolderUuid ?? undefined,
      companionUrl: upload.companionUrl ?? "http://localhost:3020",
      maxFileSize: upload.maxFileSize,
      allowedFileTypes: upload.allowedFileTypes,
      inlineQueue: true,
      messages: {
        fileUploadedSuccessfully: t("assets.uploadModal.fileUploadedSuccessfully"),
        processingUploads: t("assets.uploadModal.processingUploads"),
        filesWillAppear: t("assets.uploadModal.filesWillAppear"),
        uploadFailed: t("assets.uploadModal.uploadFailed"),
        pleaseTryAgain: t("assets.uploadModal.pleaseTryAgain"),
        noUploadPermission: t("permissionErrors.upload"),
      },
      onUploadComplete: () => {
        queryClient.invalidateQueries({ queryKey: assetKeys.all(spaceUuid) });
        onUploadComplete?.();
      },
      onClose,
    });

    nextUploader.on("upload-error", (file, error) => {
      if (!file) return;
      setFailures((current) => ({
        ...current,
        [file.id]: isPermissionDenied(error) ? "permission" : "generic",
      }));
    });
    nextUploader.on("restriction-failed", (file) => {
      rejectionKey += 1;
      const entry = {
        key: rejectionKey,
        name: file?.name ?? t("assets.uploadModal.unnamedFile"),
        reason: getRejectionReason(file, maxFileSize),
      };
      setRejected((current) => [...current, entry]);
    });

    setUploader(nextUploader);
    setSource("device");
    setFailures({});
    setRejected([]);

    return () => {
      nextUploader.destroy();
      setUploader(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, upload, spaceUuid, currentFolderUuid, queryClient, t]);

  if (!open || !upload) {
    return null;
  }

  const maxSizeLabel = formatFileSize(maxFileSize);
  const providerName =
    source === "Dropbox"
      ? t("assets.uploadModal.sources.dropbox")
      : t("assets.uploadModal.sources.googleDrive");

  return (
    <DrawerDialog
      size="lg"
      title={t("assets.uploadModal.title")}
      description={t("assets.uploadModal.videoFormatNotice")}
      onClose={onClose}
    >
      <div className="flex w-full flex-col gap-4 px-3 pb-3 lg:px-7 lg:pb-7">
        <p className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <FolderOpen className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden />
          <span className="min-w-0 truncate">
            {destination
              ? t("assets.uploadModal.destination", { folder: destination })
              : t("assets.uploadModal.destinationSelected")}
          </span>
        </p>

        {uploader && (
          <UppyContextProvider uppy={uploader}>
            <UploadSourceTabs
              value={source}
              onChange={setSource}
              remoteAvailable={!!upload.companionUrl}
            />

            {source === "device" ? (
              <UploadDropzone
                allowedTypes={describeAllowedTypes(allowedFileTypes).join(", ")}
                maxSize={maxSizeLabel}
              />
            ) : (
              <RemoteSourceBrowser
                key={source}
                sourceId={source}
                providerName={providerName}
                onAdded={() => setSource("device")}
              />
            )}

            {rejected.length > 0 && (
              <ul role="alert" className="flex flex-col gap-1">
                {rejected.map((entry) => (
                  <li
                    key={entry.key}
                    className="flex items-center justify-between gap-3 rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
                  >
                    <span className="min-w-0 break-words">
                      {t(`assets.uploadModal.rejected.${entry.reason}`, {
                        name: entry.name,
                        size: maxSizeLabel,
                      })}
                    </span>
                    <button
                      type="button"
                      className={assetCardIconButtonClass}
                      aria-label={t("assets.uploadModal.rejected.dismiss", { name: entry.name })}
                      onClick={() =>
                        setRejected((current) => current.filter((item) => item.key !== entry.key))
                      }
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <UploadQueue uppy={uploader} failures={failures} onDone={onClose} />
          </UppyContextProvider>
        )}
      </div>
    </DrawerDialog>
  );
}

export default AssetsUploadModal;
