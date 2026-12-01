"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import {
  Check,
  ChevronRight,
  Film,
  FolderOpen,
  Grid2x2,
  Grid2X2Plus,
  Home,
  Layout,
  Link,
  Monitor,
  Plus,
  Tv,
  TvMinimalPlay,
} from "lucide-react";

import { SequenceDuration } from "../../ui/sequence-duration";

import { useNitxUiTranslation } from "../../../i18n/nitxuilib";
import { DrawerDialog } from "../../space-selector/ui/drawer-dialog";
import { Button } from "../../space-selector/ui/button";
import SearchInput from "../../space-selector/ui/search-input";
import { Skeleton } from "../../space-selector/ui/skeleton";
import { cn } from "../../space-selector/lib/utils";
import { ChannelSolidPlayIcon } from "../icons/ChannelSolidPlayIcon";
import {
  AddContentModalProps,
  App,
  AppInstance,
  Asset,
  CanvasAsset,
  Channel,
  ContentItem,
  Folder,
  Layout as LayoutType,
  Sequence,
  TabId,
} from "../types";

const ALL_TABS: TabId[] = ["Assets", "Links", "Apps", "Sequences", "Layout", "Channels", "Canvas"];

interface PathItem {
  id: string | null;
  label: string;
}

const SkeletonCard = () => (
  <div className="relative flex items-center rounded-md border overflow-hidden shadow border-[#ECEFF1] animate-pulse">
    <Skeleton className="w-[110px] h-[86px] flex-shrink-0 rounded-none" />
    <div className="pl-3 space-y-2">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-3 w-16" />
    </div>
  </div>
);

const SkeletonGrid = ({ count = 6 }: { count?: number }) => (
  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4 py-2">
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);

/** The lists the modal loads, each with its own error and retry. */
type Resource = "assets" | "layouts" | "sequences" | "channels" | "apps" | "canvas";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background";

/**
 * The default Button variant draws dark:text-zinc-800 on bg-primary (#0000FF),
 * about 1.7:1 in dark mode. White text on that blue is about 8.6:1.
 */
const PRIMARY_BUTTON_DARK_TEXT = "dark:text-primary-foreground";

const CARD_BASE =
  "relative w-full cursor-pointer flex items-center rounded-md border overflow-hidden shadow text-start transition-colors";

const SelectionIndicator = ({ selected }: { selected: boolean }) => (
  <span
    aria-hidden="true"
    className={cn(
      "w-5 h-5 rounded-full flex absolute end-4 items-center justify-center",
      selected
        ? "bg-primary"
        : "bg-white dark:bg-card border border-gray-300 dark:border-zinc-700",
    )}
  >
    {selected && <Check className="w-3 h-3 text-white" />}
  </span>
);

