"use client";
import React, { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

interface AltTextPopoverProps {
  value: string;
  onSave: (alt: string) => void;
  onClose: () => void;
}

/** Describe an image for screen readers and for email clients that block images. Enter saves, Esc closes. */
export default function AltTextPopover({ value, onSave, onClose }: AltTextPopoverProps) {
  const uid = useId();
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    inputRef.current?.select();
    panelRef.current?.scrollIntoView?.({ block: "nearest" });
  }, []);
  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div
      ref={panelRef}
      className="ihub-te-block-popover ihub-te-settings ihub-te-alt-popover"
      role="dialog"
      aria-label="Image settings"
      contentEditable={false}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        } else if (e.key === "Enter") {
          e.preventDefault();
          onSave(draft.trim());
        }
      }}
    >
      <div className="ihub-te-settings-head">
        <span className="ihub-te-settings-title">Image</span>
        <button type="button" className="ihub-te-settings-close" aria-label="Close" title="Close (Esc)" onMouseDown={keep} onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <label className="ihub-te-field" htmlFor={`${uid}-alt`}>
        <span className="ihub-te-field-label">Alt text</span>
        <input
          id={`${uid}-alt`}
          ref={inputRef}
          value={draft}
          maxLength={250}
          placeholder="What does the image show?"
          onChange={(e) => setDraft(e.target.value)}
        />
        <span className="ihub-te-field-hint">Read aloud by screen readers and shown when images are blocked. A caption, if set, is used instead.</span>
      </label>
      <div className="ihub-te-settings-foot">
        <button type="button" className="ihub-te-settings-primary" onMouseDown={keep} onClick={() => onSave(draft.trim())}>
          Save
        </button>
      </div>
    </div>
  );
}
