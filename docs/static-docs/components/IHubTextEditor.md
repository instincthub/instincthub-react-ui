# IHubTextEditor

Notion-style rich text editor with a distraction-free, content-first UX.

## Features

- **Bubble Toolbar**: floating toolbar on text selection (bold, italic, underline, strike, code, link, text and highlight colour, H2/H3, quote, left/centre/right alignment, clear formatting)
- **Slash Commands and "+" menu**: type "/" or click "+" on an empty line for Text, H1 to H3, lists, task list, toggle, section banner, callout, button, quote, pull quote, code, table, divider, image, video, audio, PDF, file and embed
- **Drag to reorder**: hover any block, including blocks inside banners, callouts and toggles, for a "+" (add a line below) and a grip. Drop blocks between top-level blocks or into a banner, callout or open toggle (after its title); drag them back out the same way. Drag the grip and a blue line shows where the block will land (the block dims and a copy follows the pointer; Esc cancels). Click it for Move up/down, Duplicate and Delete, or use ⌘⇧↑ / ⌘⇧↓ (Ctrl on Windows) to move a block within its parent
- **Flexible Tables**: hover a cell for row and column handles (insert before/after, move, duplicate, toggle header, row/column colour, delete), "+" bars to add a row or column at the end, cell colour, merge/split, column resize
- **Uploads**: image, video, audio, PDF and file blocks with an Upload / Embed-link placeholder, drag-and-drop or paste files anywhere, real progress, rendered by type (inline PDF viewer, video/audio players, download cards)
- **Embeds**: YouTube, Vimeo, Loom, Figma, Google Drive and CodePen links become embeds (paste a bare link, or use the Embed block)
- **Section Banners**: text over a coloured box with background colour, text colour, alignment and size controls
- **Callouts, Toggles and Buttons**: Notion-style callouts (emoji and style), collapsible toggles (`<details>`), CTA buttons with link and colours
- **Rich HTML preserved**: pasted or loaded HTML keeps inline styles and email-table attributes (`role`, `cellpadding`, `bgcolor`, `width`, `align`), so HTML email templates survive editing. Paste with ⌘⇧V / Ctrl+Shift+V for plain text
- **Pull Quotes, Focus Mode, Dark Mode, Read-Only Mode, Character Count**

## Import

