# Project Steward

Project Steward is a coordinated skill suite for work that may be creative, product-focused, technical, data-sensitive, hardware-dependent, operational, or a mixture of several disciplines.

It is designed to solve two common problems in AI-built work:

- Generic, literal, over-explained copy and design.
- Interfaces that look finished while their forms, data, authentication, payments, or integrations are not actually connected.

The suite routes each work unit by its requested stage and primary craft. Creative work receives broad freedom. Technical work receives precise invariants and proof. Mixed work connects the two through a narrow contract so engineering caution does not suppress invention and visual freedom does not corrupt identity, protocol, or runtime truth.

## How It Works

```text
intent + existing evidence + reference sites
-> brand direction and business-specific evidence
-> distinctive structure, typography, copy, and imagery
-> complete client-review preview
-> client refinement and approval
-> real services and content connected
-> production verification and release
-> durable project memory
```

The neutral lead skill is `project-steward`. It routes visual and marketing work to `creative-director`, implementation and integrity work to `software-steward`, and activates security, data, hardware, or release overlays only when the affected artifact requires them.

## Agentic Software Harness

When software execution is the primary craft, `software-steward` acts as a five-layer technical harness: intent and situation classification; capability selection; bounded execution; independent assurance and release; and observed, versioned learning. For meaningful multi-domain work it can dispatch separate fresh-context specialist agents, require typed returns, assemble through one accountable owner, and verify the integrated result in an independent context.

The harness also identifies qualified automation opportunities, chooses between deterministic code, models, agents, humans, and graph topology, and can support charter-governed CEO, COO, and Marketing loops activated through Hermes with state carried through OB1/OpenBrain. The v0.15 marketing expansion adds source-backed local prospect briefs, buyer-language evidence, competitive evidence, honest experiment contracts, and a component-assembly doctrine without installing a competing universal marketing router. These are instruction contracts, not a claim that the repository already contains a durable worker runtime or control plane.

## What the Skill Asks You

When launched, the skill inspects the prompt, repo, existing site, and supplied references first, then asks for information that is both missing and important to the result.

Typical questions cover:

- Who the experience should speak to.
- What that person should believe, feel, or do.
- What works about the reference sites.
- What must be different in the new experience.
- The primary business outcome and non-negotiables.

It does not force a long branding questionnaire or ask non-technical users to select implementation details. If enough direction is already present, it begins. If a choice is reversible, it states a reasonable assumption and continues. If a missing answer would create a materially different product, incur meaningful cost, or make a dangerous external change, it pauses for that decision.

Production credentials, payment accounts, OAuth applications, domains, and similar resources are normally not required to build the first client-review preview. They are collected during production connection and tracked in `DEPLOYMENT_READINESS.md`.

## Principles

Doctrine the suite cites by name rather than restating in each skill. Each card is
user-invoked, so it costs nothing until you reach for it. `principle-index` lists them.

| principle | rule |
| --- | --- |
| `never-block-on-the-human` | Act on reversible work without asking; gate the irreversible at the boundary where consequences become real. This is the suite's Reckless AI posture; the full initiative bands are in `project-steward/references/reckless-ai.md`. |
| `prove-it-works` | Verify against the real artifact, never a proxy or a self-report. |
| `fix-root-causes` | Reproduce first, ask why until you reach the cause, and fix it at the source. |
| `subtract-before-you-add` | Remove dead weight first, then build on the simpler base. |
| `guard-the-context-window` | Route bulk to dispatched agents in fresh contexts; keep summaries in the main thread. |
| `encode-lessons-in-structure` | Encode a lesson as a type, lint, test, or script instead of more instruction text. |

## The Four Stages

| Stage | What it means |
| --- | --- |
| Concept preview | Complete look, layout, copy, claims, imagery, intended journey, and useful simulations for review. |
| Functional preview | The frontend works with fixtures, local adapters, sandboxes, or limited real services. |
| Production candidate | Required real client-owned resources are connected and production blockers are resolved. |
| Production verified | The official production workflow has been exercised successfully. |

A Vercel preview URL or similar shareable deployment remains a review environment unless the project explicitly identifies it as production.

In the common branch model, feature branches hold proposed work, `preview` is a movable pointer to the exact candidate shown at the stable review URL, and the designated production branch receives only the exact commit explicitly approved for release. A change after approval starts a new review candidate.

## Preview Truth Without Creative Handcuffs

The no-theater rules govern how maturity is represented, not what may be designed.

- Bold marketing claims are welcome in concept previews.
- Simulated dashboards, login states, payments, forms, and integrations may be built to approve the intended experience.
- Generated and provisional imagery may be used for review.
- Internal flags never appear inside the customer-facing page.
- Proposed claims, simulated behavior, asset sources, and open decisions go in `CLIENT_REVIEW.md`.
- After creative approval, unresolved production work moves to `DEPLOYMENT_READINESS.md`.
- Production is not called complete until the promised workflow is genuinely connected and exercised.

## Install

Clone the repository, then install into whichever contexts you use. The Node
installer is cross-platform and covers Codex, Claude Code, and the Hermes runtime:

```bash
node scripts/validate-suite.mjs --report
node scripts/sync-skills.mjs --report
node scripts/sync-skills.mjs --target claude
```

It fingerprints every skill, refuses to overwrite local edits without `--force`,
backs up whatever it replaces, and leaves orphans alone.

Use `--skill project-memory-steward,project-steward,visual-direction` for a
scoped update. It preserves every unselected skill and its recorded fingerprint,
so unrelated local changes do not require a forced full-suite replacement.

