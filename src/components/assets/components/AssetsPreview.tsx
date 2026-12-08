"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Download,
  Plus,
  Minus,
  ZoomOut,
} from "lucide-react";

import { Button } from "../../ui/button";
import { useNitxUiTranslation } from "../../../i18n/nitxuilib";
import { useAssetsConfig } from "../context";
import type { Asset } from "../types";
import type { AssetsTab } from "../hooks/use-assets-store";
import { fitPicture, type PictureSize } from "../lib/fit-picture";
import DocumentPreview from "./DocumentPreview";

interface AssetsPreviewProps {
  previewAsset: Asset;
  previewIndex: number;
  filteredAssets: Array<Asset>;
  setPreviewAsset: (asset: null | Asset) => void;
  setPreviewIndex: (index: number) => void;
  handlePreviewNavigation: (direction: "prev" | "next") => void;
  type?: AssetsTab;
  onDownload?: (asset: Asset) => void;
}

const ZOOM_STEP = 0.25;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;

/**
 * White and light gray squares behind a picture, so its transparent and
 * see-through pixels look the same whatever sits behind the preview. The
 * squares are the picture box's own background: zoom scales them with the
 * pixels, and they start at the picture's corner.
 */
const CHECKERBOARD =
  "bg-white [background-image:conic-gradient(theme(colors.neutral.200)_25%,transparent_0_50%,theme(colors.neutral.200)_0_75%,transparent_0)] [background-size:16px_16px]";

/** Zoom in, reset and zoom out for pictures. */
const ZoomPill = ({
  zoom,
  onZoom,
}: {
  zoom: number;
  onZoom: (zoom: number) => void;
}) => {
  const { t } = useNitxUiTranslation();
  const button =
    "flex size-8 items-center justify-center rounded-lg outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex h-12 items-center gap-1 rounded-xl bg-zinc-900/90 px-2 text-white">
      <button
        type="button"
        aria-label={t("assets.assetsPreview.zoomIn")}
        disabled={zoom >= ZOOM_MAX}
        onClick={() => onZoom(Math.min(ZOOM_MAX, zoom + ZOOM_STEP))}
        className={button}
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label={t("assets.assetsPreview.zoomReset")}
        onClick={() => onZoom(1)}
        className={`${button} text-white/70`}
      >
        <ZoomOut className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label={t("assets.assetsPreview.zoomOut")}
        disabled={zoom <= ZOOM_MIN}
        onClick={() => onZoom(Math.max(ZOOM_MIN, zoom - ZOOM_STEP))}
        className={button}
      >
        <Minus className="h-4 w-4" />
      </button>
    </div>
  );
};

