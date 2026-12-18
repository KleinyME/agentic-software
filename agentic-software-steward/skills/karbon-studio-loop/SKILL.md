---
name: karbon-studio-loop
description: Run the Karbon Studio Loop for client websites and outreach previews — auto-baseline Visibility Blueprint & blueprint-insights.md, full site harvest, unrestricted multi-model builds with realistic Nano Banana photography, 3-stage 4-folder fresh-eyes blind studio-critic review, blind judging, full multi-page finishing with 301 redirect maps, earnest owner-facing proposals.md, and self-contained walkthrough bundling.
---

# Karbon Studio Loop

Use this workflow for **all Karbon website builds** (both outreach previews and paid client builds). Do **not** use the legacy V3 `.work/copy-deck.json` lock, `Schematic.astro` / `Elevation.astro` stick-figure drawings, or hand-coded raw HTML stubs.

## One-Command End-to-End Run

From `D:\Karbon-AI-active`:

```powershell
npm run studio:run -- --url https://example.com --name "Business Name" --out D:\Hermes\Temp\studio-runs\slug --engines opus,astra --critic-engines astra,neon [--blueprint-file <record.json>] [--skip-baseline] [--hot-swap <walkthrough_token>]
```

For autonomous outreach previews tied to a Supabase prospect (automatically pulls the prospect's `blueprintRecordId` into `baseline-blueprint.json` + `blueprint-insights.md` when available):

```powershell
npm run hermes:outreach -- --build-studio-preview --prospect-id <uuid> --engines opus,astra --critic-engines astra,neon
```

## Individual Stage Commands

- **Ensure Visibility Blueprint baseline & `blueprint-insights.md`:** `npm run studio:blueprint-baseline -- --url <url> --out-dir <bizDir> [--record-file <existing.json>]`
- **Harvest full site (uncapped pages & full-res images):** `npm run studio:harvest -- <url> <bizDir>/harvest`
- **Generate or restore photography (Nano Banana 3, `useG1Credits:false`):** `npm run studio:gen-image -- "<prompt>" <out.jpg> [--ref <source.jpg>]`
- **Build one direction (receives `harvest/`, `context.md`, and `blueprint-insights.md`):** `npm run studio:build -- <bizDir> build-opus "Business Name" --engine opus` (or `--engine astra` / `--engine neon`)
- **3-stage, 4-folder blind critique (`studio-critic`):** `npm run studio:review -- <bizDir> build-opus dist --engines astra,neon [--tag r2] [--business-slug <slug>]`
- **Blind head-to-head judge:** `npm run studio:judge -- --engine astra <bizDir> blind-r1 "opus=..." "astra=..."`
- **Autonomous revision round (with Stage 3 preservation):** `npm run studio:revise -- <bizDir> build-opus <reviewId> opus`
- **Full multi-page finishing pass (`dist/` + `redirects.json` + earnest `proposals.md`):** `npm run studio:finish -- <bizDir> build-opus <reviewId> opus`
- **Bundle & hot-swap walkthrough preview:** `npm run studio:bundle -- <distDir> <out.html> [--hot-swap <token>]`

## Core Quality Standards

1. **Desire-First Order of Attention & Blueprint Strategic Context:** Builders read `blueprint-insights.md` (when present) as strategic context — leading with the outcome or relief the buyer wants first, placing craft proof right when the buyer starts comparing, avoiding local competitor clichés, and treating `blueprint-insights.md` as freedom-preserving context rather than a rigid copy lock.
2. **One build per distinct model family** (`opus` + `astra` or `opus` + `neon`) for genuine variety — never run the same model twice expecting different designs.
3. **Realistic photography when real assets don't exist:** Restore blurry real photos with Nano Banana `--ref` and generate realistic, cohesive photography when the old site lacks photos. Never starve a page into boxed-card template slop or hand-code inline SVG drawings of buildings, trees, or scenes.
4. **3-Stage, 4-Folder Fresh-Eyes `studio-critic`:**
   - **Stage 1 (Blind Perception):** Inspect `candidate/desktop-first-screen.png` and `phone-first-screen.png` cold *before* reading `intended-positioning.md` or `blueprint-insights.md`, then flag any gap between intended positioning and actual buyer perception.
   - **Stage 2 (Four-Folder "Follow the Footer" Portfolio Self-Test):** Check originality with exact file counts (marking empty sets `unavailable`) across `current-site/`, `prior-directions/` (same client), `recent-karbon-builds/` (rolling 8 recent builds for *other* Karbon clients), and `local-competitors/`.
   - **Stage 3 (Post-Revision Preservation):** When `round1-before-revision/` is present (`--tag r2`), verify flagged issues improved *without* sanding off Round 1's bold, business-specific strengths.
5. **Preserve every existing SEO URL:** Recreate key pages at their original paths and output `dist/redirects.json` (301s) for every remaining URL in `harvest/content-inventory.json`.
6. **Earnest Owner-Facing `proposals.md`:** Paint the picture in words in an inspiring, respectful creative-partner voice (incorporating earnest Blueprint `"What's Possible"` Vision seeds when present) for connected experiences (SMS/photo intake, client updates, reminders, customer portal) so Karbon's walkthrough page shows the owner what's possible. Keep roast humor out of `proposals.md` and internal reviews, and never wire temporary third-party lead-capture hacks or leak "preview demonstration" disclaimers into customer-facing copy.
