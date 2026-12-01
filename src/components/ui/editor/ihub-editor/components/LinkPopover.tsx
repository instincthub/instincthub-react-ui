"use client";
import React, { useState, useCallback, useRef, useEffect } from "react";
import { Editor } from "@tiptap/react";
import { Link, Unlink, ExternalLink } from "lucide-react";

interface LinkPopoverProps {
  editor: Editor;
  onClose: () => void;
  /** "dark" sits inside the bubble menu, "light" under the toolbar. */
  variant?: "dark" | "light";
}

/** Add https:// to bare domains; leave mailto:, tel: and site-relative links alone. */
export function normalizeLinkUrl(url: string): string {
  const value = url.trim();
  if (/^(https?:|mailto:|tel:)/i.test(value) || value.startsWith("/") || value.startsWith("#")) return value;
  return `https://${value}`;
}

export default function LinkPopover({ editor, onClose, variant = "dark" }: LinkPopoverProps) {
  const currentUrl = editor.getAttributes("link").href || "";
  const [url, setUrl] = useState(currentUrl);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const setLink = useCallback(() => {
    if (!url.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const href = normalizeLinkUrl(url);
      const { empty } = editor.state.selection;
      if (empty && !editor.isActive("link")) {
        // Nothing selected: insert the link itself as the text.
        editor
          .chain()
          .focus()
          .insertContent({ type: "text", text: url.trim(), marks: [{ type: "link", attrs: { href } }] })
          .run();
      } else {
        editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
      }
    }
    onClose();
  }, [editor, url, onClose]);

  const removeLink = useCallback(() => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onClose();
  }, [editor, onClose]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        setLink();
      }
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    },
    [setLink, onClose]
  );

  return (
    <div className={`ihub-te-link-popover${variant === "light" ? " ihub-te-link-popover--light" : ""}`}>
      <div className="ihub-te-link-popover-input-wrapper">
        <Link size={14} />
        <input
          ref={inputRef}
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Paste or type a link"
          aria-label="Link URL"
          className="ihub-te-link-popover-input"
        />
      </div>
      <div className="ihub-te-link-popover-actions">
        <button
          type="button"
          onClick={setLink}
          className="ihub-te-link-popover-btn ihub-te-link-popover-btn--primary"
          title="Apply link (Enter)"
          aria-label="Apply link"
        >
          <ExternalLink size={14} />
        </button>
        {currentUrl && (
          <button
            type="button"
            onClick={removeLink}
            className="ihub-te-link-popover-btn ihub-te-link-popover-btn--danger"
            title="Remove link"
            aria-label="Remove link"
          >
            <Unlink size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
