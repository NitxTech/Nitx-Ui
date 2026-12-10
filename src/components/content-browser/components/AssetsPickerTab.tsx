"use client";

import React, { useMemo, useState } from "react";
import {
  AlignJustify,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Folder as FolderIcon,
  LayoutGrid,
  Play,
} from "lucide-react";

import { useNitxUiTranslation } from "../../../i18n/nitxuilib";
import { cn } from "../../../lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu";
import AssetThumbnail from "../../assets/components/AssetThumbnail";
import { AssetCardSkeleton } from "../../assets/components/AssetCard";
import type { AssetsSortBy } from "../../assets/hooks/use-assets-store";
import { assetListRowClass, formatAddedDate } from "../../assets/lib/card-styles";
import { sortItems } from "../../assets/lib/sort-items";
import {
  PICKER_TYPE_FILTERS,
  filterPickerAssets,
  filterPickerFolders,
  getPickerSizeLabel,
  getPickerThumbnail,
  type PickerTypeFilter,
} from "../lib/picker-assets";
import type { Asset, Folder } from "../types";

type PickerViewType = "grid" | "list";

const SORT_OPTIONS: AssetsSortBy[] = ["last_added", "oldest", "name_asc", "name_desc"];

const SORT_LABEL_KEY: Record<AssetsSortBy, string> = {
  last_added: "assets.assetsHeader.sortLastAdded",
  oldest: "assets.assetsHeader.sortOldest",
  name_asc: "assets.assetsHeader.sortNameAsc",
  name_desc: "assets.assetsHeader.sortNameDesc",
};

const TYPE_LABEL_KEY: Record<PickerTypeFilter, string> = {
  all: "assets.assetsTabbar.all",
  media: "assets.assetsTabbar.media",
  document: "assets.assetsTabbar.documents",
  link: "assets.assetsTabbar.links",
};

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background";

/** The Assets page's grid, one step narrower: the modal is not a full page. */
const GRID_CLASS = "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3";
const LIST_CLASS = "grid grid-cols-1 gap-1.5";

/** Name, Size, Added Date. The page's Action column has no place in a picker. */
const LIST_COLUMNS_CLASS =
  "grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_120px_160px] items-center gap-3";
const LIST_CELL_MD_CLASS = "hidden sm:block";

export interface AssetsPickerTabProps {
  assets: Asset[];
  folders: Folder[];
  searchTerm: string;
  isLoading: boolean;
  hasError: boolean;
  /** uuids of the chosen assets, from any folder. */
  selected: string[];
  onToggleAsset: (asset: Asset) => void;
  onOpenFolder: (folder: Folder) => void;
  /** Rendered by the modal, which owns the path and where focus goes. */
  breadcrumbs: React.ReactNode;
  emptyState: React.ReactNode;
  errorState: React.ReactNode;
  /**
   * Leave the Links type out of the filter: the modal already has a Links
   * tab beside this one, and two controls with one name would be confusing.
   */
  hideLinkFilter?: boolean;
}

/**
 * The Add Content modal's Assets tab, in the Assets page's design: the same
 * type filter, sort menu, grid and list views, tiles and rows. Every card is
 * a button, so the whole tab works from the keyboard.
 */
