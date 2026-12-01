/**
 * Editor chrome from the 2026-12 upgrade: footer count, slash search,
 * toolbar fit, placeholder hint, button link validation and contrast.
 */
import { afterEach, describe, expect, it } from "vitest";
import type { Editor } from "@tiptap/core";
import { css, makeEditor, toDom } from "./helpers";
import { computeVisibleCount, highlightMatch, summarizeCount, TOOLBAR_FIT } from "../editorText";
import { placeholderFor } from "../hooks/useIHubEditor";
import { commandsForFeatures, filterCommands } from "../constants";
import { DEFAULT_FEATURES } from "../types";
import { contrastRatio, hasMissingLink, matchPreset, validateButtonUrl, BUTTON_PRESETS } from "../components/blocks/buttonSettings";
import { normalizeLinkUrl } from "../components/LinkPopover";
import { actionsForFeatures } from "../components/toolbar/toolbarItems";
import { filterMergeTags, groupMergeTags, insertMergeTag, mergeTagCommands, mergeTagText, validMergeTags } from "../mergeTags";
import { placePanel } from "../components/blocks/FloatingPanel";

let editor: Editor;
afterEach(() => editor?.destroy());

describe("footer count", () => {
  it("shows only words until the limit is near", () => {
    expect(summarizeCount(0, 0, 10000)).toEqual({ text: "0 words", level: "ok" });
    expect(summarizeCount(1, 5, 10000).text).toBe("1 word");
    expect(summarizeCount(1200, 8999, 10000)).toEqual({ text: "1,200 words", level: "ok" });
  });

  it("warns near and past the limit", () => {
    expect(summarizeCount(1500, 9500, 10000)).toEqual({ text: "1,500 words · 500 characters left", level: "near" });
    expect(summarizeCount(1700, 10020, 10000)).toEqual({ text: "1,700 words · 20 over the limit", level: "over" });
  });
});

describe("slash menu search", () => {
  it("highlights the first match, case-insensitively", () => {
    expect(highlightMatch("Heading 2", "head")).toEqual([
      { text: "Head", match: true },
      { text: "ing 2", match: false },
    ]);
    expect(highlightMatch("Table", "")).toEqual([{ text: "Table", match: false }]);
    expect(highlightMatch("Table", "zz")).toEqual([{ text: "Table", match: false }]);
  });

  it("ranks titles that start with the query, then other title hits, then keyword hits", () => {
    const all = commandsForFeatures(DEFAULT_FEATURES);
    const rank = (title: string, q: string) => {
      const at = title.toLowerCase().indexOf(q);
      return at === 0 ? 0 : at > 0 ? 1 : 2;
    };
    ["t", "li", "quote", "code"].forEach((q) => {
      const ranks = filterCommands(all, q).map((c) => rank(c.title, q));
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    });
    expect(filterCommands(all, "ta")[0].title).toBe("Task List");
  });

  it("groups every command, in contiguous runs", () => {
    const groups = commandsForFeatures(DEFAULT_FEATURES).map((c) => c.group);
    expect(groups.every(Boolean)).toBe(true);
    const runs = groups.filter((g, i) => g !== groups[i - 1]);
    expect(runs).toEqual(["Basic", "Lists", "Blocks", "Media"]);
  });
});

describe("toolbar", () => {
  it("fits every action when there is room, otherwise leaves space for More", () => {
    expect(computeVisibleCount(0, 11)).toBe(11);
    expect(computeVisibleCount(1280, 11)).toBe(11);
    const narrow = computeVisibleCount(343, 11);
    expect(narrow).toBe(Math.floor((343 - TOOLBAR_FIT.fixed - TOOLBAR_FIT.more) / TOOLBAR_FIT.item));
    expect(narrow).toBeLessThan(11);
    expect(computeVisibleCount(100, 11)).toBe(0);
  });

  it("drops image and button when those features are off", () => {
    const ids = actionsForFeatures({ ...DEFAULT_FEATURES, imageUpload: false, buttons: false }).map((a) => a.id);
    expect(ids).toEqual(["bold", "italic", "link", "bulletList", "orderedList", "blockquote", "divider", "undo", "redo"]);
  });

  it("is off by default", () => {
    expect(DEFAULT_FEATURES.toolbar).toBe(false);
  });
});

