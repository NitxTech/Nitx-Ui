"use client";

import React, { useState } from "react";
import { useDropzone, useRemoteSource } from "@uppy/react";
import type { PartialTreeFile, PartialTreeFolderNode } from "@uppy/core";
import {
  ChevronRight,
  FileText,
  Film,
  Folder as FolderIcon,
  ImageIcon,
  Loader2,
  MonitorUp,
  UploadCloud,
} from "lucide-react";

import { cn } from "../../../../lib/utils";
import { Button } from "../../../ui/button";
import { useNitxUiTranslation } from "../../../../i18n/nitxuilib";
import { formatFileSize } from "../../lib/upload-queue";

export type UploadSourceId = "device" | "GoogleDrive" | "Dropbox";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40";

/** Brand marks, drawn here so the source buttons need no remote images. */
const GoogleDriveMark = () => (
  <svg viewBox="0 0 32 32" className="size-[18px]" aria-hidden focusable="false">
    <path d="M6.663 22.284l.97 1.62c.202.34.492.609.832.804l3.465-5.798H5c0 .378.1.755.302 1.096l1.361 2.278z" fill="#0066DA" />
    <path d="M16 12.09l-3.465-5.798c-.34.195-.63.463-.832.804l-6.4 10.718A2.15 2.15 0 005 18.91h6.93L16 12.09z" fill="#00AC47" />
    <path d="M23.535 24.708c.34-.195.63-.463.832-.804l.403-.67 1.928-3.228c.201-.34.302-.718.302-1.096h-6.93l1.474 2.802 1.991 2.996z" fill="#EA4335" />
    <path d="M16 12.09l3.465-5.798A2.274 2.274 0 0018.331 6h-4.662c-.403 0-.794.11-1.134.292L16 12.09z" fill="#00832D" />
    <path d="M20.07 18.91h-8.14l-3.465 5.798c.34.195.73.292 1.134.292h12.802c.403 0 .794-.11 1.134-.292L20.07 18.91z" fill="#2684FC" />
    <path d="M23.497 12.455l-3.2-5.359a2.252 2.252 0 00-.832-.804L16 12.09l4.07 6.82h6.917c0-.377-.1-.755-.302-1.096l-3.188-5.359z" fill="#FFBA00" />
  </svg>
);

const DropboxMark = () => (
  <svg viewBox="0 0 32 32" className="size-[18px]" aria-hidden focusable="false">
    <path
      d="M10.5 7.5L5 11l5.5 3.5L16 11l-5.5-3.5zm11 0L16 11l5.5 3.5L27 11l-5.5-3.5zM5 18l5.5 3.5L16 18l-5.5-3.5L5 18zm16.5-3.5L16 18l5.5 3.5L27 18l-5.5-3.5zM10.5 22.7L16 26.2l5.5-3.5L16 19.2l-5.5 3.5z"
      fill="#0061FF"
    />
  </svg>
);

interface UploadSourceTabsProps {
  value: UploadSourceId;
  onChange: (value: UploadSourceId) => void;
  /** Google Drive and Dropbox need a Companion server. */
  remoteAvailable: boolean;
}