```tsx
import { IHubTextEditor } from "@instincthub/react-ui";
import type {
  IHubTextEditorProps,
  IHubEditorFeatures,
  IHubEditorUploadConfig,
  FileUploadHandler,
} from "@instincthub/react-ui";
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `name` | `string` | `"editor-content"` | Hidden input name for form submission |
| `label` | `string` | — | Label text above the editor |
| `content` | `string` | `""` | Initial HTML content |
| `placeholder` | `string` | `"Tell your story..."` | Placeholder for empty editor (non-empty editors show "Press '/' for commands" on active empty lines) |
| `onChange` | `(html: string) => void` | — | Callback when content changes |
| `onBlur` | `() => void` | — | Callback on editor blur |
| `required` | `boolean` | `false` | Whether the field is required |
| `charLimit` | `number` | `50000` | Character limit |
| `features` | `IHubEditorFeatures` | See below | Toggle individual features |
| `onFileUpload` | `FileUploadHandler` | — | Upload handler for image, video, audio, PDF and file blocks: `(file, { kind, onProgress }) => Promise<string \| { url, name?, size?, mime? }>` |
| `upload` | `IHubEditorUploadConfig` | — | Built-in upload strategies (presign, multipart endpoint, direct S3). See [Uploads](#uploads) |
| `onImageUpload` | `(file: File) => Promise<string>` | — | Legacy image-only handler, used for images when `onFileUpload` is not set |
| `className` | `string` | `""` | Additional CSS class |
| `minHeight` | `string` | `"400px"` | Minimum editor height |
| `maxHeight` | `string` | `"80vh"` | Maximum editor height |
| `lastUpdated` | `string` | — | ISO date string for last updated display |
| `readOnly` | `boolean` | `false` | Disable editing |
| `extensions` | `Extension[]` | `[]` | Additional tiptap extensions |

### IHubEditorFeatures

| Feature | Default | Description |
|---------|---------|-------------|
| `toolbar` | `false` | Slim sticky toolbar: text style, bold, italic, link, lists, quote, image, button, divider, undo, redo. Collapses into a "More" menu when narrow |
| `bubbleMenu` | `true` | Floating toolbar on text selection |
| `slashCommands` | `true` | "/" command menu |
| `floatingAddButton` | `true` | "+" button on empty lines |
| `dragHandle` | `true` | Block handle (drag to reorder, "+", options menu) and ⌘⇧↑/↓ shortcuts |
| `focusMode` | `false` | Dim non-focused paragraphs |
| `imageUpload` | `true` | Image blocks (upload or link) |
| `fileUploads` | `true` | Video, audio, PDF and file blocks |
| `mediaEmbeds` | `true` | Embed block and link-to-embed on paste |
| `tables` | `true` | Tables with row/column handles |
| `codeBlocks` | `true` | Code block support |
| `taskLists` | `true` | Task list checkboxes |
| `pullQuotes` | `true` | Pull quote blocks |
| `banners` | `true` | Section banner blocks |
| `callouts` | `true` | Callout blocks |
| `toggles` | `true` | Collapsible toggle blocks |
| `buttons` | `true` | CTA button blocks |
| `preserveStyles` | `true` | Keep inline styles / email-table attributes from pasted or loaded HTML |
| `characterCount` | `true` | Quiet word count; "N characters left" appears at 90% of `charLimit` |
| `typography` | `true` | Smart typography (quotes, dashes) |

## Examples

### Basic Usage

```tsx
"use client";
import { useState } from "react";
import { IHubTextEditor } from "@instincthub/react-ui";

export default function MyEditor() {
  const [content, setContent] = useState("");

  return (
    <IHubTextEditor
      content={content}
      onChange={setContent}
      placeholder="Tell your story..."
    />
  );
}
```

### Uploads

Resolution order when a file is added (picker, drag-and-drop or paste):

1. `onFileUpload` (or `onImageUpload` for images)
2. `upload.getPresignedUrl`, `upload.presignEndpoint`, or `NEXT_PUBLIC_IHUB_EDITOR_PRESIGN_URL`. The endpoint receives `POST { filename, content_type, size, kind }` and returns `{ url, cdnUrl, contentType?, headers? }`; the file is `PUT` to `url` with progress
3. `upload.endpoint` or `NEXT_PUBLIC_IHUB_EDITOR_UPLOAD_URL`: multipart `POST` (field `file`, plus `name`, `kind`, `extraFields`), the same pattern as Leadboard documents. The JSON response must include `url`, `cdnUrl`, `location`, `file_url` or `file` (nested under `data` is fine)
There is no direct browser-to-S3 option: it needed the bucket secret in a `NEXT_PUBLIC_` variable, which ships to every visitor. It was removed in 0.5.0 (`upload.directS3`, `upload.s3Folder` and `NEXT_PUBLIC_IHUB_EDITOR_DIRECT_S3` are gone); use a presign endpoint instead.

`token` and `channel` are sent through `reqOptions`, so the sk-headers and `Authorization: Bearer` are included.

Embeds are limited to YouTube, Vimeo, Loom, Figma, Google Drive and CodePen, and render in a sandboxed iframe. PDF blocks show the inline viewer only for URLs ending in `.pdf`; other links render as a download card. Pasted styles lose `url(...)` backgrounds (except `data:image`) and `position: fixed/sticky`.

If no strategy is configured, media blocks still accept pasted links.

```tsx
// Presigned S3 (recommended)
<IHubTextEditor
  content={content}
  onChange={setContent}
  upload={{ presignEndpoint: `${API_HOST_URL}uploads/presign/`, token, maxSizeMB: { video: 1000 } }}
/>

