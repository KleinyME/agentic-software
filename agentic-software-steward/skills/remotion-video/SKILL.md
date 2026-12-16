---
name: remotion-video
description: "Author and render programmatic React/TypeScript videos and static ad/social cards (4:5 feed, 9:16 Reels, 16:9 onboarding tutorials) locally via Remotion."
disable-model-invocation: true
---

# Programmatic Video & Creative Cards with Remotion

Based on official `remotion-dev/skills` architecture. Use Remotion when crisp typography, exact brand pricing/offers, animated UI walkthroughs, scrolling before/after website audits, Blueprint scorecards, or dashboard onboarding tutorials are needed as MP4 videos or PNG/JPEG stills—at **zero external video-API spend**.

## 1. Choose Placement & Exact Canvas First

Never compose a single aspect ratio and crop it later. Declare explicit `<Composition>` dimensions before authoring components:
- **Social Feed / Meta Static or Motion Card (`4:5`):** `width={1080}` `height={1350}`, `fps={30}`
- **Square Feed Card (`1:1`):** `width={1080}` `height={1080}`, `fps={30}`
- **Reels / Shorts / Vertical Video Ad (`9:16`):** `width={1080}` `height={1920}`, `fps={30}` (keep all text/prices inside `top: 220px..1540px`, `left/right: 72px` safe zone so platform chrome never covers copy!)
- **Dashboard Onboarding Tutorial / Walkthrough (`16:9`):** `width={1920}` `height={1080}`, `fps={30}`

## 2. Deterministic Frame Rules (Non-Negotiable in Remotion)

Remotion renders frames in parallel headless browser tabs—non-deterministic browser timers cause tearing and flicker:
- **Drive every animation from `useCurrentFrame()` and `useVideoConfig()`** (`fps`, `width`, `height`, `durationInFrames`).
- **NEVER use CSS `transition`, CSS `@keyframes`, `requestAnimationFrame`, `setTimeout`, or `Math.random()`** (use Remotion's deterministic `random('seed-string')` if deterministic noise is needed).
- Use `spring({ frame, fps, config: { damping: 200 } })` for clean, non-bouncy UI reveals and `interpolate(frame, [start, end], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })` for bounded motion.
- Use `<Sequence from={...} durationInFrames={...}>` or `<Series>` to structure hook (`0–2s`), proof/walkthrough (`2–10s`), and clear CTA (`last 2.5–3.5s`).
- Use Remotion's `<Img>`, `<OffthreadVideo>`, `<Audio>`, and `staticFile()` + `delayRender()`/`continueRender()` for local fonts and images so no frame renders with unstyled fallback text or missing images.

## 3. Copy, Truth & Legibility Discipline

- **First 45 frames (`1.5s`) must be legible as a standalone thumbnail:** Lead with the sharpest buyer tension, before/after contrast, or concrete question—never a slow 2-second logo fade-in.
- **Source truth:** Pull prices, offers, and claims strictly from the approved product source or locked copy deck. Never invent customer metrics, reviews, or unverified before/after scores.
- **Phone readability floor:** On `1080px`-wide compositions, keep primary headlines `>= 56px`, supporting lines `>= 34px`, and limit each scene to **one visual focal point + <= 12 words of primary copy**.

## 4. Local Render & Frame Verification

Render locally with Node/Chromium and verify actual output dimensions, duration, and key frames:

```bash
# Render an MP4 video composition
npx remotion render src/index.ts <CompositionId> out/<name>.mp4 --codec=h264

# Render a crisp static ad/social card or thumbnail frame
npx remotion still src/index.ts <CompositionId> out/<name>.png --frame=30
```

Before marking complete:
1. Inspect rendered stills at frame `15` (hook), mid-point (proof/UI state), and final CTA frame at phone scale (`360px` wide preview) to confirm zero text clipping, high contrast, and intact safe margins.
2. Verify file size, resolution, and SHA-256 fingerprint in the asset manifest.
