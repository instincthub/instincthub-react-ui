"use client";
import React, { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { filterMergeTags, groupMergeTags, mergeTagText, type MergeTag } from "../../mergeTags";
import { highlightMatch } from "../../editorText";

interface MergeTagMenuProps {
  tags: MergeTag[];
  onPick: (tag: MergeTag) => void;
  onClose: () => void;
}

/** Searchable, grouped list of merge tags under the toolbar. Arrow keys move, Enter inserts, Esc closes. */
export default function MergeTagMenu({ tags, onPick, onClose }: MergeTagMenuProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const matches = filterMergeTags(tags, query);
  const groups = groupMergeTags(matches);
  const flat = groups.flatMap((g) => g.tags);

  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (flat[active]) onPick(flat[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  let index = -1;
  return (
    <div className="ihub-te-toolbar-menu ihub-te-toolbar-menu--tags" role="dialog" aria-label="Insert a merge tag" onKeyDown={onKeyDown}>
      <div className="ihub-te-tag-search">
        <Search size={16} aria-hidden="true" />
        <input
          ref={inputRef}
          value={query}
          placeholder="Search fields"
          aria-label="Search merge tags"
          aria-controls="ihub-te-tag-list"
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div ref={listRef} id="ihub-te-tag-list" className="ihub-te-tag-list" role="listbox">
        {!flat.length && <p className="ihub-te-slash-empty">No fields match &ldquo;{query}&rdquo;</p>}
        {groups.map((g) => (
          <React.Fragment key={g.category}>
            <p className="ihub-te-slash-group">{g.category}</p>
            {g.tags.map((t) => {
              index += 1;
              const i = index;
              return (
                <button
                  key={t.tag}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  className={`ihub-te-toolbar-menu-item ihub-te-tag-item${i === active ? " is-active" : ""}`}
                  title={t.description}
                  aria-label={`${t.label}, inserts ${mergeTagText(t.tag)}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => onPick(t)}
                >
                  <span>
                    {highlightMatch(t.label, query).map((part, k) =>
                      part.match ? <mark key={k}>{part.text}</mark> : <React.Fragment key={k}>{part.text}</React.Fragment>
                    )}
                  </span>
                  <code>{mergeTagText(t.tag)}</code>
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
