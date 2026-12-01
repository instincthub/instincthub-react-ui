"use client";
import { useEffect, type RefObject } from "react";

/** Close a block popover on outside mousedown or Escape. Clicks inside an .ihub-te-portal panel count as inside. */
export default function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      // Settings panels render in a <body> portal; a click inside one is not "outside".
      const inPortal = target instanceof Element && Boolean(target.closest(".ihub-te-portal"));
      if (ref.current && !ref.current.contains(target) && !inPortal) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, onClose]);
}
