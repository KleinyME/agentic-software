---
name: karbon-studio-loop
description: Run the Karbon Studio Loop for client websites and outreach previews — full site harvest, unrestricted multi-model builds with realistic Nano Banana photography, fresh-eyes blind studio-critic review, blind judging, full multi-page finishing with 301 redirect maps, owner-facing proposals.md, and self-contained walkthrough bundling.
---

# Karbon Studio Loop

Use this workflow for **all Karbon website builds** (both outreach previews and paid client builds). Do **not** use the legacy V3 `.work/copy-deck.json` lock, `Schematic.astro` / `Elevation.astro` stick-figure drawings, or hand-coded raw HTML stubs.

## One-Command End-to-End Run

From `D:\Karbon-AI-active`:

```powershell
npm run studio:run -- --url https://example.com --name "Business Name" --out D:\Hermes\Temp\studio-runs\slug --engines opus,astra --critic-engines astra,neon [--hot-swap <walkthrough_token>]
```

For autonomous outreach previews tied to a Supabase prospect:

```powershell
npm run hermes:outreach -- --build-studio-preview --prospect-id <uuid> --engines opus,astra --critic-engines astra,neon
```

## Individual Stage Commands

- **Harvest full site (uncapped pages & full-res images):** `npm run studio:harvest -- <url> <outDir>/harvest`
- **Generate or restore photography (Nano Banana 3, `useG1Credits:false`):** `npm run studio:gen-image -- "<prompt>" <out.jpg> [--ref <source.jpg>]`
- **Build one direction:** `npm run studio:build -- <bizDir> build-opus "Business Name" --engine opus` (or `--engine astra` / `--engine neon`)
- **Blind fresh-eyes critique (`studio-critic`):** `npm run studio:review -- <bizDir> build-opus dist --engines astra,neon`
- **Blind head-to-head judge:** `npm run studio:judge -- --engine astra <bizDir> blind-r1 "opus=..." "astra=..."`
- **Autonomous revision round:** `npm run studio:revise -- <bizDir> build-opus <reviewId> opus`
- **Full multi-page finishing pass (`dist/` + `redirects.json` + `proposals.md`):** `npm run studio:finish -- <bizDir> build-opus <reviewId> opus`
- **Bundle & hot-swap walkthrough preview:** `npm run studio:bundle -- <distDir> <out.html> [--hot-swap <token>]`

## Core Quality Standards

1. **One build per distinct model family** (`opus` + `astra` or `opus` + `neon`) for genuine variety — never run the same model twice expecting different designs.
2. **Realistic photography when real assets don't exist:** Restore blurry real photos with Nano Banana `--ref` and generate realistic, cohesive photography when the old site lacks photos. Never starve a page into boxed-card template slop or hand-code inline SVG drawings of buildings, trees, or scenes.
3. **Fresh-eyes blind critique:** Always critique in a fresh `studio-critic` session with zero memory of which model built the page.
4. **Preserve every existing SEO URL:** Recreate key pages at their original paths and output `dist/redirects.json` (301s) for every remaining URL in `harvest/content-inventory.json`.
5. **Owner-facing `proposals.md`:** Paint the picture in words for connected experiences (SMS/photo intake, client updates, reminders, customer portal) so Karbon's walkthrough page shows the owner what's possible. Never wire hacky temporary lead-capture endpoints or leak "preview demonstration" disclaimers into customer-facing copy.