interface SelectableCardProps {
  selected: boolean;
  onToggle: () => void;
  /** Full item name, shown on hover. */
  title: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * A selectable item: a real button, so it is reachable with Tab and toggles
 * with Enter or Space, and aria-pressed tells assistive tech it is selected.
 * Children must be phrasing content (spans, images), as a button requires.
 */
const SelectableCard = ({
  selected,
  onToggle,
  title,
  className,
  style,
  children,
}: SelectableCardProps) => (
  <button
    type="button"
    aria-pressed={selected}
    title={title}
    onClick={onToggle}
    style={style}
    className={cn(
      CARD_BASE,
      FOCUS_RING,
      selected
        ? "border-primary bg-primary/5 dark:bg-primary/20"
        : "border-[#ECEFF1] dark:border-zinc-800 hover:border-primary/40",
      className,
    )}
  >
    {children}
    <SelectionIndicator selected={selected} />
  </button>
);

/** Name and detail lines of a card; the name truncates with CSS, never by slicing. */
const CardText = ({ name, children }: { name: string; children?: React.ReactNode }) => (
  <span className="flex-1 min-w-0 ps-3 pe-10 py-2 text-start">
    {/* dir=auto orders the name's own text; alignment still follows the page. */}
    <span dir="auto" className="block text-sm font-medium truncate text-left rtl:text-right">
      {name}
    </span>
    {children}
  </span>
);

const documentsImages: Record<string, string> = {
  "application/pdf": "/pdf.svg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "/doc.svg",
};

const AddContentModal = ({
  open,
  onClose,
  onSelect,
  api,
  spaceUuid,
  allowedTabs = ALL_TABS,
  onUploadClick,
  singleSelect = false,
  emptyAction,
}: AddContentModalProps) => {
  const { t } = useNitxUiTranslation();

  const [activeTab, setActiveTab] = useState<TabId>("Assets");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPath, setCurrentPath] = useState<PathItem[]>([
    { id: null, label: t("addContentModal.allAssets") },
  ]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  // Raw data
  const [assets, setAssets] = useState<Asset[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [layouts, setLayouts] = useState<LayoutType[]>([]);
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [apps, setApps] = useState<App[]>([]);
  const [appInstances, setAppInstances] = useState<AppInstance[]>([]);
  const [canvasAssets, setCanvasAssets] = useState<CanvasAsset[]>([]);

  // Loading states
  const [isLoadingAssets, setIsLoadingAssets] = useState(false);
  const [isLoadingLayouts, setIsLoadingLayouts] = useState(false);
  const [isLoadingSequences, setIsLoadingSequences] = useState(false);
  const [isLoadingChannels, setIsLoadingChannels] = useState(false);
  const [isLoadingApps, setIsLoadingApps] = useState(false);
  const [isLoadingCanvas, setIsLoadingCanvas] = useState(false);

  // Load failures, and a counter per list that Retry bumps to fetch it again.
  const [loadErrors, setLoadErrors] = useState<Partial<Record<Resource, boolean>>>({});
  const [reloadKeys, setReloadKeys] = useState<Record<Resource, number>>({
    assets: 0,
    layouts: 0,
    sequences: 0,
    channels: 0,
    apps: 0,
    canvas: 0,
  });
  const retry = (resource: Resource) =>
    setReloadKeys((prev) => ({ ...prev, [resource]: prev[resource] + 1 }));

  // After opening a folder or a breadcrumb, keyboard focus moves to the
  // current breadcrumb, since the button that was pressed is gone.
  const currentCrumbRef = useRef<HTMLButtonElement>(null);
  const focusCurrentCrumb = useRef(false);

  // Selections
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [selectedLayout, setSelectedLayout] = useState<string | null>(null);
  const [selectedSequences, setSelectedSequences] = useState<string[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
  const [selectedAppInstances, setSelectedAppInstances] = useState<string[]>([]);
  const [selectedCanvasAssets, setSelectedCanvasAssets] = useState<string[]>([]);

  const effectiveTabs = ALL_TABS.filter((t) => allowedTabs.includes(t));
  const firstTab = effectiveTabs[0] ?? "Assets";

  // Reset all state when modal opens
  useEffect(() => {
    if (!open) return;
    setActiveTab(firstTab);
    setSearchTerm("");
    setCurrentPath([{ id: null, label: t("addContentModal.allAssets") }]);
    setCurrentFolderId(null);
    setSelectedAssets([]);
    setSelectedLayout(null);
    setSelectedSequences([]);
    setSelectedChannel(null);
    setSelectedAppInstances([]);
    setSelectedCanvasAssets([]);
  }, [open]);

  /**
   * Runs one list's fetch. A failure is recorded for that list so the tab can
   * show it with Retry, and a response that arrives after the effect was
   * cleaned up (folder changed, modal closed, retried) is ignored.
   */
  const load = <T,>(
    resource: Resource,
    setLoading: (loading: boolean) => void,
    fetcher: () => Promise<T>,
    onData: (data: T) => void,
  ) => {
    let active = true;
    setLoading(true);
    setLoadErrors((prev) => ({ ...prev, [resource]: false }));
    fetcher()
      .then((data) => {
        if (active) onData(data);
      })
      .catch((error) => {
        console.error(error);
        if (active) setLoadErrors((prev) => ({ ...prev, [resource]: true }));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  };

  // Fetch assets/folders when open or folder changes
  useEffect(() => {
    if (!open) return;
    return load(
      "assets",
      setIsLoadingAssets,
      () => api.fetchAssets(currentFolderId),
      ({ assets, folders }) => {
        setAssets(assets);
        setFolders(folders);
      },
    );
  }, [open, currentFolderId, api, reloadKeys.assets]);

  // Fetch layouts once on open
  useEffect(() => {
    if (!open || !effectiveTabs.includes("Layout")) return;
    return load("layouts", setIsLoadingLayouts, () => api.fetchLayouts(), setLayouts);
  }, [open, reloadKeys.layouts]);

  // Fetch sequences once on open
  useEffect(() => {
    if (!open || !effectiveTabs.includes("Sequences")) return;
    return load("sequences", setIsLoadingSequences, () => api.fetchSequences(), setSequences);
  }, [open, reloadKeys.sequences]);

  // Fetch channels once on open
  useEffect(() => {
    if (!open || !effectiveTabs.includes("Channels")) return;
    return load("channels", setIsLoadingChannels, () => api.fetchChannels(), setChannels);
  }, [open, reloadKeys.channels]);

  // Fetch apps, then instances
  useEffect(() => {
    if (!open || !effectiveTabs.includes("Apps")) return;
    return load(
      "apps",
      setIsLoadingApps,
      async () => {
        const fetchedApps = await api.fetchApps(spaceUuid);
        const instances = await Promise.all(
          fetchedApps.map((app) => api.fetchAppInstances(spaceUuid, app.id)),
        );
        return { fetchedApps, instances: instances.flat() };
      },
      ({ fetchedApps, instances }) => {
        setApps(fetchedApps);
        setAppInstances(instances);
      },
    );
  }, [open, spaceUuid, reloadKeys.apps]);

  // Fetch canvas assets once on open
  useEffect(() => {
    if (!open || !effectiveTabs.includes("Canvas")) return;
    return load("canvas", setIsLoadingCanvas, () => api.fetchCanvasAssets(), setCanvasAssets);
  }, [open, reloadKeys.canvas]);

  useEffect(() => {
    if (!focusCurrentCrumb.current) return;
    focusCurrentCrumb.current = false;
    currentCrumbRef.current?.focus();
  }, [currentPath]);

  const term = searchTerm.toLowerCase();

  const filteredAssets = assets.filter((a) => a.name.toLowerCase().includes(term));
  const filteredFolders = folders.filter((f) => f.name.toLowerCase().includes(term));
  const filteredLayouts = layouts.filter((l) => l.name.toLowerCase().includes(term));
  const filteredSequences = sequences.filter((s) => s.name.toLowerCase().includes(term));
  const filteredChannels = channels.filter((c) => c.name.toLowerCase().includes(term));
  const filteredLinkAssets = assets.filter(
    (a) => a.type === "link" && a.name.toLowerCase().includes(term),
  );
  const filteredAppInstances = appInstances.filter(
    (i) =>
      (i.name || "").toLowerCase().includes(term) ||
      (i.app_name || "").toLowerCase().includes(term),
  );
  const filteredCanvasAssets = canvasAssets.filter((c) =>
    (c.name || "").toLowerCase().includes(term),
  );

  const formatDate = (dateString: string) =>
    format(new Date(dateString), "MMM d, yyyy");

  const handleFolderClick = (folder: Folder) => {
    focusCurrentCrumb.current = true;
    setCurrentPath((prev) => [...prev, { id: folder.id, label: folder.name }]);
    setCurrentFolderId(folder.id);
  };

  const handlePathClick = (index: number) => {
    focusCurrentCrumb.current = true;
    const newPath = currentPath.slice(0, index + 1);
    setCurrentPath(newPath);
    setCurrentFolderId(newPath[newPath.length - 1].id);
  };

  const handleActiveTab = (tab: TabId) => {
    setActiveTab(tab);
    if (tab !== "Assets") {
      setCurrentPath([{ id: null, label: t("addContentModal.allAssets") }]);
      setCurrentFolderId(null);
    }
    setSelectedAssets([]);
    setSelectedLayout(null);
    setSelectedSequences([]);
    setSelectedChannel(null);
    setSelectedCanvasAssets([]);
  };

  const toggleAssetSelection = (uuid: string) => {
    setSelectedAssets((prev) => {
      if (prev.includes(uuid)) return prev.filter((id) => id !== uuid);
      return singleSelect ? [uuid] : [...prev, uuid];
    });
    setSelectedLayout(null);
  };

  const toggleCanvasSelection = (uuid: string) => {
    setSelectedCanvasAssets((prev) => {
      if (prev.includes(uuid)) return prev.filter((id) => id !== uuid);
      return singleSelect ? [uuid] : [...prev, uuid];
    });
  };

  const toggleLayoutSelection = (uuid: string) => {
    setSelectedLayout((prev) => (prev === uuid ? null : uuid));
    setSelectedAssets([]);
    setSelectedSequences([]);
    setSelectedChannel(null);
  };

  const toggleSequenceSelection = (id: string) => {
    setSelectedSequences((prev) => {
      if (prev.includes(id)) return prev.filter((seqId) => seqId !== id);
      return singleSelect ? [id] : [...prev, id];
    });
    setSelectedAssets([]);
    setSelectedLayout(null);
    setSelectedChannel(null);
  };

  const toggleChannelSelection = (id: string) => {
    setSelectedChannel((prev) => (prev === id ? null : id));
    setSelectedAssets([]);
    setSelectedLayout(null);
    setSelectedSequences([]);
  };

  const handleAddContent = () => {
    if (selectedAppInstances.length > 0) {
      const selected = appInstances.filter((i) =>
        selectedAppInstances.includes(i.id),
      );
      const items: ContentItem[] = selected.map((inst) => ({
        type: "app",
        screenable_type: "app",
        screenable_id: inst.raw?.asset?.id || inst.id,
        uuid: inst.id,
        name: inst.name,
        instanceId: inst.id,
        app_id: inst.app_id,
        app: inst.raw,
        is_ready: true,
        duration: { hours: "00", minutes: "01", seconds: "00" },
        created_at: inst.raw?.created_at || new Date().toISOString(),
        updated_at: inst.raw?.updated_at || new Date().toISOString(),
      }));
      onSelect(items);
      onClose();
      return;
    }

    if (selectedCanvasAssets.length > 0) {
      const selected = canvasAssets.filter((c) =>
        selectedCanvasAssets.includes(c.uuid),
      );
      const items: ContentItem[] = selected.map((canvas) => ({
        ...canvas,
        screenable_type: "asset" as const,
      }));
      onSelect(items);
      onClose();
      return;
    }

    if (selectedAssets.length > 0) {
      const items = assets.filter((a) => selectedAssets.includes(a.uuid));
      if (items.length > 0) onSelect(items as ContentItem[]);
    } else if (selectedLayout) {
      const layout = layouts.find((l) => l.uuid === selectedLayout);
      if (layout)
        onSelect([
          { ...layout, type: "layout", screenable_type: "layout" } as ContentItem,
        ]);
    } else if (selectedSequences.length > 0) {
      const items = sequences.filter((s) => selectedSequences.includes(s.id));
      if (items.length > 0) {
        onSelect(
          items.map(
            (sequence) =>
              ({ ...sequence, type: "sequence", screenable_type: "sequence" } as ContentItem)
          )
        );
      }
    } else if (selectedChannel) {
      const channel = channels.find((c) => c.id === selectedChannel);
      if (channel)
        onSelect([
          { ...channel, type: "channel", screenable_type: "channel" } as ContentItem,
        ]);
    }

    onClose();
  };

  const hasSelection =
    selectedAssets.length > 0 ||
    selectedAppInstances.length > 0 ||
    selectedCanvasAssets.length > 0 ||
    !!selectedLayout ||
    selectedSequences.length > 0 ||
    !!selectedChannel;

  // ── Sub-components ──────────────────────────────────────────────────────────

  // A render function, not a component, so the breadcrumb buttons keep their
  // DOM nodes (and focus) across renders.
  const renderBreadcrumbs = () => (
    <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-zinc-400 mb-3 px-1">
      <Home className="size-4" aria-hidden="true" />
      {currentPath.map((pathItem, index) => {
        const isCurrent = index === currentPath.length - 1;
        return (
          <React.Fragment key={index}>
            <button
              type="button"
              ref={isCurrent ? currentCrumbRef : undefined}
              aria-current={isCurrent ? "location" : undefined}
              onClick={() => handlePathClick(index)}
              className={cn(
                "rounded-sm hover:text-blue-600 dark:hover:text-blue-400 transition-colors",
                FOCUS_RING,
                isCurrent
                  ? "text-gray-900 dark:text-zinc-100 font-medium"
                  : "text-gray-500 dark:text-zinc-400",
              )}
            >
              {pathItem.label}
            </button>
            {index < currentPath.length - 1 && (
              <ChevronRight
                aria-hidden="true"
                className="size-3 text-gray-400 dark:text-zinc-500 rtl:rotate-180"
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );

  const renderEmptyState = () => (
    <div className="flex flex-col items-center justify-center gap-3 h-40 text-sm text-center">
      <p className="text-gray-500 dark:text-zinc-400">{t("addContentModal.noItems")}</p>
      {emptyAction && (
        <Button type="button" size="sm" variant="outline" onClick={emptyAction.onClick}>
          {emptyAction.label}
        </Button>
      )}
    </div>
  );

  const renderLoadError = (resource: Resource) => (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 h-40 text-sm text-center"
    >
      <p className="text-gray-700 dark:text-zinc-300">{t("addContentModal.loadFailed")}</p>
      <Button type="button" size="sm" variant="outline" onClick={() => retry(resource)}>
        {t("addContentModal.retry")}
      </Button>
    </div>
  );

  // Thumbnails are decorative: the card's text already carries the name.
  const renderAssetThumbnail = (asset: Asset) => (
    <span className="block w-[110px] h-[86px] flex-shrink-0 relative">
      {asset.type === "image" && (
        <img
          src={asset.is_ready ? asset.image?.thumbnail_path : "/clock.svg"}
          alt=""
          className={cn(
            "object-cover object-center h-full w-[110px]",
            !asset.is_ready && "bg-amber-50 p-10",
          )}
        />
      )}
      {asset.type === "link" && (
        <img
          src={
            asset.is_ready
              ? asset.link?.thumbnail_url || "/link-fallback.svg"
              : "/link-fallback.svg"
          }
          alt=""
          className="w-full object-cover inset-0 shrink-0"
        />
      )}
      {asset.type === "video" && (
        <>
          <img
            src={asset.is_ready ? asset.video?.thumbnail_path : "/clock.svg"}
            alt=""
            className={cn(
              "object-cover object-center h-full w-[110px]",
              !asset.is_ready && "bg-amber-50 p-20",
            )}
          />
          {asset.is_ready && (
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <img src="/video-play.svg" alt="" />
            </span>
          )}
        </>
      )}
      {asset.type === "document" && (
        <img
          src={
            asset.is_ready
              ? documentsImages[asset.document?.mime_type ?? ""] ?? "/doc.svg"
              : "/clock.svg"
          }
          alt=""
          className={cn(
            "object-cover object-center h-full w-[110px]",
            !asset.is_ready && "bg-amber-50",
          )}
        />
      )}
    </span>
  );

  const renderAssetCard = (asset: Asset) => (
    <SelectableCard
      key={asset.uuid}
      selected={selectedAssets.includes(asset.uuid)}
      onToggle={() => toggleAssetSelection(asset.uuid)}
      title={asset.name}
    >
      {renderAssetThumbnail(asset)}
      <CardText name={asset.name}>
        <span className="block text-xs text-gray-600 dark:text-zinc-300">
          {t("addContentModal.upload")} {formatDate(asset.created_at)}
        </span>
      </CardText>
    </SelectableCard>
  );

  const renderFolderCard = (folder: Folder) => (
    <button
      type="button"
      key={folder.id}
      title={folder.name}
      onClick={() => handleFolderClick(folder)}
      className={cn(
        CARD_BASE,
        FOCUS_RING,
        "border-[#ECEFF1] dark:border-zinc-800 hover:border-primary/40",
      )}
    >
      <span className="w-[110px] h-[86px] flex-shrink-0 flex items-center justify-center bg-sky-100">
        <FolderOpen aria-hidden="true" className="text-sky-600 size-8" />
      </span>
      <span className="flex-1 min-w-0 ps-3 pe-3 py-2 text-start">
        <span
          dir="auto"
          className="block text-sm font-medium truncate text-left rtl:text-right"
        >
          {folder.name}
        </span>
        <span className="block text-xs text-gray-600 dark:text-zinc-300">
          {folder.assets_count || 0} {t("addContentModal.items")}
        </span>
      </span>
    </button>
  );

  const renderLayoutCard = (layout: LayoutType) => (
    <SelectableCard
      key={layout.uuid}
      selected={selectedLayout === layout.uuid}
      onToggle={() => toggleLayoutSelection(layout.uuid)}
      title={layout.name}
    >
      <span className="w-[110px] h-[86px] flex-shrink-0 flex items-center justify-center bg-[#FEBC2E]">
        <Layout aria-hidden="true" className="fill-white text-[#FEBC2E] size-8" />
      </span>
      <CardText name={layout.name} />
    </SelectableCard>
  );

  const renderSequenceCard = (sequence: Sequence) => (
    <SelectableCard
      key={sequence.id}
      selected={selectedSequences.includes(sequence.id)}
      onToggle={() => toggleSequenceSelection(sequence.id)}
      title={sequence.name}
    >
      <span className="w-[110px] h-[86px] flex-shrink-0 flex items-center justify-center bg-[#00C4CC]">
        <Film aria-hidden="true" className="text-white size-8" />
      </span>
      <CardText name={sequence.name}>
        <span className="block">
          <SequenceDuration
            seconds={sequence.total_duration}
            className="text-xs text-gray-600 dark:text-zinc-300"
          />
        </span>
      </CardText>
    </SelectableCard>
  );

  const renderChannelCard = (channel: Channel) => (
    <SelectableCard
      key={channel.id}
      selected={selectedChannel === channel.id}
      onToggle={() => toggleChannelSelection(channel.id)}
      title={channel.name}
    >
      <span className="w-[110px] h-[86px] flex-shrink-0 flex items-center justify-center bg-[#575DFC]">
        <ChannelSolidPlayIcon baseColor="white" playColor="#4B53FB" />
      </span>
      <CardText name={channel.name}>
        <span className="block text-xs text-gray-600 dark:text-zinc-300">
          {channel.isPublished ? t("addContentModal.published") : t("addContentModal.draft")}
        </span>
      </CardText>
    </SelectableCard>
  );

  const renderGrid = (children: React.ReactNode[]) => (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4 py-2">
      {children.map((child, i) => (
        <div
          key={i}
          className="animate-in fade-in slide-in-from-bottom-4 duration-200"
          style={{ animationDelay: `${i * 30}ms` }}
        >
          {child}
        </div>
      ))}
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case "Assets": {
        // The breadcrumbs stay first in every state, so they keep focus and
        // the publisher can go back up a level after a failed load.
        if (isLoadingAssets) {
          return (
            <div className="space-y-4">
              {renderBreadcrumbs()}
              <div>
                <Skeleton className="h-5 w-16 mb-2" />
                <SkeletonGrid count={3} />
              </div>
              <div>
                <Skeleton className="h-5 w-12 mb-2" />
                <SkeletonGrid count={6} />
              </div>
            </div>
          );
        }
        if (loadErrors.assets) {
          return (
            <div className="space-y-4">
              {renderBreadcrumbs()}
              {renderLoadError("assets")}
            </div>
          );
        }
        const hasContent = filteredAssets.length > 0 || filteredFolders.length > 0;
        return (
          <div className="space-y-4">
            {renderBreadcrumbs()}
            {hasContent ? (
              <>
                {filteredFolders.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                      {t("addContentModal.folders")}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4">
                      {filteredFolders.map((f, i) => (
                        <div
                          key={f.id}
                          className="animate-in fade-in slide-in-from-bottom-4 duration-200"
                          style={{ animationDelay: `${i * 30}ms` }}
                        >
                          {renderFolderCard(f)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {filteredAssets.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
                      {t("addContentModal.assets")}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4 py-2">
                      {filteredAssets.map((a, i) => (
                        <div
                          key={a.uuid}
                          className="animate-in fade-in slide-in-from-bottom-4 duration-200"
                          style={{ animationDelay: `${i * 30}ms` }}
                        >
                          {renderAssetCard(a)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              renderEmptyState()
            )}
          </div>
        );
      }

      case "Links":
        if (isLoadingAssets) return <SkeletonGrid count={6} />;
        if (loadErrors.assets) return renderLoadError("assets");
        return filteredLinkAssets.length > 0
          ? renderGrid(filteredLinkAssets.map((a) => renderAssetCard(a)))
          : renderEmptyState();

      case "Apps":
        if (isLoadingApps) return <SkeletonGrid count={6} />;
        if (loadErrors.apps) return renderLoadError("apps");
        return filteredAppInstances.length > 0 ? (
          <div>
            <h3 className="text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
              {t("addContentModal.apps")}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4 py-2">
              {filteredAppInstances.map((inst, index) => (
                <SelectableCard
                  key={inst.id}
                  selected={selectedAppInstances.includes(inst.id)}
                  onToggle={() =>
                    setSelectedAppInstances((prev) =>
                      prev.includes(inst.id)
                        ? prev.filter((id) => id !== inst.id)
                        : [...prev, inst.id],
                    )
                  }
                  title={inst.name}
                  className="animate-in fade-in slide-in-from-bottom-4 duration-200"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <span className="w-[86px] h-[86px] flex-shrink-0 flex items-center justify-center bg-gray-50 dark:bg-card">
                    {inst.app_icon_url ? (
                      <img src={inst.app_icon_url} alt="" className="w-10 h-10" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="w-10 h-10 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 flex items-center justify-center text-sm font-semibold"
                      >
                        {(inst.app_name || "A").charAt(0)}
                      </span>
                    )}
                  </span>
                  <CardText name={inst.name}>
                    <span dir="auto" className="block text-xs text-gray-600 dark:text-zinc-300 truncate text-left rtl:text-right">
                      {inst.app_name}
                    </span>
                  </CardText>
                </SelectableCard>
              ))}
            </div>
          </div>
        ) : (
          renderEmptyState()
        );

      case "Sequences":
        if (isLoadingSequences) return <SkeletonGrid count={6} />;
        if (loadErrors.sequences) return renderLoadError("sequences");
        return filteredSequences.length > 0
          ? renderGrid(filteredSequences.map((s) => renderSequenceCard(s)))
          : renderEmptyState();

      case "Channels":
        if (isLoadingChannels) return <SkeletonGrid count={6} />;
        if (loadErrors.channels) return renderLoadError("channels");
        return filteredChannels.length > 0
          ? renderGrid(filteredChannels.map((c) => renderChannelCard(c)))
          : renderEmptyState();

      case "Layout":
        if (isLoadingLayouts) return <SkeletonGrid count={6} />;
        if (loadErrors.layouts) return renderLoadError("layouts");
        return filteredLayouts.length > 0
          ? renderGrid(filteredLayouts.map((l) => renderLayoutCard(l)))
          : renderEmptyState();

      case "Canvas":
        if (isLoadingCanvas) return <SkeletonGrid count={6} />;
        if (loadErrors.canvas) return renderLoadError("canvas");
        return filteredCanvasAssets.length > 0 ? (
          <div>
            <h3 className="text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
              {t("addContentModal.canvas")}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4 py-2">
              {filteredCanvasAssets.map((canvas, index) => (
                <SelectableCard
                  key={canvas.uuid}
                  selected={selectedCanvasAssets.includes(canvas.uuid)}
                  onToggle={() => toggleCanvasSelection(canvas.uuid)}
                  title={canvas.name}
                  className="animate-in fade-in slide-in-from-bottom-4 duration-200"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <span className="w-[110px] h-[86px] flex-shrink-0 flex items-center justify-center bg-[#7C3AED]">
                    <Monitor aria-hidden="true" className="text-white size-8" />
                  </span>
                  <CardText name={canvas.name}>
                    <span className="block text-xs text-gray-600 dark:text-zinc-300">
                      {t("addContentModal.upload")} {format(new Date(canvas.created_at), "MMM d, yyyy")}
                    </span>
                  </CardText>
                </SelectableCard>
              ))}
            </div>
          </div>
        ) : (
          renderEmptyState()
        );

      default:
        return null;
    }
  };

  const tabConfig: Record<TabId, { label: string; icon: React.ElementType }> = {
    Assets: { label: t("addContentModal.assets"), icon: FolderOpen },
    Links: { label: t("addContentModal.links"), icon: Link },
    Apps: { label: t("addContentModal.apps"), icon: Grid2X2Plus },
    Sequences: { label: t("addContentModal.sequences"), icon: TvMinimalPlay },
    Channels: { label: t("addContentModal.channels"), icon: Tv },
    Layout: { label: t("addContentModal.layout"), icon: Grid2x2 },
    Canvas: { label: t("addContentModal.canvas"), icon: Monitor },
  };

  return (
    <DrawerDialog size="2xl" open={open} onClose={onClose}>
      <div className="flex flex-col h-[90vh]">
        <div className="px-3 lg:px-5 -mt-5 flex-shrink-0">
          <p className="font-semibold text-start">{t("addContentModal.title")}</p>
        </div>

        {/* Tabs */}
        <div className="w-full px-3 lg:px-5 flex-shrink-0 mt-5">
          <div className="flex border-b dark:border-zinc-800 w-full overflow-x-auto">
            {effectiveTabs.map((tabId) => {
              const { label, icon: Icon } = tabConfig[tabId];
              return (
                <Button
                  key={tabId}
                  size="sm"
                  variant="ghost"
                  className={cn(
                    "rounded-none font-light gap-2",
                    activeTab === tabId
                      ? "border-b-2 border-b-black text-black dark:border-b-white dark:text-white"
                      : "text-gray-700 dark:text-zinc-300",
                  )}
                  onClick={() => handleActiveTab(tabId)}
                >
                  <Icon className="stroke-[1.8]" />
                  {label}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="px-3 lg:px-5 flex flex-col gap-3 flex-1 min-h-0">
          {/* Search + Upload */}
          <div className="flex gap-3 items-center flex-shrink-0 pt-5">
            <SearchInput onChange={(e) => setSearchTerm(e.target.value)} />
            {onUploadClick && (
              <Button
                type="button"
                size="lg"
                onClick={onUploadClick}
                className={cn("shrink-0", PRIMARY_BUTTON_DARK_TEXT)}
              >
                <span className="w-5 h-5 me-2 flex items-center justify-center border-[1px] border-gray-200 dark:border-zinc-700 rounded-[4px]">
                  <Plus className="stroke-[1.8]" />
                </span>
                {t("addContentModal.upload")}
              </Button>
            )}
          </div>

          {/* Tab Content */}
          {/* The 4px inset leaves room for the cards' focus rings at the scroll edges. */}
          <div className="flex-1 overflow-y-auto min-h-0 -mx-1 px-1">{renderTabContent()}</div>

          {/* Footer */}
          <div className="flex justify-between items-center gap-4 py-5 flex-shrink-0 border-t dark:border-zinc-800">
            <div className="text-sm text-gray-600 dark:text-zinc-400 text-start">
              {selectedAssets.length > 0 && (
                <span>
                  {selectedAssets.length}{" "}
                  {selectedAssets.length > 1
                    ? t("addContentModal.assetsSelectedPlural")
                    : t("addContentModal.assetsSelected")}
                </span>
              )}
              {selectedAppInstances.length > 0 && (
                <span>
                  {selectedAppInstances.length}{" "}
                  {selectedAppInstances.length > 1
                    ? t("addContentModal.appsSelectedPlural")
                    : t("addContentModal.appsSelected")}
                </span>
              )}
              {selectedCanvasAssets.length > 0 && (
                <span>
                  {selectedCanvasAssets.length}{" "}
                  {selectedCanvasAssets.length > 1
                    ? t("addContentModal.canvasSelectedPlural")
                    : t("addContentModal.canvasSelected")}
                </span>
              )}
              {selectedLayout && <span>{t("addContentModal.layoutSelected")}</span>}
              {selectedSequences.length > 0 && <span>{t("addContentModal.sequenceSelected")}</span>}
              {selectedChannel && <span>{t("addContentModal.channelSelected")}</span>}
            </div>
            <div className="flex gap-4">
              <Button
                variant="outline"
                className="shadow-none"
                onClick={() => {
                  setSelectedAssets([]);
                  setSelectedAppInstances([]);
                  setSelectedCanvasAssets([]);
                  setSelectedLayout(null);
                  setSelectedSequences([]);
                  setSelectedChannel(null);
                  onClose();
                }}
              >
                {t("addContentModal.cancel")}
              </Button>
              <Button
                type="button"
                disabled={!hasSelection}
                onClick={handleAddContent}
                className={cn("disabled:cursor-not-allowed", PRIMARY_BUTTON_DARK_TEXT)}
              >
                {`${t("addContentModal.add")}${
                  selectedAssets.length > 1 ? ` (${selectedAssets.length})` : ""
                }`}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DrawerDialog>
  );
};

export default AddContentModal;
