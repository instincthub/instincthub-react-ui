import type { SlashCommandItem } from "./types";

/** A personalisation field such as {{first_name}}. */
export interface MergeTag {
  /** Raw name inserted between the braces, e.g. "first_name". */
  tag: string;
  /** Human name, e.g. "First name". */
  label: string;
  description?: string;
  /** Group heading, e.g. "Contact". */
  category?: string;
}

/** The text inserted for a tag. */
export const mergeTagText = (tag: string) => `{{${tag}}}`;

/** Allowed tag names: letters, digits, underscores and dots (e.g. "first_name", "deal.value"). */
const TAG_NAME = /^[A-Za-z0-9_.]{1,64}$/;

/**
 * Keep only well-formed tags. Tag lists can come from an API, so anything
 * that isn't a plain identifier (markup, braces, spaces) is dropped.
 */
export function validMergeTags(tags: MergeTag[] | null | undefined): MergeTag[] {
  return (tags || []).filter(
    (t) => Boolean(t) && typeof t.tag === "string" && TAG_NAME.test(t.tag) && typeof t.label === "string" && t.label.trim() !== ""
  );
}

/**
 * Insert a tag as a text node. A plain string passed to insertContent is
 * parsed as HTML, so a hostile tag name could inject markup.
 */
export function insertMergeTag(chain: any, tag: string) {
  return chain.insertContent({ type: "text", text: mergeTagText(tag) });
}

/** Tags whose label, tag or description contains the query (case-insensitive). */
export function filterMergeTags(tags: MergeTag[], query: string): MergeTag[] {
  const valid = validMergeTags(tags);
  const q = query.trim().toLowerCase();
  if (!q) return valid;
  return valid.filter((t) => [t.label, t.tag, t.description || ""].some((v) => v.toLowerCase().includes(q)));
}

/** Tags grouped by category, keeping first-seen order. */
export function groupMergeTags(tags: MergeTag[]): Array<{ category: string; tags: MergeTag[] }> {
  const groups: Array<{ category: string; tags: MergeTag[] }> = [];
  validMergeTags(tags).forEach((t) => {
    const category = t.category || "Fields";
    const group = groups.find((g) => g.category === category);
    if (group) group.tags.push(t);
    else groups.push({ category, tags: [t] });
  });
  return groups;
}

/** Slash-menu entries for the tags: type "/first" to insert {{first_name}}. */
export function mergeTagCommands(tags: MergeTag[]): SlashCommandItem[] {
  return validMergeTags(tags).map((t) => ({
    title: t.label,
    description: mergeTagText(t.tag),
    icon: "merge-tag",
    group: "Merge tags",
    keywords: [t.tag, "tag", "merge", "personalise", "personalize", "field"],
    command: ({ editor, range }) => {
      const chain = editor.chain().focus();
      insertMergeTag(range ? chain.deleteRange(range) : chain, t.tag).run();
    },
  }));
}
