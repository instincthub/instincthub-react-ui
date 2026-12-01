"use client";
import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, AlignCenter, AlignLeft, AlignRight, X } from "lucide-react";
import ColorPalette, { BACKGROUND_COLORS, TEXT_COLORS } from "../ColorPalette";
import { BUTTON_PRESETS, DEFAULT_BUTTON_LABEL, contrastRatio, matchPreset, validateButtonUrl } from "./buttonSettings";
import type { ButtonBlockAttrs } from "../../extensions/ButtonBlock";

export type ButtonPanelMode = "insert" | "edit";

export interface ButtonSettingsPanelProps {
  attrs: ButtonBlockAttrs;
  mode: ButtonPanelMode;
  onSave: (attrs: ButtonBlockAttrs) => void;
  onClose: () => void;
  /** Called with the draft on every change so the button can show it before Save. */
  onPreview?: (attrs: ButtonBlockAttrs) => void;
}

const ALIGNS = [
  { value: "left", label: "Left", Icon: AlignLeft },
  { value: "center", label: "Centre", Icon: AlignCenter },
  { value: "right", label: "Right", Icon: AlignRight },
] as const;

/**
 * Settings for a call-to-action button: label, validated link, colour preset
 * (or custom colours) and alignment. Enter saves, Esc closes. Nothing is
 * written to the document until Save, so a half-typed link never ships.
 */
export default function ButtonSettingsPanel({ attrs, mode, onSave, onClose, onPreview }: ButtonSettingsPanelProps) {
  const uid = useId();
  const isInsert = mode === "insert";
  const [draft, setDraft] = useState<ButtonBlockAttrs>(() => ({
    ...attrs,
    label: isInsert && attrs.label === DEFAULT_BUTTON_LABEL ? "" : attrs.label,
  }));
  const [touched, setTouched] = useState(false);
  const [custom, setCustom] = useState(() => !matchPreset(attrs.bgColor, attrs.textColor));
  const labelRef = useRef<HTMLInputElement>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    labelRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    onPreview?.(draft);
  }, [draft, onPreview]);

  const urlCheck = validateButtonUrl(draft.href);
  const labelMissing = !draft.label.trim();
  const showUrlError = touched && !urlCheck.ok;
  const ratio = contrastRatio(draft.bgColor, draft.textColor);
  const lowContrast = ratio !== null && ratio < 4.5;
  const set = (patch: Partial<ButtonBlockAttrs>) => setDraft((prev) => ({ ...prev, ...patch }));

  const save = () => {
    setTouched(true);
    if (labelMissing || !urlCheck.ok) {
      (labelMissing ? labelRef.current : document.getElementById(`${uid}-href`))?.focus();
      return;
    }
    onSave({ ...draft, label: draft.label.trim(), href: urlCheck.href });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault();
      save();
    }
  };

  const keep = (e: React.MouseEvent) => e.preventDefault();
  const preset = matchPreset(draft.bgColor, draft.textColor);

  return (
    <div
      ref={panelRef}
      className="ihub-te-block-popover ihub-te-settings ihub-te-button-panel"
      role="dialog"
      aria-label={isInsert ? "Add a button" : "Edit button"}
      contentEditable={false}
      onKeyDown={onKeyDown}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="ihub-te-settings-head">
        <span className="ihub-te-settings-title">{isInsert ? "Add a button" : "Edit button"}</span>
        <button type="button" className="ihub-te-settings-close" aria-label="Close" title="Close (Esc)" onMouseDown={keep} onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <label className="ihub-te-field" htmlFor={`${uid}-label`}>
        <span className="ihub-te-field-label">Button text</span>
        <input
          id={`${uid}-label`}
          ref={labelRef}
          value={draft.label}
          maxLength={80}
          placeholder="e.g. Book a demo"
          aria-invalid={touched && labelMissing}
          onChange={(e) => set({ label: e.target.value })}
        />
        {touched && labelMissing && <span className="ihub-te-field-error">Give the button some text.</span>}
      </label>

      <label className="ihub-te-field" htmlFor={`${uid}-href`}>
        <span className="ihub-te-field-label">Link</span>
        <input
          id={`${uid}-href`}
          type="url"
          inputMode="url"
          value={draft.href}
          placeholder="https://example.com/page"
          aria-invalid={showUrlError}
          aria-describedby={showUrlError ? `${uid}-href-error` : undefined}
          onChange={(e) => set({ href: e.target.value })}
          onBlur={() => draft.href.trim() && setTouched(true)}
        />
        {showUrlError && !urlCheck.ok && (
          <span id={`${uid}-href-error`} className="ihub-te-field-error" role="alert">
            {urlCheck.error}
          </span>
        )}
      </label>

      <div className="ihub-te-field">
        <span className="ihub-te-field-label">Style</span>
        <div className="ihub-te-preset-row" role="radiogroup" aria-label="Button style">
          {BUTTON_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={!custom && preset?.id === p.id}
              className={`ihub-te-preset${!custom && preset?.id === p.id ? " is-active" : ""}`}
              style={{ background: p.bg, color: p.text }}
              title={p.name}
              onMouseDown={keep}
              onClick={() => {
                setCustom(false);
                set({ bgColor: p.bg, textColor: p.text });
              }}
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={custom}
            className={`ihub-te-preset ihub-te-preset--custom${custom ? " is-active" : ""}`}
            onMouseDown={keep}
            onClick={() => setCustom(true)}
          >
            Custom
          </button>
        </div>
      </div>

      {custom && (
        <div className="ihub-te-settings-custom">
          <ColorPalette label="Button" colors={BACKGROUND_COLORS} value={draft.bgColor} allowClear={false} onChange={(c) => c && set({ bgColor: c })} />
          <ColorPalette label="Text" colors={TEXT_COLORS} value={draft.textColor} allowClear={false} onChange={(c) => c && set({ textColor: c })} />
        </div>
      )}

      {lowContrast && (
        <p className="ihub-te-settings-warn" role="status">
          <AlertTriangle size={14} aria-hidden="true" />
          <span>Low contrast ({ratio}:1). Aim for 4.5:1 so the label is readable.</span>
        </p>
      )}

      <div className="ihub-te-field">
        <span className="ihub-te-field-label" id={`${uid}-position`}>
          Position
        </span>
        <div className="ihub-te-segmented ihub-te-segmented--full" role="radiogroup" aria-labelledby={`${uid}-position`}>
          {ALIGNS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={draft.align === value}
              className={draft.align === value ? "is-active" : ""}
              onMouseDown={keep}
              onClick={() => set({ align: value })}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="ihub-te-settings-foot">
        <button type="button" className="ihub-te-settings-primary" onMouseDown={keep} onClick={save}>
          {isInsert ? "Insert button" : "Save"}
        </button>
      </div>
    </div>
  );
}
