# UI audit, December 2026

Scope: `@instincthub/react-ui` as used by Leadboard (`leadboard_nextjs_v2`), the
blog editor and the email campaign composer (leadboard_nextjs_v2#201). Each item
lists the weakness, why it matters, the fix, a priority and whether the fix is
backward compatible (BC).

Priorities: **P0** breaks a task or blocks a flow; **P1** makes the UI feel
unfinished or costs real users time; **P2** polish.

Status key: **Done** (in this branch), **Shipped** (already in a release),
**Open** (follow-up).

## Principles we audited against

From research on modern email and content editors (Notion, Substack, Beehiiv,
Mailchimp's new builder) and WCAG 2.2:

- Formatting is discoverable three ways: a slim toolbar for people who look for
  buttons, a bubble menu on selection, and `/` for power users.
- Live text and real buttons, not images of text. Tap targets of at least 44px.
- Text and button labels at 4.5:1 contrast; alt text on every image.
- Mobile first: narrow panels (320px) and phones (375px) get the full text width.
- Theme from the app (`html.DarkMode` / `html.LightMode`), not only from the OS.
- Keyboard: visible focus, arrow keys inside toolbars and menus, Enter saves,
  Esc closes.

---

## IHubTextEditor

| # | Weakness | Why it matters | Fix | Priority | BC | Status |
|---|----------|----------------|-----|----------|----|--------|
| E1 | No visible toolbar: headings, lists, links, images and buttons only reachable via `/`, the floating `+` and the bubble menu. | Non-power users can't find formatting; the campaign composer had to explain `/` in help text. | New opt-in `features.toolbar`: slim sticky toolbar (text style, bold, italic, link, bulleted/numbered list, quote, image, button, divider, undo, redo). Actions that don't fit move into a "More" menu, measured with a ResizeObserver. `role="toolbar"` with arrow-key navigation, `aria-pressed` on toggles. | P0 | Yes (off by default) | Done |
| E2 | 52px left gutter (drag handle and `+`) at every width; at 375px the text began about 130px in. | Phones and side panels lost a third of the line. | The editor measures its own width. Below 640px it adds `ihub-te-wrapper--compact`: 1rem padding, no block handle (touch can't hover anyway), floating `+` moves to the right end of the empty line, text-style picker becomes an icon. A `max-width: 640px` media query covers the first paint. Measured at 375px: text starts 17px inside the editor. | P0 | Yes | Done |
| E3 | Stray "Type '/' for commands" on the empty trailing paragraph, also when the editor isn't focused, also when slash commands are off. Placeholder was nudged 47px right. | Looks like leftover content in previews and screenshots; confusing when `/` does nothing. | `placeholderFor()` shows the hint only while focused and only with `slashCommands` on; CSS hides it on a blurred editor; the 47px offset is removed so the hint sits at the caret. | P0 | Yes | Done |
| E4 | Footer "0 words · 0/10000 characters" in a heavy bar. | Crude, noisy, and the limit is irrelevant until you approach it. | Quiet footer: "120 words"; "N characters left" appears at 90% of `charLimit` (amber), "N over the limit" past it (red, `aria-live`). | P1 | Yes (same `characterCount` flag) | Done |
| E5 | Button block inserts as "Click here" linking to `https://`, with no prompt. | Emails went out with dead buttons. | Inserting a button without an `href` (toolbar, `/`, `+`) opens an "Add a button" panel: label (focused), link with validation (bare domains get `https://`; `mailto:`, `tel:`, `/path` allowed; spaces, `javascript:`, `//host`, hostless links rejected with a reason), six contrast-checked colour presets plus Custom, alignment, Enter saves, Esc closes. Nothing is written until Save. A button still without a valid link shows a dashed "No link yet. Add one" chip in the editor (never serialised). Low-contrast custom colours show a 4.5:1 warning. | P0 | Yes (`setButtonBlock({ href })` still inserts silently) | Done |
| E6 | Banner, button and image settings popovers were bare fields with uppercase micro-labels. | Hard to scan, no close affordance, no focus rings. | Shared `.ihub-te-settings` layout: title + close, labelled fields, segmented controls for align/padding, 40px inputs (44px on touch), focus rings, Esc closes. Image blocks gain an **Alt text** popover (writes the existing `name` attribute that already feeds `alt`); the button glows amber when an image has neither alt text nor caption. Panels never grow wider than their block. | P1 | Yes | Done |
| E7 | Bubble and slash menus: no grouping, no search highlight, weak keyboard focus. | Long flat list; hard to tell what matched. | Slash commands carry a `group` (Basic, Lists, Blocks, Media) with headings; while searching, a "Best matches" list ranks titles that start with the query, then other title hits, then keyword hits; the matched text is highlighted; the selected row has an accent bar and an Enter hint; "No blocks match" instead of vanishing. Bubble menu gets `role="toolbar"`, arrow keys, `aria-pressed`. Menu flips above the caret near the viewport bottom. | P1 | Yes (`group` is optional on `SlashCommandItem`) | Done |
| E8 | Dark mode: editor colours came from `--White`/`--Gunmetal` plus scattered `.DarkMode` overrides; popups and node views mis-themed, and the library's bare tag rules (`p, span, li { color: var(--Gunmetal) }`) beat inherited colour. | Wrong text colour on dark surfaces. | All editor colours now come from `--ihub-te-*` tokens. Dark values apply under `html.DarkMode` or `.ihub-dark-mode`, and follow `prefers-color-scheme` only when `<html>` has neither `DarkMode` nor `LightMode` (DarkModeProvider and Leadboard's `useTheme` always set one, so an OS in dark mode can't darken a light app). `.ihub-light-mode` forces light for an island. A `:where()` reset makes editor text inherit instead of taking `--Gunmetal`. Verified: `DarkMode` → dark, `LightMode` + OS dark → light, no class + OS dark → dark. | P0 | Yes | Done |
| E9 | Settings panels inside a short editor are clipped by the editor's scroll area. | The Save button could sit out of sight. | Panels scroll themselves into view on open. A portal-based popover would remove clipping entirely. | P2 | Yes | Partly done; portal is Open |
| E10 | Mod-K is shown as the link shortcut but isn't bound. | Shortcut hint lies. | Bind Mod-K to open the toolbar/bubble link panel. | P2 | Yes | Open |
| E11 | Button label preview only updates on Save. | Small mismatch between panel and block while typing. | Optional live preview row inside the panel. | P2 | Yes | Open |

Serialised HTML is unchanged: no `data-type`, `ihub-te-*` class or inline style
on button, banner or media nodes changed. The test
`chrome.test.ts > keeps the serialised button markers and inline email styles`
pins the button markup that Leadboard's blog sanitiser
(`leadboard_api/blog/content.py`), email clients and the mobile WebView rely on.

## Forms

| # | Component | Weakness | Why it matters | Fix | Priority | BC | Status |
|---|-----------|----------|----------------|-----|----------|----|--------|
| F1 | DateTimePicker | The `value` effect stored a fresh `Date` each run; `formatDisplayValue` depends on `selectedDate`, so the effect re-ran forever for any non-empty value. | Pages froze and `router.push` was swallowed (Leadboard). | Keep the previous `Date` when the timestamp is unchanged. Test renders with a value and asserts it settles (the old code hangs the runner). | P0 | Yes | Done |
| F2 | SearchableDropdown | Shows a "Select" label when no `label` is passed; no `disabled` prop. | Duplicate labels next to app labels; no way to lock the field. | `label` has no default; new `disabled` blocks opening and clearing, sets `aria-disabled`, dims the trigger. | P0 | Yes for `disabled`; pages that relied on the implicit "Select" label lose it (pass `label="Select"`) | Done |
| F3 | ToggleButton | `labelPosition` is inverted ("left" draws the switch first). The OFF track used `prefers-color-scheme`, so it vanished on a light app on a dark OS. | Wrong layouts; invisible OFF state. | New `labelSide` prop that means what it says and wins over `labelPosition`. `labelPosition` keeps its legacy behaviour because Leadboard has about 20 call sites tuned to it. OFF track dark style now follows `html.DarkMode` / `.ihub-dark-mode`. | P0 | Yes | Done |
| F4 | DateInputPicker (`includeTime`) | Five boxes plus "at"; the hour box ignored typed input; too wide for a 320px panel. | Leadboard replaced it with native date/time inputs and quick picks. | Single date field + single time field (native `type="date"`/`type="time"` on touch), quick picks (Today, Tomorrow 9am, Next Monday), stacked layout under 360px, fix hour input parsing. | P0 | Yes behind a `variant="compact"` prop, then make it the default in a minor | Open |
| F5 | SearchObjectsFromDB | Heavy grey rows, boxed "Selected Options:" heading, no counts, rows overflow narrow containers. `setSelected` typed as `Dispatch<SetStateAction<T[]>>`, so callers must handle updater functions. | Leadboard rebuilt it as chips + search + tick list. | Chips for selected items with remove buttons, a count ("3 selected"), tick-list results with `text-overflow: ellipsis`, `min-width: 0` rows. Accept `onChange(next: T[])` alongside `setSelected` and always call it with a plain array. | P1 | Yes (new prop) | Open |
| F6 | TemplateTags (Leadboard side panel) | Box of tags that must be selected and copied by hand. | Slow to insert merge tags. | Copy chips (click copies `{{tag}}`, toast confirms), or insert into the focused editor. | P2 | Yes | Open |

## Feedback and layout

| # | Component | Weakness | Why it matters | Fix | Priority | BC | Status |
|---|-----------|----------|----------------|-----|----------|----|--------|
| L1 | LoadingAnimate | The bare component is a `position: fixed` full-screen overlay; loaders inside a card blanked the whole screen. | Whole-screen flashes for one section. | `variant="inline"` shipped in 0.6.0; the house rule now requires it inside pages, cards and rows. Next: warn in development when the page variant renders inside a container smaller than the viewport, then flip the default to `inline` in the next major. | P1 | Default flip is breaking | Shipped (variant); default flip Open |
| L2 | Dropdown | Closed when its own options list was scrolled (capture-phase scroll listener). | Long lists were unusable. | Ignore scroll events from inside the menu. | P0 | Yes | Shipped (`dropdownScroll.test.tsx`) |
| L3 | Tabs `variant="bordered"` | Every tab boxed, 3px top border on the active tab, white bottom border trick. | Heavy next to the app's flat cards; the white border shows as a seam in dark mode. | Underline style: no per-tab boxes, 2px accent underline on the active tab, muted inactive labels, `--ihub-te`-style tokens for dark mode. Keep the boxed look behind `variant="boxed"`. | P2 | Visual change only | Open |

## Cross-cutting findings

| # | Area | Weakness | Fix | Priority | Status |
|---|------|----------|-----|----------|--------|
| X1 | Global tag selectors (`tag-only-selectors.css`, `main.css`) | `span, i, li { font-size: .8rem; color: var(--Gunmetal) }`, `button:disabled { background: #6b7280; border }` restyle component internals; every new component has to opt out (the toolbar did: `border: none` on disabled buttons, `:where()` colour reset). | Move the tag rules under an opt-in class (`.ihub-legacy-typography`) in the next major; until then document the opt-out pattern. | P1 | Open |
| X2 | `prefers-color-scheme` | Still used by `time-picker.css` (dark container on a dark OS even in light apps) and a commented block in `tables.css`. `color-classes.css` correctly gates it behind `:root.ihub-auto-dark-mode`. | Same rule as the editor: follow `html.DarkMode`, and the OS only when `<html>` has no theme class. | P1 | Open |
| X3 | Untyped `<button>`s outside `forms/` | IHubTable pagination, ContentViewer, CodeDisplay, ChartConfigurator, navbars submit a surrounding `<form>`. | `type="button"` everywhere (see bugs/HANDOFF.md 2026-11-18). | P2 | Open |
| X4 | Examples site | No viewport meta: the mobile emulation lays out at 905px, so phone checks of the docs site are misleading. | Add `export const viewport = { width: "device-width", initialScale: 1 }` to `src/__examples__/src/app/layout.tsx`. | P2 | Open |
| X5 | Popovers inside scroll areas | Node-view popovers render inside the editor's scrolling area and can be clipped. | A shared portal popover (`ihub-popover`) with collision handling, reused by the editor, Dropdown and DateInputPicker. | P2 | Open |

## Migration note for Leadboard

1. Upgrade to the release that contains this branch.
2. Campaign composer and blog editor: add `toolbar: true` to `features`. The
   bubble menu, `/` and `+` keep working; nothing else changes.
3. Remove the help text that teaches `/`; the toolbar covers it.
4. The composer no longer needs custom CSS to shrink the gutter on phones; drop
   any overrides of `.ihub-te-content-wrapper` padding.
5. Buttons: existing content is untouched. New buttons ask for label and link;
   `setButtonBlock({ href, label })` still inserts directly for programmatic use.
6. Dark mode works with Leadboard's `useTheme` as is (it always sets
   `DarkMode` or `LightMode` on `<html>`).
7. `SearchableDropdown` without a `label` no longer shows "Select"; pass
   `label` where a heading is wanted. `disabled` is now available.
8. `ToggleButton`: new code can use `labelSide="left" | "right"`. Existing
   `labelPosition` call sites render exactly as before.
9. The side-panel replacements for `SearchObjectsFromDB`, `DateInputPicker` and
   `TemplateTags` stay until F4 to F6 ship.
