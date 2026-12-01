# MergeTagChips

**Category:** UI | **Type:** component

Chips for personalisation fields such as `{{first_name}}`, for inputs outside the editor (email subject lines, SMS, preview text). Clicking a chip inserts the tag through `onInsert`, or copies `{{tag}}` to the clipboard when there is no `onInsert`, and confirms with a short "Inserted" / "Copied" state. Use the same tag list with `IHubTextEditor`'s `mergeTags` prop so the body and the subject offer the same fields.

## Tags

`ui`, `editor`, `merge-tags`, `email`

## Basic Usage

```tsx
import { MergeTagChips, type MergeTag } from "@instincthub/react-ui";

const TAGS: MergeTag[] = [
  { tag: "first_name", label: "First name", category: "Contact" },
  { tag: "company_name", label: "Company name", category: "Company" },
];

function SubjectField() {
  const [subject, setSubject] = useState("");
  return (
    <>
      <input value={subject} onChange={(e) => setSubject(e.target.value)} />
      <MergeTagChips tags={TAGS} onInsert={(text) => setSubject((s) => s + text)} />
    </>
  );
}
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `tags` | `MergeTag[]` | Yes | - | `{ tag, label, description?, category? }`. Tag names must match `/^[A-Za-z0-9_.]{1,64}$/`; others are dropped |
| `onInsert` | `(text: string, tag: MergeTag) => void` | No | - | Receives `{{tag}}`. Without it, a click copies the tag |
| `grouped` | `boolean` | No | `true` | Show category headings |
| `className` | `string` | No | - | Extra class on the root |

## In the editor

```tsx
<IHubTextEditor mergeTags={TAGS} features={{ toolbar: true }} />
```

Tags appear in the slash menu under "Merge tags" and in the toolbar's "Insert field" menu.