// Multipart endpoint (Leadboard documents style)
<IHubTextEditor
  upload={{ endpoint: `${API_HOST_URL}documents/${companyHandle}/`, token, extraFields: { document_type: "other" } }}
/>

// Your own handler
<IHubTextEditor
  onFileUpload={async (file, { kind, onProgress }) => {
    const url = await uploadSomewhere(file, onProgress);
    return { url, name: file.name, size: file.size };
  }}
/>
```

### Rich HTML / email templates

```tsx
// Inline styles, bgcolor, role="presentation" etc. are kept on load and paste.
<IHubTextEditor content={emailTemplateHtml} onChange={setHtml} maxHeight="none" />

// Strip pasted styles instead:
<IHubTextEditor features={{ preserveStyles: false }} />
```

Styles are written through the browser's CSS parser, so values come back normalised (`#1A2535` becomes `rgb(26, 37, 53)`, while `bgcolor` stays hex). Vendor-only declarations the browser doesn't recognise (for example `mso-*`) are dropped.

### Minimal Configuration

```tsx
<IHubTextEditor
  content={content}
  onChange={setContent}
  features={{
    slashCommands: false,
    floatingAddButton: false,
    tables: false,
    taskLists: false,
    pullQuotes: false,
    mediaEmbeds: false,
  }}
  charLimit={500}
  minHeight="200px"
/>
```

### Form Integration

```tsx
<form onSubmit={handleSubmit}>
  <IHubTextEditor
    label="Blog Post"
    name="blog-content"
    content={content}
    onChange={setContent}
    required
    upload={{ presignEndpoint, token }}
  />
  <SubmitButton label="Publish" />
</form>
```

### Read-Only

```tsx
<IHubTextEditor
  content={savedHtml}
  readOnly
  features={{ characterCount: false }}
/>
```

## CSS Classes

All styles use the `.ihub-te-*` prefix. Key classes:

- `.ihub-te-wrapper` — Outer container
- `.ihub-te-content` — ProseMirror editor content
- `.ihub-te-bubble-menu` — Floating toolbar
- `.ihub-te-slash-menu` — Slash command dropdown
- `.ihub-te-floating-btn` — "+" button
- `.ihub-te-pull-quote` — Pull quote block
- `.ihub-te-footer` — Word/char count bar
- `.ihub-te-table-controls` / `.ihub-te-table-menu` — Table handles, "+" bars and row/column menu
- `.ihub-te-media`, `.ihub-te-media--{image|video|audio|pdf|file|embed}` — Media blocks
- `.ihub-te-file-card`, `.ihub-te-pdf-frame` — File download card and PDF viewer
- `.ihub-te-banner`, `.ihub-te-callout`, `.ihub-te-toggle`, `.ihub-te-button` — Banner, callout, toggle and button blocks
- `.ihub-te-block-handle` / `.ihub-te-block-menu` — Hover handle ("+" and grip) and its options menu
- `.ihub-te-drop-indicator`, `.ihub-te-drag-ghost`, `.ihub-te-block-dragging` — Drop line, pointer ghost and dimmed source while dragging

- `.ihub-te-toolbar` (with `.ihub-te-toolbar-btn`, `.ihub-te-toolbar-menu`): sticky toolbar
- `.ihub-te-settings`: settings panels for buttons, banners and image alt text
- `.ihub-te-wrapper--compact`: added when the editor is narrower than 640px (no gutter, icon style picker)

Block, media and table styles live in `src/assets/css/ui/ihub-text-editor-blocks.css`; toolbar, settings panels, menus and footer in `ihub-text-editor-chrome.css` (both imported by `ui-index.css`).

### Theming and dark mode

Every editor colour is a `--ihub-te-*` custom property (accent, surface, text, muted, line, hover, soft, focus, danger, warn). Override them on `.ihub-te-wrapper` or `:root` to rebrand. Dark values apply under `html.DarkMode` or `.ihub-dark-mode`, and follow the OS (`prefers-color-scheme`) only when `<html>` has neither `DarkMode` nor `LightMode`. Wrap an editor in `.ihub-light-mode` to force light.

