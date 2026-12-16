# Third-Party Notice

Vendored from https://github.com/pbakaus/impeccable (Apache-2.0, Paul Bakaus).
Upstream `LICENSE` is kept alongside this file.

This copy carries only the guidance layer: `SKILL.md`, `reference/`, and
`agents/` from upstream's `.agents/skills/impeccable/`. Upstream's own
`scripts/` directory (the detector engine, live-edit browser automation, and
CLI plumbing) is intentionally **not** vendored here — it ships as the
published `impeccable` npm package (a devDependency of this repo) and is
invoked by `scripts/lib/design-check.ts` instead of a second, drifting copy
of the same code.

Upstream's own third-party notice (`NOTICE.md` at the repo root) additionally
credits `reference/ios.md` and `reference/android.md` as distilled from
ehmo's `platform-design-skills` (MIT) — https://github.com/ehmo/platform-design-skills.
That attribution carries forward unchanged in the vendored `reference/`
directory here.

Vendored at commit-equivalent npm version `impeccable@3.6.0`
(2026-08-27, `docs/plans/2026-08-27-vault-to-execution-plan.md` Task 0.3).
Sync via `scripts/sync-skills.mjs` in `KleinyME/agentic-software` mirrors
this directory into `.claude/skills/` and `~/.codex/skills/`; the project-
local `.agents/skills/impeccable/` and `.claude/skills/impeccable/` produced
by `npx impeccable install` are the machine-materialized copy (gitignored,
like `node_modules`) and are not this repo's source of truth.
