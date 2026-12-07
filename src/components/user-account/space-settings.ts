import type { ProxySpace, SpaceSelectorApi } from "../space-selector/types";

/**
 * What General Settings needs to show Space Settings. The modal renders outside
 * the space selector, so the host passes the same values it gives SpaceSelector.
 */
export interface SpaceSettingsConfig {
  /** The space currently selected in the dashboard. */
  activeSpace?: ProxySpace | null;
  /** The same api object the dashboard gives SpaceSelector. */
  api?: SpaceSelectorApi;
  /**
   * The signed-in user's id (the id the spaces list gives as `owner_id`). With
   * it, only the space's owner gets the editing and member controls; without
   * it, every control shows and the server refuses what isn't allowed.
   */
  currentUserId?: string;
  /** Whether the space image can be changed. Off until the backend saves space images. */
  enableImageUpload?: boolean;
  /** Reloads the dashboard's spaces after a change, as SpaceSelector's onRefreshSpaces does. */
  onRefreshSpaces?: () => void | Promise<void>;
  /** Called with the updated space after its name or image is saved, so the selector shows it. */
  onSpaceChange?: (space: ProxySpace) => void;
}

/** The id the spaces api expects for a space, as the space selector resolves it. */
export function getSpaceSettingsId(
  space?: Partial<ProxySpace> | null,
): string {
  if (!space) return "";
  for (const id of [space.space_uuid, space.uuid, space.proxyId]) {
    if (typeof id === "string" && id.trim() !== "") return id;
  }
  return "";
}

/** A name saved from Space Settings, kept until the host passes the space again. */
export interface SavedSpaceName {
  spaceId: string;
  /** The name the host gave when the save happened. */
  nameAtSave: string;
  name: string;
}

/**
 * The name to show for the selected space: the one just saved here, until the
 * host's own data changes (a refresh, or another space being selected).
 */
export function resolveSpaceSettingsName(
  space: Partial<ProxySpace> | null | undefined,
  saved: SavedSpaceName | null,
): string {
  const hostName = space?.name ?? "";
  if (!saved) return hostName;
  if (saved.spaceId !== getSpaceSettingsId(space)) return hostName;
  return saved.nameAtSave === hostName ? saved.name : hostName;
}

/** The space with a saved image applied, the way the space selector applies it. */
export function withSpaceImage<Space extends Partial<ProxySpace>>(
  space: Space,
  imageUrl?: string,
): Space {
  const image = imageUrl && !imageUrl.startsWith("blob:") ? imageUrl : undefined;
  return {
    ...space,
    avatar: image,
    image,
    ...(image ? {} : { image_url: undefined, icon: undefined }),
  };
}
