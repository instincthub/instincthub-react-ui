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

/** Tags whose label, tag or description contains the query (case-insensitive). */
export function filterMergeTags(tags: MergeTag[], query: string): MergeTag[] {
  const q = query.trim().toLowerCase();
  if (!q) return tags;
  return tags.filter((t) => [t.label, t.tag, t.description || ""].some((v) => v.toLowerCase().includes(q)));
}

/** Tags grouped by category, keeping first-seen order. */
export function groupMergeTags(tags: MergeTag[]): Array<{ category: string; tags: MergeTag[] }> {
  const groups: Array<{ category: string; tags: MergeTag[] }> = [];
  tags.forEach((t) => {
    const category = t.category || "Fields";
    const group = groups.find((g) => g.category === category);
    if (group) group.tags.push(t);
    else groups.push({ category, tags: [t] });
  });
  return groups;
}

/** Slash-menu entries for the tags: type "/first" to insert {{first_name}}. */
export function mergeTagCommands(tags: MergeTag[]): SlashCommandItem[] {
  return tags.map((t) => ({
    title: t.label,
    description: mergeTagText(t.tag),
    icon: "merge-tag",
    group: "Merge tags",
    keywords: [t.tag, "tag", "merge", "personalise", "personalize", "field"],
    command: ({ editor, range }) => {
      const chain = editor.chain().focus();
      (range ? chain.deleteRange(range) : chain).insertContent(mergeTagText(t.tag)).run();
    },
  }));
}
