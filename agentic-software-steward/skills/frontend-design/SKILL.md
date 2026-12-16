---
name: frontend-design
description: "Implement a web component, page, interactive artifact, or application surface with a distinctive visual direction, responsive craft, and accessible states."
license: Apache 2.0. Based on Anthropic's frontend-design and Impeccable skills. See NOTICE.md for attribution.
---

# Build a Working, Recognizable Interface

Identify the audience, the central user action, evidence of the intended visual style, and platform constraints. Inspect representative components, design tokens, or supplied imagery before writing markup. Preserve an existing brand identity, required palette colors (including pure black or white when brand-specified), and locked copy unless the task explicitly authorizes a change.

## Visual Thesis & Composition

Choose a coherent visual idea you can point to in the rendered output:
- Let the subject matter dictate hierarchy and surface texture: a cabinetmaker's site can feel like a drafting table or woodshop monograph; an operations screen can let urgency, time, and status govern layout density.
- Avoid interchangeable three-card SaaS grids, decorative purple/blue gradients, unprompted hero stat pills, or modal interruptions that distract from the primary action.
- Group related elements tightly by proximity and separate distinct sections generously with whitespace rather than boxing every group in nested bordered cards.

## Complete States & Accessibility

- Give the primary action, empty state, loading state, validation/error recovery, and confirmation clear hierarchy.
- Confirm consequential outcomes before claiming success; keep optimistic UI reversible and recoverable when offline or storage fails.
- Support keyboard navigation, visible `:focus-visible` rings, `prefers-reduced-motion`, legible contrast across light/dark surfaces, and touch-safe targets (`>= 44px`) without relying on hover for essential actions.

## Targeted Design References

Load only the specific reference needed for the current decision:
- [Typography](reference/typography.md) — scale, measure, hierarchy, and webfont fallback discipline.
- [Color and contrast](reference/color-and-contrast.md) — intentional palettes, surface hierarchy, and contrast verification.
- [Spatial design](reference/spatial-design.md) — rhythm, proximity, grid tension, and responsive breathing room.
- [Interaction design](reference/interaction-design.md) — affordances, state transitions, and keyboard/touch ergonomics.
- [Motion design](reference/motion-design.md) — purposeful choreography and reduced-motion parity.
- [Responsive design](reference/responsive-design.md) — mobile-first reading order, fluid scaling, and crop-safe media.
- [UX writing](reference/ux-writing.md) — clear action labels and honest recovery guidance (deferring to locked copy decks when supplied).

## Verify

Inspect actual desktop (`1440px`) and mobile (`390px`) renders whenever a browser or screenshot harness is available, and exercise the primary interaction, an edge/cancel state, and reload persistence. Check focus order, text wrapping, overflow, and image/font loading. If live rendering is unavailable, run local build/static checks and state explicitly what remains unverified.
