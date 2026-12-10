"use client";

import React from "react";
import type Uppy from "@uppy/core";
import { useUppyState } from "@uppy/react";
import {
  CheckCircle2,
  FileText,
  Film,
  ImageIcon,
  Pause,
  Play,
  RotateCw,
  TriangleAlert,
  X,
} from "lucide-react";

import { cn } from "../../../../lib/utils";
import { Button } from "../../../ui/button";
import { useNitxUiTranslation } from "../../../../i18n/nitxuilib";
import { assetCardIconButtonClass } from "../../lib/card-styles";
import {
  formatFileSize,
  getUploadPercent,
  getUploadStatus,
  summarizeUploads,
  type UploadQueueStatus,
} from "../../lib/upload-queue";

export type UploadFailureKind = "permission" | "generic";

interface UploadQueueProps {
  uppy: Uppy;
  /** Why each failed file failed, by file id. Anything missing reads as generic. */
  failures: Record<string, UploadFailureKind>;
  onDone: () => void;
}

const FileGlyph = ({ type }: { type?: string }) => {
  const Icon = type?.startsWith("image/")
    ? ImageIcon
    : type?.startsWith("video/")
      ? Film
      : FileText;
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
      <Icon className="size-[18px] stroke-[1.75]" aria-hidden />
    </span>
  );
};

const STATUS_TONE: Record<UploadQueueStatus, string> = {
  waiting: "text-zinc-500 dark:text-zinc-400",
  uploading: "text-zinc-600 dark:text-zinc-300",
  paused: "text-zinc-500 dark:text-zinc-400",
  done: "text-green-700 dark:text-green-400",
  failed: "text-red-700 dark:text-red-400",
};

/**
 * The files of the current upload: one row each, with its progress, its
 * result, and the actions that fit its state (pause, resume, retry, remove).
 */
export function UploadQueue({ uppy, failures, onDone }: UploadQueueProps) {
  const { t } = useNitxUiTranslation();
  const files = useUppyState(uppy, (state) => state.files);
  const canResume = useUppyState(
    uppy,
    (state) => state.capabilities?.resumableUploads === true,
  );

  const items = Object.values(files);
  if (items.length === 0) return null;

  const summary = summarizeUploads(items);

  const statusText = (status: UploadQueueStatus, id: string, percent: number) => {
    switch (status) {
      case "uploading":
        return t("assets.uploadModal.status.uploading", { percent });
      case "paused":
        return t("assets.uploadModal.status.paused", { percent });
      case "done":
        return t("assets.uploadModal.status.done");
      case "failed":
        return failures[id] === "permission"
          ? t("permissionErrors.upload")
          : t("assets.uploadModal.status.failed");
      default:
        return t("assets.uploadModal.status.waiting");
    }
  };

  return (
    <section
      aria-label={t("assets.uploadModal.queueTitle")}
      className="flex min-h-0 flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {t("assets.uploadModal.queueTitle")}
        </h3>
        {/* Announced as files finish, without reading every percent. */}
        <p
          role="status"
          aria-live="polite"
          className="text-xs text-zinc-500 dark:text-zinc-400"
        >
          {t("assets.uploadModal.queueSummary", {
            done: summary.done,
            total: summary.total,
          })}
          {summary.failed > 0 &&
            ` · ${t("assets.uploadModal.queueFailed", { count: summary.failed })}`}
        </p>
      </div>

      <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto pe-1">
        {items.map((file) => {
          const status = getUploadStatus(file);
          const percent = getUploadPercent(file);
          const name = file.name ?? t("assets.uploadModal.unnamedFile");
          const inFlight = status === "uploading" || status === "paused";

          return (
            <li
              key={file.id}
              className={cn(
                "flex items-center gap-3 rounded-[12px] border px-3 py-2",
                status === "failed"
                  ? "border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/30"
                  : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900",
              )}
            >
              <FileGlyph type={file.type} />

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p
                    className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100"
                    title={name}
                  >
                    {name}
                  </p>
                  <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                    {formatFileSize(file.size)}
                  </span>
                </div>

                {inFlight || status === "waiting" ? (
                  <div
                    role="progressbar"
                    aria-label={name}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
                  >
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-200",
                        status === "paused"
                          ? "bg-zinc-400 dark:bg-zinc-500"
                          : "bg-[#0000FF] dark:bg-blue-500",
                      )}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                ) : null}

                <p className={cn("mt-1 flex items-center gap-1 text-xs", STATUS_TONE[status])}>
                  {status === "done" && <CheckCircle2 className="size-3.5" aria-hidden />}
                  {status === "failed" && <TriangleAlert className="size-3.5" aria-hidden />}
                  <span>{statusText(status, file.id, percent)}</span>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {status === "failed" && (
                  <button
                    type="button"
                    className={assetCardIconButtonClass}
                    aria-label={t("assets.uploadModal.actions.retry", { name })}
                    title={t("assets.uploadModal.actions.retry", { name })}
                    onClick={() => void uppy.retryUpload(file.id)}
                  >
                    <RotateCw className="size-4" aria-hidden />
                  </button>
                )}
                {inFlight && canResume && (
                  <button
                    type="button"
                    className={assetCardIconButtonClass}
                    aria-label={t(
                      status === "paused"
                        ? "assets.uploadModal.actions.resume"
                        : "assets.uploadModal.actions.pause",
                      { name },
                    )}
                    title={t(
                      status === "paused"
                        ? "assets.uploadModal.actions.resume"
                        : "assets.uploadModal.actions.pause",
                      { name },
                    )}
                    onClick={() => uppy.pauseResume(file.id)}
                  >
                    {status === "paused" ? (
                      <Play className="size-4" aria-hidden />
                    ) : (
                      <Pause className="size-4" aria-hidden />
                    )}
                  </button>
                )}
                {status !== "done" && (
                  <button
                    type="button"
                    className={assetCardIconButtonClass}
                    aria-label={t(
                      inFlight
                        ? "assets.uploadModal.actions.cancel"
                        : "assets.uploadModal.actions.remove",
                      { name },
                    )}
                    title={t(
                      inFlight
                        ? "assets.uploadModal.actions.cancel"
                        : "assets.uploadModal.actions.remove",
                      { name },
                    )}
                    onClick={() => uppy.removeFile(file.id)}
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {summary.settled && (
        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          {summary.failed > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={() => void uppy.retryAll()}>
              <RotateCw aria-hidden />
              {t("assets.uploadModal.actions.retryAll")}
            </Button>
          )}
          <Button type="button" size="sm" onClick={onDone}>
            {t("assets.uploadModal.actions.done")}
          </Button>
        </div>
      )}
    </section>
  );
}

export default UploadQueue;
