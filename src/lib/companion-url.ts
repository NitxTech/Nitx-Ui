/**
 * The Uppy Companion URL for Google Drive and Dropbox imports.
 *
 * An app built in Docker with `ENV NEXT_PUBLIC_COMPANION_URL=$NEXT_PUBLIC_COMPANION_URL`
 * and no build arg gets an empty string. Uppy's Dropbox plugin throws on it,
 * which took down the whole page, device uploads included. So an empty value
 * means there is no Companion: the uploaders leave Google Drive and Dropbox out.
 * Only a value that was never set falls back to a local Companion.
 */

export const LOCAL_COMPANION_URL = "http://localhost:3020";

/** The first value that is set wins, as with `??`. */
export function resolveCompanionUrl(...values: (string | undefined)[]): string | undefined {
  const value = values.find((candidate) => candidate !== undefined);
  if (value === undefined) return LOCAL_COMPANION_URL;
  return value.trim() || undefined;
}
