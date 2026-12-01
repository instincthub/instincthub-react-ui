/** Small pure helpers for editor chrome text. Kept apart so they can be unit-tested. */

export type CountLevel = "ok" | "near" | "over";

export interface CountSummary {
  text: string;
  level: CountLevel;
}

/** Share of the limit at which the remaining-characters hint appears. */
export const NEAR_LIMIT = 0.9;

/**
 * Footer text: "120 words" normally, plus "N characters left" near the limit
 * and "N over the limit" past it.
 */
export function summarizeCount(words: number, chars: number, limit: number): CountSummary {
  const wordText = `${words.toLocaleString("en-US")} ${words === 1 ? "word" : "words"}`;
  if (!limit || limit <= 0 || chars < limit * NEAR_LIMIT) return { text: wordText, level: "ok" };
  const left = limit - chars;
  if (left < 0) return { text: `${wordText} · ${Math.abs(left).toLocaleString("en-US")} over the limit`, level: "over" };
  return { text: `${wordText} · ${left.toLocaleString("en-US")} characters left`, level: "near" };
}

export interface MatchPart {
  text: string;
  match: boolean;
}

/** Split `text` around the first case-insensitive occurrence of `query`. */
export function highlightMatch(text: string, query: string): MatchPart[] {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const at = text.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return [{ text, match: false }];
  return [
    { text: text.slice(0, at), match: false },
    { text: text.slice(at, at + q.length), match: true },
    { text: text.slice(at + q.length), match: false },
  ].filter((part) => part.text.length > 0);
}

export interface FitOptions {
  /** Width of one icon button including its gap. */
  item: number;
  /** Width taken by the parts that never collapse (text style picker, padding). */
  fixed: number;
  /** Width of the overflow ("more") button. */
  more: number;
}

export const TOOLBAR_FIT: FitOptions = { item: 38, fixed: 132, more: 40 };

/** How many toolbar actions fit inline; the rest go in the overflow menu. */
export function computeVisibleCount(width: number, total: number, fit: FitOptions = TOOLBAR_FIT): number {
  if (!Number.isFinite(width) || width <= 0) return total;
  const room = width - fit.fixed;
  if (room >= total * fit.item) return total;
  return Math.max(0, Math.floor((room - fit.more) / fit.item));
}

/** Width below which the editor drops its side gutter (drag handle). */
export const COMPACT_WIDTH = 640;
