## 2026-12-24 - development log printed the access token and secret headers: FIXED (not released)

### Report
Creators dev server log (and every app's browser console in development)
showed `{ method, headers: { 'instincthub-sk-header': ..., Authorization:
'Bearer ...' }, redirect, body }` on each request.

### Finding
`reqOptions` ended with `if (IN_DEV_MODE) console.log(request)`, and
`fetchAPI` logged `reqOptions` again after each answer and each error. Both
run on the server and in the browser. Production builds never printed it.

### Fix
- `reqOptions` no longer logs.
- `fetchAPI` logs `describeRequest(reqOptions)`: the method, the header
  names and whether there is a body. New `lib/requestLog.ts`, exported from
  `@instincthub/react-ui/lib`.
- Tests: `lib/__tests__/requestLog.test.ts`.

### Follow-ups
- Apps get this only after a release and a version upgrade. On
  `fix/20261224-reqoptions-no-token-log`; version not bumped.
- `fetchAPI` still logs the response data in development. A login answer
  holds an access token, so that line can print one too.
- `creators_nextjs/src/assets/js/helpFunction.js` (lines 816, 834, 835) has
  its own copy of the old log.

## 2026-12-22 - DeleteConfirmationModal: wrong text, "Copy Link", Delete looked grey when enabled: FIXED (0.7.4)

### Report
Leadboard web, deleting a deal or a campaign: the dialog said it deletes the
"<title> repository, including ... feedbacks, schedules, and team
associations"; the button that copies the name said "Copy Link"; Delete and
Cancel had almost no padding and Delete stayed grey after the right name.

### Finding
- Text was hard-coded for one kind of record; `CopyToClipboard` was used with
  its default label.
- `.ihub-danger-btn` has no rule in the library, and `.ihub-outlined-btn` only
  has a `.ihub-dark-mode` one (only the unprefixed `.danger-btn` and
  `.outlined-btn` are styled). The buttons lived on the bare `button {}` rule,
  so an enabled Delete was never red, and Tailwind's reset, loaded later by the
  app, also removed the padding.

### Fix
- Neutral default text, plus an optional `description` prop and an optional
  `description` in the `confirmDelete` payload (wins, for apps with one global
  modal). The typed-name check and the `deleteStatus: 204` flow are unchanged.
- `modal.css`: `.ihub-delete-actions .ihub-danger-btn` / `.ihub-outlined-btn`
  set padding and colours, two classes so an app's reset can't undo them.
  Tests: `status/__tests__/deleteConfirmationModal.test.tsx`.

### Follow-ups
- Apps get this only after a release and a version upgrade.
- `openConfirmDelete` still has the same "repository, feedbacks, schedules"
  text.
- `.ihub-danger-btn` / `.ihub-outlined-btn` are still unstyled outside this
  dialog. Not changed here: it would restyle buttons in every app.

## 2026-12-01 - Editor (0.7.0): table cells doubled the "/" hint, link field drew two boxes, preset picks looked dead: FIXED (unreleased)

### Report
Leadboard campaign composer (leadboardcrm.com/aiplaybook/campaigns/new),
with screenshots: empty table cells showed "Type '/' for commands" twice,
overlapping and wrapped; the toolbar link field had a box inside a box when
focused; picking a style in "Add a button" did not seem to do anything.

### Finding
- Placeholder runs with `includeChildren: true`, so the focused table cell,
  its row and its paragraph all got `data-placeholder`, and both the cell and
  the paragraph drew the hint. In a narrow cell it also wrapped over the text.
- The editor's keyboard focus ring (`.ihub-te-wrapper input:focus-visible`)
  matched the link input, which is always `:focus-visible`, on top of the
  wrapper's own `:focus-within` border.
- The preset click did update the panel (checked in production), but the
  button in the document kept its old colour until Insert, so nothing
  visible changed next to the panel.

### Fix
- `placeholderFor()` gives only paragraphs (plus headings and toggle titles)
  a hint; `ihub-text-editor.css` hides it inside `td`/`th`.
- `ihub-text-editor-chrome.css`: the focus-ring rule skips
  `.ihub-te-link-popover-input`, and that input has no outline of its own.
- `ButtonSettingsPanel` takes `onPreview`; `ButtonBlockView` shows the draft
  (colours, alignment, label) on the button while the panel is open and drops
  it on close. Nothing is written to the document until Save, so the HTML is
  unchanged. Tests: `chrome.test.ts` ("gives containers no hint"),
  `toolbar.test.tsx` ("previews each change before Save").

### Follow-ups
- Release as 0.7.1 (0.7.0 is live on npm with these bugs).

## 2026-12-01 - Merge tags were inserted as HTML: FIXED (unreleased, before any release)

### Report
Automated security review of commit 6e26062 (new `mergeTags` feature).

### Finding
The slash command and the toolbar "Insert field" menu called
`insertContent("{{" + tag + "}}")`. tiptap parses a string as HTML, so a tag
name such as `<img src=x onerror=...>` (tag lists can come from an API) would
become markup in the document, and then in emails and blog posts.

### Fix
`insertMergeTag()` in `ihub-editor/mergeTags.ts` inserts a text node
(`{ type: "text", text }`); both paths use it. `validMergeTags()` drops tags
whose name isn't `/^[A-Za-z0-9_.]{1,64}$/` or that have no label; the slash
commands, toolbar menu and `MergeTagChips` all go through it. Tests:
`ihub-editor/__tests__/chrome.test.ts` ("merge tag safety"; the raw-string
insert in the same test shows the old path creates an `<img>`).

### Follow-ups
- None. The feature had not shipped in a release.

## 2026-12-01 - DateInputPicker hour/minute boxes ignored typing; SearchObjectsFromDB re-added removed items: FIXED (unreleased)

### Report
Leadboard campaign side panel: typing an hour into DateInputPicker (`includeTime`)
did nothing, so the team replaced it with native inputs. The audience picker
(SearchObjectsFromDB) was rebuilt in Leadboard too.

### Finding
- `DateInputPicker`: the hour box holds "00" and had `maxLength={2}`, so the
  browser blocked any further digit; the handler also kept the first two
  characters (`"001".slice(0, 2)` is "00") and rejected an emptied box
  (`parseInt("")` is NaN). Minutes had the same code.
- `SearchObjectsFromDB`: the remove icon sat inside the result row, so its
  click also ran the row's select handler; with `limitSelect={1}` that put the
  item straight back. It also `console.log`ged on every render (like the
  redux-logger bug) and put the search text into the URL unencoded.

### Fix
- `nextTwoDigit()` in `forms/dateInputUtils.ts` keeps the last two digits;
  no `maxLength`, select on focus, `inputMode="numeric"`. New
  `variant="compact"` (`forms/CompactDateInput.tsx`).
- SearchObjectsFromDB rebuilt on pure helpers (`forms/searchObjectsUtils.ts`):
  rows toggle, chips remove, `onChange` gets a plain array, query encoded,
  debug logging removed.
Tests: `src/components/forms/__tests__/followUps202612.test.tsx`.

### Follow-ups
- Make `variant="compact"` the default in a later minor.
- The docs site still lays out at 473px on a 375px phone (audit X4).

## 2026-12-01 - Editor table toolbar widened the page on phones: FIXED (unreleased)

### Report
Found while checking the examples site at 375px: the page scrolled sideways.

### Finding
`.ihub-te-table-toolbar` is one `fit-content` row (~375px). Inside a phone-width
editor it overflowed and the browser widened the layout viewport to fit it.

### Fix
The toolbar wraps inside the editor (`ihub-text-editor-chrome.css`).

### Follow-ups
- None.

## 2026-12-01 - DateTimePicker re-rendered forever with any value: FIXED (unreleased)

### Report
Leadboard: a page with a `DateTimePicker` holding a value froze, and
`router.push` from that page did nothing.

### Finding
`src/components/forms/DateTimePicker.tsx`: the effect that syncs the `value`
prop called `setSelectedDate(parseInitialValue(value))`, which is a new `Date`
object every run. `formatDisplayValue` is a `useCallback` keyed on
`selectedDate` and is a dependency of that same effect, so each run created a
new callback and ran the effect again. Any non-empty `value` looped.

### Fix
Keep the previous `Date` when the timestamp is unchanged
(`setSelectedDate(prev => same time ? prev : parsed)`). Test:
`src/components/forms/__tests__/quickFixes202612.test.tsx` (on the old code the
test never finishes: the render loop hangs the runner).

### Follow-ups
- The same file is CRLF; edit it with tools that keep line endings.

## 2026-12-01 - SearchableDropdown default label, no disabled; ToggleButton label side and dark track: FIXED (unreleased)

### Report
UI audit (docs/ui-audit-2026-12.md, F2 and F3), seen in Leadboard side panels.

### Finding
- `SearchableDropdown` defaulted `label` to "Select", so every instance without
  a label still showed one; there was no way to disable it.
- `ToggleButton` renders the label first and adds `ihub-toggle-reverse` for
  `labelPosition="left"`, so the prop is inverted. Leadboard has about 20 call
  sites tuned to the inverted behaviour, so flipping it would move them all.
- `toggle.css` coloured the OFF track from `prefers-color-scheme: dark`, so a
  light app on a dark OS drew a white track on a white page.

### Fix
- `SearchableDropdown`: no default label; `disabled` prop (no open, no clear,
  `aria-disabled`, dimmed trigger).
- `ToggleButton`: new `labelSide` that means what it says and wins over
  `labelPosition`; `labelPosition` unchanged and documented as legacy.
- OFF track dark style now keys off `html.DarkMode` / `.ihub-dark-mode`.
Tests: `src/components/forms/__tests__/quickFixes202612.test.tsx`.

### Follow-ups
- `time-picker.css` still uses `prefers-color-scheme` (audit X2).

## 2026-12-01 - Editor: stray "/" placeholder, 52px gutter on phones: FIXED (unreleased)

### Report
Leadboard campaign composer at 375px: text began about 130px in; an empty
trailing line showed "Type '/' for commands" even when the editor wasn't focused.

### Finding
- The gutter padding was fixed at 52px (48px under 768px) whatever the width.
- The placeholder function returned the "/" hint for any current empty node,
  with or without focus or slash commands, and the CSS pushed it 47px right.

### Fix
- `IHubTextEditor` measures its width (`hooks/useElementWidth.ts`); under 640px
  it adds `ihub-te-wrapper--compact` (1rem padding, no block handle, "+" at the
  line end). The floating "+" changes placement through tippy's `onShow`, not a
  React `key`: remounting a tippy-managed element threw `removeChild` and
  crashed the page.
- `placeholderFor()` in `hooks/useIHubEditor.ts`; CSS hides the hint on a
  blurred editor. Tests: `ihub-editor/__tests__/chrome.test.ts`.

### Follow-ups
- Settings panels can still be clipped by a short editor's scroll area; they
  scroll into view on open. A portal popover would fix it fully (audit E9, X5).

## 2026-11-25 - openConfirmDelete put the item name into HTML unescaped: FIXED (0.6.3)

### Report
Leadboard security review of team join requests: the Decline action passed the
requester's self-typed name to `openConfirmDelete`.

### Finding
`src/components/lib/modals/openConfirmDelete.ts` builds the dialog as an HTML
string (`modalContainer.innerHTML`) and dropped `message` into it twice. A name
like `<img src=x onerror=...>` ran script in the admin's session when they
opened the dialog. Leadboard passes names other people typed: contacts from
public web forms (`LeadActionHandlers`, `GroupMembersTable`), webhooks, team
invites. The toast is safe (it uses `textContent`).

### Fix
`escapeHtml()` (exported) escapes & < > " '; the template uses the escaped
text, the typed confirmation still compares the raw value. Test:
`src/components/lib/modals/__tests__/openConfirmDelete.test.ts` (the hostile
name test fails on the old code).

### Follow-ups
- Apps are protected only after they upgrade to the release with this fix.
- Any other helper that builds HTML from a caller's string needs the same
  treatment (`openConfirmModal` already uses `textContent`).

## 2026-11-25 - redux-logger printed every action in production: FIXED (0.6.2)

### Report
skill-application-ft production: Sentry breadcrumbs (SKILLSAPP-19N) showed
"prev state / action / next state" console groups for every Redux action.

### Finding
`src/components/lib/redux/middleware.ts` always added `createLogger(...)`, and
`reduxStore` concats it onto the default middleware. Its only guard was
`typeof window !== 'undefined'`, so every app using `reduxStore` logged each
action with the full state in the browser in production.

### Fix
`createMiddleware(nodeEnv = process.env.NODE_ENV)` returns `[]` in production
and the logger otherwise; `middleware` is `createMiddleware()`. Rollup leaves
`process.env.NODE_ENV` in `dist`, so the consuming app's bundler decides.
Test: `src/components/lib/redux/__tests__/middleware.test.ts`.

### Follow-ups
- skill-application-ft (pinned `^0.1.47`) already avoids the logger via its own
  `src/lib/appStore.ts` (`makeReduxStore()` in production). It can drop that
  once it upgrades to a release with this fix.
- Other apps on `reduxStore` stop logging only after they upgrade.

## 2026-11-18 - Calendar arrows submitted the surrounding form: FIXED (0.6.1)

### Report
Leadboard: editing a deal and browsing the Expected Close Date calendar saved
the deal before a date was picked.

### Finding
`DateInputPicker` rendered its month/year arrows (`.ihub-calendar-nav`) as
`<button>`s without `type`. A button inside a `<form>` defaults to
`type="submit"`, so each arrow click submitted the consumer's form. The day
cells are `div`s, so picking a day itself was fine. The same untyped buttons
were in `ActionDropdown`, `ActionCallbackDropdown`, `UnsplashRandomImage` and
`IhubFileUploader` (upload, cancel, retry, lightbox controls).

### Fix
`type="button"` on every non-submit button under `src/components/forms`.
Test: `src/components/forms/__tests__/dateInputPickerForm.test.tsx`.

### Follow-ups
- Leadboard (`leadboard_nextjs_v2`) works around it with
  `src/components/ui/FormDateInputPicker.tsx` (branch
  `fix/date-picker-form-submit`). Remove the wrapper once this ships.
- Untyped buttons remain outside `forms/` (IHubTable/IHubTableServer
  pagination, ContentViewer, CodeDisplay, ChartConfigurator, navbars).
  Harmless unless rendered inside a `<form>`.

## 2026-10-16 - AWS secret key read in browser code by the uploaders: FIXED (0.5.0, breaking)

### Report
`NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY` was set on Vercel for creators, Leadboard and
community-ft, and shipped to every visitor's browser.

### Finding
`IhubFileUploader` and `FileUploader` built an `S3Client` in the browser from
`NEXT_PUBLIC_AWS_ACCESS_KEY_ID` / `NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY` to upload and
delete. The editor's opt-in `s3Direct` did the same. Its module-level `env` object
referenced the secret, so Next.js inlined it into every app bundle that included
the editor and set the variable, whether or not direct S3 was enabled.

### Fix
No uploader reads AWS credentials. `IhubFileUploader` and `FileUploader` take
`getPresignedUrl(file)` (same contract as `S3MultiUploader`) and PUT to the URL the
consumer's server signs; `IhubFileUploader` takes `deleteFile(response)` for
removal. `username` and `enableS3Delete` are ignored. The editor's direct-S3 path,
`upload.directS3`, `upload.s3Folder` and `NEXT_PUBLIC_IHUB_EDITOR_DIRECT_S3` are
removed. `@aws-sdk/*` is no longer a peer dependency. Shared PUT helper:
`src/components/forms/uploads/presignedPut.ts`. Reference server route:
creators_nextjs `src/app/api/uploads/presign/route.ts`.

### Note
0.4.0 (Paystack) was merged but never reached npm (`npm whoami` 401). 0.5.0 carries
both changes.

## 2026-10-16 - Paystack SECRET key read in browser code: FIXED (0.4.0, breaking)

### Report
A production build of leadboard.ng contained a Paystack live secret key
(`sk_live_`) in three browser chunks.

### Finding
`src/components/lib/paystack.ts` read `process.env.NEXT_PUBLIC_PAYSTACK_SECRET_KEY`
twice: `paystackDataConfig` put it in an unused `publicKey` field of every
popup config, and `chargeAuthorization` sent it as a Bearer token to
`api.paystack.co/transaction/charge_authorization` from the browser. Next.js
inlines every `NEXT_PUBLIC_*` value it sees, so any app that set the variable
shipped the key to every visitor.

### Fix
No secret is read anywhere. `chargeAuthorization({ chargeUrl, token, body })`
POSTs purchase identifiers to the app's own server, which looks the card up by
the logged-in user, prices the item and charges it (instincthub_apis:
`payments/<channel>/paystack/charge-saved-card/`). `handlePaymentSubmit` only
offers a saved card when given `savedCardCharge`; otherwise it uses the popup.
New `payWithAccessCode(accessCode)` opens a server-initialised transaction.
`PaystackConfigType.publicKey` / `.authorization_code` removed. Migration notes
in `src/components/lib/readme/paystack.md`.

## 2026-10-16 - SubmitButton icons vanished on dark mode: FIXED (0.3.3)

### Report
On dark mode the chevron, spinner and any icon passed as a label disappeared,
worst on the `primary` variant, which inverts to a white button.

### Finding
Two causes. The chevron and spinner were drawn with a hard-coded white fill.
And `tag-only-selectors.css` ships a bare `svg { color: var(--Gunmetal) }` rule
(plus `span { color: var(--Gunmetal) }` and `button:disabled { opacity: .5 }`),
so any MUI icon inside the button took the page text colour, not the button's.
`--Gunmetal` flips to white under `html.DarkMode`, giving white on white.

### Fix
Icons inherit `currentColor`; the button resets the leaking span/svg/disabled
rules; colours live in scoped `--ihub-sb-*` tokens so text on teal and red is
always white. Status 2 and 3 now render a check and an error mark. Dark theme
is keyed on the theme class, not `prefers-color-scheme`.
`src/components/forms/__tests__/submitButton.test.tsx` guards against a
hard-coded icon colour. Preview: `/components/forms/submit-button`.

## 2026-10-16 - LoginForm ignored every attempt after the first failed login: FIXED (0.3.3)

### Report
On leadboard.ng, a wrong password showed no error and emptied both fields.
That was the app's workaround: it remounted `LoginForm` after each failure
because the library's Login button stopped working after one failure.

### Finding
`mountedRef` starts `true` and the unmount cleanup sets it `false`, but
nothing set it back. React StrictMode (on in Next.js dev) mounts, unmounts
and remounts once, so the ref stayed `false`. The `finally` after a failed
request only clears `isSubmitting` when the ref is true, so the form stayed
"submitting" and `preventMultipleSubmissions` dropped every later submit.
Production builds don't double-mount, so only development showed it.

### Fix
The cleanup effect sets `mountedRef.current = true` in its body.
`src/components/auth/__tests__/loginFormRetry.test.tsx` renders the form in
StrictMode, fails a login, and checks that the error shows, the email stays and
a second submit reaches `fetch`. It failed before the fix (1 call) and passes
after it.

### Follow-up
After this is published, leadboard_nextjs_v2 can drop its remount workaround
in `LoginFormComponent.tsx` and `src/lib/auth/loginFailure.ts` (see that
repo's bugs/HANDOFF.md, 2026-10-16).

## 2026-10-14 - SideNavbar jumped to the top when a group or section was toggled: FIXED (0.3.2)

### Report
Scroll a long menu to the bottom and open a section ("More tools") or a
group ("Social"): the list jumped back up to the current page's row. Seen on
leadboard.ng (its own CrmSidebar shares the pattern) and reproduced in the
library example at a short viewport.

### Finding
The "bring the active row into view" effect re-ran on every change to
`expandedGroups` / `collapsedSections`, and its only guard was "is the row
off-screen", which is exactly the state after the user scrolls away. Now
`src/components/navbar/useRevealActiveRow.ts` arms the scroll only when the
active item changes (click, route change, first render), keeps the request
pending until the row exists (its ancestors may open a render later), and
nudges a partly visible row with `nearest` instead of recentring it.

Tests: `src/components/navbar/__tests__/sideNavbarSections.test.tsx`
("SideNavbar scroll position").

## 2026-10-13 - Uploaders reported a 403 URL for video uploads: FIXED (0.3.1)

### Report
`IhubFileUploader` with `accept="video/*"` wrote the object under
`NEXT_PUBLIC_AWS_LOCATION` but always returned
`location: ${FILE_URL}creators/${key}`, i.e. a path under the FILES location.
Verified on www.leadboard.ng: key
`leadboard-2026-10-13t092009-214z-lb-9x16-web-drag-.mp4` is 200 under
`creator-videos/` and 403 at the reported `prod_env/social-files/creators/` URL.
Leadboard itself dodges it (MediaUploader never passes exactly "video/*",
see `buildAcceptTypes` in leadboard_nextjs_v2 `composeHelpers.ts`); other apps
using the library did not.

### Finding
Same pattern in `FileUploader.tsx`. Both now build `location` from the exact
`fullKey` written, via `src/components/forms/uploads/uploadedFileUrl.ts`:
CDN base = `NEXT_PUBLIC_FILE_URL` minus the path segments it shares with the
start of `NEXT_PUBLIC_AWS_LOCATION_FILES`, then `+ fullKey`. For the files
location this gives the same URL as before. No new env var.

Tests: `src/components/forms/uploads/__tests__/uploadedFileUrl.test.ts`.

### Open follow-up (not changed)
`FileUploader` picks the VIDEO location when `props.accepts` is any truthy
string (`props.accepts || acceptedFileTypes?.includes("video/*")`), so an
`accepts="image/*"` upload lands in the video folder. The reported URL is now
correct either way; changing where files are written was left alone because
existing apps may depend on it.

## 2026-10-06 — IHubTableServer `defaultData` never paged; pager rebuilt: FIXED (0.3.0)

### Report
The table pager only showed a sliding window of five numbers, so the last
page could not be reached by number, there was no way to jump several
pages or type a page, and with one page of results the whole footer
(summary and rows-per-page) disappeared.

### Finding
Two separate problems:
1. `IHubTableServer` with `defaultData` and no `endpointPath` returned the
   whole array on page 1 with a hard-coded `perPage: 10`, ignoring the
   requested page, limit, search and sort. Clicking page 2 in the demo did
   nothing. Fixed in `src/components/ui/tables/utils/localPaging.ts`,
   which searches, sorts and slices in memory the way the API would.
2. The pager markup was duplicated in `IHubTable` and `IHubTableServer`.
   Both now render `src/components/ui/tables/TablePagination.tsx`: first
   and last page always visible (MUI-style range in
   `utils/paginationRange.ts`), `…` gap buttons jump five pages, a "Go to
   page" input, aria-labels on every control. One page hides only the
   navigation; zero rows render no footer.

Tests: `__tests__/paginationRange.test.ts`, `localPaging.test.ts`,
`tablePagination.test.tsx`. Shipped in PR #6; published as 0.3.0.

## 2026-09-29 — Dropdown "scroll closes the menu": ALREADY FIXED; Action.tsx window-scroll TypeError: FIXED

### Report
The portalled `Dropdown` menu was said to close when its own
`.ihub-dropdown-options` list is scrolled, because the open-state effect
registered `const handleViewportChange = () => setIsOpen(false);` on
`window` in the CAPTURE phase. Reproduction given:
`dispatchEvent(new Event('scroll'))` on `.ihub-dropdown-options` sets
`isOpen` false.

### Finding — the bug is real but was fixed a year of versions ago
`handleViewportChange` exists nowhere in this repo. `git log -S` places it
only in `7086c8a^`, i.e. the revision immediately BEFORE
`7086c8a fix(Dropdown): stop the option list scroll from closing the menu`,
which shipped in **0.1.59**. Current package version is **0.2.2**.

All four requested items were already present in
`src/components/ui/Dropdown.tsx` and on `main`:
1. menu-scroll guard — `if (target instanceof Node && menuRef.current?.contains(target)) return;`
2. outside scroll re-anchors via `positionMenu()` instead of closing; same for resize
3. outside-mousedown (and touchstart) close
4. Escape close, on `document` because the portalled menu holds focus outside
   the trigger's subtree where the wrapper's `onKeyDown` never fires

The **published** 0.2.2 build carries it too. `dist/src/components/ui/Dropdown.js`
minifies the handler to `inside || Q() || O(!1)` (`I`=menuRef, `Q`=positionMenu,
`O`=setIsOpen) — the guard, the re-anchor and the close-only-on-failure, intact.
There is one build artifact (CJS, `exports` maps both `import` and `require` to
`dist/src/index.js`), so there is no esm/cjs skew hiding an older copy.
`leadboard_nextjs_v2` already has 0.2.2 installed and pinned.

**So nothing was changed and nothing was published.** The source needed no edit.

### Where the stale description came from
`leadboard_nextjs_v2/src/components/ui/SelectDropdown.tsx` was added as a local
workaround in `a93f71e fix(events): keep the registration dropdown open while
scrolling its list`, against a library version that still had the bug. Its
docblock still narrates the old library behaviour, and that text is what the
bug report quoted. The workaround is now redundant: Leadboard can drop
`SelectDropdown` and go back to the library `Dropdown` (follow-up, not done here).

### What this session actually added — regression tests
`src/components/ui/__tests__/dropdownScroll.test.tsx`, 7 tests, no new deps
(React 19 `act` + `react-dom/client`; `@testing-library/react` is NOT installed).
jsdom reports all-zero rects, so the trigger's `getBoundingClientRect` is stubbed.
Needs `globalThis.IS_REACT_ACT_ENVIRONMENT = true` or React warns and the results
cannot be trusted.

Covers: the exact reported reproduction; outside scroll re-anchors
(`top` 145px -> 95px) rather than closing; closes once the trigger leaves the
viewport; a scroll dispatched AT `window` (target is not a Node) does not strand
the menu; Escape and outside-mousedown close while a menu mousedown does not;
multi-select keeps accumulating across an options-list scroll and toggles off;
single-select closes on pick.

**Validated by reintroducing the bug**: reverting the handler to
`() => setIsOpen(false)` and dropping the Escape listener fails 5 of the 7.
They are not vacuous. Full suite: 96/96 passing.

### Latent bug found in passing — Action.tsx  [FIXED, same day]
`src/components/ui/Action.tsx:221` had the same menu-scroll guard but cast
instead of narrowing: `const target = event.target as Node | null;` then
`menuRef.current?.contains(target)`. A scroll dispatched at `window` makes
`target` the Window — truthy, not a Node — and `Node.contains(window)` throws a
`TypeError` (verified in jsdom), which stranded that menu open at stale
coordinates. `Dropdown` guards this with `instanceof Node` and its comment
calls the hazard out by name.

**Fixed** by narrowing the same way, with the `Dropdown` comment carried over:

    const target = event.target;
    if (target instanceof Node && menuRef.current?.contains(target)) return;

Not a theoretical target: `window.dispatchEvent(new Event("scroll"))` is what
lazy-load, sticky-header and analytics code does, so any page running one of
those alongside an open Action menu hit this.

**Regression test:** `src/components/ui/__tests__/actionScroll.test.tsx`,
7 tests, same shape as the `Dropdown` file beside it (React 19 `act` +
`react-dom/client`, no `@testing-library/react`, stubbed
`getBoundingClientRect`). Note `positionMenu` measures
`.ihub-action-dropdown-container`, not the button, so that is the element to
stub.

**Validated against the un-narrowed cast first** — 3 of the 7 fail, one per
symptom: the `TypeError` escapes; the menu goes stale (`top` stays 148px
instead of re-anchoring to 98px); and it stays open when the trigger has left
the viewport.

Worth recording: **"the menu is still present" is a vacuous assertion on its
own here.** The throw aborts `handleScroll` *before* `setIsDropdownOpen(false)`,
so the buggy build leaves the menu mounted and that check passes. jsdom does not
let the exception escape `dispatchEvent` either, so `expect(...).not.toThrow()`
cannot see it — the test installs a `window` `error` listener to catch it, and
asserts on re-anchoring and on close-when-out-of-viewport to pin the rest.

Full suite: **103/103**. Typecheck of `Action.tsx` + `src/components/ui/__tests__`
clean (scratch tsconfig — `tsconfig.build.json` sets `preserveSymlinks`, which
makes every tiptap import report bogus errors).

**Not published.** Source and tests only; ships with the next release.

---

# Bug Handoff — instincthub-react-ui

## Build — every file importing from `lucide-react` shipped all ~1,600 icons (2026-09-24)

**Status:** FIXED in `rollup.config.ts`. Not yet published.

**Symptom.** `rollup -c` emitted each file with `import { X } from "lucide-react"` at ~225 KB
(`ComponentLists.js` 243 KB, `BubbleToolbar.js` 226 KB). Every one of them opened with a bare
`require(".../lucide-react/dist/esm/icons/<icon>.js")` for each icon in lucide.

**Root cause.** Not lucide: its package.json has `sideEffects: false`. `@rollup/plugin-typescript`
(8.5.0, `allowJs: true`) resolves *every* import, including lucide's internal relative imports
(`./icons/a-arrow-down.js`), and returns a bare id with no `moduleSideEffects`. Only node-resolve reads
`sideEffects`, and its `resolveId` is `order: "post"`, so it never got a say (moving it earlier in the
plugins array changes nothing). A null `moduleSideEffects` defaults to true, so Rollup kept every
module the barrel re-exports and hoisted them into the importer as side-effect requires.

**Fix.** `skipNodeModulesResolution()` wraps the typescript plugin and returns null from `resolveId`
when the importer is under `node_modules`, leaving those to node-resolve. Source files and the `@/*`
alias still go through typescript. lucide stays bundled on purpose: making it external would make
the CJS output `require("lucide-react")`, which loads the whole CJS barrel in consumers.

**Verified.** Built each format separately, before and after:

| | JS files | JS total | lucide icon files | ComponentLists.js | BubbleToolbar.js |
|---|---|---|---|---|---|
| cjs before | 2089 | 5082 KB | 1611 | 242,824 B | 225,827 B |
| cjs after | 512 | 2659 KB | 34 | 35,204 B | 4,774 B |
| esm before | 2089 | 4872 KB | 1611 | 237,666 B | 220,783 B |
| esm after | 512 | 2586 KB | 34 | 34,892 B | 4,576 B |

Apart from the icons, the emitted file set differs only in canonical `.pnpm` paths (object-assign,
react-is, tslib now come from their own packages instead of symlinked copies). Export names of all
five entry points are identical, TS diagnostics unchanged (27 lines). The CJS `dist/src/index.js`
loads in node (217 exports), and built icon modules render to SVG with `react-dom/server`. The
examples app imports `src/` directly, so it doesn't exercise `dist`, but the IHubTextEditor bubble
toolbar still renders its 10 lucide icons.

**Open follow-up (not fixed).** The `cjs` and `esm` outputs both write to `dir: "dist"` with the same
file names, so whichever finishes last wins. Of two full `rollup -c` runs here, one left CJS in `dist` and
the other ESM. `package.json` points `import` and `require` at the same file, so the published format is
effectively random.

**Worktree note.** Symlinking the main repo's `node_modules` into a worktree breaks the build
(`'debounce' is not exported by lodash`): the real path sits outside the cwd, so babel's
`exclude: "node_modules/**"` stops matching. Run `pnpm install --frozen-lockfile --offline` instead.

## Docs site (ui.instincthub.com) — every production deploy failing (2026-09-24, 0.2.0)

**Status:** FIXED, deployed. Vercel production deploys had all been in Error for at least 63 days.
The ComponentLists `window` fix shipped to npm in **0.2.2**. 0.2.0 had already been published from the
build made before it, and npm doesn't allow re-publishing a version. **0.2.1 is broken (README +
package.json only, no dist):** it was packed while `rm -rf dist && npm run rollup` was rebuilding. Never
rebuild dist while a publish might be running; always check `total files` (~4727) in the publish output
before approving the npm web auth. Resolved 2026-09-26: 0.2.1 is deprecated ("Broken publish: missing dist.
Use 0.2.2 or later.") and 0.2.2 is `latest`. The downloaded tarball has 4727 files, the ComponentLists fix
and the editor code.

Three stacked causes, each hidden behind the previous one:
1. `vercel.json` ran `npm install`, which ignores `pnpm-lock.yaml` and pulled `@types/node` 26 (its
   `const` type params need TS 5; the repo is on 4.9) → failed at type checking. Now
   `pnpm install --frozen-lockfile` + `pnpm run build`. Keep package.json and the lockfile in sync or
   the frozen install fails on Vercel.
2. `next build` pre-render errors: `ComponentLists` read `window.location.origin` during render, and demos
   using `useSearchParams()` had no Suspense boundary. Fixed with a mount-time read and a Suspense boundary
   in the examples layout.
3. Vercel refuses to deploy vulnerable Next.js (15.5.6, the RSC CVE). Lockfile now on next 15.5.26 and
   react 19.3.0 (within existing ranges).

Verified: `pnpm run build` 81/81 pages locally; `vercel --prod` aliased to https://ui.instincthub.com, and
the IHubTextEditor page is live with the new examples.

## IHubTextEditor — caret jumps to the end; weak tables; no uploads; rich HTML lost (2026-09-24, 0.2.0)

**Status:** FIXED, publishing as 0.2.0. Reported against the demo at
ui.instincthub.com/components/ui/ihub-text-editor, with a Kids Can Code email template as the rich-HTML sample.

Files: `src/components/ui/editor/ihub-editor/**` (new `extensions/`, `components/media|blocks`, `table/`,
`upload/`, `hooks/useSurfaceClick.ts`, `__tests__/`), new `src/assets/css/ui/ihub-text-editor-blocks.css`,
docs `IHubTextEditor.md`, example `IHubTextEditorExample.tsx` + `ihubTextEditorSamples.ts`.

**Symptom 1 — caret jumps to the end** when selecting text or choosing an option from the "+" / slash menu.
Root cause: the editor-area `onClick` called `editor.commands.focus("end")` for any click whose target was
outside `.ihub-te-content`. That included the floating "+" menu, the slash menu, the table toolbar, and
drag-selections released below the last block. Fix: `useSurfaceClick` acts only on a plain click
(no drag, text selection collapsed or node-selected) on the blank surface below the last block.

**Symptom 2 — "+"/slash Image did nothing / jumped.** Besides the click bug, the floating menu's
Image item dispatched `ihub-editor-insert-image` without the editor, so its listener ignored it.
Replaced by a `mediaBlock` node with a Notion-style Upload / Embed-link placeholder.

**Symptom 3 — pasted email HTML lost its styles.** The ProseMirror schema dropped `style` and table
attributes. Fix: `PreserveStyles` global `style` attr (sanitised), `StyledBlock` for `div[style]`,
table/cell attrs (`role`, `cellpadding`, `bgcolor`, `width`…) plus a `TableView` subclass that applies
them live. Note that ProseMirror writes `style` via `cssText`, so output colours come back as `rgb()`
(`bgcolor` stays hex), and browser-unknown declarations such as `mso-*` are dropped.

**Added:** table row/column handles (insert, move, duplicate, header, colour, delete) + "+" bars;
media blocks (image/video/audio/PDF/file/embed) with an upload chain (onFileUpload > onImageUpload >
presign > multipart endpoint > opt-in direct S3); section banner, callout, toggle, CTA button; bubble
text/highlight colour, alignment, clear formatting.

**Review fixes (same session):** callout without body div crashed the editor (contentElement fallback);
attributes leaked as raw HTML attrs (`renderHTML: () => ({})`); uploads lost if the block moved mid-upload
(uploads now in `upload/uploadRegistry.ts`, keyed by `pendingId`); `width` CSS injection (`safeWidth`);
arbitrary iframes (embed host allow-list + sandbox; PDFs framed only for `.pdf` URLs, because Chrome won't
render PDFs in a sandboxed frame); style sanitiser now drops remote `url()` and `position:fixed/sticky`;
direct S3 made opt-in.

**Verified:** `pnpm test` 70/70 (vitest + jsdom, new). In the examples app (port 3055), the following
were driven by the real mouse, or by synthetic drag/paste events where noted: drag-select keeps the
selection; "+" → Image inserts at the caret; add column / move row via handles; text colour; PDF upload
with progress; drag-drop and multi-file paste (synthetic events); YouTube link paste; banner colours;
button edit; the email template pastes with all 4 tables and renders like the original.

**Follow-up (same day): drag to reorder blocks.** The first version used HTML5 drag and drop from a grip
outside `view.dom`, and it did not work with a real mouse (the user reported it). My test had only
dispatched synthetic drag events, which is why I missed it. Replaced by `blocks/useBlockDrag.ts`, a
pointer-event drag in the Notion style:
- a ghost copy follows the pointer (cloned before the dim decoration redraws the node)
- the source block is dimmed via a ProseMirror node decoration (`blockDragKey` in `blocks/BlockKeymap.ts`),
  because a class added directly to PM-managed DOM gets wiped
- a blue line marks the drop gap (`computeDropIndex` / `indicatorY`)
- the area auto-scrolls near its edges, Esc cancels, and the move is one undo step (`moveTopBlockTo`)

Gotchas:
- BlockHandle must keep the same React tree shape while dragging, or the ghost element remounts empty.
- The handle tracks the vertically nearest block; containment-only hit testing hid it in the gaps between blocks.
- Nested drops: `blocks/blockLayout.ts` resolves the level under the pointer. Over a container's inner content
  (between its first and last child, ±6px) it uses the container's children; near the container's edges it
  uses the parent's gaps. It never descends into the block being dragged. Ops are position-based
  (`moveBlock`, `moveBlockSibling`, `canDropAt`). A toggle's summary is always index 0, and ProseMirror
  refills a container whose last block is dragged out. Verified with real mouse drags into the callout,
  out of it and into the toggle; the banner drop was held with dispatched pointer events because of the
  auto-scroll edge. 89/89 tests (`nestedBlocks.test.ts`).

Verified in the pane with real mouse drags (`left_click_drag`): the callout moved below the table, and the
heading moved to the top. Mid-drag screenshot shows the ghost, the dimmed source and the drop line.
Esc cancel and ⌘Z also checked. 81/81 tests.

**Open follow-ups:** ~~lucide-react icons bloat each built file~~ fixed, see the Build entry above;
`tsconfig.build.json` `preserveSymlinks` makes build-time type errors unreliable under pnpm.


## Build — CJS and ESM outputs overwrite each other in `dist/` (2026-09-24)

**Status:** FIXED, merged to main (rebased onto 0.2.2). Not published — ships with the next release.

Files: `rollup.config.ts`, `package.json`.

**Symptom.** Two full `rollup -c` runs left `dist/src/index.js` as CJS in one run and ESM in the other.
`main`, `module` and `exports` import/require all pointed at the same `.js`, so the published format was
effectively random.

**Root cause.** Both outputs used `dir: "dist"` + `preserveModules` with the same file names, so the last
format to finish won. Both outputs have to stay in `dist` because `@rollup/plugin-typescript` requires
`outDir`/`declarationDir` (`dist`, `dist/src/types`) inside each output `dir`.

**Fix.** The CJS output gets `entryFileNames: "[name].cjs"`, so it writes `dist/src/**/*.cjs` next to the ESM
`.js`. `main` and every non-wildcard `exports[...].require` (`.`, `./ssr`, `./lib`, `./redux`, `./cursors`)
now point at `.cjs`. `module`, `import`, `types`, `typesVersions` and `./assets/*` are unchanged.
ESM stays `.js`, not `.mjs`: webpack treats `.mjs` as fully specified and would reject the bundle's
`next/link` / `next/navigation` imports, because `next` has no exports map.

**Verified.**
- Two consecutive full builds are byte-identical (shasum of every non-map file). `.js` files are ESM,
  `.cjs` files are CJS, and every relative `require` in a `.cjs` targets another `.cjs`.
- The ESM tree is byte-identical to a baseline ESM-only build of HEAD. The CJS file set matches a
  baseline CJS-only build, apart from the extension.
- CJS `require("@instincthub/react-ui" + "", "/ssr", "/lib", "/redux", "/cursors")` all load through the
  exports map, and their export names equal the baseline CJS (217 / 2 / 155 / 81 / 12).
- ESM: `/ssr` and `/cursors` load in plain Node. `/lib` and `/redux` load once a resolve hook mimics
  webpack for `next/*` (no exports map) and `redux-logger` (UMD, no named exports). The root entry
  resolves and links under the same hook (plus the sub-dir `package.json` of `primereact/fileupload`),
  but its evaluation fails in Node because `import t from "styled-components"` gets the CJS
  `module.exports` object. Webpack uses the package's `module` build, so that's a Node-only limit.
  None of this is new: the ESM bytes are unchanged. The root's static export list equals the CJS keys (217).
- `npm pack --dry-run`: 8816 files, 7.9 MB packed. It includes 2088 `.cjs` + maps, the unchanged `.js`
  files, 271 `.d.ts` and `assets/css/styles.css`. Every `main`/`module`/`types`/exports target is present.

**Follow-ups / not done.**
- `./lib/*` wildcard `require` still points at ESM `.js`. No consumer found using deep `lib/*` imports.
- There's one `.d.ts` for both conditions, with no `.d.cts`. That's fine for Next's `bundler` resolution.
  Strict `node16` TS consumers would flag the `require` side as "masquerading as ESM".
- `dist/tsconfig.build.tsbuildinfo` is still shipped in the tarball (this predates the change).
- Leadboard / creators_nextjs were not rebuilt against this dist. Smoke-test one before publishing.

## IHubTableServer — the row the user opened is not obvious on return (2026-09-23, 0.1.63)

**Status:** FIXED, publishing as 0.1.63. Follow-up to the 0.1.62 pagination restore, requested on the
Leadboard Contacts table.

Files: `src/components/ui/tables/IHubTableServer.tsx`, `utils/tableState.ts`, `src/assets/css/ui/tables.css`.

**Symptom.** After 0.1.62 the page is restored on back-navigation, but nothing marks the record the user
had opened, so they still hunt for it.

**Fix.** A row click (through `onRowClick`) stores the row's `keyExtractor` value as `rowKey` in the same
sessionStorage record. On restore that row gets `ihub-row-visited` (tint + accent bar, `aria-current`),
is scrolled into the centre of the view and receives focus once. The highlight is dropped as soon as a
fetch no longer contains the row (paged away, deleted). `ref.rememberRow(key)` lets action-menu
navigation that bypasses `onRowClick` mark the row; `ref.resetState()` clears it.

**Verified in Leadboard (localhost, Contacts).** Page 2 -> open "Ada Lovelace" -> back: page 2 restored,
row highlighted, `document.activeElement` is the row, row within viewport. Note the Next dev server
must be restarted after upgrading the package: node_modules are treated as immutable by a running
`next dev`, so the old bundle keeps being served (this is what looked like "nothing happens" at first).
tsc count unchanged at 96. Helper checks for `rowKey` parsing/restore pass.

## IHubTableServer — pagination lost on back-navigation; table collapses on short screens (2026-09-23, 0.1.62)

**Status:** FIXED, publishing as 0.1.62. Reported by a Leadboard customer on the Deals table.

Files: `src/components/ui/tables/IHubTableServer.tsx`, new `src/components/ui/tables/utils/tableState.ts`
and `utils/tableLayout.ts`, docs `IHubTableServer.md`, example `TableServerExamples.tsx`.

**Symptom 1.** Page to 5, open a row's detail page, press back: the table is on page 1 again.

**Root cause.** The page lived only in React state. Remounting after navigation recreated it from
`initialParams`.

**Fix.** Page, rows per page, sort and search are saved to `sessionStorage` under
`ihub-table-state:<pathname>|<endpointPath>` and restored on mount (on by default; `persistKey` to
disambiguate, `persistState={false}` to opt out, `ref.resetState()` to clear). The record carries the
value-based `searchParams` key: page and search are only restored when the filters match, rows per
page and sort always. A record whose filters do not match yet is kept pending and applied if the
consumer's filters catch up before the first fetch commits. After any fetch, a page past
`totalPages` is clamped to the last real page.

**Symptom 2.** On a 1280x600 viewport the Deals table shows ~4 rows with a nested scrollbar.

**Root cause.** Leadboard passes `maxHeight="calc(100vh - 340px)"`, which is ~260px there, and the
library applied it with no floor.

**Fix.** New `minHeight` prop (default `"360px"`) wraps `maxHeight` in CSS `max()`. Pass `"0"` to
disable. No effect when `maxHeight` is unset.

**Verified.** `tsc -p tsconfig.build.json` count unchanged at 96, none in touched files. `rollup -c`
emits `dist/src/components/ui/tables/utils/tableState.js`. Scripted assertion check over the pure
helpers (SSR no-window, storage round-trip, filter matching, garbage input, height floor) passes.
Back-navigation not exercised in a running Leadboard; no test runner in this repo.


## LoginForm — malformed `callbackUrl` throws `URIError: URI malformed` during render (2026-09-22)

**Status:** FIXED in working tree, not yet published. Sentry `CREATORSAPP-NEXTJS-65`.

- **Symptom:** `/auth/login?callbackUrl=<value with a stray %>` 500s on SSR. One event, from a curl
  scanner (Ashburn, AWS), 0 users; release `199328e` = creators_nextjs HEAD.
- **Root cause:** `LoginForm.tsx` ran `decodeURIComponent(searchParams.callbackUrl)` in the render body.
  Next has already decoded `searchParams` once, so e.g. `?callbackUrl=%25E0` arrives as `%E0` and the
  second decode throws.
- **Fix:** `safeDecodeCallbackUrl()` — try/catch, returns `undefined` for a malformed value (the form then
  falls back to the normal post-login redirect). Only `decodeURIComponent` call in `src/`.
- **Verified:** `rollup -c` output contains the guarded decode; no new TS warnings (the 5 on this file are
  pre-existing `NodeJS.Timeout`/`process` typing noise). No test runner in this repo.
- **Follow-up:** publish with the pending 0.1.61 uploader fixes, then bump creators_nextjs.

## S3MultiUploader — fast-failing upload retries forever and freezes the page; signed headers dropped (2026-09-17, 0.1.61)

**Status:** FIXED in working tree, not yet published.

Files: `src/components/forms/uploads/S3MultiUploader.tsx`, `src/types/index.ts`

**Symptom.** In creators_nextjs (lms.instincthub.com) choosing a video in any `S3MultiUploader` locked the tab
(renderer unresponsive). Separately, presigned URLs from instincthub_apis sign `x-amz-acl`, which the uploader
never sent, so a correct PUT would still be rejected.

**Root cause.** `tick()` picks the next item from `queueRef`, but `queueRef.current = queue` only ran on
render. When `uploadOne` failed without crossing a macrotask (e.g. `getPresignedUrl` missing or rejecting
synchronously) the `status: "error"` update was still queued in React, `tick()` recursed, saw the item as
`queued` again and retried it in an endless microtask loop — React never got to render. `uploadToPresignedUrl`
only set `Content-Type`.

**Fix.** `updateItem` now applies the patch to `queueRef.current` synchronously as well as via `setQueue`.
`PresignedUploadResult` gains optional `headers`; `uploadToPresignedUrl` sends them (Content-Type still from
`contentType`).

**Tests.** jsdom harness (scratch, not committed): rejecting presign → exactly 1 `onError`, event loop free;
successful presign → XHR headers `{Content-Type, x-amz-acl}`, `onFileComplete` receives the key. Typecheck
count unchanged at 96.

## InputText — floating label rendered on top of the placeholder (2026-09-08, 0.1.60)

**Status:** FIXED. CSS only, no API change, no component touched.

File: `src/assets/css/forms/input-fields.css`

**Symptom.** Any `InputText` given both a `label` and a `placeholder` drew the
label *inside* the input, overlapping the placeholder text, until the user
typed. On the Leadboard Dynamic Fields modal that read as
`Field name * stry` — the label sitting across `e.g. Industry` — and
`Placeholder (optional) ıe empty input`. Present in every app consuming the
package, on every placeholder'd input, in both themes.

**Why.** Two rules share the work and only one listed the class.

- The label rule (~line 48) selects `:focus`, `.ihub-has-placeholder` and
  `.ihub-value`, and gives all three the floated *appearance* — 14px, cyan,
  `background: var(--White)` to punch through the border.
- The rule that actually lifts the label (~line 1829, "Improve animation for
  floating label") applies `transform: translateY(-22px) scale(0.85)` — and
  listed only `:focus`, `.ihub-value` and the chips label. **`.ihub-has-placeholder`
  was missing.**

So a placeholder'd empty input got a label styled as though it had floated,
which never moved: `top: 15px` inside a 50px input, directly over the
placeholder. Measured on production before the fix — label offset **+15px**
from the input's top edge, against **−7px** for the `.ihub-value` case that
renders correctly.

**Fix.** Add `.ihub-wrapper.ihub-has-placeholder .ihub-text-label` to the
transform rule, so the two selector lists agree. A placeholder'd input now
renders identically to a filled one (−7px, label on the border).

**Not affected, checked:**

- `InputTextarea` — guards in JS instead, passing `placeholder` only when
  focused or non-empty, so the label and placeholder are never both visible.
- `time-picker.css` — moves its label with `top: -10px` rather than a
  transform, and already lists `.ihub-has-placeholder` in that rule.

**Found by** reading the Leadboard Dynamic Fields page while scripting demo
video LBD-13b; the modal's first frame is on camera in that video.

---

## DateRangePicker — day grid had no arrow-key navigation (2026-09-06, 0.1.59)

**Status:** FIXED and VERIFIED live. Clears the a11y follow-up recorded in the
2026-09-02 DateRangePicker audit below.

File: `src/components/forms/DateRangePicker.tsx`
CSS:  unchanged — `.ihub-datetime-day:focus` already had a visible outline.

**No public API change.** No new props.

Folded into 0.1.59, which was still unpublished (npm was on 0.1.58). Bump it to
0.1.60/0.2.0 before publishing if you would rather ship the Dropdown fixes and
this separately — see the Tab note below, which is a deliberate behaviour change.

---

### MEDIUM (a11y) — arrow keys did nothing in the day grid  [FIXED]

Day cells were real `<button>`s, so they were Tab-reachable, but nothing bound
Up/Down/Left/Right — `onKeyDown` existed only on the wrapper (Escape) and the
two inputs (open-on-ArrowDown). A keyboard user had to Tab through **every**
day cell one at a time to reach a date, and Tab then walked all ~30 of them
before reaching anything after the grid. That fails the WAI-ARIA date-grid
pattern, where the grid is a single composite widget.

Fix — roving tabindex plus arrow navigation:

- `rovingDate` picks the one cell carrying `tabIndex={0}`; every other cell is
  `-1`, so the grid is a single tab stop. It resolves to the first *selectable*
  candidate among focusedDate / pendingStart / startDate / endDate / today,
  falling back to the first selectable day of the month. It has to be
  selectable: a `disabled` button cannot take focus, so anchoring on one would
  make Tab skip the entire grid — and a caller is free to pass a `value` that
  lands on a `disabledDates` entry.
- Keys: Left/Right +/-1 day, Up/Down +/-7, Home/End week edges, PageUp/PageDown
  +/-1 month, Shift+PageUp/PageDown +/-1 year. Crossing a month boundary
  switches `currentMonth` and focuses the cell in the new month.
- `moveFocusTo` steps **over** `disabledDates` in the direction of travel so a
  run of them cannot trap the cursor, bounded by `MAX_DISABLED_SKIP` (400) so
  an exhaustively disabled calendar cannot spin. A move that would leave
  `minDate`/`maxDate` is refused outright — at a bound the cursor stays put.
- Only handled keys `preventDefault`/`stopPropagation`; Escape and Tab fall
  through to `default` so Escape still closes on the wrapper and Tab still
  leaves the grid.
- Focus is moved in a `useLayoutEffect` gated by `shouldFocusDayRef`, so DOM
  focus is only stolen for an actual key press, never on an incidental
  re-render (which would yank focus off the inputs or the presets). Day
  elements are tracked in a `dayRefs` Map keyed by `yyyy-MM-dd`, deleted on
  unmount, so a cell can be focused after a month switch.
- `cancelSelection` clears `focusedDate` so the next open starts fresh.

**Deliberate behaviour change:** Tab no longer visits all ~30 day cells; it
visits one and the arrows move within the grid. That is the point of a roving
tabindex, but it is a change consumers may notice.

### Verification performed
1. **Typecheck** — `npx tsc --noEmit -p tsconfig.build.json`: 96 total (the
   unchanged baseline), 0 in `DateRangePicker.tsx`.
2. **Live browser** — `src/__examples__` at `/components/forms/date-range-picker`:
   - Roving tabindex: exactly 1 of 30 cells has `tabIndex 0`, 29 have `-1`.
   - Arrows: Right/Left +/-1, Down/Up +/-7, Home -> Sunday, End -> Saturday.
   - Cross-month: 24 x Right from Sep 6 landed on Oct 6 with the header
     switching to October and the roving cell following into the new month.
   - PageDown/PageUp -> Nov/Oct; Shift+PageDown/PageUp -> 2027/2026.
   - Bounds (`minDate`=today, `maxDate`=today+90d): Left at minDate stays put,
     Up (-7) past minDate stays put, PageUp into August stays put. Walking
     forward reached exactly Dec 5 (maxDate); a further Right, Down and End all
     stayed put, and Left moved back inside to Dec 4.
   - Disabled skip: with Sep 7/8/9 disabled, Right from Sep 6 landed on Sep 10.
   - Full range selected by keyboard alone: staged Oct 1, arrowed to Oct 4,
     committed `2026-10-01` -> `2026-10-04`.
   - Escape still bubbles to the wrapper: picker closed, focus returned to the
     input.
   - Range preview follows the keyboard: with Oct 4 staged, focus on Oct 9 gave
     range-start/in-range x4/range-end, extending correctly to Oct 12.
   - No React console errors (the 404s are the example app's missing static
     assets, pre-existing).

**Harness note for the next session:** the Browser pane runs hidden, so the
document has no system focus — `el.focus()` updates `document.activeElement`
but fires **no** focus event, and `window.scrollBy` fires no scroll event.
Programmatic `new MouseEvent('mouseenter')` also does nothing, because React
synthesises `onMouseEnter` from `mouseover`, not native `mouseenter`. Drive
React's `onFocus` with `new FocusEvent('focusin', {bubbles:true})` instead.
This cost real time twice; do not mistake it for a component bug.

---

## Dropdown — scrolling the option list closed the menu (2026-09-06, 0.1.59)

**Status:** FIXED and VERIFIED live. Same class of bug as the Action fix below,
in a different component: both portalled their menu and then closed it on any
captured scroll.

File: `src/components/ui/Dropdown.tsx`
CSS:  `src/assets/css/ui/dropdown-styles.css`

**No public API change.** Every prop behaves as documented.

---

### HIGH — a long option list could not be scrolled  [FIXED]

The open-state effect registered:

    const handleViewportChange = () => setIsOpen(false);
    window.addEventListener("scroll", handleViewportChange, true);

Capture phase, so it also received scroll events raised by the menu's own
`.ihub-dropdown-options` container. Scrolling a long list closed the dropdown
before a choice could be made; scrolling any surrounding modal closed it too,
which reads as jarring rather than helpful. Confirmed by dispatching
`new Event('scroll')` on `.ihub-dropdown-options` — `isOpen` went false.

Fix:

- `handleScroll` returns early when the event target is inside `menuRef`, and
  otherwise calls `positionMenu()` to re-anchor to the trigger instead of
  closing. Resize does the same. It closes only when the trigger has actually
  left the viewport — checked on both axes, since a table scrolls sideways.
- `positionMenu()` now returns a boolean and caps the menu to the space the
  chosen side actually has, setting `maxHeight` inline instead of passing the
  raw `maxHeight` prop through. It flips above the trigger only when below
  cannot show a usable amount and above is genuinely roomier.
- `toggleDropdown` opens only when `positionMenu()` succeeds, so an off-screen
  trigger cannot drop the menu at 0,0 in the top-left corner.
- Escape now closes from a `document` keydown listener. The menu is portalled,
  so it can hold focus outside the trigger's subtree where the wrapper's own
  `onKeyDown` never fires. `touchstart` joins `mousedown` for outside-close.
- A `useLayoutEffect` re-anchors on selection change: in multi mode each pick
  adds a tag to the trigger, which can grow it onto another line and leave the
  menu overlapping the trigger it belongs to.
- Both handlers now guard `event.target instanceof Node` before
  `contains()`. A scroll event dispatched at `window` has a non-Node target,
  and `Node.contains()` throws on it — which stranded the menu open and
  unresponsive. Caught by the live console during verification.

CSS:

- `.ihub-dropdown-menu-portal` is a flex column, and its `.ihub-dropdown-options`
  drops the flat `max-height: 250px` for `flex: 1 1 auto; min-height: 0`. The
  container's `overflow: hidden` plus a 250px menu cap and a separate 250px
  list cap meant the search box pushed ~69px of options past the bottom edge
  with no way to reach them. The list now takes whatever the menu has left.
- `overscroll-behavior: contain` on `.ihub-dropdown-options`, so reaching the
  end of the list does not chain the scroll to the page.

### Verification performed
1. **Typecheck** — `npx tsc --noEmit -p tsconfig.build.json`: 96 total (the
   unchanged baseline), 0 in `Dropdown.tsx`.
2. **Live browser** — `src/__examples__` at `/components/ui/dropdowns`:
   - The confirmed repro (`new Event('scroll')` on `.ihub-dropdown-options`)
     leaves the menu open; the list scrolls to its end (413px of content in
     an 89-181px viewport) and stays open.
   - An outside scroll keeps it open and re-anchored: menu top tracked the
     trigger exactly (422.7 == trigger bottom + 5) across several positions.
   - Scrolling the trigger out of the viewport closes it.
   - Multi-select: three picks kept the menu open, tags accumulated,
     `aria-selected` tracked, re-clicking toggled off, search filtered, and the
     menu re-anchored as the tags grew the trigger (428.2 -> 432.2).
   - Single-select: opens anchored, its own list scroll does not close it,
     picking closes and commits ("Selected: Germany").
   - Escape closes; outside mousedown closes; a window-targeted scroll event
     repositions (430.2 -> 426.7) with no uncaught error.

---

### MEDIUM — search filtered against a stale `key_name`, and crashed on a
### non-string one  [FIXED, same 0.1.59]

Folded into 0.1.59 before it was published (npm was still on 0.1.58), so this
did not need its own version.

`filteredOptions`'s `useMemo` listed only `[options, searchTerm]`. Changing
`key_name` while a search term was active therefore reused the previous
filtered array: the list could sit on "No options available" for a term that
matches perfectly well under the new field. Confirmed live — with options
`{name, code}`, `key_name="name"` and the term `z3`, swapping to
`key_name="code"` left the menu empty instead of matching `Z3`.

Found while fixing that, in the same predicate: the field was read as
`(option[key_name] || "").toLowerCase()`. `DropdownOptionType` is indexed
`[key: string]: any`, so `key_name` can name a **number** — and the
component's own JSDoc example is `key_name="id"`, where ids are usually
numeric — or a React node like `icon`. `toLowerCase()` is not a function on
those, so typing into the search box threw
`TypeError: (option[key_name] || "").toLowerCase is not a function` and tore
the entire menu down mid-keystroke. Reproduced live before fixing.

Fix: `key_name` added to the dependency list; the field is resolved once, then
numbers are stringified so they stay searchable (`"10"` matches id `101`) and
anything that is neither string nor number is skipped rather than called into.
Options with a missing field are still excluded, as before. The lowercased
term is hoisted out of the per-option callback.

**Verified live:** numeric `key_name` — searching `10` -> `101`, `303` ->
`303`, `999` -> no options, no console errors, menu stays mounted. Stale memo
— `z3` under `key_name="name"` shows no options, swapping to `"code"` matches
`Z3`, swapping back shows no options again. Regression on the normal label
path: `uni` and `UNITED` both match United States/United Kingdom, a no-match
term shows no-options, clearing restores all 11, picking after filtering still
works in multi mode, and the option-list scroll still does not close the menu.

---

## Action (dropdown) — scrolling the menu closed it (2026-09-04, 0.1.58)

**Status:** FIXED. Follow-up to the 0.1.57 portal fix below — same component,
bug introduced by that change.

File: `src/components/ui/Action.tsx`
CSS:  `src/assets/css/ui/action.css`

**No public API change.**

---

### HIGH — a menu long enough to need scrolling could not be scrolled  [FIXED]

0.1.57 moved the menu to `position: fixed` and closed it on any scroll, on the
reasoning that fixed coordinates go stale. They do — but the handler was bound
in the capture phase on `window`, so it also fired for scrolls originating
INSIDE the menu. The CSS caps the menu at 300px, so any list past ~7 items
needs to scroll, and it closed on the first wheel tick.

Fix, three parts:

- `handleScroll` ignores events whose target is inside the menu, and calls
  `positionMenu()` to keep the menu pinned to its trigger rather than closing.
  It closes only when the trigger has actually left the viewport — checked on
  both axes, since a table scrolls sideways too.
- `positionMenu()` now caps the menu to the space the chosen side actually has
  (bounded by `MAX_MENU_HEIGHT`) and sets it inline, instead of relying on a
  flat 300px that could still overflow the viewport near the bottom of a page.
  The flip-up branch only triggers when the other side is genuinely roomier.
- CSS: `overflow: hidden` (which clipped a long list with no way to reach the
  rest) became `overflow-x: hidden; overflow-y: auto` plus
  `overscroll-behavior: contain`, so the scroll does not chain to the page and
  drag the trigger out from under the menu.

Also: `toggleDropdown` now opens only when `positionMenu()` succeeds. An
off-screen trigger previously opened the menu at 0,0 in the top-left corner.

### Verification performed
1. **Typecheck** — `npx tsc --noEmit -p tsconfig.build.json`: 96 total (the
   unchanged baseline), 0 in `Action.tsx`.
2. **Live browser** — verified on the equivalent component in
   `leadboard_nextjs_v2` (`RowActionsDropdown`, same logic): a scroll dispatched
   from inside the menu leaves it open; a page scroll keeps it open and moves
   it with the trigger (top 68.2 -> 8.2); scrolling the trigger out of view
   closes it; and with the menu constrained below its content height the last
   item is reachable by scrolling inside it.

---

## Action (dropdown) — menu clipped inside scrolling ancestors (2026-09-04)

**Status:** FIXED and VERIFIED in a consuming app.

File: `src/components/ui/Action.tsx`
CSS:  `src/assets/css/ui/action.css`
Types: unchanged.

**No public API change.** Every prop (`dropdown`, `dropdownItems`,
`dropdownPosition`, …) behaves as documented. Existing call sites need no edits.

---

### HIGH — the dropdown menu was clipped by any scrolling ancestor  [FIXED]

`.ihub-action-dropdown-menu` was `position: absolute; top: calc(100% + 8px)`
inside `.ihub-action-dropdown-container`, so it was laid out inside whatever the
trigger sits in. The dominant host for this component is a table row rendered by
`IHubTableServer`, which wraps its rows in `.ihub-scroll-container`
(`overflow: auto`). That container is only as tall as its rows.

The result is a bug that hides during development and appears in production:

    8-row table   container ~500px tall   104px menu fits    looks fine
    1-row table   container ~134px tall   17px of 104 shown  unusable

Measured in a consuming app on a one-row table: menu `top: 784.0 / bottom:
888.4`, clipping container bottom `801.0` — 17px of a 104px menu visible. And
filtering a table down to a single result is precisely when a user reaches for
that row's actions, so the broken case was the common one.

Fix: the menu is rendered through `createPortal` into `document.body` and
positioned `fixed` from the trigger's `getBoundingClientRect()`. No ancestor can
clip it. Specifically:

- `positionMenu()` computes coordinates on open, resolving `dropdownPosition`
  (`left` / `right` / `center`) in JS instead of via CSS offsets, flipping above
  the trigger when there is not enough room below, and clamping to the viewport
  horizontally so a menu on a far-right column cannot run off screen.
- The outside-click handler now checks BOTH `dropdownRef` and a new `menuRef`.
  The menu has left the trigger's subtree, so testing only the container would
  have closed the menu on its own items — i.e. the portal alone would have
  broken every dropdown item.
- Fixed coordinates go stale the moment anything scrolls, so any `scroll`
  (capture phase — the table's own scroll container never bubbles to `window`)
  or `resize` closes the menu. Capture is required, not stylistic.
- The trigger now carries `aria-haspopup="menu"` and `aria-expanded`, which also
  replaces the chevron-flip rule: it keyed off
  `.ihub-action-dropdown-container:has(.ihub-action-dropdown-menu)`, and the
  menu is no longer a descendant of the container.
- `.ihub-action-dropdown-{left,right,center}` are reduced to
  `right: auto; transform: none` — they were trigger-relative offsets that would
  now fight the inline coordinates. Kept as classes so existing markup keeps a
  stable hook.

### Verification performed
1. **Typecheck** — `npx tsc --noEmit -p tsconfig.build.json`: 0 `Action.tsx`
   errors. Total repo errors 96 BEFORE and 96 AFTER, confirmed by stashing the
   change and recounting (all pre-existing, in `ui/editor/MenuBar.tsx` and
   `ui/viewer/DangerousRenderer.tsx`).
2. **Live browser** — reproduced and fixed in `leadboard_nextjs_v2` on the
   Communications Hub log table. With the table filtered to one row, the menu
   now reports `parentElement === BODY`, zero clipping ancestors, and both its
   top and bottom corners hit-test inside the menu (`elementFromPoint`).
   Verified in light and dark mode.

### Notes for whoever picks this up
- The same class of bug applies to **every** `Action dropdown` in a table — in
  Leadboard that includes `InvoiceListClient`. Those pages need no code change;
  they just need this version installed.
- `leadboard_nextjs_v2` shipped a local `src/components/ui/RowActionsDropdown.tsx`
  with the same portal approach, because it consumes the published package and
  could not wait for a release. Once this version is installed there, that
  component can be retired and those pages can go back to `Action`.
- This package still has **no test runner** (`npm test` is a stub) — see the
  DateRangePicker follow-ups below. A portal + fixed-position menu is exactly the
  kind of thing that regresses silently under a CSS refactor.

---

## DateRangePicker — bug audit + fixes (2026-09-02)

**Status:** FIXED and VERIFIED. All 6 confirmed bugs + 4 minor issues resolved.

File:  `src/components/forms/DateRangePicker.tsx` (559 -> 705 lines)
CSS:   `src/assets/css/forms/date-range-picker.css` (unchanged — class names already matched)
Types: `src/types/index.ts:951` (`DateRangePickerPropsType`) (unchanged — no API change)

**No public API change.** Every prop behaves as documented; several now actually
work. Existing call sites need no edits.

---

### 1. CRITICAL — timezone off-by-one in `parseDate`  [FIXED]
`new Date("2024-01-15")` parses as UTC midnight; `startOfDay()` then converted to
local, landing on the previous day in every UTC-negative zone (all of the
Americas). Because `emitChange` formats in LOCAL time, each controlled
round-trip walked the range one more day backwards.

Measured before/after, 5 round-trips of "2024-01-15":
    America/New_York     old -> 2024-01-10   fixed -> 2024-01-15
    America/Los_Angeles  old -> 2024-01-10   fixed -> 2024-01-15
    Africa/Lagos         old -> 2024-01-15   fixed -> 2024-01-15
    Asia/Tokyo           old -> 2024-01-15   fixed -> 2024-01-15

Fix: `parseDate` is now module-level and parses `yyyy-MM-dd` explicitly via
`new Date(y, m-1, d)` (local calendar date), rejecting rollovers like
"2024-13-01" / "2024-02-31". Non-`yyyy-MM-dd` input (ISO datetimes, which carry
their own offset) still goes through the Date constructor. `minDate`/`maxDate`
are parsed through the same helper (`minBound`/`maxBound`).

### 2. HIGH — first click destroyed the end date without emitting  [FIXED]
Old flow set `endDate = null` on the first click and never called `onChange`;
clicking away just closed the dropdown. The UI showed a blank "To" while the
parent still held the old range — a filter kept applying a range the user could
no longer see.

Fix: added `pendingStart`. The first click stages into `pendingStart` and
touches NOTHING committed. Only the second click commits + emits. Abandoning
(outside click / Escape) calls `cancelSelection()`, which drops the draft and
leaves the committed range intact.

### 3. HIGH (a11y) — keyboard could not open the picker  [FIXED]
Only trigger was `onClick` on a bare `<div>`; inputs were `readOnly` with no
handlers and the icon buttons were `tabIndex={-1}` with no `onClick`.
Fix: `onKeyDown` on both inputs (Enter / Space / ArrowDown open), Escape on the
wrapper closes and returns focus to the active input, icon buttons are now real
buttons (`tabIndex` 0, own `onClick` with `stopPropagation`, `aria-expanded`).

### 4. MEDIUM — `errorMessage` was a mount-time snapshot  [FIXED]
`useState(errorMessage || null)` never resynced, and every date click's
`setError(null)` discarded a parent-supplied message.
Fix: split into `internalError` (component validation) and the prop;
`displayError = errorMessage || internalError` reads the prop directly, so the
parent always wins and late updates render.

### 5. MEDIUM — quick presets bypassed minDate/maxDate/disabledDates  [FIXED]
`applyPreset` did no validation; "Last 30 Days" emitted out-of-bounds dates.
Fix: `clampToBounds()` pulls both endpoints into [minDate, maxDate]; impossible
bounds or a disabled endpoint raise an internal error instead of emitting.
Preset dates are normalised with `startOfDay` (endOfWeek/endOfMonth return
23:59:59.999, which used to trip the maxDate comparison on the boundary day).

### 6. MEDIUM (a11y) — label/error not associated  [FIXED]
`htmlFor={id}` pointed at nothing (no element carried `id`), and the error div's
`${id}-error` was referenced by nobody.
Fix: `React.useId()` fallback so association works even when the consumer passes
no `id`. Start input gets `baseId`, end input `${baseId}-end`, error
`${baseId}-error` with `role="alert"`; both inputs carry `aria-describedby` and
`aria-invalid` when errored.

### Minor  [ALL FIXED]
- `required` now validates: clearing a required range raises
  "Please select a date range."
- Backwards-hover corner inversion: `getDayRangeClass` now normalises
  start/end BEFORE assigning edge classes, so `range-start` (left-rounded)
  always lands on the left edge.
- `clearRange` resets `pendingStart`/`hoverDate`/phase and focuses the start
  field. It deliberately keeps the dropdown OPEN (you almost always want to pick
  again immediately) — that asymmetry with the other presets is intentional.
- `aria-selected` on a `<button>` (invalid ARIA) replaced with `aria-pressed`
  plus `aria-current="date"` for today. Day buttons also sync hover preview on
  `onFocus` so keyboard users get the same preview as mouse users.
- Dropped the unused `DateRange` import and the now-unused `endOfDay` import.
- The `if (value)` sync guard was KEPT deliberately: it preserves the
  controlled/uncontrolled contract (`{startDate:"",endDate:""}` clears; omitting
  the prop leaves the component uncontrolled). Not a bug.

---

### Verification performed
1. **Typecheck** — `npx tsc --noEmit -p tsconfig.build.json`: 0 DateRangePicker
   errors. Total repo errors 96 BEFORE and 96 AFTER (all pre-existing, in
   `ui/editor/MenuBar.tsx` and `ui/viewer/DangerousRenderer.tsx`).
2. **Timezone harness** — 23 assertions x 6 zones (New_York, Los_Angeles, Lagos,
   Tokyo, Kiritimati, UTC), all passing. Covers round-trip stability, rollover
   rejection, leap day, DST boundary days, clamping, min/max inclusivity, and
   range-class normalisation. Script kept at
   `<scratchpad>/verify-drp.cjs` — run with `TZ=America/New_York node verify-drp.cjs`
   from the package root (needs `date-fns` resolution).
3. **Live browser (Playwright, example app)** — verified on
   `/components/forms/date-range-picker`:
   - Enter and ArrowDown open the picker; Escape closes it.
   - First click stages `2024-06-10` with a blank end; clicking OUTSIDE restores
     the committed `2024-06-01 / 2024-06-30`.
   - Two-click selection commits and closes; backwards selection auto-swaps
     (clicked 20 then 10 -> `2026-09-10 / 2026-09-20`).
   - Presets on the restricted picker all land inside [minDate, maxDate].
   - Real-mouse backwards hover: day10=`range-start`, day15=`in-range`,
     day20=`range-end` (previously inverted).
   - `required` + Clear raises the validation error.
   - Error picker: label resolves to the start input, `aria-describedby`
     resolves to the error node, ids unique, `role="alert"`, `aria-invalid=true`.
   - Disabled picker stays closed and keeps its value; `disabledDates` days
     remain non-clickable.
   - No React console errors (the 5 console errors are missing static assets in
     the example app: logo.svg, twitter.svg, github.svg, discord.svg,
     instincthub-thumbnail.png — pre-existing, unrelated).

### Follow-ups for a future session
- **This package has NO test runner** (`npm test` is a stub). The verification
  above was ad-hoc. Standing up vitest + @testing-library/react and porting the
  timezone harness into real regression tests is the highest-value follow-up —
  bug 1 in particular is exactly the kind of thing that silently regresses.
- ~~Full arrow-key roving-tabindex navigation inside the day grid~~ — DONE
  2026-09-06, see the entry at the top of this file.
- ~~`dist/` and `.rollup.cache/` still hold the OLD build~~ — rebuilt
  2026-09-06; `dist` now matches source at 0.1.59.
- `/Users/noaholatoye/Documents/code_projects/npm_packages/.claude/launch.json`
  (a dev-server config for the example app) is still there from that session.
  Harmless; delete it if you don't want it.

# HANDOFF - SideNavbar collapse toggle sat on the search box / first menu icon

**Date:** 2026-11-04 · **Status:** Fixed, published as 0.5.1 (PR #15).

- **Symptom:** In creators_nextjs the sidebar toggle overlapped the "Search menu" box when
  expanded and the first menu icon when collapsed.
- **Root cause:** `.ihub-sidenav-toggle` was `position: absolute; right: -12px` (meant to straddle
  the edge) inside `.ihub-sidenav`, which has `overflow: hidden`; the clipped button ended up
  inside the edge on top of the content. The global `button` padding also stretched it to 60px.
- **Fix:** `src/assets/css/navbar/sidenav.css`: the sidebar reserves a 44px header strip
  (`padding-top`), the toggle is a 32px square inside it (right-aligned when expanded, centred in
  the 64px column when collapsed), with padding and margin zeroed and a hover state.
- **Note:** creators_nextjs hides this toggle and renders its own in the top bar; the fix still
  matters for every other consumer of `SideNavbar`.
