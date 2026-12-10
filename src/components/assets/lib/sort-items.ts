import type { AssetsSortBy } from "../hooks/use-assets-store";

/** Orders folders or assets the way the header's Filter menu asks. */
export function sortItems<T extends { name: string; created_at?: string }>(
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