### Merge tags

Pass `mergeTags` (`{ tag, label, description?, category? }[]`) to offer personalisation fields. They appear in the slash menu under "Merge tags" and, with `features.toolbar`, in a searchable "Insert field" menu; both insert `{{tag}}` at the caret. For fields outside the editor (subject line, SMS), use `MergeTagChips`:

```tsx
import { IHubTextEditor, MergeTagChips, type MergeTag } from "@instincthub/react-ui";

const TAGS: MergeTag[] = [{ tag: "first_name", label: "First name", category: "Contact" }];

<IHubTextEditor mergeTags={TAGS} features={{ toolbar: true }} />
<MergeTagChips tags={TAGS} onInsert={(text) => setSubject((s) => s + text)} />
```

Without `onInsert`, a chip copies `{{tag}}` to the clipboard.

### Settings panels

Button, banner and image settings render in a fixed layer on `<body>` (`.ihub-te-portal`), placed next to the block and kept inside the viewport, so a short editor never clips them.

### Buttons

Inserting a button from the toolbar, `/` or `+` opens an "Add a button" panel that asks for the label and link (validated; bare domains get `https://`) and offers contrast-checked colour presets. `editor.commands.setButtonBlock({ href, label })` with an `href` inserts without the panel. A button with no valid link shows a "No link yet" chip in the editor only.

## Displaying IHubTextEditor Content

Content produced by `IHubTextEditor` is standard HTML. To display it with Medium/Substack-quality typography, use one of these approaches:

### Option 1: ContentViewer Component (Recommended)

The `ContentViewer` component from `@instincthub/react-ui` renders IHubTextEditor output with proper styling for all block types, including pull quotes, image captions, code blocks, tables, task lists, and more.

```tsx
import { ContentViewer } from "@instincthub/react-ui";

<ContentViewer content={savedHtml} showToolbar={true} />
```

ContentViewer provides:
- 720px max-width for optimal readability
- Serif body font (Georgia) with 1.75 line-height
- Clean native list markers (disc, decimal)
- Dark code blocks with monospace font
- Pull quote styling (`blockquote[data-type="pull-quote"]`)
- Image + figcaption rendering
- Responsive YouTube/embed display
- Table formatting with header rows
- Task list checkboxes
- Highlight/mark styling
- Full dark mode support

### Option 2: CSS-Only (For Custom Backends / SSR)

If you are rendering HTML from IHubTextEditor in a backend template (Django, Rails, etc.) or a non-React frontend, you can link the content-viewer CSS directly:

```html
<!-- From npm package -->
<link rel="stylesheet" href="node_modules/@instincthub/react-ui/dist/src/assets/css/ui/content-viewer.css" />

<!-- Or from CDN (after publish) -->
<link rel="stylesheet" href="https://unpkg.com/@instincthub/react-ui/dist/src/assets/css/ui/content-viewer.css" />
```

Then wrap your HTML content in a container with the `ihub-content-viewer` class:

```html
<div class="ihub-content-viewer">
  <!-- Paste the HTML output from IHubTextEditor here -->
  <h2>Article Title</h2>
  <p>Your content...</p>
</div>
```

