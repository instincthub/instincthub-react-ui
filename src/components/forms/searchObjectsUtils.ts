import type { SearchObjectItemType } from "@/types";

/**
 * Flatten nested arrays in a selection and drop duplicates by id.
 * Callers sometimes pass `[[a, b]]` (an updater result nested by mistake).
 */
export function flattenSelectedArray<T extends SearchObjectItemType>(selected: T[] | null | undefined): T[] {
  if (!selected || !Array.isArray(selected)) return [];
  const flat: T[] = [];
  for (const item of selected) {
    if (Array.isArray(item)) flat.push(...flattenSelectedArray(item as T[]));
    else if (item && typeof item === "object" && item.id != null) flat.push(item);
  }
  return flat.filter((item, index, arr) => arr.findIndex((i) => i.id === item.id) === index);
}

/** Same record: matching id, or matching username (user search results key on username). */
export function isSameItem(a: SearchObjectItemType | null | undefined, b: SearchObjectItemType | null | undefined): boolean {
  if (!a || !b) return false;
  if (a.id != null && b.id != null && a.id === b.id) return true;
  if (a.username && b.username && a.username === b.username) return true;
  // Older callers stored the username as the id.
  return a.id != null && (a.id === b.username || b.id === a.username);
}

/** Text shown for a record: the configured key first, then common name fields. */
export function displayTextFor(item: SearchObjectItemType, keyName: string, index = 0): string {
  const candidates = [item[keyName], item.title, item.name, item.full_name, item.name_plus_username, item.display_name, item.username];
  const hit = candidates.find((v) => typeof v === "string" ? v.trim() : typeof v === "number");
  return hit != null ? String(hit) : `Item ${index + 1}`;
}

/**
 * Next selection after a click on `option`. Selected items toggle off,
 * `limitSelect = 1` replaces, otherwise add until the limit (0 = no limit).
 * Always returns a new array.
 */
export function toggleSelection<T extends SearchObjectItemType>(
  selected: T[] | null | undefined,
  option: T,
  limitSelect = 0,
  remove = false
): T[] {
  const current = flattenSelectedArray(selected);
  const exists = current.some((item) => isSameItem(item, option));
  if (remove || exists) return current.filter((item) => !isSameItem(item, option));
  if (limitSelect === 1) return [option];
  if (limitSelect === 0 || current.length < limitSelect) return [...current, option];
  return current;
}

/** Search URL for the configured endpoint, with the query encoded. */
export function buildSearchUrl(opts: {
  input: string;
  searchUrl?: string;
  apiHost: string;
  handle: string;
  appLabel?: string;
  modelName?: string;
  filterChannel?: boolean;
  limitQuery?: number;
}): string {
  const q = encodeURIComponent(opts.input.trim());
  if (opts.searchUrl) return `${opts.searchUrl}${opts.searchUrl.includes("?") ? "&" : "?"}search=${q}`;
  if (opts.appLabel) {
    return `${opts.apiHost}channels/${opts.handle}/dynamic-search/?app_label=${opts.appLabel}&model_name=${opts.modelName}&value=${q}&filter_channel=${Boolean(opts.filterChannel)}`;
  }
  return `${opts.apiHost}auth/${opts.handle}/search-user/${q}/?limit=${opts.limitQuery ?? 5}`;
}