/** Where the files come from: this device, Google Drive or Dropbox. */
export function UploadSourceTabs({ value, onChange, remoteAvailable }: UploadSourceTabsProps) {
  const { t } = useNitxUiTranslation();

  const sources: { id: UploadSourceId; label: string; icon: React.ReactNode }[] = [
    {
      id: "device",
      label: t("assets.uploadModal.sources.device"),
      icon: <MonitorUp className="size-[18px] stroke-[1.75]" aria-hidden />,
    },
    ...(remoteAvailable
      ? [
          {
            id: "GoogleDrive" as const,
            label: t("assets.uploadModal.sources.googleDrive"),
            icon: <GoogleDriveMark />,
          },
          {
            id: "Dropbox" as const,
            label: t("assets.uploadModal.sources.dropbox"),
            icon: <DropboxMark />,
          },
        ]
      : []),
  ];

  if (sources.length < 2) return null;

  return (
    <div
      role="group"
      aria-label={t("assets.uploadModal.sources.label")}
      className="grid grid-cols-3 gap-2"
    >
      {sources.map((source) => {
        const active = source.id === value;
        return (
          <button
            key={source.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(source.id)}
            className={cn(
              "flex h-11 min-w-0 items-center justify-center gap-2 rounded-[12px] border px-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm",
              FOCUS_RING,
              active
                ? "border-[#0000FF] bg-blue-50 text-[#0000FF] dark:border-blue-500 dark:bg-blue-500/10 dark:text-blue-300"
                : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
            )}
          >
            <span className="shrink-0">{source.icon}</span>
            <span className="truncate">{source.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface UploadDropzoneProps {
  /** "PNG, JPG, MP4..." */
  allowedTypes: string;
  /** "1 GB" */
  maxSize: string;
}

/** Drag and drop, or browse, for files on this device. */
export function UploadDropzone({ allowedTypes, maxSize }: UploadDropzoneProps) {
  const { t } = useNitxUiTranslation();
  const [dragging, setDragging] = useState(false);
  const { getRootProps, getInputProps } = useDropzone({
    // The Browse button opens the picker; a click anywhere else does nothing,
    // so a stray tap on a phone doesn't open the file dialog.
    noClick: true,
    onDragEnter: () => setDragging(true),
    onDragLeave: () => setDragging(false),
    onDrop: () => setDragging(false),
  });
  const inputProps = getInputProps();
  const { onClick: _ignoredClick, ...rootProps } = getRootProps();

  return (
    <div
      {...rootProps}
      className={cn(
        "flex min-h-52 flex-col items-center justify-center gap-3 rounded-[14px] border-2 border-dashed px-4 py-8 text-center transition-colors",
        dragging
          ? "border-[#0000FF] bg-blue-50 dark:border-blue-500 dark:bg-blue-500/10"
          : "border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/60",
      )}
    >
      <input {...inputProps} className="sr-only" tabIndex={-1} aria-hidden />
      <span className="flex size-12 items-center justify-center rounded-full bg-white text-[#0000FF] shadow-xs dark:bg-zinc-800 dark:text-blue-400">
        <UploadCloud className="size-6 stroke-[1.75]" aria-hidden />
      </span>
      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
        {dragging ? t("assets.uploadModal.dropActive") : t("assets.uploadModal.dropTitle")}
      </p>
      <Button
        type="button"
        size="sm"
        onClick={() => document.getElementById(inputProps.id)?.click()}
      >
        {t("assets.uploadModal.browse")}
      </Button>
      <p className="max-w-md text-xs text-zinc-500 dark:text-zinc-400">
        {t("assets.uploadModal.allowed", { types: allowedTypes, size: maxSize })}
      </p>
    </div>
  );
}

const RemoteItemGlyph = ({ item }: { item: PartialTreeFile | PartialTreeFolderNode }) => {
  const mime = item.type === "file" ? item.data.mimeType : undefined;
  const Icon =
    item.type === "folder"
      ? FolderIcon
      : mime?.startsWith("image/")
        ? ImageIcon
        : mime?.startsWith("video/")
          ? Film
          : FileText;
  return (
    <Icon
      className={cn(
        "size-[18px] shrink-0 stroke-[1.75]",
        item.type === "folder"
          ? "text-[#0000FF] dark:text-blue-400"
          : "text-zinc-500 dark:text-zinc-400",
      )}
      aria-hidden
    />
  );
};

interface RemoteSourceBrowserProps {
  sourceId: "GoogleDrive" | "Dropbox";
  /** The provider's name, as shown on its source button. */
  providerName: string;
  /** Called once the chosen files have been added to the upload. */
  onAdded: () => void;
}

/**
 * Sign in to a cloud provider, browse its folders and pick files. Uppy's
 * provider plugin does the talking to Companion; this only draws it.
 */
export function RemoteSourceBrowser({ sourceId, providerName, onAdded }: RemoteSourceBrowserProps) {
  const { t } = useNitxUiTranslation();
  const { state, login, logout, open, checkbox, done, cancel } = useRemoteSource(sourceId);
  const [adding, setAdding] = useState(false);

  const panelClass =
    "flex min-h-52 flex-col rounded-[14px] border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900";

  if (!state.authenticated) {
    return (
      <div className={cn(panelClass, "items-center justify-center gap-3 px-4 py-8 text-center")}>
        {state.loading ? (
          <p
            role="status"
            className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {t("assets.uploadModal.remote.loading")}
          </p>
        ) : (
          <>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {t("assets.uploadModal.remote.connectTitle", { provider: providerName })}
            </p>
            <p className="max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
              {t("assets.uploadModal.remote.connectBody", { provider: providerName })}
            </p>
            <Button type="button" size="sm" onClick={() => void login()}>
              {t("assets.uploadModal.remote.connect", { provider: providerName })}
            </Button>
          </>
        )}
      </div>
    );
  }

  const items = state.partialTree as (PartialTreeFile | PartialTreeFolderNode)[];
  const crumbs = state.breadcrumbs;

  const handleAdd = async () => {
    setAdding(true);
    try {
      await done();
      onAdded();
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className={panelClass}>
      <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <nav
          aria-label={t("assets.uploadModal.remote.breadcrumbs", { provider: providerName })}
          className="flex min-w-0 flex-wrap items-center gap-1 text-xs"
        >
          {crumbs.map((crumb, index) => {
            const isCurrent = index === crumbs.length - 1;
            const label = crumb.type === "root" ? providerName : crumb.data.name ?? providerName;
            return (
              <React.Fragment key={crumb.id ?? "root"}>
                {index > 0 && (
                  <ChevronRight
                    className="size-3 shrink-0 text-zinc-400 rtl:rotate-180 dark:text-zinc-500"
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  aria-current={isCurrent ? "location" : undefined}
                  disabled={isCurrent}
                  onClick={() => void open(crumb.id)}
                  className={cn(
                    "max-w-40 truncate rounded-[6px] px-1 py-0.5",
                    FOCUS_RING,
                    isCurrent
                      ? "font-medium text-zinc-900 dark:text-zinc-100"
                      : "cursor-pointer text-zinc-500 hover:text-[#0000FF] dark:text-zinc-400 dark:hover:text-blue-400",
                  )}
                >
                  {label}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          {state.username && (
            <span className="hidden max-w-40 truncate text-xs text-zinc-500 sm:inline dark:text-zinc-400">
              {state.username}
            </span>
          )}
          <Button type="button" variant="ghost" size="sm" onClick={() => void logout()}>
            {t("assets.uploadModal.remote.logout")}
          </Button>
        </div>
      </div>

      <div className="max-h-64 min-h-32 overflow-y-auto p-2">
        {state.loading ? (
          <p
            role="status"
            className="flex h-28 items-center justify-center gap-2 text-sm text-zinc-600 dark:text-zinc-300"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {t("assets.uploadModal.remote.loading")}
          </p>
        ) : items.length === 0 ? (
          <p className="flex h-28 items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
            {t("assets.uploadModal.remote.empty")}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const name = item.data.name ?? "";
              const rowClass =
                "flex w-full items-center gap-3 rounded-[10px] px-2 py-2 text-start text-sm";

              if (item.type === "folder") {
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => void open(item.id)}
                      className={cn(
                        rowClass,
                        FOCUS_RING,
                        "cursor-pointer text-zinc-900 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800",
                      )}
                    >
                      <RemoteItemGlyph item={item} />
                      <span className="min-w-0 flex-1 truncate">{name}</span>
                      <ChevronRight
                        className="size-4 shrink-0 text-zinc-400 rtl:rotate-180"
                        aria-hidden
                      />
                    </button>
                  </li>
                );
              }

              const refused = !!item.restrictionError;
              return (
                <li key={item.id}>
                  <label
                    className={cn(
                      rowClass,
                      refused
                        ? "cursor-not-allowed text-zinc-400 dark:text-zinc-500"
                        : "cursor-pointer text-zinc-900 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-4 shrink-0 accent-[#0000FF]"
                      checked={item.status === "checked"}
                      disabled={refused}
                      onChange={() => checkbox(item, false)}
                    />
                    <RemoteItemGlyph item={item} />
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                      {refused
                        ? t("assets.uploadModal.remote.notAllowed")
                        : formatFileSize(item.data.size)}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {state.error && (
        <p role="alert" className="px-3 pb-2 text-xs text-red-700 dark:text-red-400">
          {t("assets.uploadModal.remote.selectionRefused")}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <p aria-live="polite" className="text-xs text-zinc-500 dark:text-zinc-400">
          {t("assets.uploadModal.remote.selected", { count: state.selectedAmount })}
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={state.selectedAmount === 0 || adding}
            onClick={() => cancel()}
          >
            {t("assets.uploadModal.remote.clear")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={state.selectedAmount === 0 || adding || !!state.error}
            onClick={() => void handleAdd()}
          >
            {adding && <Loader2 className="animate-spin" aria-hidden />}
            {t("assets.uploadModal.remote.add")}
          </Button>
        </div>
      </div>
    </div>
  );
}
