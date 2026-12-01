/**
 * The opt-in toolbar (features.toolbar) and the button-insert flow, rendered
 * as a real IHubTextEditor in jsdom.
 */
import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import IHubTextEditor from "../IHubTextEditor";
import ButtonSettingsPanel from "../components/blocks/ButtonSettingsPanel";
import type { ButtonBlockAttrs } from "../extensions/ButtonBlock";
import MergeTagChips from "../components/MergeTagChips";
import type { MergeTag } from "../mergeTags";

const TAGS: MergeTag[] = [
  { tag: "first_name", label: "First name", category: "Contact" },
  { tag: "email", label: "Email", category: "Contact" },
  { tag: "company_name", label: "Company name", category: "Company" },
];

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// ProseMirror measures ranges to scroll the caret into view; jsdom has no layout.
beforeAll(() => {
  const rect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) }) as DOMRect;
  Range.prototype.getBoundingClientRect = rect;
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
  document.elementFromPoint = () => null;
});

// The bubble and "+" menus use tippy, which vitest's ESM interop can't load; they aren't under test here.
const TOOLBAR = { toolbar: true, bubbleMenu: false, floatingAddButton: false } as const;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const render = async (ui: React.ReactElement) => {
  await act(async () => {
    root.render(ui);
  });
  // useEditor creates the editor in an effect (immediatelyRender: false).
  await act(async () => undefined);
};

