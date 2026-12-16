---
name: motion-design-engineering
description: "Craft tactile UI micro-interactions, spring and bezier transitions, interruptible drawers/popovers, and 60fps compositor animations with reduced-motion parity."
---

# Motion & Design Engineering

Inspired by Emil Kowalski's design-engineering principles. Motion in an interface exists to explain spatial relationships, confirm physical causality, and make controls feel responsive to the hand—never to delay a user who already knows what they want to click.

## 1. Decide Whether an Element Should Animate

- **Frequency rule:** High-frequency actions (command palettes, daily keyboard shortcuts, table sorting, rapid tab switching) should execute in `0–120ms` or instantly; novel or spatial transitions (drawers, expanding detail trays, saved-item collection, onboarding walkthroughs) earn `180–320ms`.
- **Never block input:** Every animated element must remain clickable, dismissible, and interruptible mid-flight. Canceling a drag, pressing `Escape`, or clicking a second tab mid-transition must retarget smoothly from the current position without snapping or locking state.

## 2. Physics, Curves & Timing

- **Avoid default `ease` and `linear`** (except `linear` for continuous spinners, progress Scrubbers, or marquee time-bases).
- **Enter / reveal (`ease-out`):** Start fast so the UI feels instant, settle gently:
  - Snappy UI controls & popovers: `cubic-bezier(0.16, 1, 0.3, 1)` or `cubic-bezier(0.23, 1, 0.32, 1)` at `150–220ms`.
  - Drawers, sheets & layout expansions: `cubic-bezier(0.32, 0.72, 0, 1)` (iOS-sheet curve) at `240–340ms`.
- **Micro-press feedback:** Subtle active scale (`transform: scale(0.97)` or `0.98` over `90–120ms`) gives buttons and cards physical tactility; skip scale on tiny inline links.
- **Spring physics (interactive drag / gesture release):** Carry velocity from the pointer gesture into the spring (`dampingRatio ~0.82–0.92`, zero rubbery overshoot on business/editorial UI unless playfulness is explicitly requested).
- **Origin-aware scaling:** Popovers, menus, and tooltips must scale from `0.95 -> 1` (never `0 -> 1`!) anchored to their trigger via `transform-origin` (e.g., `top left`, `bottom center`), paired with `opacity: 0 -> 1`.

## 3. Compositor Performance & Layout Stability

- **Animate `transform` and `opacity` first:** Avoid animating `top`, `left`, `width`, `height`, `margin`, or `padding` on scroll or per-frame loops. For accordions and disclosure trays without JS layout projection, use CSS grid `grid-template-rows: 0fr -> 1fr` with an inner `overflow: hidden` wrapper, or FLIP `transform` projection.
- **Blur & filter discipline:** Never animate `backdrop-filter` radius continuously across large viewports; keep `blur()` subtle (`<= 8px`) during opacity crossfades to avoid mobile GPU frame drops.
- **Zero CLS:** Reserve explicit aspect-ratio boxes for media, skeletons, and swapped labels (e.g., stacked CSS grid cell `[grid-area:1/1]` so `"Copy brief"` -> `"Copied"` never shifts button width!).

## 4. Accessibility & Reduced Motion Parity

- Always implement `@media (prefers-reduced-motion: reduce)` (and respect OS flags in JS):
  - Replace spatial travel, parallax, and spring translation with instant state updates or short (`<= 120ms`) opacity crossfades.
  - **Preserve meaning:** Reduced motion removes *movement*, not *feedback*—active selections, saved badges, drawer open/close state, and focus management must remain unmistakable.