describe("placeholder", () => {
  const para = { type: { name: "paragraph" }, attrs: {} };

  it("shows the main placeholder in an empty editor", () => {
    expect(placeholderFor(para, { isEmpty: true, isFocused: false }, "Write…", true)).toBe("Write…");
  });

  it("shows the slash hint only while focused and only with slash commands on", () => {
    expect(placeholderFor(para, { isEmpty: false, isFocused: true }, "Write…", true)).toBe("Type '/' for commands");
    expect(placeholderFor(para, { isEmpty: false, isFocused: false }, "Write…", true)).toBe("");
    expect(placeholderFor(para, { isEmpty: false, isFocused: true }, "Write…", false)).toBe("");
  });

  it("gives containers no hint, so a table cell never stacks two", () => {
    for (const name of ["tableCell", "tableHeader", "listItem", "blockquote"]) {
      expect(placeholderFor({ type: { name }, attrs: {} }, { isEmpty: false, isFocused: true }, "Write…", true)).toBe("");
    }
  });

  it("names headings", () => {
    expect(placeholderFor({ type: { name: "heading" }, attrs: { level: 2 } }, { isEmpty: false, isFocused: true }, "", true)).toBe("Heading 2");
  });
});

describe("button link validation", () => {
  it.each([
    ["https://leadboard.ng/demo", "https://leadboard.ng/demo"],
    ["leadboard.ng/pricing", "https://leadboard.ng/pricing"],
    ["  www.example.com  ", "https://www.example.com"],
    ["/signup", "/signup"],
    ["mailto:hello@example.com", "mailto:hello@example.com"],
    ["tel:+2348012345678", "tel:+2348012345678"],
  ])("accepts %s", (input: string, href: string) => {
    expect(validateButtonUrl(input)).toEqual({ ok: true, href, error: "" });
  });

  it.each(["", "https://", "javascript:alert(1)", "not a link", "example", "ftp://files.example.com", "mailto:nobody", "//evil.com"])(
    "rejects %j",
    (input: string) => {
      expect(validateButtonUrl(input).ok).toBe(false);
    }
  );

  it("flags the default and unsafe hrefs as missing links", () => {
    expect(hasMissingLink("https://")).toBe(true);
    expect(hasMissingLink("#")).toBe(true);
    expect(hasMissingLink(undefined)).toBe(true);
    expect(hasMissingLink("https://example.com")).toBe(false);
  });

  it("normalises toolbar links", () => {
    expect(normalizeLinkUrl("example.com")).toBe("https://example.com");
    expect(normalizeLinkUrl("mailto:a@b.co")).toBe("mailto:a@b.co");
    expect(normalizeLinkUrl("/about")).toBe("/about");
  });
});

describe("button colours", () => {
  it("computes WCAG contrast", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBe(21);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);
    expect(contrastRatio("red", "#fff")).toBeNull();
  });

  it("only ships presets that pass 4.5:1", () => {
    BUTTON_PRESETS.forEach((p) => expect(contrastRatio(p.bg, p.text)!).toBeGreaterThanOrEqual(4.5));
    expect(matchPreset("#00838f", "#ffffff")?.id).toBe("brand");
    expect(matchPreset("#123456", "#ffffff")).toBeUndefined();
  });
});

describe("button insert flow", () => {
  it("asks for details when inserted without a link, not when given one", () => {
    editor = makeEditor("<p></p>");
    const storage = (editor.storage as any).buttonBlock;
    editor.commands.setButtonBlock();
    expect(storage.openSettingsOnMount).toBe(true);
    storage.openSettingsOnMount = false;
    editor.commands.setButtonBlock({ href: "https://example.com", label: "Go" });
    expect(storage.openSettingsOnMount).toBe(false);
  });

  it("does not raise the flag on a dry run", () => {
    editor = makeEditor("<p></p>");
    editor.can().setButtonBlock();
    expect((editor.storage as any).buttonBlock.openSettingsOnMount).toBe(false);
  });

  it("keeps the serialised button markers and inline email styles", () => {
    editor = makeEditor("<p></p>");
    editor.commands.setButtonBlock({ href: "https://example.com", label: "Book a demo", bgColor: "#1A2535", textColor: "#FFFFFF", align: "left" });
    const wrapper = toDom(editor.getHTML()).querySelector('[data-type="ihub-button"]') as HTMLElement;
    expect(wrapper.getAttributeNames().sort()).toEqual(["data-align", "data-type", "style"]);
    expect(css(wrapper, "text-align")).toBe("left");
    expect(css(wrapper, "margin")).toBe("24px 0px");
    const link = wrapper.querySelector("a") as HTMLElement;
    expect(link.getAttributeNames().sort()).toEqual(["class", "data-bg", "data-color", "href", "rel", "style", "target"]);
    expect(link.className).toBe("ihub-te-button");
    expect(link.getAttribute("data-bg")).toBe("#1A2535");
    expect(link.textContent).toBe("Book a demo");
    expect(css(link, "display")).toBe("inline-block");
    expect(css(link, "padding")).toBe("14px 30px");
    expect(css(link, "background-color")).toBe("rgb(26, 37, 53)");
    expect(css(link, "color")).toBe("rgb(255, 255, 255)");
    expect(css(link, "border-radius")).toBe("6px");
    expect(css(link, "text-decoration")).toBe("none");
  });
});