const AssetsPickerTab = ({
  assets,
  folders,
  searchTerm,
  isLoading,
  hasError,
  selected,
  onToggleAsset,
  onOpenFolder,
  breadcrumbs,
  emptyState,
  errorState,
  hideLinkFilter = false,
}: AssetsPickerTabProps) => {
  const { t } = useNitxUiTranslation();
  const [typeFilter, setTypeFilter] = useState<PickerTypeFilter>("all");
  const [sortBy, setSortBy] = useState<AssetsSortBy>("last_added");
  const [viewType, setViewType] = useState<PickerViewType>("grid");
  const isList = viewType === "list";

  const visibleAssets = useMemo(
    () => sortItems(filterPickerAssets(assets, typeFilter, searchTerm), sortBy),
    [assets, typeFilter, searchTerm, sortBy],
  );
  const visibleFolders = useMemo(
    () => sortItems(filterPickerFolders(folders, typeFilter, searchTerm), sortBy),
    [folders, typeFilter, searchTerm, sortBy],
  );

  const viewButton = (
    label: string,
    active: boolean,
    onClick: () => void,
    icon: React.ReactNode,
  ) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "flex size-7 items-center justify-center rounded-[8px] transition-colors cursor-pointer",
        FOCUS_RING,
        active
          ? "text-[#0000FF] dark:text-blue-400"
          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white",
      )}
    >
      {icon}
    </button>
  );

  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div
        role="group"
        aria-label={t("assets.assetsTabbar.region")}
        className="flex items-center gap-1 overflow-x-auto"
      >
        {PICKER_TYPE_FILTERS.filter((filter) => !(hideLinkFilter && filter === "link")).map((filter) => {
          const active = filter === typeFilter;
          return (
            <button
              key={filter}
              type="button"
              aria-pressed={active}
              onClick={() => setTypeFilter(filter)}
              className={cn(
                "h-8 shrink-0 rounded-[10px] px-3 text-xs font-medium transition-colors cursor-pointer",
                FOCUS_RING,
                active
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
              )}
            >
              {t(TYPE_LABEL_KEY[filter])}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 ms-auto">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn("flex items-center gap-1 rounded-[8px] py-1 text-xs cursor-pointer", FOCUS_RING)}
              aria-label={`${t("assets.assetsHeader.filter")} ${t(SORT_LABEL_KEY[sortBy])}`}
            >
              <span className="text-zinc-500 dark:text-zinc-400">
                {t("assets.assetsHeader.filter")}
              </span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {t(SORT_LABEL_KEY[sortBy])}
              </span>
              <ChevronDown className="size-3.5 text-zinc-600 dark:text-zinc-400" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          {/* Above the dialog, which sits at z-10000. */}
          <DropdownMenuContent
            align="end"
            className="z-[10002] rounded-[14px] corner-squircle min-w-[160px] p-1"
          >
            {SORT_OPTIONS.map((option) => (
              <DropdownMenuItem
                key={option}
                onSelect={() => setSortBy(option)}
                className="flex items-center justify-between gap-3 rounded-[8px] px-2.5 py-1.5 text-xs cursor-pointer"
              >
                <span>{t(SORT_LABEL_KEY[option])}</span>
                {option === sortBy && <Check className="size-3.5 text-[#0000FF]" aria-hidden />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex items-center gap-1 shrink-0">
          {viewButton(
            t("assets.assetsHeader.gridView"),
            !isList,
            () => setViewType("grid"),
            <LayoutGrid className="size-[18px] stroke-[1.75]" aria-hidden />,
          )}
          {viewButton(
            t("assets.assetsHeader.listView"),
            isList,
            () => setViewType("list"),
            <AlignJustify className="size-[18px] stroke-[1.75]" aria-hidden />,
          )}
        </div>
      </div>
    </div>
  );

  const renderThumbnail = (asset: Asset, variant: "grid" | "list") => {
    const thumbnail = getPickerThumbnail(asset);
    const inGrid = variant === "grid";
    if (thumbnail.processing) {
      return (
        <span className="flex size-full items-center justify-center bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">
          <Clock className={inGrid ? "size-8 stroke-[1.5]" : "size-3.5"} aria-hidden />
        </span>
      );
    }
    return (
      <AssetThumbnail
        inline
        src={thumbnail.src}
        alt=""
        kind={thumbnail.kind}
        className="size-full object-cover"
        iconClassName={inGrid ? "size-8 sm:size-10" : "size-3.5"}
      />
    );
  };

  const selectionBox = (isSelected: boolean, className?: string) => (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[6px] border",
        isSelected
          ? "border-[#0000FF] bg-[#0000FF] text-white"
          : "border-zinc-300 bg-white text-transparent dark:border-zinc-600 dark:bg-zinc-900",
        className,
      )}
    >
      {isSelected && <Check className="size-3 stroke-[3]" />}
    </span>
  );

  const renderAssetTile = (asset: Asset) => {
    const isSelected = selected.includes(asset.uuid);
    return (
      <button
        type="button"
        key={asset.uuid}
        aria-pressed={isSelected}
        title={asset.name}
        onClick={() => onToggleAsset(asset)}
        className={cn(
          "group relative isolate block aspect-[8/7] w-full overflow-hidden rounded-[14px] cursor-pointer text-start",
          "bg-zinc-100 dark:bg-zinc-900",
          FOCUS_RING,
          isSelected && "ring-2 ring-[#0000FF] ring-offset-2 ring-offset-background dark:ring-blue-400",
        )}
      >
        <span className="absolute inset-0 block overflow-hidden">
          {renderThumbnail(asset, "grid")}
        </span>
        {asset.type === "video" && asset.is_ready && (
          <span className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
            <span className="flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
              <Play className="size-4 fill-white text-white translate-x-px" aria-hidden />
            </span>
          </span>
        )}
        {selectionBox(isSelected, "absolute top-2.5 start-2.5 z-30 size-[18px] shadow-sm")}
        {/* The name is always shown: a picker has no preview to fall back on. */}
        <span className="absolute inset-x-0 bottom-0 z-20 block bg-gradient-to-t from-black/70 via-black/35 to-transparent px-2.5 pb-2 pt-6">
          <span
            dir="auto"
            className="block truncate text-xs font-medium text-white drop-shadow-sm text-left rtl:text-right sm:text-[13px]"
          >
            {asset.name}
          </span>
        </span>
      </button>
    );
  };

  const renderAssetRow = (asset: Asset) => {
    const isSelected = selected.includes(asset.uuid);
    return (
      <button
        type="button"
        key={asset.uuid}
        aria-pressed={isSelected}
        title={asset.name}
        onClick={() => onToggleAsset(asset)}
        className={cn(
          "w-full cursor-pointer ps-2 pe-3 text-start transition-colors",
          assetListRowClass,
          LIST_COLUMNS_CLASS,
          FOCUS_RING,
          isSelected
            ? "border-[#0000FF] bg-blue-50/60 dark:border-blue-400 dark:bg-blue-950/30"
            : "hover:border-zinc-300 dark:hover:border-zinc-700",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selectionBox(isSelected, "size-4")}
          <span className="relative block size-6 shrink-0 overflow-hidden rounded-[6px] bg-zinc-100 dark:bg-zinc-800">
            {renderThumbnail(asset, "list")}
          </span>
          <span
            dir="auto"
            className="block min-w-0 truncate text-sm font-medium text-zinc-900 dark:text-zinc-100 text-left rtl:text-right"
          >
            {asset.name}
          </span>
        </span>
        <span className={cn(LIST_CELL_MD_CLASS, "truncate text-xs text-zinc-600 dark:text-zinc-400")}>
          {getPickerSizeLabel(asset)}
        </span>
        <span className={cn(LIST_CELL_MD_CLASS, "truncate text-xs text-zinc-600 dark:text-zinc-400")}>
          {formatAddedDate(asset.created_at)}
        </span>
      </button>
    );
  };

  /** A folder is the same 40px row in both views; pressing it opens the folder. */
  const renderFolder = (folder: Folder) => (
    <button
      type="button"
      key={folder.id}
      title={folder.name}
      onClick={() => onOpenFolder(folder)}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 ps-2.5 pe-2 text-start transition-colors",
        assetListRowClass,
        FOCUS_RING,
        "hover:border-zinc-300 dark:hover:border-zinc-700",
      )}
    >
      <FolderIcon className="size-4 shrink-0 fill-sky-500/20 text-sky-600 dark:text-sky-400" aria-hidden />
      <span
        dir="auto"
        className="block min-w-0 flex-1 truncate text-sm font-medium text-zinc-900 dark:text-zinc-100 text-left rtl:text-right"
      >
        {folder.name}
      </span>
      <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
        {folder.assets_count || 0} {t("addContentModal.items")}
      </span>
      <ChevronRight className="size-3.5 shrink-0 text-zinc-400 rtl:rotate-180" aria-hidden />
    </button>
  );

  const listHeader = isList && (
    <div
      aria-hidden
      className={cn(LIST_COLUMNS_CLASS, "ps-2 pe-3 pb-1 text-xs text-zinc-500 dark:text-zinc-400")}
    >
      <span>{t("assets.assetList.columnName")}</span>
      <span className={LIST_CELL_MD_CLASS}>{t("assets.assetList.columnSize")}</span>
      <span className={LIST_CELL_MD_CLASS}>{t("assets.assetList.columnAddedDate")}</span>
    </div>
  );

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col gap-3">
          <p role="status" className="sr-only">
            {t("assets.assetList.loading")}
          </p>
          <div className={isList ? LIST_CLASS : GRID_CLASS} aria-hidden>
            {Array.from({ length: isList ? 8 : 10 }).map((_, i) => (
              <AssetCardSkeleton key={i} viewType={viewType} index={i} />
            ))}
          </div>
        </div>
      );
    }
    if (hasError) return errorState;
    if (visibleAssets.length === 0 && visibleFolders.length === 0) return emptyState;

    return (
      <div className={cn("flex flex-col", isList ? "gap-1.5" : "gap-5")}>
        {listHeader}
        {visibleFolders.length > 0 && (
          <div className={isList ? LIST_CLASS : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"}>
            {visibleFolders.map(renderFolder)}
          </div>
        )}
        {visibleAssets.length > 0 && (
          <div className={isList ? LIST_CLASS : GRID_CLASS}>
            {visibleAssets.map(isList ? renderAssetRow : renderAssetTile)}
          </div>
        )}
      </div>
    );
  };

  return (
    // The 2px inset leaves room for the selected tile's ring.
    <div className="flex flex-col gap-3 p-0.5">
      {toolbar}
      {breadcrumbs}
      {renderBody()}
    </div>
  );
};

export default AssetsPickerTab;
