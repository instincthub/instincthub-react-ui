"use client";
import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export type PanelAlign = "start" | "center" | "end";

const GAP = 8;
const MARGIN = 8;

/**
 * Where a panel goes next to its anchor (viewport coordinates): below when it
 * fits, otherwise above when that fits better; aligned to the anchor's start,
 * centre or end and clamped inside the viewport.
 */
export function placePanel(
  anchor: Box,
  panel: { width: number; height: number },
  viewport: { width: number; height: number },
  align: PanelAlign = "end"
): { top: number; left: number; side: "below" | "above" } {
  const below = anchor.top + anchor.height + GAP;
  const spaceBelow = viewport.height - below - MARGIN;
  const spaceAbove = anchor.top - GAP - MARGIN;
  const side = panel.height <= spaceBelow || spaceBelow >= spaceAbove ? "below" : "above";
  const rawTop = side === "below" ? below : anchor.top - GAP - panel.height;
  const top = Math.max(MARGIN, Math.min(rawTop, viewport.height - MARGIN - Math.min(panel.height, viewport.height - 2 * MARGIN)));
  const rawLeft =
    align === "start" ? anchor.left : align === "center" ? anchor.left + anchor.width / 2 - panel.width / 2 : anchor.left + anchor.width - panel.width;
  const left = Math.max(MARGIN, Math.min(rawLeft, viewport.width - MARGIN - panel.width));
  return { top, left, side };
}

interface FloatingPanelProps {
  /** Element the panel is placed against. */
  anchorRef: React.RefObject<HTMLElement | null>;
  align?: PanelAlign;
  className?: string;
  children: React.ReactNode;
}

/**
 * Renders its children in a fixed-position layer on <body>, so a block's
 * settings can't be clipped by the editor's scroll area. Follows the anchor on
 * scroll and resize. Carries the anchor's .ihub-dark-mode / .ihub-light-mode
 * island so the theme tokens still apply.
 */
export default function FloatingPanel({ anchorRef, align = "end", className = "", children }: FloatingPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; side: string } | null>(null);
  const [island, setIsland] = useState("");

  const update = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const a = anchor.getBoundingClientRect();
    const next = placePanel(
      { top: a.top, left: a.left, width: a.width, height: a.height },
      { width: panel.offsetWidth, height: panel.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      align
    );
    setPos((prev) => (prev && prev.top === next.top && prev.left === next.left && prev.side === next.side ? prev : next));
  }, [anchorRef, align]);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    setIsland(anchor?.closest(".ihub-dark-mode") ? "ihub-dark-mode" : anchor?.closest(".ihub-light-mode") ? "ihub-light-mode" : "");
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (observer && panelRef.current) observer.observe(panelRef.current);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [anchorRef, update]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={panelRef}
      className={`ihub-te-portal ${island} ${className}`.trim()}
      data-side={pos?.side}
      // opacity, not visibility: a hidden element can't take focus, and the
      // panel focuses its first field before it has been placed.
      style={{ position: "fixed", top: pos?.top ?? 0, left: pos?.left ?? 0, opacity: pos ? 1 : 0, pointerEvents: pos ? undefined : "none" }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body
  );
}