describe("merge tags", () => {
  const tags = [
    { tag: "first_name", label: "First name", category: "Contact" },
    { tag: "company_name", label: "Company name", description: "Your company", category: "Company" },
    { tag: "email", label: "Email", category: "Contact" },
  ];

  it("filters by label, tag and description, and groups in first-seen order", () => {
    expect(mergeTagText("x")).toBe("{{x}}");
    expect(filterMergeTags(tags, "company").map((t) => t.tag)).toEqual(["company_name"]);
    expect(filterMergeTags(tags, "_name").map((t) => t.tag)).toEqual(["first_name", "company_name"]);
    expect(groupMergeTags(tags).map((g) => [g.category, g.tags.length])).toEqual([["Contact", 2], ["Company", 1]]);
  });

  it("adds slash commands that insert the tag", () => {
    editor = makeEditor("<p>Dear</p>");
    const [first] = mergeTagCommands(tags);
    expect(first).toMatchObject({ title: "First name", description: "{{first_name}}", group: "Merge tags" });
    editor.commands.focus("end");
    first.command({ editor });
    expect(editor.getHTML()).toBe("<p>Dear{{first_name}}</p>");
  });
});

describe("merge tag safety", () => {
  const hostile = [
    { tag: "first_name", label: "First name" },
    { tag: '<img src=x onerror="alert(1)">', label: "Bad" },
    { tag: "a}}<b>x</b>{{b", label: "Braces" },
    { tag: "with space", label: "Space" },
    { tag: "deal.value", label: "" },
  ];

  it("drops tags that aren't plain identifiers or have no label", () => {
    expect(validMergeTags(hostile).map((t) => t.tag)).toEqual(["first_name"]);
    expect(validMergeTags(undefined)).toEqual([]);
    expect(mergeTagCommands(hostile)).toHaveLength(1);
  });

  it("inserts a tag as text, never as markup", () => {
    editor = makeEditor("<p>Dear</p>");
    insertMergeTag(editor.chain().focus("end"), '<img src=x onerror="alert(1)">').run();
    const html = editor.getHTML();
    expect(toDom(html).querySelector("img")).toBeNull();
    expect(html).toContain("{{&lt;img");
    // A raw string insert (the old code) would have created the element.
    editor.chain().focus("end").insertContent('<img src="x">').run();
    expect(toDom(editor.getHTML()).querySelector("img")).not.toBeNull();
  });
});

describe("floating panel placement", () => {
  const viewport = { width: 375, height: 700 };
  const panel = { width: 300, height: 400 };

  it("goes below the anchor when it fits, centred and clamped to the viewport", () => {
    const anchor = { top: 100, left: 20, width: 120, height: 40 };
    const pos = placePanel(anchor, panel, viewport, "center");
    expect(pos.side).toBe("below");
    expect(pos.top).toBe(148);
    expect(pos.left).toBe(8);
  });

  it("flips above when there is more room there", () => {
    const anchor = { top: 560, left: 200, width: 100, height: 40 };
    const pos = placePanel(anchor, panel, viewport, "end");
    expect(pos.side).toBe("above");
    expect(pos.top).toBe(560 - 8 - 400);
    // End-aligned: right edges line up (left 0), clamped to the 8px margin.
    expect(pos.left).toBe(8);
  });

  it("never starts above the viewport when the panel is taller than the space", () => {
    const pos = placePanel({ top: 300, left: 0, width: 50, height: 40 }, { width: 200, height: 900 }, viewport, "start");
    expect(pos.top).toBe(8);
  });
});
