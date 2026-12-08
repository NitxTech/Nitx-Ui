export type PictureSize = { width: number; height: number };

/**
 * The size a picture shows at in the preview: its natural size, shrunk to
 * fit `room` (never enlarged) and keeping its shape. Null when either size
 * is unknown or empty, so the caller can fall back to plain CSS sizing.
 */
export function fitPicture(
  natural: PictureSize,
  room: PictureSize
): PictureSize | null {
  if (
    !(natural.width > 0 && natural.height > 0) ||
    !(room.width > 0 && room.height > 0)
  ) {
    return null;
  }
  const scale = Math.min(
    1,
    room.width / natural.width,
    room.height / natural.height
  );
  return { width: natural.width * scale, height: natural.height * scale };
}