The Windows updater calls the same Node installer. The Codex copy keeps its
manual invocation setting in `agents/openai.yaml`. Claude and Hermes retain the
shared `SKILL.md` header. Windows validation checks a temporary Codex install.

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\validate-skill-suite.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\update-installed-skills.ps1 -NoPull
```

Restart the host after syncing.

## Audit local skills

The [routing guide](docs/skill-routing.md) explains how to choose automation
methods and design handoffs. The inventory checks Karbon role guidance for
unresolved native skills and missing project paths without printing role text.

Run `node scripts/validate-suite.mjs --report --inventory` to include a read-only
inventory. For names, paths, duplicate entries, missing managed files and
per-role settings, run `node scripts/audit-skill-inventory.mjs --json`.
Override locations with `--home`, `--hermes-home`, repeated `--project` or
`--skills-json` paths. On Windows the defaults cover Karbon AI and Mission Control.
Hermes configuration checks use its existing Python with PyYAML (`--python`).
If unavailable, role access stays unknown. The report separates source files,
plugin caches and CLI candidates. Only a live session can confirm actual loading.

## Use

Invoke the neutral lead skill when a project is mixed or when you want the requested deliverable—not an inherited role label—to determine the posture:

```text
Use $project-steward to build a client-review preview for this business.
Here is the existing site: [URL]
Here are two reference sites: [URL], [URL]
I like [specific qualities]. It must feel [desired feeling].
The main difference is [difference]. The primary action is [action].
Ask me only for missing decisions that would materially change the result.
```

You can also start with less information:

```text
Use $project-steward to redesign this site for high-end builders and designers: [URL].
Our materials each have a story. Inspect what exists, then ask me what you still need.
```

For the review-to-production transition:

```text
The client approved this direction. Preserve the approved boldness and move the project to a production candidate. Resolve CLIENT_REVIEW.md, create or update DEPLOYMENT_READINESS.md, connect the real services, and verify the critical workflow.
```

## Skill Map

- `project-steward`: neutral stage, craft, authority, and risk-overlay router.
- `creative-director`: high-freedom brand, marketing, visual, interface, campaign, and physical-appearance work.
- `design-distinctiveness`: business vernacular, customer-job page structure, typographic specificity, and multi-concept anti-sameness review.
- `software-steward`: implementation, architecture, identity, data, protocol integration, runtime correctness, and technical verification.
- `graph-engineering`: loop-vs-graph decisions, fresh-context agent dispatch and assembly, task graphs, knowledge graphs, GraphRAG, and temporal memory.
- `workflow-automation-architect`: evidence-based automation discovery, method selection, friction observation, and OB1/OpenBrain handoff.
- `workflow-automation-architect` also owns portable role-shaped business-agent contracts, onboarding, and the bounded Sales and Marketing, Client Triage, Finance Review, Marketing Research, and Delivery Status starters. Customer systems connect through thin deployment adapters.
- `local-client-prospector`: public-source local business discovery and typed qualification artifacts without contact authority.
- `exponential-strategy`: conditional OpenExO strategy, intelligence-loop, coordination, and compounding-leverage analysis.
- `diagnosing-bugs`: evidence-led diagnosis before fixes.
- `intent-aligned-review`: requirements and authority review before engineering-quality review.
- `evidence-before-completion`: fresh claim-to-evidence verification before readiness statements.
- `audience-boundary`: prevents prompts, private reasoning, audit state, secrets, and internal metadata from reaching public output.
- `brand-direction`: references, audience, feeling, differentiation, and anti-anchoring.
- `brand-copy-steward`: buyer-language evidence, product truth, claims, and clean public-copy routing.
- `visual-direction`: business-fit art direction, authorized client imagery, and generated assets.
- `100-year-copywriting-engine`: strong promises, offers, headlines, and persuasive structure.
- `ai-writing-audit`: removes formulaic AI habits without flattening approved voice.
- `no-theater-software`: truthful stage representation and production requirements.
- `environment-and-release`: preview, sandbox, and credential boundaries, promotion, rollback, and live verification.
- `grilling` and `grill-me`: dependency-ordered intake rounds that settle a plan before work starts.
- `domain-modeling`: the project glossary and its decision records.
- `handoff`: a compact note for whoever picks the work up next.
- `writing-for-agents`: the authoring standard every skill in this suite is held to.
- Architecture, security, project-memory, repo-bootstrap, request-triage, and site-scorecard skills support the workflow when needed.

## Repository Layout

```text
agentic-software-steward/
  skills/                 installable skills and their resources
  third_party/            attribution for adapted third-party work
hermes-runtime-skills/    skills deployed into the Hermes agent runtime
docs/reviews/             suite reviews and the import plan
scripts/
  validate-suite.mjs      cross-platform structural validation
  sync-skills.mjs         cross-context installer (codex, claude, hermes)
  verify-blueprint-schema-mirror.mjs
  validate-skill-suite.ps1
  update-installed-skills.ps1
AGENTS.md
agentic-software-steward-definition.md
```

Read [the human guide](agentic-software-steward/README-for-humans.md) for a shorter operational overview. Agents working on this repository must also follow [AGENTS.md](AGENTS.md).

## Validate Changes

```bash
node scripts/validate-suite.mjs --report
```

This checks frontmatter, that each skill's name matches its directory, description
budgets, that the invocation setting agrees between `SKILL.md` and `agents/openai.yaml`,
that every relative link resolves, that no skill references a retired one, and that the
always-loaded description surface stays inside its budget.

On Windows, the PowerShell validator runs the same checks plus the Codex-specific ones:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\validate-skill-suite.ps1
```

The validator checks skill structure, required behavior contracts, bundled scripts, templates, and whitespace integrity.
