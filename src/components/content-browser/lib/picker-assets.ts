/**
 * Pure helpers for the Add Content modal's Assets tab: which assets a filter
 * shows, what picture a card carries, and which assets a selection returns.
 * No React, so they can be tested on their own.
 */

export type PickerAssetType = "image" | "video" | "document" | "link";

/** The Assets page's type tabs, as the picker offers them. */
export type PickerTypeFilter = "all" | "media" | "document" | "link";

export const PICKER_TYPE_FILTERS: PickerTypeFilter[] = ["all", "media", "document", "link"];

/** The parts of an asset the picker reads. */
export interface PickerAsset {
  uuid: string;
  name: string;
  type: PickerAssetType;
  is_ready: boolean;
  created_at: string;
  image?: { thumbnail_path?: string; size?: string };
  video?: { thumbnail_path?: string; size?: string };
  document?: { mime_type?: string; size?: string };
  link?: { thumbnail_url?: string };
}

export function matchesTypeFilter(type: PickerAssetType, filter: PickerTypeFilter): boolean {
  if (filter === "all") return true;
  if (filter === "media") return type === "image" || type === "video";
  return type === filter;
}

/** Assets of the chosen type whose name contains the search term. */
export function filterPickerAssets<T extends { name: string; type: PickerAssetType }>(
  assets: T[],
  filter: PickerTypeFilter,
  searchTerm: string,
): T[] {
  const term = searchTerm.trim().toLowerCase();
  return assets.filter(
    (asset) =>
      matchesTypeFilter(asset.type, filter) &&
      (!term || asset.name.toLowerCase().includes(term)),
  );
}

/**
 * Folders show only beside every type, as on the Assets page: a type filter
 * lists files of that type and nothing else.
 */
export function filterPickerFolders<T extends { name: string }>(
  folders: T[],
  filter: PickerTypeFilter,
  searchTerm: string,
): T[] {
  if (filter !== "all") return [];
  const term = searchTerm.trim().toLowerCase();
  return term ? folders.filter((folder) => folder.name.toLowerCase().includes(term)) : folders;
}

const DOCUMENT_IMAGES: Record<string, string> = {
  "application/pdf": "/pdf.svg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "/doc.svg",
};

export interface PickerThumbnail {
  /** Empty when there is nothing to load: the card shows the type's icon. */
  src: string;
  kind: PickerAssetType;
  /** The asset is still being prepared, so it has no picture of its own yet. */
  processing: boolean;
}

export function getPickerThumbnail(asset: PickerAsset): PickerThumbnail {
  const kind = asset.type;
  if (!asset.is_ready && kind !== "link") return { src: "", kind, processing: true };
  switch (kind) {
    case "image":
      return { src: asset.image?.thumbnail_path ?? "", kind, processing: false };
    case "video":
      return { src: asset.video?.thumbnail_path ?? "", kind, processing: false };
    case "link":
      return { src: asset.link?.thumbnail_url ?? "", kind, processing: false };
    case "document":
    default:
      return {
        src: DOCUMENT_IMAGES[asset.document?.mime_type ?? ""] ?? "",
        kind: "document",
        processing: false,
      };
  }
}

/** The size the list's Size column shows, when the asset carries one. */
export function getPickerSizeLabel(asset: PickerAsset): string {
  const size =
    (asset.type === "image" && asset.image?.size) ||
    (asset.type === "video" && asset.video?.size) ||
    (asset.type === "document" && asset.document?.size) ||
    "";
  return typeof size === "string" ? size : "";
}

/**
 * Adds or removes an asset from the selection. The selection keeps the asset
 * itself, not only its id, so a choice made in one folder is still returned
 * after the user opens another.
 */
export function togglePickedAsset<T extends { uuid: string }>(
  picked: T[],
  asset: T,
  singleSelect: boolean,
): T[] {
  if (picked.some((item) => item.uuid === asset.uuid)) {
    return picked.filter((item) => item.uuid !== asset.uuid);
  }
  return singleSelect ? [asset] : [...picked, asset];
}
