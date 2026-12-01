"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { Link2Off, Settings2, Trash2 } from "lucide-react";
import useDismiss from "./useDismiss";
import ButtonSettingsPanel, { type ButtonPanelMode } from "./ButtonSettingsPanel";
import FloatingPanel from "./FloatingPanel";
import { hasMissingLink } from "./buttonSettings";
import { safeColor } from "../../extensions/colorUtils";
import { buttonInlineStyle, safeButtonHref, type ButtonBlockAttrs } from "../../extensions/ButtonBlock";

function styleObject(css: string): React.CSSProperties {
  return Object.fromEntries(
    css
      .split(";")
      .filter(Boolean)
      .map((decl) => {
        const [prop, ...rest] = decl.split(":");
        const key = prop.trim().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
        return [key, rest.join(":").trim()];
      })
  ) as React.CSSProperties;
}

/** Read and clear the "just inserted, ask for details" flag set by setButtonBlock. */
function takeOpenFlag(editor: NodeViewProps["editor"]): boolean {
  const storage = (editor.storage as Record<string, { openSettingsOnMount?: boolean } | undefined>).buttonBlock;
  if (!storage?.openSettingsOnMount) return false;
  storage.openSettingsOnMount = false;
  return true;
}

export default function ButtonBlockView({ node, updateAttributes, deleteNode, selected, editor }: NodeViewProps) {
  const editable = editor.isEditable;
  const [mode, setMode] = useState<ButtonPanelMode | null>(null);
  // Draft from the open settings panel, shown on the button until Save or close.
  const [preview, setPreview] = useState<ButtonBlockAttrs | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const close = useCallback(() => {
    setMode(null);
    setPreview(null);
    editor.commands.focus();
  }, [editor]);
  useDismiss(shellRef, mode !== null, close);

  useEffect(() => {
    if (editable && takeOpenFlag(editor)) setMode("insert");
  }, [editable, editor]);

  const attrs = node.attrs as ButtonBlockAttrs;
  const bg = safeColor(attrs.bgColor, "#00838F");
  const color = safeColor(attrs.textColor, "#FFFFFF");
  const align = attrs.align || "center";
  const shown = mode && preview ? preview : null;
  const shownBg = shown ? safeColor(shown.bgColor, bg) : bg;
  const shownColor = shown ? safeColor(shown.textColor, color) : color;
  const shownAlign = shown?.align || align;
  const shownLabel = (shown?.label || "").trim() || attrs.label || "Click here";
  const missingLink = hasMissingLink(attrs.href);
  const keep = (e: React.MouseEvent) => e.preventDefault();
  const toggle = () => (mode ? close() : setMode("edit"));

  return (
    <NodeViewWrapper
      ref={shellRef}
      className={`ihub-te-button-node ihub-te-block-shell${selected ? " is-selected" : ""}${mode ? " is-open" : ""}`}
      style={{ textAlign: shownAlign }}
      data-drag-handle
    >
      <a
        ref={linkRef}
        href={safeButtonHref(attrs.href)}
        className="ihub-te-button"
        style={styleObject(buttonInlineStyle(shownBg, shownColor))}
        onClick={(e) => {
          if (editable) {
            e.preventDefault();
            setMode("edit");
          }
        }}
        target="_blank"
        rel="noopener noreferrer"
      >
        {shownLabel}
      </a>
      {editable && missingLink && !mode && (
        <button type="button" className="ihub-te-button-missing" contentEditable={false} onMouseDown={keep} onClick={() => setMode("edit")}>
          <Link2Off size={14} aria-hidden="true" />
          <span>No link yet. Add one</span>
        </button>
      )}
      {editable && (
        <div className="ihub-te-block-controls" contentEditable={false}>
          <button type="button" title="Edit button" aria-label="Edit button" onMouseDown={keep} onClick={toggle} className={mode ? "is-active" : ""}>
            <Settings2 size={14} />
          </button>
          <button type="button" title="Delete button" aria-label="Delete button" className="is-danger" onMouseDown={keep} onClick={deleteNode}>
            <Trash2 size={14} />
          </button>
        </div>
      )}
      {editable && mode && (
        <FloatingPanel anchorRef={linkRef} align="center">
        <ButtonSettingsPanel
          attrs={{ ...attrs, bgColor: bg, textColor: color, align }}
          mode={mode}
          onClose={close}
          onPreview={setPreview}
          onSave={(next) => {
            updateAttributes(next);
            close();
          }}
        />
        </FloatingPanel>
      )}
    </NodeViewWrapper>
  );
}
