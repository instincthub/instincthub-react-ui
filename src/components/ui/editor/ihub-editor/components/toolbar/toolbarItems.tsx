import React from "react";
import type { Editor } from "@tiptap/react";
import {
  Bold,
  ImageIcon,
  Italic,
  Link,
  List,
  ListOrdered,
  Minus,
  MousePointerClick,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import type { IHubEditorFeatures } from "../../types";

export interface ToolbarAction {
  id: string;
  label: string;
  /** Shown in the tooltip, e.g. "Mod-B" rendered for the platform. */
  shortcut?: string;
  icon: React.ReactNode;
  /** Thin divider before this item when it is shown inline. */
  groupStart?: boolean;
  feature?: keyof IHubEditorFeatures;
  isActive?: (editor: Editor) => boolean;
  isDisabled?: (editor: Editor) => boolean;
  /** "link" opens the link panel instead of running a command. */
  run: (editor: Editor) => void | "link";
}

const ICON = 18;

/** In priority order: the last ones move into the overflow menu first. */
export const TOOLBAR_ACTIONS: ToolbarAction[] = [
  { id: "bold", label: "Bold", shortcut: "Mod-B", icon: <Bold size={ICON} />,
    isActive: (e) => e.isActive("bold"), run: (e) => { e.chain().focus().toggleBold().run(); } },
  { id: "italic", label: "Italic", shortcut: "Mod-I", icon: <Italic size={ICON} />,
    isActive: (e) => e.isActive("italic"), run: (e) => { e.chain().focus().toggleItalic().run(); } },
  { id: "link", label: "Link", shortcut: "Mod-K", icon: <Link size={ICON} />,
    isActive: (e) => e.isActive("link"), run: () => "link" },
  { id: "bulletList", label: "Bulleted list", icon: <List size={ICON} />, groupStart: true,
    isActive: (e) => e.isActive("bulletList"), run: (e) => { e.chain().focus().toggleBulletList().run(); } },
  { id: "orderedList", label: "Numbered list", icon: <ListOrdered size={ICON} />,
    isActive: (e) => e.isActive("orderedList"), run: (e) => { e.chain().focus().toggleOrderedList().run(); } },
  { id: "blockquote", label: "Quote", icon: <Quote size={ICON} />,
    isActive: (e) => e.isActive("blockquote"), run: (e) => { e.chain().focus().toggleBlockquote().run(); } },
  { id: "image", label: "Image", icon: <ImageIcon size={ICON} />, groupStart: true, feature: "imageUpload",
    run: (e) => { e.chain().focus().setMediaBlock({ kind: "image" }).scrollIntoView().run(); } },
  { id: "button", label: "Button", icon: <MousePointerClick size={ICON} />, feature: "buttons",
    run: (e) => { e.chain().focus().setButtonBlock().scrollIntoView().run(); } },
  { id: "divider", label: "Divider", icon: <Minus size={ICON} />,
    run: (e) => { e.chain().focus().setHorizontalRule().run(); } },
  { id: "undo", label: "Undo", shortcut: "Mod-Z", icon: <Undo2 size={ICON} />, groupStart: true,
    isDisabled: (e) => !e.can().undo(), run: (e) => { e.chain().focus().undo().run(); } },
  { id: "redo", label: "Redo", shortcut: "Mod-Shift-Z", icon: <Redo2 size={ICON} />,
    isDisabled: (e) => !e.can().redo(), run: (e) => { e.chain().focus().redo().run(); } },
];

export function actionsForFeatures(features: Required<IHubEditorFeatures>): ToolbarAction[] {
  return TOOLBAR_ACTIONS.filter((a) => !a.feature || features[a.feature]);
}

export interface TextStyle {
  id: string;
  label: string;
  isActive: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

export const TEXT_STYLES: TextStyle[] = [
  { id: "paragraph", label: "Text", isActive: (e) => e.isActive("paragraph"),
    run: (e) => { e.chain().focus().setParagraph().run(); } },
  ...([1, 2, 3] as const).map((level) => ({
    id: `h${level}`,
    label: `Heading ${level}`,
    isActive: (e: Editor) => e.isActive("heading", { level }),
    run: (e: Editor) => { e.chain().focus().setHeading({ level }).run(); },
  })),
];

/** Label of the block style under the caret ("Text" when it is something else). */
export function currentTextStyle(editor: Editor): string {
  return TEXT_STYLES.find((s) => s.isActive(editor))?.label ?? "Text";
}

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");

/** "Mod-Shift-Z" as "Cmd+Shift+Z" or "Ctrl+Shift+Z". */
export function formatShortcut(shortcut?: string): string {
  if (!shortcut) return "";
  return shortcut.replace("Mod", IS_MAC ? "Cmd" : "Ctrl").split("-").join("+");
}
