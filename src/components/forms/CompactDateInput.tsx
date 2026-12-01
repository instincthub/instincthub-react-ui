"use client";
import React, { useEffect, useId, useMemo, useState } from "react";
import { X } from "lucide-react";
import type { DateInputPickerPropsType } from "@/types";
import { dateProblem, joinValue, quickPicks, splitValue } from "./dateInputUtils";

/**
 * DateInputPicker `variant="compact"`: a native date field, an optional native
 * time field and one-tap quick picks. Native inputs give phones their own
 * pickers and typing that just works; the row wraps under ~360px.
 * Emits "YYYY-MM-DD", or "YYYY-MM-DDTHH:MM:00" with `includeTime`, or "" when cleared.
 */
export default function CompactDateInput({
  label,
  value = "",
  onChange,
  required = false,
  minDate,
  maxDate,
  disabledDates = [],
  errorMessage,
  className = "",
  includeTime = false,
  name,
  id,
  disabled = false,
  showQuickActions = true,
  showQuickPicks = true,
  defaultTime = "09:00",
  ariaLabel,
}: DateInputPickerPropsType) {
  const uid = useId();
  const baseId = id || `${uid}-date`;
  const [parts, setParts] = useState(() => splitValue(value));
  const [problem, setProblem] = useState<string | null>(null);

  // Follow the controlled value without fighting what is being typed.
  useEffect(() => {
    const next = splitValue(value);
    setParts((prev) => (prev.date === next.date && (prev.time === next.time || !next.time) ? prev : next));
  }, [value]);

  const limits = { minDate, maxDate, disabledDates };
  // Quick picks are worked out once per mount; "now" shouldn't shift while the panel is open.
  const picks = useMemo(
    () => (showQuickPicks && !disabled ? quickPicks(new Date(), includeTime, { minDate, maxDate, disabledDates }, defaultTime) : []),
    [showQuickPicks, disabled, includeTime, minDate, maxDate, defaultTime, disabledDates.join("|")]
  );

  const emit = (date: string, time: string) => {
    setParts({ date, time });
    const issue = dateProblem(date, limits);
    setProblem(issue);
    if (!issue) onChange?.(joinValue(date, time, includeTime, defaultTime));
  };

  const current = joinValue(parts.date, parts.time, includeTime, defaultTime);
  const shownError = problem || errorMessage || null;
  const describedBy = shownError ? `${baseId}-error` : undefined;

  return (
    <div className={`ihub-cdate${disabled ? " is-disabled" : ""} ${className}`.trim()}>
      {label && (
        <label className="ihub-cdate-label" htmlFor={baseId}>
          {label}
          {required && <span className="ihub-required"> *</span>}
        </label>
      )}
      <div className="ihub-cdate-row">
        <input
          id={baseId}
          type="date"
          className="ihub-cdate-input ihub-cdate-date"
          value={parts.date}
          min={minDate?.slice(0, 10)}
          max={maxDate?.slice(0, 10)}
          required={required}
          disabled={disabled}
          aria-label={ariaLabel || label || "Date"}
          aria-invalid={Boolean(shownError) || undefined}
          aria-describedby={describedBy}
          onChange={(e) => emit(e.target.value, parts.time)}
        />
        {includeTime && (
          <input
            type="time"
            className="ihub-cdate-input ihub-cdate-time"
            value={parts.time}
            step={300}
            disabled={disabled}
            aria-label={`Time ${ariaLabel || label || ""}`.trim()}
            onChange={(e) => (parts.date ? emit(parts.date, e.target.value) : setParts({ ...parts, time: e.target.value }))}
          />
        )}
        {showQuickActions && parts.date && !disabled && (
          <button type="button" className="ihub-cdate-clear" aria-label="Clear date" title="Clear" onClick={() => {
            setParts({ date: "", time: "" });
            setProblem(null);
            onChange?.("");
          }}>
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      {picks.length > 0 && (
        <div className="ihub-cdate-picks" role="group" aria-label="Quick picks">
          {picks.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`ihub-cdate-pick${p.value === current ? " is-active" : ""}`}
              aria-pressed={p.value === current}
              onClick={() => emit(p.value.slice(0, 10), includeTime ? p.value.slice(11, 16) : "")}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
      {shownError && (
        <p id={`${baseId}-error`} className="ihub-cdate-error" role="alert">
          {shownError}
        </p>
      )}
      {name && <input type="hidden" name={name} value={problem ? "" : current} />}
    </div>
  );
}
