"use client";
import React, { useState } from "react";
import { MergeTagChips } from "../../../../index";
import type { MergeTag } from "../../../../index";

const TAGS: MergeTag[] = [
  { tag: "first_name", label: "First name", description: "Recipient's first name", category: "Contact" },
  { tag: "last_name", label: "Last name", category: "Contact" },
  { tag: "email", label: "Email", category: "Contact" },
  { tag: "company_name", label: "Company name", description: "Your company name", category: "Company" },
];

const MergeTagChipsExample: React.FC = () => {
  const [subject, setSubject] = useState("Hi ");

  return (
    <section style={{ padding: "6rem 1.5rem 3rem", maxWidth: 720 }}>
      <h1>MergeTagChips Examples</h1>
      <p>Merge-tag chips for fields outside the editor, such as an email subject line.</p>

      <h3>Insert into a field</h3>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontWeight: 600, fontSize: 14, marginBottom: 12 }}>
        Subject
        <input value={subject} onChange={(e) => setSubject(e.target.value)} style={{ height: 40, padding: "0 10px", borderRadius: 8 }} />
      </label>
      <MergeTagChips tags={TAGS} onInsert={(text) => setSubject((s) => `${s}${text}`)} />

      <h3 style={{ marginTop: 32 }}>Copy to clipboard (no onInsert), ungrouped</h3>
      <MergeTagChips tags={TAGS} grouped={false} />
    </section>
  );
};

export default MergeTagChipsExample;
