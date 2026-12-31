# FeltUI Design Rules

Living taste and engineering rules for FeltUI (`Studio`, `Standard`, and `Glass` across `Light` and `Dark`).

## Surfaces & Buttons

- **Primary and secondary pill buttons (`.felt-btn`) always use `--grad-primary`, `--shadow-btn-primary` / `--shadow-btn-secondary`, and a `::before` press-tint overlay (`0.14` / `0.08` on `:active` + `scale: 0.97`), never flat `var(--ink-bg)` fills.**
  Why: gives pills a subtle top bevel and tactile press feedback across both light and dark themes instead of looking flat.
  <!-- 2026-12-31: Sent UI Stacks button code (543a6f8, 474b461): "now you know how to cook the button ;)" -->

## Color

- **`html.dark` in `src/styles/tokens.css` always sets `color-scheme: dark;`.**
  Why: without `color-scheme: dark`, Chromium renders bright white native scrollbars and form controls against dark sidebars.
  <!-- 2026-12-31: Flagged bright white sidebar scrollbar in Plan card screenshot (dde3d37) -->

- **Surfaces always use `--card-bg`, `--stage-bg`, `--inset-bg`, and `--soft-bg` from `src/styles/tokens.css`—never `--surface` or raw hexes.**
  Why: `--surface` is undefined in `tokens.css`, causing `color-mix()` and backgrounds to fall back to black and break `Studio / Standard / Glass` look switching. (Enforced by `npm run check:tokens`.)
  <!-- 2026-12-31: Confirmed Studio / Standard / Glass + Light / Dark switching; var(--surface) fallback broke charts (f0411b2) -->

## Spacing & Layout

- **Card footers with metadata + action buttons always use `flexWrap: 'wrap'` and never set `whiteSpace: 'nowrap'` on multi-word metadata; multi-button agent cards use at least `maxWidth: '488px'`.**
  Why: prevents left-side metadata from overflowing its flex cell and colliding with adjacent action buttons.
  <!-- 2026-12-31: Sent Plan card overlap screenshot (749fbf2): "heh image.pnghehehe" -->

## Motion

- **Every component includes state-driven motion (entrance stagger, active/running indicator, `:active` `scale: 0.97`, and `prefers-reduced-motion: reduce` fallback) using `--ease-out`, `--ease-swift`, or `--ease-spring`.**
  Why: keeps every component feeling alive and tactile while avoiding multi-minute pixel-diff loops.
  <!-- 2026-12-31: "mind you there's animation to this" + invoked better-animations & emil-design-eng; rejected slow borrowui loops -->

## Workflow

- **Build and polish standalone components one by one before assembling multi-part Blocks.**
  Why: blocks built before their underlying primitives lack bespoke motion and interaction polish.
  <!-- 2026-12-31: "should we skip blocks for now?" -->
