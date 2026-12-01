"use client";
import React from "react";
import { Editor } from "@tiptap/react";
import { formatDateToWord } from "../../../../lib/helpFunction";
import { summarizeCount } from "../editorText";

interface EditorFooterProps {
  editor: Editor;
  charLimit: number;
  lastUpdated?: string;
}

/** Quiet word count; the remaining-characters hint only appears near the limit. */
export default function EditorFooter({ editor, charLimit, lastUpdated }: EditorFooterProps) {
  const words = editor.storage.characterCount.words();
  const chars = editor.storage.characterCount.characters();
  const { text, level } = summarizeCount(words, chars, charLimit);

  return (
    <div className="ihub-te-footer">
      <p className="ihub-te-footer-text">{lastUpdated ? `Last updated ${formatDateToWord(lastUpdated)}` : ""}</p>
      <p className={`ihub-te-footer-text ihub-te-footer-count is-${level}`} aria-live={level === "ok" ? undefined : "polite"}>
        {text}
      </p>
    </div>
  );
}
