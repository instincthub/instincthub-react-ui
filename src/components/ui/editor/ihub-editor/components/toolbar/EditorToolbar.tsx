"use client";
import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { Braces, ChevronDown, MoreHorizontal, Type } from "lucide-react";
import type { IHubEditorFeatures } from "../../types";
import LinkPopover from "../LinkPopover";
import MergeTagMenu from "./MergeTagMenu";
import { insertMergeTag, validMergeTags, type MergeTag } from "../../mergeTags";
import useDismiss from "../blocks/useDismiss";
import useElementWidth from "../../hooks/useElementWidth";
import { TOOLBAR_FIT, computeVisibleCount } from "../../editorText";
import { TEXT_STYLES, actionsForFeatures, currentTextStyle, formatShortcut, type ToolbarAction } from "./toolbarItems";

interface EditorToolbarProps {
  editor: Editor;
  features: Required<IHubEditorFeatures>;
  /** Narrow editor: the text style picker shrinks to an icon. */
  compact?: boolean;
  /** Adds an "Insert field" menu that inserts {{tag}} at the caret. */
  mergeTags?: MergeTag[];
}

type Menu = "style" | "more" | "link" | "tags" | null;

/** Room the icon-only style picker and toolbar padding take in compact mode. */
const COMPACT_FIXED = 72;

/** Re-render on every transaction so active states follow the caret. */
function useEditorTick(editor: Editor) {
  const [, tick] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    editor.on("transaction", tick);
    return () => {
      editor.off("transaction", tick);
    };
  }, [editor]);
}

/** Arrow keys move between toolbar buttons (WAI-ARIA toolbar pattern). */
function onToolbarKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(":scope > .ihub-te-toolbar-row button:not(:disabled)"));
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (at < 0) return;
  e.preventDefault();
  const next = e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1 : (at + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
  buttons[next]?.focus();
}

/**
 * Slim sticky toolbar (opt in with `features.toolbar`). Text style, bold,
 * italic, link, lists, quote, image, button, divider, undo and redo. Actions
 * that don't fit the width move into a "More" menu.
 */
export default function EditorToolbar({ editor, features, compact = false, mergeTags = [] }: EditorToolbarProps) {
  useEditorTick(editor);
  const rootRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(rootRef);
  const [menu, setMenu] = useState<Menu>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  useDismiss(rootRef, menu !== null, closeMenu);

  const hasTags = validMergeTags(mergeTags).length > 0;
  // Touch screens get 44px targets (see ihub-text-editor-chrome.css), so fewer fit.
  const fit = useMemo(() => {
    const coarse = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
    const base = coarse ? { ...TOOLBAR_FIT, item: 46, more: 48 } : TOOLBAR_FIT;
    const fixed = (compact ? COMPACT_FIXED : base.fixed) + (hasTags ? base.item : 0);
    return { ...base, fixed };
  }, [compact, hasTags]);
  const actions = actionsForFeatures(features);
  const visible = computeVisibleCount(width, actions.length, fit);
  const inline = actions.slice(0, visible);
  const overflow = actions.slice(visible);
  const keep = (e: React.MouseEvent) => e.preventDefault();

  const trigger = (action: ToolbarAction) => {
    const result = action.run(editor);
    setMenu(result === "link" ? "link" : null);
  };

  const renderAction = (action: ToolbarAction, inMenu: boolean) => {
    const shortcut = formatShortcut(action.shortcut);
    const title = shortcut ? `${action.label} (${shortcut})` : action.label;
    const active = action.isActive?.(editor) ?? false;
    const disabled = action.isDisabled?.(editor) ?? false;
    if (inMenu) {
      return (
        <button key={action.id} type="button" role="menuitem" className={`ihub-te-toolbar-menu-item${active ? " is-active" : ""}`} disabled={disabled} onMouseDown={keep} onClick={() => trigger(action)}>
          {action.icon}
          <span>{action.label}</span>
          {shortcut && <kbd>{shortcut}</kbd>}
        </button>
      );
    }
    return (
      <React.Fragment key={action.id}>
        {action.groupStart && <span className="ihub-te-toolbar-sep" aria-hidden="true" />}
        <button
          type="button"
          className={`ihub-te-toolbar-btn${active ? " is-active" : ""}`}
          title={title}
          aria-label={action.label}
          aria-pressed={action.isActive ? active : undefined}
          disabled={disabled}
          onMouseDown={keep}
          onClick={() => trigger(action)}
        >
          {action.icon}
        </button>
      </React.Fragment>
    );
  };

  return (
    <div ref={rootRef} className="ihub-te-toolbar" role="toolbar" aria-label="Formatting" onKeyDown={onToolbarKeyDown}>
      <div className="ihub-te-toolbar-row">
        <button
          type="button"
          className={`ihub-te-toolbar-style${compact ? " is-compact" : ""}`}
          aria-haspopup="menu"
          aria-expanded={menu === "style"}
          title={`Text style: ${currentTextStyle(editor)}`}
          aria-label={`Text style: ${currentTextStyle(editor)}`}
          onMouseDown={keep}
          onClick={() => setMenu(menu === "style" ? null : "style")}
        >
          {compact ? <Type size={18} aria-hidden="true" /> : <span>{currentTextStyle(editor)}</span>}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
        {hasTags && (
          <button
            type="button"
            className={`ihub-te-toolbar-btn${menu === "tags" ? " is-active" : ""}`}
            title="Insert a merge tag, e.g. {{first_name}}"
            aria-label="Insert merge tag"
            aria-haspopup="dialog"
            aria-expanded={menu === "tags"}
            onMouseDown={keep}
            onClick={() => setMenu(menu === "tags" ? null : "tags")}
          >
            <Braces size={18} />
          </button>
        )}
        {inline.map((a) => renderAction(a, false))}
        {overflow.length > 0 && (
          <button
            type="button"
            className={`ihub-te-toolbar-btn${menu === "more" ? " is-active" : ""}`}
            title="More"
            aria-label="More formatting"
            aria-haspopup="menu"
            aria-expanded={menu === "more"}
            onMouseDown={keep}
            onClick={() => setMenu(menu === "more" ? null : "more")}
          >
            <MoreHorizontal size={18} />
          </button>
        )}
      </div>

      {menu === "style" && (
        <div className="ihub-te-toolbar-menu ihub-te-toolbar-menu--style" role="menu">
          {TEXT_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              role="menuitemradio"
              aria-checked={style.isActive(editor)}
              className={`ihub-te-toolbar-menu-item ihub-te-style-${style.id}${style.isActive(editor) ? " is-active" : ""}`}
              onMouseDown={keep}
              onClick={() => {
                style.run(editor);
                setMenu(null);
              }}
            >
              <span>{style.label}</span>
            </button>
          ))}
        </div>
      )}

      {menu === "more" && (
        <div className="ihub-te-toolbar-menu ihub-te-toolbar-menu--more" role="menu">
          {overflow.map((a) => renderAction(a, true))}
        </div>
      )}

      {menu === "tags" && (
        <MergeTagMenu
          tags={mergeTags}
          onClose={() => {
            setMenu(null);
            editor.commands.focus();
          }}
          onPick={(t) => {
            insertMergeTag(editor.chain().focus(), t.tag).run();
            setMenu(null);
          }}
        />
      )}

      {menu === "link" && (
        <div className="ihub-te-toolbar-panel">
          <LinkPopover editor={editor} variant="light" onClose={closeMenu} />
        </div>
      )}
    </div>
  );
}
