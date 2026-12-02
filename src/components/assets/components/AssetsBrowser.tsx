"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { cn } from "../../../lib/utils";
import { useNitxUiTranslation } from "../../../i18n/nitxuilib";
import { useAssetsConfig } from "../context";
import {
  useAssetsMenuDismiss,
  useAssetsStore,
  type AssetsSortBy,
  type AssetsViewType,
} from "../hooks/use-assets-store";
import {
  assetKeys,
  fetchAssetsAndFoldersSorted,
  useAssetsQuery,
  useBulkDeleteFoldersMutation,
  useDeleteAssetMutation,
  useDeleteFolderMutation,
  useMoveAssetMutation,
  useMoveFolderMutation,
  useRenameAssetMutation,
  useRenameFolderMutation,
} from "../hooks/use-assets-query";
import { useLazyLoading } from "../hooks/use-lazy-loading";
import {
  assetListCellMdClass,
  assetListColumnsClass,
} from "../lib/card-styles";
import type { Asset, Folder } from "../types";
import AssetsTabbar from "./AssetsTabbar";
import AssetsHeader from "./AssetsHeader";
import AssetCard, { AssetCardSkeleton } from "./AssetCard";
import FolderCard, { FolderCardSkeleton } from "./FolderCard";
import AssetsPreview from "./AssetsPreview";
import EmptyList from "./EmptyList";
import LazyLoadingSkeleton from "./LazyLoadingSkeleton";
import ConfirmDeleteDialog, {
  type ConfirmDeleteState,
} from "./ConfirmDeleteDialog";
import MoveModal from "./modals/MoveModal";
import CreateFolderModal from "./modals/CreateFolderModal";
import AssetsUploadModal from "./modals/UploadModal";
import NewLinkModal from "./modals/NewLinkModal";
import SelectionBar from "./SelectionBar";

/**
 * One loading row of folder cards: the grid shows 2, 3, 4, 5 then 6 columns
 * (sm, md, lg, xl), so each placeholder past the second appears with its
 * column.
 */
const FOLDER_SKELETON_VISIBILITY = [
  "",
  "",
  "hidden sm:block",
  "hidden md:block",
  "hidden lg:block",
  "hidden xl:block",
];

export interface AssetsBrowserProps {
  className?: string;
  /**
   * Reports the localized page title so the consumer can surface it in its
   * own topbar (signage renders it in a custom topbar component).
   */
  onTitleChange?: (title: string) => void;
  /** Consumer-public empty state illustrations per tab. */
  emptyStateImages?: Partial<Record<"media" | "document" | "link", string>>;
  /** Extra per-asset action buttons (e.g. signage's "send to screen"). */
  renderAssetActions?: (asset: Asset) => React.ReactNode;
  /** Extra folder dropdown menu items (e.g. signage's "create sequence"). */
  renderFolderMenuItems?: (folder: Folder) => React.ReactNode;
}

const getExtensionFromMimeType = (mimeType: string): string => {
  const mimeToExt: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/x-msvideo": ".avi",
    "video/webm": ".webm",
    "application/pdf": ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      ".docx",
    "application/vnd.ms-excel": ".xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      ".xlsx",
    "application/vnd.ms-powerpoint": ".ppt",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      ".pptx",
    "text/plain": ".txt",
  };

  return mimeToExt[mimeType] || "";
};

/** Orders folders or assets the way the header's Filter menu asks. */
function sortItems<T extends { name: string; created_at?: string }>(
  items: T[],
  sortBy: AssetsSortBy
): T[] {
  const time = (item: T) => new Date(item.created_at ?? 0).getTime() || 0;
  const byName = (a: T, b: T) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

  const sorted = [...items];
  switch (sortBy) {
    case "oldest":
      return sorted.sort((a, b) => time(a) - time(b));
    case "name_asc":
      return sorted.sort(byName);
    case "name_desc":
      return sorted.sort((a, b) => byName(b, a));
    case "last_added":
    default:
      return sorted.sort((a, b) => time(b) - time(a));
  }
}

