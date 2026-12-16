# Changelog

All notable changes to `phattarachai/tungsten` are documented here.

Release notes are drafted automatically from merged pull requests and published on the
[Releases page](https://github.com/phattarachai/tungsten/releases) — that page is the authoritative log.

This file records anything released before that automation landed.

## v0.5.0 — 2026-11-26

- **Added**: `->notifications(poll: 10, live: true, all: 'admin.inbox')`. `live` announces new notifications while a page
  is open: toasts, the unread count in the tab title, and from switches in the menu a desktop notification while the tab
  is behind and a sound. `all` is the route name behind "ดูทั้งหมด" in the menu. The defaults (`poll: 30`, not live, no
  link) and their `panel.notifications` prop are unchanged. A custom topbar passes the whole prop and the user:
  `<NotificationBell {...panel.notifications} user={auth.user.id} />`.
- **Changed**, for every bell: a poll answered 401, 403, 419 or by a redirect to a page stops, and the bell shows
  "หมดเวลาเข้าใช้แล้ว" with a link to sign in; a network error or 5xx backs off (up to 5 minutes) instead of retrying at
  the same pace; line breaks in a body show as lines (up to 6); the menu fits a phone's width; Escape returns the focus to
  the bell.
- `sendJson` also resolves `redirected`. New strings: `allNotifications`, `moreNotifications`, `desktopNotifications`,
  `desktopBlocked`, `notificationSound`, `signedOut`, `signInAgain`.
- **Added**: layout slots. `createTungstenApp({ slots: { banner, topbarEnd, search, shellEnd } })` puts the app's own
  parts into the shell: a banner above the topbar (scrolls away, the topbar stays sticky), the topbar's end, a search of
  its own in place of `GlobalSearch`, and a widget after the toasts. Each is a component given `{ panel }`, or a map by
  panel id with `'*'`. `registerSlots()` does the same outside `createTungstenApp`. Nothing registered, nothing changes.
- **Added**: `Panel::share(fn (Request $request) => [...])`, extra props for every page of one panel. Closure values
  resolve only when asked for; a kernel prop name throws a `LogicException`.
- **Added**: `PanelRegistry::entry(..., external: true)` opens that switcher row in a new tab and marks it ↗. Every
  switcher row now carries `external` (false unless set).
- **Added**: `FormActions` (a form's sticky save bar), `NavSwitcher` (a side nav as one button on a phone; `GroupedNav`
  uses it below `lg`), `FormField labelClassName`, and on `RichText` `extensions`, `toolbar` and `toHtml`, with
  `RichTextButton` from `@tungsten/rich-text`. The flash toast reads `status` as `tone`.
- **Added** to the `@tungsten` barrel: `uid`, `sortRows`, `nextSort`, `sortValueOf`, `useCollapsedGroups`, `widthUnless`,
  `RICH_TEXT_CLASS`, `registerSlots` and the `thaiDate` helpers (`parseIso`, `dayKey`, `dayOf`, `timeOf`, `monthOf`,
  `addDays`, `addMonths`, `nowTime`, `formatSpokenDate`, `clampDate`, `BE_OFFSET`, `THAI_MONTHS`, `THAI_MONTHS_SHORT`,
  `THAI_WEEKDAYS`).
- **Changed**, on a phone: the panel's base font is 112.5% below `md` (125% from `md`); the topbar's panel chip drops
  its label; a `DataTable` pins its key column (and a select / reorder column before it) while it scrolls sideways,
  `sticky` columns pin at every width, and the empty message stays in view; `Pills`, `TabSection` and `Stepper` scroll
  their active item into view; a toolbar `SearchInput` takes the whole row; pagination shows `n/m` instead of page
  buttons; a `DateRangePicker` with time stacks its two ends; `RecordLayout` keeps the pager with its divider.
- **Fixed**: tooltips, `ActionMenu` and `Dropdown` stay on screen near an edge; a `FormField` wraps its input under the
  label in a narrow box instead of squeezing it; a long `PageHeader` title no longer pushes its actions off screen;
  `DataList` meta items don't break mid-item.

## v0.3.6 — 2026-11-18

- **Added**: a per-account lock on the panel login. 10 refused sign-ins for one email within 15 minutes, from any IP,
  lock that email until the window passes, checked before the password (the right one included). The `locked` label
  names the wait (`:minutes`) and points to "ลืมรหัสผ่าน?"; a lock writes a `warning` log line with the IP. Configure
  it in `login.lockout` (`max_attempts`, `decay_minutes`; null turns it off). The 5-a-minute throttle per email and
  IP is unchanged.

## v0.3.4 — 2026-11-14

- **Fixed**: two-factor accepts any valid base32 secret, not only one whose length is a multiple of 8, so a secret
  imported from another app (Better Auth's 32 random bytes are 52 characters) verifies and gets a working QR. Secrets
  Tungsten generates are unchanged. A malformed secret is now a wrong code ("รหัสไม่ถูกต้อง"), never an exception.

## v0.3.3 — 2026-11-14

- `login.labels.setupIntro` no longer promises how long setup takes ("ใช้เวลาไม่ถึงนาที" is gone).

## v0.3.2 — 2026-11-14

- **Added**: `PasswordInput`, an `Input` with a show / hide button inside it (eye icon, `aria-label` from
  `strings.showPassword` / `strings.hidePassword`, `type="button"` so it never submits). Every password field in the
  sign-in pages uses it: login, reset password, and the profile's password change and two-factor turn-off.
- The setup page's code field gets `autoFocus` (it already had `inputMode="numeric"` and
  `autoComplete="one-time-code"`, as the challenge did).

## v0.3.1 — 2026-11-14

Hardening of the 0.3.0 staff sign-in.

- **Fixed**: two-factor setup needs the password typed in this session. A session restored from the remember-me cookie
  (or signed in through another form) is signed out and sent to the panel's login instead of being able to enrol a
  phone. An enrolled user still gives their code first, as before.
- **Added**: `->profile(emailEditable: false)` shows the email read-only and ignores one the form sends (default
  unchanged), and `Events\PanelUserEmailChanged` (`user`, `oldEmail`, `newEmail`, `panel`) fires whenever the profile
  changes a user's email.
- **Changed**: `PanelResetPasswordNotification` is queued (`ShouldQueue`), so the forgot-password answer takes the same
  time whether or not the email has an account. Run a queue worker, or the sync driver.
- New labels: `login.labels.setupNeedsPassword`, `profile.labels.emailLocked`.

## v0.3.0 — 2026-11-14

Staff sign-in, opt-in per panel: a panel that doesn't ask for them behaves as in 0.2.

- **Password reset**: `->login(passwordReset: true)` (or a broker name) adds `{path}/forgot-password` and
  `{path}/reset-password/{token}` on Laravel's password broker, with the package's own Thai
  `PanelResetPasswordNotification` (sent through the broker's callback, so `ResetPassword::createUrlUsing()` and the
  app's notification are untouched), 5 tries a minute per IP, `Password::defaults()`. The login page links to it.
  `Tungsten::sendPasswordResetLink($user, 'admin')` lets an admin send the link.
- **Two-factor (TOTP)**: `->login(twoFactor: true | fn ($user) => bool)`. `HasTwoFactor` + `InteractsWithTwoFactor` on
  the user model (Fortify's columns, encrypted). An enrolled user gives a code (or a single-use recovery code) after the
  password before they're signed in; a required user who hasn't enrolled is held at `{path}/two-factor/setup` until they
  do; the profile page regenerates recovery codes, moves to a new phone and turns it off when not required.
  `EnsureTwoFactor::for('admin')` (alias `tungsten.two-factor`) guards Filament and other routes on the same guard.
  `Tungsten::amr($user)` returns the session's `pwd` / `otp`. Config: `tungsten.login.two_factor`.
- **Migrations**: `vendor:publish --tag=tungsten-migrations` publishes create-if-missing migrations for
  `password_reset_tokens` and the two-factor columns.
- New kit pages `auth/ForgotPassword`, `auth/ResetPassword`, `auth/TwoFactorChallenge`, `auth/TwoFactorSetup`; the
  sign-in pages share `components/panel/AuthCard`.
- New dependencies: `pragmarx/google2fa` and `bacon/bacon-qr-code`.
- **Changed**: `LoginRequest::authenticate()` is now `verifiedUserFor()`, which returns the user without signing them in
  (the controller does that).

## v0.2.36 — 2026-11-04

- **Breaking for `HasPanelAvatar` implementers** (it shipped in v0.2.35): add `hasPanelAvatar(): bool`, true when the user
  has a photo of their own. `getPanelAvatarUrl()` may return a generated placeholder, and the page no longer offers to
  remove one. The page gets it as `profile.hasAvatar`.
- **Photo size limit**: `config('tungsten.profile.avatar_max')`, in KB, default 2048.
- The remove-photo control is a danger trash `IconButton`, titled with `labels.removeAvatar`.
- **Fixed**: validation messages name the photo by `labels.avatar` instead of `avatar`.

## v0.2.35 — 2026-11-04

- **Avatar contract**: `Phattarachai\Tungsten\Contracts\HasPanelAvatar` on the user model supplies the profile photo
  (`getPanelAvatarUrl(): ?string`, `setPanelAvatar(?UploadedFile $file): void`) for apps that don't keep it in a column.
  The profile page's photo field and the topbar's `auth.user.avatar` follow it, including with a bare `->profile()`, and
  it wins over `->profile(avatar:)`. Column mode is unchanged.
- **Fixed**: the profile form lowercases and trims `email` before validating it.

## v0.2.34 — 2026-11-02

- **Fixed**: `RecordPager` is now 1.75rem tall, border included (`h-7`), the same as the record header's `h-7`
  buttons beside it; it was about 1.5rem. Its steps fill that height and are 1.75rem wide.

## v0.2.33 — 2026-11-02

- **Centred pages**: `align: 'center'` centres a capped page (`'4xl'` … `'7xl'`, or `'fit'`) in the sheet instead of
  left-aligning it. Set it panel-wide with `Panel::layout(['align' => 'center'])`, per route with
  `->layout(['align' => 'center'])`, or on one page with `<AppLayout align="center">` (JSX, then the route, then the
  panel). `'start'` stays the default, so nothing moves for apps that don't set it, and a `full` page is unchanged. An
  unknown value throws.

## v0.2.32 — 2026-11-01

- **Fixed**: pressing Enter (or the submit button) in a `FormDialog` opened from inside another `<form>` no longer
  submits the outer form too. The dialog is portalled, but React bubbles its submit event through the component tree;
  `FormDialog` now stops it.

## v0.2.31 — 2026-11-01

- **Folded groups**: `->navigationGroups(['การขาย', 'การตลาด' => ['collapsed' => true]])` starts a group folded.
  Each user's open or closed choice per group is remembered per panel in localStorage; the older stored list still
  reads. A folded group opens on its own while it holds the active page, and the user can still fold it there.
- **Bottom entry**: `->nav('ตั้งค่า', icon: 'settings', pinned: 'bottom')` (or a link's `'pinned' => 'bottom'`) sits
  at the sidebar's foot, apart from the groups. The nav prop gets a last section with `pinned: 'bottom'`, and every
  section carries `collapsed`.
- Ungrouped entries (no `group`) already came first with no heading; this is now documented.

## v0.2.30 — 2026-11-01

- **`->navParent('admin.settings')`** on a route: a page that lives under another nav entry (its name doesn't share
  the prefix) lights that entry up, and the entry becomes its breadcrumb parent. It also works for a panel link's
  route.
- **`->activeFor('admin.order-types*', …)`** on a nav route: the entry is also active on routes matching these names
  or patterns.

## v0.2.29 — 2026-11-01

- Fix: a launchpad row whose `image` fails to load (a dead disk or CDN link) falls back to the kind's icon, or to the
  title's initial as `Avatar` draws it, instead of a broken image. This covers search results and the pinned and
  recent rows.

## v0.2.28 — 2026-11-01

- **Launchpad**: the topbar search box opens a centred launchpad instead of a dropdown. It has a large input, a
  **เมนู** group that matches the panel's nav (label or group, from one letter, ability-filtered as the sidebar is)
  before the record kinds, and **ปักหมุด** / **ค้นหาล่าสุด** / **เปิดล่าสุด** lists in localStorage, one set per panel.
  The footer shows the keys: ↑↓ เลือก · ↵ เปิด · ⌘↵ แท็บใหม่ · esc ปิด. ⌘K / Ctrl+K opens it from anywhere.
- `useRememberRecord({ title, subtitle, url, icon })` lists a record page under เปิดล่าสุด.
- `GlobalSearch::icon()` (optional) names the icon beside a kind's results. The providers' API is otherwise unchanged.

## v0.2.27 — 2026-11-01

- **`->width('fit')`** / `<AppLayout width="fit">`: the page's content is as wide as its widest child, so a list with
  few columns fits them instead of spanning the sheet. On such a page a `DataTable` column's `w-full` (a trailing
  spacer) is dropped, and the table fills its fitted box.
- **`DataTable fit`**: one table sized to its columns on a full-width page.
- The Boost guideline and skill say it: a short list fits its content, only a wide list stays full width.

## v0.2.26 — 2026-11-01

- **`Chart`**: a small bar or line chart over a date series (`data` as `[{ label, value }]`), in the brand, zinc or a
  status tone; first / middle / last labels on the axis, the value in each bar's or point's tooltip, an empty state.
  Plain divs and SVG, so it renders on the server.
- **`CopyButton`**: copies `value` to the clipboard; the icon turns to a tick ("คัดลอกแล้ว") for a moment.

## v0.2.25 — 2026-11-01

- **`PickerDialog`**: a picture-card picker — search on top, cards (image, title, subtitle, price / stock line),
  a click picks one and the dialog stays open, ×qty from `counts`, disabled cards, an `error` line; options from a
  prop (filtered as you type) or a JSON `url` (fetched as you type, debounced, stale answers dropped).

## v0.2.24 — 2026-11-01

- **`RichText`** (`@tungsten/rich-text`, needs the `@tiptap/*` packages): headings, bold, italic, underline, lists,
  links, images by URL or `onUploadImage`, an HTML source view; HTML in and out, `onChange` only on edits, no trailing
  paragraph or added link attributes. **`RichTextView`** (`@tungsten`) shows stored HTML read-only, no Tiptap.
- Fix: `Panel::notifications()` takes `poll:` as documented (the parameter was named `$pollSeconds`).

## v0.2.23 — 2026-11-01

- **`dates` filter `default`**: with a server default preset, ทั้งหมด and a custom range send `all`;
  `TableQuery::ALL` (`'all'`) turns a filter that has a `default:` off (and the state reports `all`). Clear-all goes
  back to the default.
- **`DataTable subRows(row)`** + column `sub(line, row)`: per-row sub-lines drawn as aligned table rows under the row;
  they move with it in reorder mode.

## v0.2.22 — 2026-11-01

- **Profile page**: `->profile(avatar:, disk:, labels:)` on a panel adds `{path}/profile` (and its update and password
  routes) behind the panel's auth: name, unique email, an optional photo on a disk (replace / remove, shown in the
  topbar), and a password change checked against the current one. The user menu links to it; `auth.user.avatar` and
  `auth.profileUrl` are shared.

## v0.2.21 — 2026-11-01

- **Notification bell**: `->notifications(poll: 30)` on a panel adds a topbar bell over the user's Laravel database
  notifications — unread count (polled while the tab is visible), the latest 20, mark one / all read, follow the
  link. `PanelNotification::make()->body()->url()->tone()->icon()->toArray()` builds the stored data.

## v0.2.20 — 2026-11-01

- **Global search**: `GlobalSearch` classes (label, query, attributes, title, details, url, image, ability, limit,
  operator), opted in per panel with `->globalSearch([...])` or a set's `searches()`. A topbar search box (⌘K / Ctrl+K,
  ↑ / ↓ / Enter) asks `{path}/search` behind the panel's auth and gate and shows grouped results. `TableQuery`'s LIKE
  matching moved to `LikeSearch`, shared by both.

## v0.2.19 — 2026-11-01

- **Laravel Boost**: a guideline (`resources/boost/guidelines/core.blade.php`) and a `tungsten-development` skill with
  references for the server side (panels, sets, routes, `TableQuery`, login, tests), page recipes (list, record,
  form, reorder, JSON calls) and the kit catalogue. Install with `boost:install` (pick `phattarachai/tungsten`).

## v0.2.18 — 2026-11-01

- Fix: a real mouse drag in `DataTable reorderable` / `Sortable` lost its drop. The row moved live, then stayed faded,
  and `onReorder` never fired: moving the row re-inserts it, which drops pointer capture on its handle, and the move
  and up events then went elsewhere. The drag now listens on `window` from pointerdown to pointerup (cancel puts the
  rows back), and text selection is off while dragging.
- A panel's switcher row chip shows its `brand(logo:)` mark, white on the panel colour, like the summary: logo, then
  icon, then `short`. Switcher rows gain `logo` (null for `entry()` rows).

## v0.2.17 — 2026-11-01

- **Page content width** (Filament's `maxContentWidth`): `->width('4xl')` on a route, `<AppLayout width="4xl">`, or a
  panel default via `->layout(['width' => '7xl'])`. Caps the content inside the sheet, left-aligned, so the PageHeader's
  actions sit at the content's edge; the sheet keeps its full size. `sm` … `7xl` or `full` (default). Sizes are rem, so
  in the shell's 125% base `4xl` is 1120px.
- `->layout([...])` now merges with earlier layout metadata on the route instead of replacing it.

## v0.2.16 — 2026-11-01

- **`Sortable`**: a list reordered by drag handles with pointer events (mouse, pen, touch) or ↑ / ↓ on the focused
  handle (focus kept, `aria-label` "ย้ายลำดับที่ N"); live moves, the dragged row fades, `onReorder(items)` once per
  drop / key move; `numbered`, `disabled`. `useSortable` and `SortHandle` for other markup.
- **`DataTable reorderable={{ onReorder }}`**: a handle column, whole rows dragged the same way, sorting off.
- **`DataTable` column `wrap`**: `true` or a width (`'w-96'`) wraps the value to two lines at that width with the full
  text as the tooltip.

## v0.2.15 — 2026-11-01

- Fix: a width passed in `className` lost to a field's own `w-full` (`cn` only joins classes). `Input`, `Textarea`,
  `Select`, `Combobox`, `DatePicker` / `DateTimePicker` and `DateRangePicker` now drop their `w-full` when the caller
  sets a width (`w-*`, `size-*`, `basis-*`, with any variant); `max-w-*` / `min-w-*` still bound the default.
  `DateRangePicker` takes `className`.

## v0.2.14 — 2026-11-01

- **`RadioGroup`**: one choice among `{ value, label, description?, disabled? }` as native radios (Tab enters, arrows
  move), `layout` `list` (bordered rows), `cards` or `inline`, `invalid` for the red frame under a `FormField error`.
- **`Checkbox`**: label, `hint`, `error`, `indeterminate`; `onChange(checked)`.

## v0.2.13 — 2026-11-01

- **`StatsStrip`**: a row of figures (`{ label, value, hint?, tone?, href? }`) with hairlines, 2 / 3 / 6 columns by
  container width.
- **Record parts**: `Heading` (text, with `actions`), `Rule` (the hairline), `Facts` (label–value rows, no boxes).
- **`sendJson` / `getJson` / `postJson`**: JSON calls with the XSRF cookie; a 422's field errors as `errors`.
- **`Avatar`** falls back to the initial when its photo fails to load, and so do `Combobox` option avatars; the
  initial comes from `person.name` when `person.initial` isn't given.
- The status tones' ink / dot classes live in one map (`lib/tones.js`), shared by `Pills`, the env line and
  `StatsStrip`.

## v0.2.12 — 2026-11-01

- `Combobox` options may carry `avatar` (an image URL, or null for the initial): a small round avatar before the label
  in the list and in the chosen value. Options without the key look as before.
- Initials skip a Thai leading vowel (เกศินี → ก) in `Combobox` and `AvatarStack` (`initialOf()`).

## v0.2.11 — 2026-11-01

- Fix: the flash toast sat behind a dialog's overlay (both `z-50`). It now portals to `body` at `z-[70]`, above
  dialogs, the Aside and the Lightbox.
- Fix: the same flash message on two responses in a row didn't show again. The shared `flash` gains an `id`, new on
  every response that carries a message, and the toast keys on it.

## v0.2.10 — 2026-11-01

- **Environment indicator**: `tungsten.environments` (env → `{label, tone}` or null, over the kit defaults: production
  nothing, local Local/active, staging Staging/done, uat UAT/todo; others their own name in `draft`), shared as
  `panel.env`. A "• Label" line in the tone's ink under the brand in the switcher head and on the login page, a tone
  `Badge` in the compact switcher, and a "Label · " tab-title prefix (root view `<meta name="tungsten-env">` and the
  first-paint `<title>`). The topbar's yellow environment chip is gone.

## v0.2.9 — 2026-10-31

- **Lightbox**: `LightboxProvider` (AppLayout provides it), `Zoomable` (`images` + `index`, or `src` / `full` / `alt`;
  brings its own viewer outside a provider) and `useLightbox()`. Full-screen image with caption and "n / N", ← / →
  and buttons, Escape / × / click outside to close, focus trapped and restored, page scroll locked, SSR-safe.
- `Thumb zoom` (`true` or `{ images, index }`, `full` for the large file) and `Avatar zoom`.
- DOM checks for the viewer in `tests/js-host` (`npm run unit`).

## v0.2.8 — 2026-10-31

- **Switcher footer links**: `PanelRegistry::link($label, $url, icon:, image:, ability:)` (chains after `entry()`),
  shared as `panel_links` and drawn under the switcher rows as a two-column grid of small links that open a new tab.
  `panel_links` joins the reserved prop names.
- **Brand logo**: `->brand($label, icon:, tag:, logo:)` takes a single-colour SVG (public path or URL), drawn white as
  a CSS mask on the panel-colour chip in the sidebar head, the topbar's compact switcher and the login page; logo,
  then icon, then `short`. Switcher rows are unchanged.
- **Favicon pair**: `tungsten.favicon` takes one path or a list (each linked with its type, e.g. PNG then SVG), and
  `tungsten.apple_touch_icon` adds the home-screen icon.

## v0.2.7 — 2026-10-31

- Guard: a panel page returning a prop the panel shares (`panel`, `panels`, `nav`, `auth`, `flash`, `errors`) now
  throws `ReservedPropName` while debugging and is reported in production, instead of silently replacing the shared
  value and crashing `AppLayout`. Checked on Laravel's `PreparingResponse` event, so it covers `Page` classes and plain
  controllers alike. `breadcrumbs` and `layout` stay overridable.

## v0.2.6 — 2026-10-31

- Fix: after the Filters clear-all, the search text stayed in the box. `SearchInput` (with `onSearch`) now follows
  `value` when it changes from outside and the box isn't focused (clear-all, back / forward), cancelling a pending
  debounced search; `Filters` empties the box at once on clear-all. Checked in a DOM under Node
  (`tests/js-host/dom-check.jsx`, jsdom, part of `npm run unit`).

## v0.2.5 — 2026-10-31

The project's list shape for `<Filters layout="bar">`:

- Row 1: the date presets and custom range; row 2: the search first, then the other filters, then a clear-all icon
  (`FilterX`, "ล้างตัวกรองทั้งหมด") that also empties the search; `row: 'below'` filters a third row. Was: search at
  the end of row 1 and a text clear-all.
- New filter type `dates` (presets + ทั้งหมด + วันที่กำหนดเอง with a range picker on `from` / `to`), in both layouts.
- `search` may be `{ value, placeholder, onSearch?, key? }`, drawn as a `SearchInput` that clear-all resets; a node
  still works. `row: 'top'` places any filter in row 1; `buttons` / `pills` outside it show their label.
- `FilterBar` takes a `top` row. The menu layout is unchanged.

## v0.2.4 — 2026-10-31

- **Optional panel login**: `->login(guard:, labels:, forgotPasswordUrl:, authorize:)` adds `{path}/login` and
  `{path}/logout` in the panel's theme. Guests on the panel go there (its `auth` becomes `AuthenticatePanel`), sign in
  against the guard's user provider with remember-me and a throttle, must pass the panel ability and the `authorize`
  hook, and return to the intended URL. Labels in `tungsten.login.labels`. The user menu signs out through the panel.
- Panels without `->login()` are unchanged.
- **Status tones**: `Badge` tones `draft`, `waiting`, `todo`, `active`, `done`, `canceled`, `failed` (bold, with a
  warning icon), from `--color-tone-<name>` / `-ink` tokens with AA defaults; a `Pills` option's `tone` colours its
  count. The colour tones and aliases are unchanged.

## v0.2.3 — 2026-10-31

- Fix: `useTableQuery` now drops a filter's indexed values (`type[0]`, `type[1]`, as Inertia writes them) when it
  clears or changes the filter, so old array values no longer linger in the URL. The URL logic is `applyQuery()`
  (exported), checked under Node in CI (`tests/js-host`, `npm run unit`).

## v0.2.2 — 2026-10-31

List parts for Filament-like lists (non-breaking):

- `Filters`: one filter definition drawn as a bar above the table (`bar`) or a dropdown with active-filter chips
  (`menu`). Default from `tungsten.filter_layout` (`bar`), per panel `->filterLayout()`, per page `layout`; shared as
  `panel.filterLayout`.
- `FilterBar` (+ `FilterField`), `FilterMenu`, `FilterChip`: the parts, for a layout of your own.
- `AvatarStack`, `Thumb`.
- `DataTable`: column `valign: 'top'` (or table `valign`), `plainLinks` for a plain `<a>` row link.
- `Combobox size="sm"` with `label` (and a capped width) for a filter bar; `ButtonGroup size="sm"`.
- `Pills` scrolls sideways instead of overflowing.
- `Pagination onPerPage` / `perPageOptions`; `useTableQuery().setPerPage`.
- README: exclude `./pages/panel/**` from another Inertia entry's eager glob.

## v0.2.1 — 2026-10-31

Theme hooks for a light chrome; non-breaking, the defaults keep the steel look:

- Tokens: `--color-rail-ink-active` (active and hovered nav text, was hard-coded white), `--color-topbar`,
  `--color-topbar-line`, `--color-topbar-hover`, `--color-sheet`, `--color-sheet-line`.
- Rail hover / active / line are `@theme` defaults mixed toward `--color-rail-ink` (light rails work, app values win);
  a `Panel::rail()` tint re-mixes them on the aside via `.panel-rail-tinted`.
- `AppLayout sheet`: main as one rounded sheet inset in the chrome, reaching the viewport bottom.
- `Panel::layout([...])`: panel-wide `AppLayout` defaults, merged under a route's `->layout()`.
- `TableToolbar flush` and `Pagination flush`, to line up with `DataTable flush`.
- `resources/css/kit.css`: the theme without the IBM Plex Sans Thai font files.

## v0.2.0 — 2026-10-31

Owner decisions folded in the same day as v0.1.0 (breaking — v0.1.0 had no consumers):

- **Routes are plain Laravel.** Nothing is generated from page classes. Declare `Route::get(…)` in a set's
  `routes()`, the panel's `->routes()`, or a route file inside `Tungsten::routes('admin', fn)`, and chain metadata:
  `->nav()`, `->breadcrumb()`, `->breadcrumbs()`, `->help()`, `->layout()`. Removed: `Page::path()` and the nav
  methods, `Panel::pages()` / `->home()`, `PanelSet::pages()`, `PageController`.
- `Page` is an invokable page controller (`component()`, `props()`, `breadcrumbs()`); `Tungsten::breadcrumbs($leaf)`.
- `make:tungsten-page` prints the route line to declare instead of relying on registration.
- Every kit `href` prop accepts a string or a Wayfinder-style `{url, method}`; `ActionMenu` / `RowActions` items take
  `href`.
- SSR-safe kit: no DOM or storage access at module scope or during render; `createTungstenApp` works as an SSR entry;
  CI renders every kit page under Node.
- Theme tokens (greys, blue, brand, rail, font, `--radius`, motion) live in `@theme` / `:root` and are overridable in
  the host's CSS; `tungsten.brand_color` may be null to theme the accent in CSS only.
- `AppLayout` takes `sidebar={false}`, `topbar={false}`, `className`, `mainClassName`; its parts are exported.

## v0.1.0 — 2026-10-31

First release: the panel kernel and UI kit, extracted from an in-house Inertia + React admin.

- `Panel`, `Page`, `PanelRegistry`, `PanelProvider` and `PanelSet` (with `discoverSets()`); routes on a cache-safe
  `PageController`; numeric route parameters by default; missing page classes skipped and reported.
- The panel's own root view and Inertia middleware with shared `auth`, `panel`, `panels`, `nav`, `breadcrumbs`,
  `flash`; Inertia error pages via `Tungsten::handleExceptions()`.
- `TableQuery`: whitelisted sort, search (relations, LIKE-escaped, `ilike` opt-in), filters, pagination.
- `tungsten:install` and `make:tungsten-page`.
- The JS kit (~45 components, `AppLayout` and chrome, `createTungstenApp`, `useTableQuery`), the steel theme with a
  configurable brand colour, IBM Plex Sans Thai, Thai strings in one object, the UI Kit page.
