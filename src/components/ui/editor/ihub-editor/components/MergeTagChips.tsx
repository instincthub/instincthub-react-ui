"use client";
import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Plus } from "lucide-react";
import { groupMergeTags, mergeTagText, validMergeTags, type MergeTag } from "../mergeTags";

export interface MergeTagChipsProps {
  tags: MergeTag[];
  /**
   * Insert the tag somewhere (a subject field, an editor). When omitted, a
   * click copies {{tag}} to the clipboard instead.
   */
  onInsert?: (text: string, tag: MergeTag) => void;
  /** Show category headings. Default true. */
  grouped?: boolean;
  className?: string;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Merge-tag chips for fields that aren't the editor (subject lines, SMS).
 * Click inserts via `onInsert`, or copies {{tag}} and says so.
 */
export default function MergeTagChips({ tags, onInsert, grouped = true, className = "" }: MergeTagChipsProps) {
  const [done, setDone] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const flash = (tag: string) => {
    setDone(tag);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(null), 1600);
  };

  const use = async (t: MergeTag) => {
    const text = mergeTagText(t.tag);
    if (onInsert) {
      onInsert(text, t);
      flash(t.tag);
    } else if (await copyText(text)) {
      flash(t.tag);
    }
  };

  const groups = grouped ? groupMergeTags(tags) : [{ category: "", tags: validMergeTags(tags) }];
  const Icon = onInsert ? Plus : Copy;

  return (
    <div className={`ihub-merge-chips ${className}`.trim()}>
      {groups.map((g) => (
        <div key={g.category || "all"} className="ihub-merge-chips-group">
          {g.category && <span className="ihub-merge-chips-heading">{g.category}</span>}
          <div className="ihub-merge-chips-row">
            {g.tags.map((t) => {
              const ok = done === t.tag;
              const action = onInsert ? "Insert" : "Copy";
              return (
                <button
                  key={t.tag}
                  type="button"
                  className={`ihub-merge-chip${ok ? " is-done" : ""}`}
                  title={t.description ? `${t.description} (${mergeTagText(t.tag)})` : mergeTagText(t.tag)}
                  aria-label={`${action} ${t.label}`}
                  onClick={() => use(t)}
                >
                  {ok ? <Check size={14} aria-hidden="true" /> : <Icon size={14} aria-hidden="true" />}
                  <span>{ok ? (onInsert ? "Inserted" : "Copied") : t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <span className="ihub-merge-chips-live" aria-live="polite">
        {done ? `${onInsert ? "Inserted" : "Copied"} ${mergeTagText(done)}` : ""}
      </span>
    </div>
  );
}