const saveBlob = (blob: Blob, fileName: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

const AssetsBrowser = ({
  className,
  onTitleChange,
  emptyStateImages,
  renderAssetActions,
  renderFolderMenuItems,
}: AssetsBrowserProps) => {
  const { t } = useNitxUiTranslation();
  const { api, spaceUuid, features, rtl } = useAssetsConfig();
  const queryClient = useQueryClient();

  const path = useAssetsStore((s) => s.path);
  const addPath = useAssetsStore((s) => s.addPath);
  const activeTab = useAssetsStore((s) => s.activeTab);
  const renamingItemId = useAssetsStore((s) => s.renamingItemId);
  const setRenamingItemId = useAssetsStore((s) => s.setRenamingItemId);
  const viewType = useAssetsStore((s) => s.viewType);
  const setViewType = useAssetsStore((s) => s.setViewType);
  const sortBy = useAssetsStore((s) => s.sortBy);

  // Closes an open card menu on any outside interaction.
  useAssetsMenuDismiss();

  const currentFolderId = features.folders
    ? path[path.length - 1]?.id || null
    : null;

  const { data, isLoading: isFetching } = useAssetsQuery(currentFolderId);
  const assetsRaw = data?.assets || [];
  const foldersRaw = data?.folders || [];

  // Stabilize arrays to prevent effect loops on referentially-new results.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const assets = React.useMemo(() => assetsRaw, [JSON.stringify(assetsRaw)]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const folders = React.useMemo(() => foldersRaw, [JSON.stringify(foldersRaw)]);

  // Mutations
  const { mutateAsync: deleteAssets } = useDeleteAssetMutation(currentFolderId);
  const { mutateAsync: deleteFolder } = useDeleteFolderMutation(currentFolderId);
  const { mutateAsync: deleteFolders } =
    useBulkDeleteFoldersMutation(currentFolderId);
  const { mutateAsync: renameAsset } = useRenameAssetMutation(currentFolderId);
  const { mutateAsync: renameFolder } = useRenameFolderMutation(currentFolderId);
  const { mutateAsync: moveAssets } = useMoveAssetMutation(currentFolderId);
  const { mutateAsync: moveFolder } = useMoveFolderMutation(currentFolderId);

  // UI state
  const [enableCheckbox, setEnableCheckbox] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [lastClickedAsset, setLastClickedAsset] = useState<string | null>(null);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [itemsToMove, setItemsToMove] = useState<string[]>([]);
  const [moveItemType, setMoveItemType] = useState<"asset" | "folder">("asset");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [showNewLinkModal, setShowNewLinkModal] = useState(false);
  const [confirmDelete, setConfirmDelete] =
    useState<ConfirmDeleteState | null>(null);
  const [draggedAssets, setDraggedAssets] = useState<string[]>([]);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  useEffect(() => {
    onTitleChange?.(t("assets.headerWithCustomTabbar.asset"));
  }, [onTitleChange, t]);

  useEffect(() => {
    if (!enableCheckbox) {
      setSelected([]);
    }
  }, [enableCheckbox]);

  // Tab + search filtering
  const filteredAssets = React.useMemo(() => {
    let filtered = assets;
    if (activeTab === "media") {
      filtered = assets.filter(
        (a) => a.type === "image" || a.type === "video"
      );
    } else if (activeTab === "document") {
      filtered = assets.filter((a) => a.type === "document");
    } else if (activeTab === "link") {
      filtered = assets.filter((a) => a.type === "link");
    }

    if (searchTerm) {
      const lowercased = searchTerm.toLowerCase();
      filtered = filtered.filter((a) =>
        a.name.toLowerCase().includes(lowercased)
      );
    }
    return sortItems(filtered, sortBy);
  }, [assets, activeTab, searchTerm, sortBy]);

  const filteredDirectories = React.useMemo(() => {
    if (!features.folders || activeTab !== "all") return [] as Folder[];
    let filtered = folders;
    if (searchTerm) {
      const lowercased = searchTerm.toLowerCase();
      filtered = folders.filter((f) =>
        f.name.toLowerCase().includes(lowercased)
      );
    }
    return sortItems(filtered, sortBy);
  }, [folders, activeTab, searchTerm, features.folders, sortBy]);

  const {
    visibleItems: visibleAssets,
    loadingMore,
    hasMore,
    observerRef,
  } = useLazyLoading(filteredAssets, {
    itemsPerBatch: 12,
    rootMargin: "200px",
  });

  /** Every folder and asset the current tab and search leave on the page. */
  const selectAllItems = React.useCallback(() => {
    setSelected([
      ...filteredAssets.map((asset) => asset.uuid),
      ...filteredDirectories.map((folder) => folder.id),
    ]);
    setEnableCheckbox(true);
  }, [filteredAssets, filteredDirectories]);

  // Keyboard shortcuts: select-all, escape, preview arrows
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "a" && renamingItemId === null) {
        e.preventDefault();
        selectAllItems();
      }

      if (e.key === "Escape") {
        setSelected([]);
        setEnableCheckbox(false);
        setPreviewAsset(null);
      }

      if (previewAsset) {
        // Arrows follow the reading direction: in Arabic the next asset is to
        // the left, so the mapping flips with the layout.
        if (e.key === "ArrowLeft") {
          handlePreviewNavigation(rtl ? "next" : "prev");
        } else if (e.key === "ArrowRight") {
          handlePreviewNavigation(rtl ? "prev" : "next");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectAllItems,
    previewAsset,
    previewIndex,
    renamingItemId,
  ]);

  const onDownload = async (asset: Asset) => {
    try {
      const downloadToast = toast.loading(
        t("assets.assetList.downloading", { name: asset.name })
      );

      const blob = await api.downloadAsset(asset.uuid);

      let fileName = asset.name || `download-${asset.uuid}`;
      if (
        asset.type === "image" &&
        !fileName.match(/\.(jpg|jpeg|png|gif|webp)$/i)
      ) {
        fileName += getExtensionFromMimeType(
          asset.image?.mime_type || blob.type || "image/jpeg"
        );
      } else if (
        asset.type === "video" &&
        !fileName.match(/\.(mp4|mov|avi|webm)$/i)
      ) {
        fileName += getExtensionFromMimeType(
          asset.video?.mime_type || blob.type || "video/mp4"
        );
      } else if (
        asset.type === "document" &&
        !fileName.match(/\.(pdf|doc|docx|xls|xlsx|ppt|pptx)$/i)
      ) {
        fileName += getExtensionFromMimeType(
          asset.document?.mime_type || blob.type || "application/pdf"
        );
      }

      saveBlob(blob, fileName);
      toast.dismiss(downloadToast);
      toast.success(
        t("assets.assetList.downloadedSuccess", { name: asset.name })
      );
    } catch (error) {
      console.error("Error downloading asset:", error);
      toast.error(t("assets.assetList.downloadFailed", { name: asset.name }));
    }
  };

  const onDownloadFolder = async (folder: Folder) => {
    try {
      const downloadToast = toast.loading(
        t("assets.folderCard.preparingDownload")
      );
      const blob = await api.downloadFolderContents(folder.id);
      saveBlob(blob, `${folder.name}-${folder.id}.zip`);
      toast.dismiss(downloadToast);
      toast.success(
        t("assets.folderCard.folderDownloadedSuccess", { name: folder.name })
      );
    } catch (error) {
      console.error("Error downloading folder:", error);
      toast.error(
        t("assets.folderCard.folderDownloadFailed", { name: folder.name })
      );
    }
  };

  const requestDeleteAsset = (asset: Asset) => {
    setConfirmDelete({
      title: t("assets.assetList.deleteAsset"),
      description: t("assets.assetList.deleteConfirm", { name: asset.name }),
      onConfirm: async () => {
        const deletingToast = toast.loading(
          t("assets.assetList.deleting", { name: asset.name })
        );
        try {
          await deleteAssets([asset.uuid]);
          toast.success(
            t("assets.assetList.deletedSuccess", { name: asset.name }),
            { id: deletingToast }
          );
        } catch (error) {
          console.error("Error deleting asset:", error);
          toast.error(
            t("assets.assetList.deleteFailed", { name: asset.name }),
            { id: deletingToast }
          );
        }
      },
    });
  };

  const requestDeleteFolder = (folder: Folder) => {
    setConfirmDelete({
      title: t("assets.folderCard.deleteFolder"),
      description: t("assets.folderCard.deleteConfirm", { name: folder.name }),
      onConfirm: async () => {
        const deletingToast = toast.loading(
          t("assets.assetList.deleting", { name: folder.name })
        );
        try {
          await deleteFolder(folder.id);
          toast.success(
            t("assets.assetList.deletedSuccess", { name: folder.name }),
            { id: deletingToast }
          );
        } catch (error) {
          console.error("Error deleting folder:", error);
          toast.error(
            t("assets.assetList.deleteFailed", { name: folder.name }),
            { id: deletingToast }
          );
        }
      },
    });
  };

  const handleBulkDelete = () => {
    const assetUuids = filteredAssets
      .filter((a) => selected.includes(a.uuid))
      .map((a) => a.uuid);
    const folderIds = filteredDirectories
      .filter((f) => selected.includes(f.id))
      .map((f) => f.id);

    setConfirmDelete({
      title: t("assets.assetList.deleteItems", {
        count: selected.length,
        plural: selected.length > 1 ? "s" : "",
      }),
      description: t("assets.assetList.deleteItemsConfirm", {
        count: selected.length,
      }),
      onConfirm: async () => {
        const deletingToast = toast.loading(
          t("assets.assetList.deletingItems")
        );
        try {
          if (assetUuids.length > 0) {
            await deleteAssets(assetUuids);
          }
          if (folderIds.length > 0) {
            await deleteFolders(folderIds);
          }
          toast.success(t("assets.assetList.itemsDeletedSuccess"), {
            id: deletingToast,
          });
        } catch (error) {
          console.error("Error deleting asset/folder:", error);
          toast.error(t("assets.assetList.itemsDeleteFailed"), {
            id: deletingToast,
          });
        } finally {
          setEnableCheckbox(false);
        }
      },
    });
  };

  const handleMove = (itemId: string, type: "asset" | "folder") => {
    setItemsToMove([itemId]);
    setMoveItemType(type);
    setShowMoveModal(true);
  };

  const handleBulkMove = () => {
    setItemsToMove(selected);
    setMoveItemType("asset");
    setShowMoveModal(true);
  };

  const performMove = async (destinationId: string | null) => {
    try {
      if (moveItemType === "folder") {
        await moveFolder({ id: itemsToMove[0], parentId: destinationId });
      } else {
        await moveAssets({ uuids: itemsToMove, destinationId });
      }
      setSelected([]);
      setEnableCheckbox(false);
    } catch (error) {
      // Error toast handled by the mutation.
      console.error("Error moving items:", error);
    }
  };

  const handleAssetClick = (e: React.MouseEvent, assetId: string) => {
    e.stopPropagation();

    if (!enableCheckbox) {
      const assetIndex = filteredAssets.findIndex((a) => a.uuid === assetId);
      const asset = filteredAssets[assetIndex];
      if (!asset) return;

      setPreviewAsset(asset);
      setPreviewIndex(assetIndex);
      return;
    }

    if (e.shiftKey && lastClickedAsset) {
      const allAssetIds = filteredAssets.map((asset) => asset.uuid);
      const currentIndex = allAssetIds.indexOf(assetId);
      const lastIndex = allAssetIds.indexOf(lastClickedAsset);

      if (currentIndex !== -1 && lastIndex !== -1) {
        const start = Math.min(currentIndex, lastIndex);
        const end = Math.max(currentIndex, lastIndex);
        const rangeSelection = allAssetIds.slice(start, end + 1);

        if (e.ctrlKey || e.metaKey) {
          setSelected((prev) => {
            const newSelection = [...prev];
            rangeSelection.forEach((id) => {
              if (!newSelection.includes(id)) {
                newSelection.push(id);
              }
            });
            return newSelection;
          });
        } else {
          setSelected(rangeSelection);
        }
      }
    } else {
      setSelected((prev) => {
        if (prev.includes(assetId)) {
          return prev.filter((id) => id !== assetId);
        }
        return [...prev, assetId];
      });
    }

    setLastClickedAsset(assetId);
  };

  const handleFolderClick = (e: React.MouseEvent, folder: Folder) => {
    e.stopPropagation();
    if (enableCheckbox) {
      setSelected((prev) => {
        if (prev.includes(folder.id)) {
          return prev.filter((id) => id !== folder.id);
        }
        return [...prev, folder.id];
      });
    } else {
      addPath({ id: folder.id, label: `${folder.name}` });
    }
  };

  // Prefetch folder contents on hover for instant navigation
  const handleFolderHover = (folderId: string) => {
    queryClient.prefetchQuery({
      queryKey: assetKeys.list(spaceUuid, folderId),
      queryFn: () => fetchAssetsAndFoldersSorted(api, folderId),
      staleTime: 1000 * 60 * 5,
    });
  };

  const handlePreviewNavigation = (direction: "prev" | "next") => {
    if (!previewAsset) return;

    const newIndex =
      direction === "prev"
        ? Math.max(0, previewIndex - 1)
        : Math.min(filteredAssets.length - 1, previewIndex + 1);

    setPreviewIndex(newIndex);
    setPreviewAsset(filteredAssets[newIndex]);
  };

  const handleRenameAsset = async (asset: Asset, newName: string) => {
    const normalize = (s: string) => s.trim().toLowerCase();
    const hasDuplicate = assets.some(
      (a) =>
        a.uuid !== asset.uuid &&
        a.folder_id === asset.folder_id &&
        a.type === asset.type &&
        normalize(a.name) === normalize(newName)
    );

    if (hasDuplicate) {
      toast.error(
        t("assets.assetCard.duplicateNameError", {
          type: asset.type,
          name: newName,
        })
      );
      setRenamingItemId(null);
      return;
    }

    const renameToast = toast.loading(
      t("assets.assetList.renaming", { name: newName })
    );
    try {
      await renameAsset({ id: asset.uuid, name: newName });
      toast.dismiss(renameToast);
    } catch (error) {
      console.error("Error renaming asset:", error);
      toast.dismiss(renameToast);
    }
  };

  const handleRenameFolder = async (folder: Folder, newName: string) => {
    const normalize = (s: string) => s.trim().toLowerCase();
    const hasDuplicate = folders.some(
      (f) =>
        f.id !== folder.id &&
        f.parent_id === folder.parent_id &&
        normalize(f.name) === normalize(newName)
    );

    if (hasDuplicate) {
      toast.error(
        t("assets.folderCard.duplicateFolderError", { name: newName })
      );
      setRenamingItemId(null);
      return;
    }

    const renameToast = toast.loading(
      t("assets.assetList.renamingFolder", { name: newName })
    );
    try {
      await renameFolder({
        id: folder.id,
        name: newName,
        parentId: folder.parent_id,
      });
      toast.dismiss(renameToast);
    } catch (error) {
      console.error("Error renaming folder:", error);
      toast.dismiss(renameToast);
    }
  };

  // Drag and drop (features.dragDrop)
  const handleAssetDragStart = (e: React.DragEvent, assetId: string) => {
    const itemsToDrag =
      selected.includes(assetId) && selected.length > 1 ? selected : [assetId];

    setDraggedAssets(itemsToDrag);
    e.dataTransfer.setData(
      "text/plain",
      JSON.stringify({
        type: "assets",
        items: itemsToDrag,
      })
    );
    e.dataTransfer.effectAllowed = "move";
  };

  const handleAssetDragEnd = () => {
    setDraggedAssets([]);
    setDropTarget(null);
  };

  const handleFolderDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleFolderDragEnter = (e: React.DragEvent, folderId: string) => {
    e.preventDefault();
    setDropTarget(folderId);
  };

  const handleFolderDragLeave = (e: React.DragEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;

    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setDropTarget(null);
    }
  };

  const handleFolderDrop = async (e: React.DragEvent, targetFolderId: string) => {
    e.preventDefault();
    setDropTarget(null);

    try {
      const dragData = JSON.parse(e.dataTransfer.getData("text/plain"));

      if (dragData.type === "assets" && dragData.items.length > 0) {
        await moveAssets({
          uuids: dragData.items,
          destinationId: targetFolderId,
        });

        if (selected.some((id) => dragData.items.includes(id))) {
          setSelected([]);
          setEnableCheckbox(false);
        }
      }
    } catch (error) {
      console.error("Error moving assets:", error);
      toast.error(t("assets.assetList.assetsMoveFailed"));
    } finally {
      setDraggedAssets([]);
    }
  };

  let emptyImage: string | undefined;
  if (!filteredAssets.length && !filteredDirectories.length) {
    if (activeTab === "media") emptyImage = emptyStateImages?.media;
    else if (activeTab === "document") emptyImage = emptyStateImages?.document;
    else if (activeTab === "link") emptyImage = emptyStateImages?.link;
  }

  const isEmpty =
    !isFetching && !filteredAssets.length && !filteredDirectories.length;
  const initialLoading =
    isFetching && !filteredAssets.length && !filteredDirectories.length;

  const isList = viewType === "list" || viewType === "grid-list";

  // Folders and assets each get their own grid so a short folder row never
  // shares a track with a tall tile. In the list both are plain rows.
  const gridClass = isList
    ? "grid grid-cols-1 gap-1.5"
    : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3";

  const listHeader = isList && (
    <div
      className={cn(
        assetListColumnsClass,
        "ps-2 pe-1.5 pb-1 text-xs text-zinc-500 dark:text-zinc-400"
      )}
      aria-hidden
    >
      <span>{t("assets.assetList.columnName")}</span>
      <span className={assetListCellMdClass}>
        {t("assets.assetList.columnSize")}
      </span>
      <span className={assetListCellMdClass}>
        {t("assets.assetList.columnAddedDate")}
      </span>
      <span className="text-end">{t("assets.assetList.columnAction")}</span>
    </div>
  );

  return (
    <div
      className={cn(
        // min-h-full, never h-full: a sticky child only stays stuck while its
        // parent's box is on screen, so a parent pinned to exactly one
        // viewport let the tabbar and the header scroll away as soon as the
        // list outgrew the screen. min-h-full grows with the content.
        "w-full min-h-full flex flex-col relative dark:bg-card",
        className
      )}
    >
      {/* Tabs, search and filters are ONE sticky layer. Keeping them in the
          same block is what retires the old hardcoded `top-[43px]` header
          offset: the header is no longer positioned against the tabbar, so it
          cannot overlap it at a different font size, breakpoint or zoom
          level. One block also means one z-index to reason about.

          It sticks under whatever chrome the host already pins to the top of
          the window: a host with its own sticky topbar sets
          `--nitx-top-inset` to that height, or this block hides behind it. */}
      <div className="sticky top-[var(--nitx-top-inset,0px)] z-30 bg-zinc-50 dark:bg-card">
        <AssetsTabbar sticky={false} />
        {/* Tight on a phone, where the tabbar already separates the header
            from the page title; a touch more air from `sm` up. */}
        <div className="px-4 pt-3 pb-3 sm:px-6 sm:pt-4 sm:pb-4">
          <AssetsHeader
            viewType={viewType}
            onChangeView={(v: AssetsViewType) => setViewType(v)}
            enableCheckbox={enableCheckbox}
            onEnableCheckbox={setEnableCheckbox}
            onSearch={(e) => setSearchTerm(e.target.value)}
            onUploadClick={() => setShowUploadModal(true)}
            onNewFolderClick={() => setShowCreateFolderModal(true)}
            onCreateLinkClick={
              features.links ? () => setShowNewLinkModal(true) : undefined
            }
          />
        </div>
      </div>

      {/* flex-1 so a short or empty list still fills the pane (EmptyList
          centers itself inside it) while a long one grows past it. */}
      <div className="w-full flex-1 flex flex-col px-4 pb-6 sm:px-6">
        {isEmpty ? (
          <EmptyList image={emptyImage} />
        ) : (
          <div
            className={cn(
              "w-full flex flex-col pb-5",
              // The gap between the folder block and the asset block. In the
              // list it stays a row gap so the table reads as one.
              isList ? "gap-1.5" : "gap-6",
              // The selection bar is fixed over the viewport, so the last
              // row needs room to clear it, plus whatever bottom chrome the
              // host app reports in --nitx-bottom-inset, or it cannot be
              // reached.
              selected.length > 0 &&
                "pb-[calc(6rem_+_var(--nitx-bottom-inset,0px))] md:pb-[calc(8rem_+_var(--nitx-bottom-inset,0px))]"
            )}
          >
            {listHeader}

            {/* First load: one row of folder cards, then asset tiles, all in
                the placeholder grey with the folder card's line of light. The
                row holds as many folders as the grid has columns. */}
            {initialLoading && (
              <p role="status" className="sr-only">
                {t("assets.assetList.loading")}
              </p>
            )}
            {initialLoading && !isList && (
              <div className={gridClass}>
                {FOLDER_SKELETON_VISIBILITY.map((visibility, i) => (
                  <div key={`folder-skeleton-${i}`} className={visibility}>
                    <FolderCardSkeleton index={i} />
                  </div>
                ))}
              </div>
            )}

            {filteredDirectories.length > 0 && (
              <div className={gridClass}>
              {filteredDirectories.map((folder, i) => (
                <div
                  key={folder.id}
                  className="animate-in fade-in slide-in-from-bottom-4 duration-200"
                  style={{ transitionDelay: `${i * 30}ms` }}
                >
                  <FolderCard
                    data={folder}
                    viewType={viewType}
                    onMove={handleMove}
                    allowSelect={enableCheckbox}
                    onClick={handleFolderClick}
                    onMouseEnter={() =>
                      !enableCheckbox && handleFolderHover(folder.id)
                    }
                    selected={selected.includes(folder.id)}
                    onDragOver={
                      features.dragDrop ? handleFolderDragOver : undefined
                    }
                    onDragEnter={
                      features.dragDrop
                        ? (e) => handleFolderDragEnter(e, folder.id)
                        : undefined
                    }
                    onDragLeave={
                      features.dragDrop ? handleFolderDragLeave : undefined
                    }
                    onDrop={
                      features.dragDrop
                        ? (e) => handleFolderDrop(e, folder.id)
                        : undefined
                    }
                    isDropTarget={dropTarget === folder.id}
                    onDelete={() => requestDeleteFolder(folder)}
                    onRename={(newName) => handleRenameFolder(folder, newName)}
                    onDownload={onDownloadFolder}
                    renderMenuItems={renderFolderMenuItems}
                  />
                </div>
              ))}
              </div>
            )}

            <div className={gridClass}>
              {visibleAssets.map((asset, i) => (
                <div
                  key={asset.uuid}
                  className="animate-in fade-in slide-in-from-bottom-4 duration-200"
                  style={{
                    transitionDelay: `${(filteredDirectories.length + i) * 30}ms`,
                  }}
                >
                  <AssetCard
                    data={asset}
                    viewType={viewType}
                    allowSelect={enableCheckbox}
                    onClick={(e) => handleAssetClick(e, asset.uuid)}
                    onMove={handleMove}
                    selected={selected.includes(asset.uuid)}
                    draggable={features.dragDrop && !enableCheckbox}
                    onDragStart={
                      features.dragDrop
                        ? (e) => handleAssetDragStart(e, asset.uuid)
                        : undefined
                    }
                    onDragEnd={
                      features.dragDrop ? handleAssetDragEnd : undefined
                    }
                    isDragging={draggedAssets.includes(asset.uuid)}
                    onDelete={() => requestDeleteAsset(asset)}
                    onRename={(newName) => handleRenameAsset(asset, newName)}
                    onDownload={onDownload}
                    renderActions={renderAssetActions}
                  />
                </div>
              ))}

              {loadingMore && (
                <LazyLoadingSkeleton viewType={viewType} count={6} />
              )}

              {hasMore && !loadingMore && (
                <div ref={observerRef} className="h-4 w-full col-span-full" />
              )}

              {initialLoading &&
                [...Array(isList ? 18 : 12)].map((_, i) => (
                  <AssetCardSkeleton viewType={viewType} index={i} key={i} />
                ))}
            </div>
          </div>
        )}
      </div>

      {enableCheckbox && (
        <SelectionBar
          count={selected.length}
          allSelected={
            selected.length > 0 &&
            selected.length === filteredAssets.length + filteredDirectories.length
          }
          onClear={() => setSelected([])}
          onSelectAll={selectAllItems}
          onMove={handleBulkMove}
          onDelete={handleBulkDelete}
        />
      )}

      {previewAsset && (
        <AssetsPreview
          previewAsset={previewAsset}
          previewIndex={previewIndex}
          filteredAssets={filteredAssets}
          setPreviewAsset={setPreviewAsset}
          setPreviewIndex={setPreviewIndex}
          handlePreviewNavigation={handlePreviewNavigation}
          type={activeTab}
          onDownload={onDownload}
        />
      )}

      {features.folders && (
        <MoveModal
          isOpen={showMoveModal}
          onClose={() => setShowMoveModal(false)}
          onMove={performMove}
          itemsToMove={itemsToMove}
          moveItemType={moveItemType}
        />
      )}

      {features.folders && (
        <CreateFolderModal
          open={showCreateFolderModal}
          onClose={() => setShowCreateFolderModal(false)}
        />
      )}

      {features.upload && (
        <AssetsUploadModal
          open={showUploadModal}
          onClose={() => setShowUploadModal(false)}
        />
      )}

      {features.links && (
        <NewLinkModal
          open={showNewLinkModal}
          onClose={() => setShowNewLinkModal(false)}
        />
      )}

      <ConfirmDeleteDialog
        state={confirmDelete}
        onClose={() => setConfirmDelete(null)}
      />
    </div>
  );
};

export default AssetsBrowser;