const button = (label: string) => container.querySelector<HTMLButtonElement>(`.ihub-te-toolbar [aria-label="${label}"]`);
const type = (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const key = (el: Element, k: string) => act(() => {
  el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
});

describe("editor toolbar", () => {
  it("is not rendered unless features.toolbar is on", async () => {
    await render(<IHubTextEditor content="<p>Hello</p>" features={{ bubbleMenu: false, floatingAddButton: false }} />);
    expect(container.querySelector(".ihub-te-content")).not.toBeNull();
    expect(container.querySelector(".ihub-te-toolbar")).toBeNull();
  });

  it("renders the slim toolbar with every action in order", async () => {
    await render(<IHubTextEditor content="<p>Hello</p>" features={TOOLBAR} />);
    const bar = container.querySelector(".ihub-te-toolbar")!;
    expect(bar.getAttribute("role")).toBe("toolbar");
    const labels = Array.from(bar.querySelectorAll(".ihub-te-toolbar-btn")).map((b) => b.getAttribute("aria-label"));
    expect(labels).toEqual(["Bold", "Italic", "Link", "Bulleted list", "Numbered list", "Quote", "Image", "Button", "Divider", "Undo", "Redo"]);
    expect(button("Undo")!.disabled).toBe(true);
  });

  it("is hidden in read-only mode", async () => {
    await render(<IHubTextEditor content="<p>Hello</p>" readOnly features={TOOLBAR} />);
    expect(container.querySelector(".ihub-te-toolbar")).toBeNull();
  });

  it("applies formatting and switches text style", async () => {
    const onChange = vi.fn();
    await render(<IHubTextEditor content="<p>Hello</p>" onChange={onChange} features={TOOLBAR} />);
    act(() => button("Bulleted list")!.click());
    expect(onChange.mock.calls.at(-1)?.[0]).toContain("<ul>");
    expect(button("Bulleted list")!.getAttribute("aria-pressed")).toBe("true");
    expect(button("Undo")!.disabled).toBe(false);

    act(() => button("Bulleted list")!.click());
    const style = container.querySelector<HTMLButtonElement>(".ihub-te-toolbar-style")!;
    act(() => style.click());
    const h2 = Array.from(container.querySelectorAll<HTMLButtonElement>(".ihub-te-toolbar-menu-item")).find((b) => b.textContent === "Heading 2")!;
    act(() => h2.click());
    expect(onChange.mock.calls.at(-1)?.[0]).toContain("<h2>Hello</h2>");
    expect(style.getAttribute("aria-label")).toBe("Text style: Heading 2");
  });

  it("opens a link field and inserts a link where nothing is selected", async () => {
    const onChange = vi.fn();
    await render(<IHubTextEditor content="<p>Hi </p>" onChange={onChange} features={TOOLBAR} />);
    act(() => button("Link")!.click());
    const input = container.querySelector<HTMLInputElement>(".ihub-te-toolbar-panel input")!;
    expect(input).not.toBeNull();
    type(input, "leadboard.ng");
    key(input, "Enter");
    expect(onChange.mock.calls.at(-1)?.[0]).toContain('href="https://leadboard.ng"');
    expect(container.querySelector(".ihub-te-toolbar-panel")).toBeNull();
  });

  it("inserts a button and asks for its label and link first", async () => {
    const onChange = vi.fn();
    await render(<IHubTextEditor content="<p>Intro</p>" onChange={onChange} features={TOOLBAR} />);
    await act(async () => button("Button")!.click());
    const dialog = document.querySelector('[role="dialog"][aria-label="Add a button"]')!;
    expect(dialog).not.toBeNull();
    const [labelInput, hrefInput] = Array.from(dialog.querySelectorAll<HTMLInputElement>("input"));
    expect(labelInput.value).toBe("");

    type(labelInput, "Book a demo");
    type(hrefInput, "leadboard.ng/demo");
    key(hrefInput, "Enter");
    await act(async () => undefined);

    const html = onChange.mock.calls.at(-1)?.[0] as string;
    expect(html).toContain('data-type="ihub-button"');
    expect(html).toContain('href="https://leadboard.ng/demo"');
    expect(html).toContain(">Book a demo</a>");
    expect(document.querySelector('[aria-label="Add a button"]')).toBeNull();
    expect(container.querySelector(".ihub-te-button-missing")).toBeNull();
  });

  it("renders the insert panel in a body portal, outside the editor's scroll area", async () => {
    await render(<IHubTextEditor content="<p>Intro</p>" features={TOOLBAR} />);
    await act(async () => button("Button")!.click());
    const dialog = document.querySelector('[aria-label="Add a button"]')!;
    expect(dialog.closest(".ihub-te-portal")?.parentElement).toBe(document.body);
    expect(container.contains(dialog)).toBe(false);
    // A click inside the portal must not count as "outside" and close it.
    act(() => {
      dialog.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(document.querySelector('[aria-label="Add a button"]')).not.toBeNull();
    key(dialog.querySelector("input")!, "Escape");
  });

  it("inserts a merge tag from the toolbar's field menu", async () => {
    const onChange = vi.fn();
    await render(<IHubTextEditor content="<p>Hi </p>" onChange={onChange} mergeTags={TAGS} features={TOOLBAR} />);
    const open = button("Insert merge tag")!;
    expect(open).not.toBeNull();
    act(() => open.click());
    const search = container.querySelector<HTMLInputElement>('[aria-label="Search merge tags"]')!;
    type(search, "comp");
    const options = Array.from(container.querySelectorAll(".ihub-te-tag-item")).map((b) => b.textContent);
    expect(options).toEqual(["Company name{{company_name}}"]);
    key(search, "Enter");
    expect(onChange.mock.calls.at(-1)?.[0]).toContain("{{company_name}}");
    expect(container.querySelector(".ihub-te-toolbar-menu--tags")).toBeNull();
  });

  it("has no field menu without merge tags", async () => {
    await render(<IHubTextEditor content="<p>Hi</p>" features={TOOLBAR} />);
    expect(button("Insert merge tag")).toBeNull();
  });

  it("shows the empty-link state when the insert dialog is dismissed", async () => {
    await render(<IHubTextEditor content="<p>Intro</p>" features={TOOLBAR} />);
    await act(async () => button("Button")!.click());
    const dialog = document.querySelector('[aria-label="Add a button"]')!;
    key(dialog.querySelector("input")!, "Escape");
    await act(async () => undefined);
    expect(document.querySelector('[aria-label="Add a button"]')).toBeNull();
    expect(container.querySelector(".ihub-te-button-missing")?.textContent).toContain("No link yet");
  });
});

describe("button settings panel", () => {
  const attrs: ButtonBlockAttrs = { href: "https://", label: "Click here", bgColor: "#00838F", textColor: "#FFFFFF", align: "center" };

  const renderPanel = async (props: Partial<React.ComponentProps<typeof ButtonSettingsPanel>> = {}) => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    await render(<ButtonSettingsPanel attrs={attrs} mode="edit" onSave={onSave} onClose={onClose} {...props} />);
    const [label, href] = Array.from(container.querySelectorAll<HTMLInputElement>("input"));
    return { onSave, onClose, label, href };
  };

  it("refuses to save an invalid link and says why", async () => {
    const { onSave, href } = await renderPanel();
    type(href, "not a link");
    key(href, "Enter");
    expect(onSave).not.toHaveBeenCalled();
    expect(href.getAttribute("aria-invalid")).toBe("true");
    expect(container.querySelector('[role="alert"]')?.textContent).toMatch(/spaces/);
  });

  it("applies a preset and saves the normalised link", async () => {
    const { onSave, href } = await renderPanel();
    type(href, "example.com");
    const dark = Array.from(container.querySelectorAll<HTMLButtonElement>(".ihub-te-preset")).find((b) => b.textContent === "Dark")!;
    act(() => dark.click());
    expect(dark.getAttribute("aria-checked")).toBe("true");
    act(() => Array.from(container.querySelectorAll("button")).find((b) => b.textContent === "Save")!.click());
    expect(onSave).toHaveBeenCalledWith({ ...attrs, href: "https://example.com", bgColor: "#1A2535", textColor: "#FFFFFF" });
  });

  it("previews each change before Save so a preset pick shows on the button", async () => {
    const onPreview = vi.fn();
    await renderPanel({ onPreview });
    const blue = Array.from(container.querySelectorAll<HTMLButtonElement>(".ihub-te-preset")).find((b) => b.textContent === "Blue")!;
    act(() => blue.click());
    expect(onPreview).toHaveBeenLastCalledWith(expect.objectContaining({ bgColor: "#1D4ED8", textColor: "#FFFFFF" }));
  });

  it("has a labelled Position choice, centre by default, saved on the button", async () => {
    const { onSave, href } = await renderPanel();
    const group = container.querySelector<HTMLElement>('[role="radiogroup"][aria-labelledby]')!;
    expect(document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent).toBe("Position");
    const options = Array.from(group.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    expect(options.map((o) => o.textContent)).toEqual(["Left", "Centre", "Right"]);
    expect(options[1].getAttribute("aria-checked")).toBe("true");
    act(() => options[0].click());
    type(href, "example.com");
    act(() => Array.from(container.querySelectorAll("button")).find((b) => b.textContent === "Save")!.click());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ align: "left" }));
  });

  it("warns about low contrast custom colours", async () => {
    await renderPanel({ attrs: { ...attrs, bgColor: "#F3F4F6", textColor: "#FFFFFF" } });
    expect(container.querySelector(".ihub-te-settings-warn")?.textContent).toMatch(/Low contrast/);
  });

  it("closes on Escape without saving", async () => {
    const { onSave, onClose, label } = await renderPanel();
    key(label, "Escape");
    expect(onClose).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("merge tag chips", () => {
  it("groups chips and inserts through onInsert", async () => {
    const onInsert = vi.fn();
    await render(<MergeTagChips tags={TAGS} onInsert={onInsert} />);
    expect(Array.from(container.querySelectorAll(".ihub-merge-chips-heading")).map((h) => h.textContent)).toEqual(["Contact", "Company"]);
    const chip = container.querySelector<HTMLButtonElement>('[aria-label="Insert Email"]')!;
    act(() => chip.click());
    await act(async () => undefined);
    expect(onInsert).toHaveBeenCalledWith("{{email}}", TAGS[1]);
    expect(chip.textContent).toBe("Inserted");
  });

  it("copies {{tag}} when there is no onInsert", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await render(<MergeTagChips tags={TAGS} />);
    const chip = container.querySelector<HTMLButtonElement>('[aria-label="Copy First name"]')!;
    await act(async () => chip.click());
    expect(writeText).toHaveBeenCalledWith("{{first_name}}");
    expect(chip.textContent).toBe("Copied");
  });
});
