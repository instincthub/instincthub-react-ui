"use client";
import React, { useEffect, useRef, useMemo } from "react";
import { SlashCommandItem } from "../types";
import { COMMAND_ICONS } from "./commandIcons";
import { highlightMatch } from "../editorText";

interface SlashCommandMenuProps {
  items: SlashCommandItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  clientRect: (() => DOMRect | null) | null;
  /** Text typed after "/", highlighted in titles. */
  query?: string;
}

const MENU_WIDTH = 280;
const MENU_HEIGHT = 340;

/** Keep the menu on screen: flip above the caret near the bottom, clamp at the right edge. */
function placeMenu(rect: DOMRect | null): { top: number; left: number } {
  if (!rect) return { top: 0, left: 0 };
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;
  const below = rect.bottom + 8;
  const top = below + MENU_HEIGHT > vh && rect.top - 8 - MENU_HEIGHT > 0 ? rect.top - 8 - MENU_HEIGHT : below;
  const left = Math.max(8, Math.min(rect.left, vw - MENU_WIDTH - 8));
  return { top, left };
}

export default function SlashCommandMenu({ items, selectedIndex, onSelect, clientRect, query = "" }: SlashCommandMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const position = useMemo(() => placeMenu(clientRect ? clientRect() : null), [clientRect]);
  const grouped = !query.trim();

  useEffect(() => {
    const selectedEl = menuRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    selectedEl?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const style: React.CSSProperties = { position: "fixed", top: `${position.top}px`, left: `${position.left}px` };

  if (items.length === 0) {
    return (
      <div className="ihub-te-slash-menu" style={style} role="status">
        <p className="ihub-te-slash-empty">No blocks match &ldquo;{query}&rdquo;</p>
      </div>
    );
  }

  return (
    <div ref={menuRef} className="ihub-te-slash-menu" style={style} role="listbox" aria-label="Insert a block">
      {!grouped && <p className="ihub-te-slash-group">Best matches</p>}
      {items.map((item, index) => {
        const heading = grouped && item.group && item.group !== items[index - 1]?.group ? item.group : null;
        const selected = index === selectedIndex;
        return (
          <React.Fragment key={item.title}>
            {heading && <p className="ihub-te-slash-group">{heading}</p>}
            <button
              type="button"
              role="option"
              aria-selected={selected}
              data-index={index}
              className={`ihub-te-slash-item${selected ? " ihub-te-slash-item--selected" : ""}`}
              onClick={() => onSelect(index)}
              onMouseDown={(e) => e.preventDefault()}
            >
              <span className="ihub-te-slash-item-icon">{COMMAND_ICONS[item.icon] || null}</span>
              <span className="ihub-te-slash-item-text">
                <span className="ihub-te-slash-item-title">
                  {highlightMatch(item.title, query).map((part, i) =>
                    part.match ? <mark key={i}>{part.text}</mark> : <React.Fragment key={i}>{part.text}</React.Fragment>
                  )}
                </span>
                <span className="ihub-te-slash-item-desc">{item.description}</span>
              </span>
              {selected && <kbd className="ihub-te-slash-enter" aria-hidden="true">Enter</kbd>}
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
