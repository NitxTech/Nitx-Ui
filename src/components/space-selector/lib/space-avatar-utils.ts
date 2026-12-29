import type { ProxySpace } from "../types";

export const getSpaceImageUrl = (
  space?: Partial<ProxySpace> | null,
  overrideUrl?: string | null
): string | undefined => {
  if (overrideUrl) return overrideUrl;
  if (!space) return undefined;
  return (
    space.avatar ||
    space.image ||
    space.image_url ||
    space.icon ||
    undefined
  );
};

export const getSpaceInitials = (name?: string | null): string => {
  if (!name) return "SP";
  const trimmed = name.trim();
  if (!trimmed) return "SP";
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
};


const spaceKey = (space?: Partial<ProxySpace> | null): string | undefined =>
  space?.space_uuid || space?.uuid || undefined;

/**
 * Gives a space the image the server has for it now. Host apps keep their own
 * copy of the space list, and some only replace it when spaces are added or
 * removed, so an image set in another dashboard would otherwise never show.
 */
export const withFreshSpaceImage = <T extends Partial<ProxySpace>>(
  space: T,
  freshSpaces: Partial<ProxySpace>[] | null | undefined
): T => {
  const key = spaceKey(space);
  const fresh = key
    ? freshSpaces?.find((candidate) => spaceKey(candidate) === key)
    : undefined;
  if (!fresh) return space;

  return {
    ...space,
    avatar: fresh.avatar,
    image: fresh.image,
    image_url: fresh.image_url,
    icon: fresh.icon,
  };
};