**CSS source:** [`src/assets/css/ui/content-viewer.css`](https://github.com/instincthub/instincthub-react-ui/blob/main/src/assets/css/ui/content-viewer.css)

### HTML Block Types Reference

IHubTextEditor produces these HTML structures. Ensure your display layer handles all of them:

| Block | HTML Output |
|-------|-------------|
| Heading 1 | `<h1>...</h1>` |
| Heading 2 | `<h2>...</h2>` |
| Heading 3 | `<h3>...</h3>` |
| Paragraph | `<p>...</p>` |
| Bold | `<strong>...</strong>` |
| Italic | `<em>...</em>` |
| Underline | `<u>...</u>` |
| Strikethrough | `<s>...</s>` |
| Highlight | `<mark>...</mark>` |
| Inline code | `<code>...</code>` |
| Link | `<a href="...">...</a>` |
| Bullet list | `<ul><li><p>...</p></li></ul>` |
| Ordered list | `<ol><li><p>...</p></li></ol>` |
| Task list | `<ul data-type="taskList"><li data-type="taskItem" data-checked="true/false">...</li></ul>` |
| Blockquote | `<blockquote><p>...</p></blockquote>` |
| Pull quote | `<blockquote data-type="pull-quote">...</blockquote>` |
| Code block | `<pre><code>...</code></pre>` |
| Table | `<table><tr><th>...</th></tr><tr><td>...</td></tr></table>` |
| Image | `<figure data-type="ihub-media" data-kind="image" class="ihub-te-media ihub-te-image-block ..."><img src="..." /><figcaption>...</figcaption></figure>` (legacy `figure.ihub-te-image-block` still loads) |
| Video / audio | `<figure data-type="ihub-media" data-kind="video"><video src="..." controls></video></figure>` (`<audio>` for audio) |
| PDF | `<figure data-type="ihub-media" data-kind="pdf"><div class="ihub-te-pdf-header"><a href="...">name</a></div><iframe class="ihub-te-pdf-frame" src="..."></iframe></figure>` |
| File | `<figure data-type="ihub-media" data-kind="file"><a class="ihub-te-file-card" href="..." download>…name, size…</a></figure>` |
| Embed | `<figure data-type="ihub-media" data-kind="embed"><div class="ihub-te-embed-responsive"><iframe src="..."></iframe></div></figure>` |
| YouTube (legacy) | `<div data-youtube-video><iframe src="..."></iframe></div>` |
| Section banner | `<div data-type="section-banner" data-bg data-color style="background-color:…;color:…;text-align:…;padding:…">…blocks…</div>` |
| Callout | `<div data-type="callout" data-variant data-emoji style="…"><span class="ihub-te-callout-emoji">💡</span><div class="ihub-te-callout-body">…</div></div>` |
| Toggle | `<details class="ihub-te-toggle" open><summary>…</summary>…blocks…</details>` |
| Button | `<div data-type="ihub-button" style="text-align:…"><a class="ihub-te-button" href="…" style="…inline button styles…">Label</a></div>` |
| Email table | `<table role="presentation" width cellpadding cellspacing border style="…"><tbody><tr><td bgcolor style="…">…</td></tr></tbody></table>` |
| Horizontal rule | `<hr />` |

## Comparison with CustomTextEditor

| Feature | CustomTextEditor | IHubTextEditor |
|---------|-----------------|----------------|
| Toolbar | Static top bar | Floating bubble menu |
| Block insertion | Menu bar buttons | Slash commands + floating "+" |
| Uploads | Not supported | Image, video, audio, PDF, file (drag/paste/pick, presign/endpoint/S3) |
| Media embeds | Not supported | YouTube, Vimeo, Loom, Figma, Drive, CodePen |
| Tables | Basic | Row/column handles, move, duplicate, colours |
| Layout blocks | No | Section banners, callouts, toggles, buttons |
| Rich HTML paste | Styles stripped | Inline styles and email tables kept |
| Focus mode | No | Yes |
| Pull quotes | No | Yes |
| Typography | No | Smart quotes/dashes |
| Dark mode | Basic | Full dark mode |

## Testing

Unit tests for the editor live in `src/components/ui/editor/ihub-editor/__tests__/` and run headlessly with Vitest + jsdom (`npm test`). They cover the email-template fixture (`fixtures/emailTemplate.html`), uploads, table and block operations (including nested drops), and security sanitising. ProseMirror writes styles through the browser's CSS parser, so assert with `el.style.getPropertyValue()` rather than raw style strings.

## Source

`src/components/ui/editor/ihub-editor/IHubTextEditor.tsx`

## Example Page

`/components/ui/ihub-text-editor`
