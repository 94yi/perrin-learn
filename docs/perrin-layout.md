# Perrin layout adaptation

The application chrome adopts the non-color foundations of [Perrin UI Kit](https://github.com/94yi/perrin-ui-kit): system UI fonts, a 4/8/12/16/24/32px spacing rhythm, 20px panel padding, 24px section spacing, and 8px control corners. The kit's MIT notice is retained in `perrin-ui-kit-LICENSE`.

- Settings headings use a clear 20px hierarchy; supporting text and controls are readable without changing reading preferences.
- Settings navigation uses 44px targets and becomes a horizontally scrolling strip below 640px. Rows can wrap instead of squeezing labels and controls.
- Session search gets its own full-width row, and session entries have more breathing room. Rename and display rows retain matching geometry.
- Session headers use a 20px system-UI title in a 44px target, centered within the 60px header in display and rename states. This replaces the serif-metric-dependent 4px translation. Long names remain bounded to 70%, truncate and expose the complete name through the native tooltip; click/F2 rename remains available. Reading-font and serif preferences still apply to lesson prose.
- On 0.7.0, preserve the native transcript-width setting and adaptive question layout. The restored chrome does not force a 46rem prose column or overwrite saved appearance preferences. Sidebar folders and compact rows remain supported alongside the resizable sidebar.

No kit palette is imported. Existing theme values, color overrides, hover colors, teaching-prose fonts/sizes, code fonts, and markdown rendering remain application-owned. Theme previews stack on narrow screens rather than overflowing their cards.

Browser verification also exposed a development-mode crash: React seals its ref objects, but the session input bridges add a `changed` callback. Those bridges now use stable application-owned mutable objects. The accompanying browser smoke exercises the session and settings together without inference. Next.js is patched from 16.4.3 to 16.4.6 for the reported cache-disclosure advisories. No data migration is introduced.

The Windows/Linux native controls now use the header's 60px height and update
with desktop zoom, rather than sitting at the OS's compact height above the
phase label. Their colors still come from the existing appearance projection.
The sidebar footer uses matching 44px rows, 16px icons and shared text/icon axes
for Background agents and Settings. Other inspected chrome includes the title,
sidebar navigation, model toolbar, settings navigation and source chooser.

Visible metadata uses spacing, a second line or parentheses rather than repeated
middle-dot separators where practical: session state/time, context/plan, native
provider status and keyboard hints. This is a UI-copy convention, not a rewrite
of lesson text, formulas or source notes.

The native overlay stops before the header's 1px bottom border; otherwise it
paints over the right-hand end of the separator. On Windows, the homepage's
36px action row is centered against the native caption buttons; the homepage
and session header leave 16px before the native hit area. Linux keeps its
24px gap. The OS still owns minimize, maximize/restore and close.