const AssetsPreview: React.FC<AssetsPreviewProps> = ({
  previewAsset,
  previewIndex,
  filteredAssets,
  setPreviewAsset,
  setPreviewIndex,
  handlePreviewNavigation,
  onDownload,
}) => {
  const { t } = useNitxUiTranslation();
  const { images } = useAssetsConfig();
  const [zoom, setZoom] = React.useState(1);
  const strip = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const [room, setRoom] = React.useState<PictureSize | null>(null);
  const [natural, setNatural] = React.useState<
    (PictureSize & { src?: string }) | null
  >(null);
  const canZoom = previewAsset.type === "image";

  // Each file opens at its own size.
  React.useEffect(() => setZoom(1), [previewIndex]);

  // The room a picture has to show in: the stage's content box, kept
  // current as the window changes size.
  React.useEffect(() => {
    const element = stage.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setRoom((current) =>
        current?.width === width && current?.height === height
          ? current
          : { width, height }
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // The strip keeps the current file in view as the arrows move through it.
  React.useEffect(() => {
    const current = strip.current?.querySelector<HTMLElement>(
      `[data-preview-thumb="${previewIndex}"]`
    );
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    current?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: calm ? "auto" : "smooth",
    });
  }, [previewIndex]);

  // Arrow keys move between files and Escape closes, unless something on
  // top (a menu, a document viewer field) has already handled the key.
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") setPreviewAsset(null);
      if (
        event.key === "ArrowRight" &&
        previewIndex < filteredAssets.length - 1
      ) {
        handlePreviewNavigation("next");
      }
      if (event.key === "ArrowLeft" && previewIndex > 0) {
        handlePreviewNavigation("prev");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    previewIndex,
    filteredAssets.length,
    handlePreviewNavigation,
    setPreviewAsset,
  ]);

  const openAt = (index: number) => {
    const asset = filteredAssets[index];
    if (!asset) return;
    setPreviewAsset(asset);
    setPreviewIndex(index);
  };

  const renderMedia = () => {
    if (previewAsset.type === "image") {
      const src = previewAsset.image.compressed_path;
      // Once the picture has loaded, its box takes the picture's own shape,
      // so the checkerboard shows only through transparent pixels and never
      // in empty space beside the picture. Until then (or if it fails to
      // load) the picture lays out as before, with no checkerboard.
      const fitted =
        natural && natural.src === src && room
          ? fitPicture(natural, room)
          : null;
      return (
        <img
          src={src}
          alt={previewAsset.name}
          onLoad={(event) =>
            setNatural({
              src,
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })
          }
          style={{
            transform: `scale(${zoom})`,
            ...(fitted && { width: fitted.width, height: fitted.height }),
          }}
          className={`origin-center transition-transform duration-150 ${
            fitted
              ? `block shrink-0 ${CHECKERBOARD}`
              : "max-w-full max-h-full object-contain"
          }`}
        />
      );
    }
    if (previewAsset.type === "video") {
      return (
        <video controls className="max-w-full max-h-[80vh]">
          <source
            src={previewAsset.video.compressed_path}
            type={previewAsset.video.mime_type}
          />
        </video>
      );
    }
    if (previewAsset.type === "link") {
      return (
        <div className="bg-card p-4 rounded text-center">
          <p className="mb-2">
            {t("assets.assetsPreview.linkPreview", {
              url: previewAsset.link.url,
            })}
          </p>
          <iframe
            src={previewAsset.link.url}
            className="w-[80vw] h-[70vh] border"
            title="URL Preview"
          />
        </div>
      );
    }
    if (previewAsset.type === "document") {
      return (
        <DocumentPreview
          asset={previewAsset}
          document={previewAsset.document}
          onDownload={onDownload}
        />
      );
    }
    return (
      <div className="text-white">{t("assets.assetsPreview.notAvailable")}</div>
    );
  };


  const modalContent = (
    <div
      className="fixed inset-0 bg-black/95 flex items-center justify-center z-[99999] p-0"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999,
      }}
    >
      <div className="relative w-full h-full max-w-none flex flex-col">
        {/* Header. The overlay covers the whole screen, so in the Nitx mobile
            app, where the page is drawn behind the phone's status bar, the
            row starts below it: --safe-top is that bar's height there and
            0px (or unset) everywhere else. */}
        <div className="relative flex items-center justify-between gap-3 px-6 pb-4 pt-[calc(1rem+var(--safe-top,0px))] text-white flex-shrink-0">
          {/* This side gives way: a long name is cut with an ellipsis and the
              buttons keep their place. On desktop it also stops short of the
              zoom controls in the middle. */}
          <div className="flex min-w-0 flex-1 items-center gap-4 lg:max-w-[calc(50%-5rem)]">
            <h2
              className="min-w-0 truncate text-lg font-medium max-w-md"
              title={previewAsset.name}
            >
              {previewAsset.name}
            </h2>
            <span className="shrink-0 whitespace-nowrap text-sm text-muted-foreground">
              {previewIndex + 1} {t("assets.assetsPreview.of")}{" "}
              {filteredAssets.length}
            </span>
          </div>
          {canZoom && (
            <div className="absolute start-1/2 top-[calc(0.5rem+var(--safe-top,0px))] hidden -translate-x-1/2 rtl:translate-x-1/2 lg:block">
              <ZoomPill zoom={zoom} onZoom={setZoom} />
            </div>
          )}
          <div className="flex shrink-0 items-center gap-2">
            {onDownload && (
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-card/20"
                onClick={() => onDownload(previewAsset)}
              >
                <Download className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-card/20"
              onClick={() => setPreviewAsset(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Phones: the header row is full, so zoom gets its own row. */}
        {canZoom && (
          <div className="flex shrink-0 justify-center pb-2 lg:hidden">
            <ZoomPill zoom={zoom} onZoom={setZoom} />
          </div>
        )}

        {/* Main content */}
        <div className="flex-1 flex items-center justify-center relative w-full min-h-0 pb-6 overflow-auto">
          <button
            className="absolute start-8 top-1/2 -translate-y-1/2 z-10 disabled:opacity-30 disabled:cursor-not-allowed bg-black/50 hover:bg-black/70 text-white p-3 rounded-full transition-all"
            onClick={() => handlePreviewNavigation("prev")}
            disabled={previewIndex === 0}
            aria-label="Previous"
          >
            <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
          </button>

          <div
            ref={stage}
            className="flex items-center justify-center w-full h-full max-h-[80vh] px-4 lg:px-24"
          >
            {renderMedia()}
          </div>

          <button
            className="absolute end-8 top-1/2 -translate-y-1/2 z-10 disabled:opacity-30 disabled:cursor-not-allowed bg-black/50 hover:bg-black/70 text-white p-3 rounded-full transition-all"
            onClick={() => handlePreviewNavigation("next")}
            disabled={previewIndex === filteredAssets.length - 1}
            aria-label="Next"
          >
            <ChevronRight className="h-6 w-6 rtl:rotate-180" />
          </button>
        </div>

        {/* Footer thumbnails: every file, in the order the arrows go
            through them. A long strip scrolls sideways and keeps the current
            file in view. */}
        {filteredAssets.length > 1 && (
          <div className="w-full pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] flex-shrink-0 lg:pt-6 lg:pb-8">
            <div
              ref={strip}
              role="toolbar"
              aria-label={t("assets.assetsPreview.files")}
              className="w-full overflow-x-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="mx-auto flex w-max items-center gap-2 p-1">
                {filteredAssets.map((asset, actualIndex) => {
                  const active = actualIndex === previewIndex;
                  return (
                    <button
                      key={asset.uuid}
                      type="button"
                      data-preview-thumb={actualIndex}
                      aria-label={asset.name}
                      aria-current={active ? "true" : undefined}
                      title={asset.name}
                      className={`flex-shrink-0 w-12 h-12 sm:w-16 sm:h-16 rounded-lg outline-none overflow-hidden border-2 transition-all focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black ${
                        active
                          ? "border-white"
                          : "border-transparent opacity-60 hover:opacity-80"
                      }`}
                      onClick={() => openAt(actualIndex)}
                    >
                      {asset.type === "image" && (
                        <img
                          src={asset.image.compressed_path || images.clock}
                          alt={asset.name}
                          className="w-full h-full object-cover bg-yellow-50"
                        />
                      )}
                      {asset.type === "link" && !asset.link.thumbnail_url && (
                        <img
                          src={asset.link.thumbnail_url || images.linkFallback}
                          alt={asset.name}
                          className="w-full h-full object-cover bg-yellow-50"
                        />
                      )}
                      {asset.type === "link" && asset.link.thumbnail_url && (
                        <iframe
                          src={asset.link.url}
                          className="w-full h-full lg:aspect-square"
                          title="URL Preview"
                        />
                      )}
                      {asset.type === "video" && (
                        <div className="w-full h-full bg-gray-700 flex items-center justify-center">
                          <svg
                            className="w-6 h-6 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                      )}
                      {asset.type === "document" && (
                        <div className="w-full h-full bg-gray-700 flex items-center justify-center">
                          <svg
                            className="w-6 h-6 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (typeof window !== "undefined") {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
};

export default AssetsPreview;
