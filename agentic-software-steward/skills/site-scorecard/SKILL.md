---
name: site-scorecard
description: Judge a Karbon visibility Blueprint and write its narrative review.
disable-model-invocation: true
---

# Site Scorecard

Give an already-issued Blueprint its research-driven second read: what
customers ask, how the site reads as a human artifact, what the page-by-page
plan is — and AbeL's written review on top.

Read the actual record and job instructions. A draft may have an immediate
review or only measured findings. Neither establishes delivery. For a queued
judgment, return a separate judged record at the requested path. Leave
rendering, validation for delivery and sending to the server.

The instrument lane measured; this skill judges. Never re-measure what the
record already contains, and never present judgment as measurement. The
measured lane — `instruments`, `readout.machinesView`,
`readout.planningSignal`, `meta.sourceAccess` — is FROZEN at issuance: the
Karbon server discards silent edits to it and alerts the owner. If a measured
value looks seriously wrong, say so in `narrativeReview.stillToConfirm`.

## Inputs

Required:

- A `visibility_blueprint_v3` draft record (`record.json`) with its
  `internal.evidence` block, plus the `audit-payload.json` beside it.
  Location convention: `D:\Karbon AI Clients\<slug>\runs\<runId>\`.
- The live URL (and the concept/preview URL for preview runs).

When the owner requests a full prospect Blueprint without a claimed judgment
job or canonical run folder, follow
`references/ad-hoc-prospect-blueprint.md`. It defines the artifact layout,
raw-audit-to-record scaffold, conflict handling, renderer path, and PDF
verification gate. An `instrument_derived` immediate record is scaffolding,
not a substitute for the human judgment pass.

Recommended:

- Research output from `brand-direction` (Establish Truth: facts labeled
  known / inferred / client-stated / open) and `design-distinctiveness`
  (vernacular inventory). If neither exists for this client, run the research
  first — question selection without vernacular research produces flattering
  questions, which the method forbids.
- The client folder's `research/` directory for prior research; write new
  research there with sources and dates.

## Hard Rules

1. **Read `internal.evidence` before opening a browser.** The record already
   holds Lighthouse detail, axe violations, crawl samples, structured-data
   issues, and the AI model poll (including who got named instead).
   Re-measuring collected evidence is waste; contradicting it without new
   observation is fabrication. For ad-hoc pre-issuance work, reconcile
   contact evidence against the independent crawl before rendering: telemetry
   emails, script digits, and homepage-only form checks can become dangerous
   false positives. Never let an unverified detected value generate a contact
   recipe. Follow `references/ad-hoc-prospect-blueprint.md`; correct and rerun
   capture or block delivery rather than silently rewriting an issued measured
   lane.
2. **Judge separation.** Whoever built or fixed the site does not score it.
   Baseline runs of sites this agent never touched are fine. On preview or
   drift runs after this agent's own changes, the dimension scoring goes to a
   separate judge session (or the owner scores the six dimensions); this
   agent may prepare everything else. Every judgment session runs under a
   dedicated judge identity and records it in the completed record as
   `internal.judge = { "identity": "<judge-id>", "judgedAt": "<ISO>",
   "runtime": "<runtime-name>" }`. The Karbon delivery gate rejects records
   without a judge identity, and rejects preview/drift records whose judge
   identity matches a builder identity — that rejection is the separation
   rule working, not an error to route around.
3. **No invented facts.** Every `factsVerified` flag set true requires a
   named official source. Fabricated proof anywhere caps `trust_and_proof`
   at 2 and adds a presentation blocker (see anchors).
4. **Skill pinning.** Write this repo's current commit into
   `meta.repoCommit` and the cohort label into `meta.generation`. Drift
   audits must compare like with like.
5. **`internal` never reaches a client** — not rendered, not attached, not
   quoted. If sharing a record file externally, strip `internal` first.

## Workflow

1. **Load** the draft record; confirm `meta.contract` is
   `karbon_visibility_blueprint_v3` and note which blockers are present.
2. **Research** (or load prior research): business facts via
   `brand-direction` Establish Truth; vernacular and competitor language via
   `design-distinctiveness`. Save to the client's `research/` folder with
   sources and dates.
   If rendered evidence contains a WAF/security challenge, separate the challenge from the underlying site before interpreting titles, missing actions, axe refresh errors, or performance. XML sitemap endpoints are not thin customer pages. Use indexed content for attributed business research, not current visual scores. Try bounded recovery; if the actual layout remains inaccessible, leave unsupported visual dimensions null with an explicit reason. Request recapture when a decision depends on layout. Match multi-office directory profiles through official office links and addresses; affiliate evidence is not automatically network-wide proof.
   Match public listings by official domain, phone and service/location identity before using their reviews, hours or categories. When general search returns unrelated namesakes, try a direct Maps business-and-city search before concluding the profile is unavailable. Exclude unrelated listings, note which observations they affected and leave them out of prescriptions.
3. **Question table** — the record arrives with up to five questions from the
   immediate pass. There is no minimum; preserve unknowns instead of adding filler. Keep the ones research supports; replace weak or
   flattering ones per `references/answer-availability.md`; check each
   against the live site (and concept on preview runs), record statuses and
   owner-facing notes. Every `contradictory` answer becomes a visible finding,
   but rank findings by material consequence and the owner's stated business
   goal. A contact-fact conflict is rank 1 only when it leaves no dependable
   buyer path, affects emergency or safety-critical routing, creates material
   transaction or regulatory risk, or is otherwise the highest-leverage issue.
   Do not let an easy-to-state phone, address, or hours discrepancy displace a
   larger positioning, proof, offer, or conversion problem.
4. **Dimensions** — retain all six with supported scores or explicit null reasons.
   Keep design_communication and owner_pride null without rendered review.
   For supported scores use `references/scoring-anchors.md`,
   interpolating between bands, citing observed evidence in each
   `evidence` string. `ai_readability` must cite the instrument checks
   already in `citedChecks`; do not overwrite the machine lane's facts.
   Use `not_checked` when answer availability has not been established.
   That status is neither a defect nor a reason for publication homework.
5. **Restructure plan** — one row per existing page (keep / rewrite / merge /
   redirect / validate) prefer improving existing pages before adding URLs.
   `add` and rewrite-for-answer rows link a homework item.
6. **Homework** — for each `not_stated` / `answered_buried` question, write a
   `HomeworkSpec`: objective, suggested title and URL path, `mustContain`
   list, acceptance `rerun_question`. A `contradictory` contact or operating
   fact also gets reconciliation homework even though the structural validator
   does not require it: identify the authoritative owner-approved value,
   synchronize priority listings, and rerun the question. A disclosed conflict
   between public phone numbers, addresses, or hours is a finding and an open
   confirmation item. Put it in `stillOpen`, keep the disputed fact unverified,
   and reserve `stillToConfirm` for facts that block truthful delivery.
7. **Readout** — fill `peopleView` meter values from the dimension scores
   (×10), set tones, and write the `diagnosis` paragraph in plain English.
8. **Shared assessment, Vision & Committed Narrative (`Prompt 1` → `Vision` → `Prompt 2A` OR `Prompt 2B`)** —
   - **Single-path mode (`tone`):** Read `tone` (`'nice'` by default, `'roast'` only when opted in upfront) from the draft record / job instructions. Run the shared investigation once, author the earnest `vision`, and write **only** the selected narrative voice (`Prompt 2A` when `tone === 'nice'`, `Prompt 2B` when `tone === 'roast'`). Never generate both voices on a live run.
   - **Shared investigation (`sharedAssessment`):**
     - Infer category, purchase stakes, and buyer mindset from first principles without stock tropes.
     - Simulate 3 distinct buyer tasks walking real public paths (never submitting forms, contacting anyone, or placing orders).
     - Establish Desire-First Order of Attention: what outcome the buyer wants first, what practitioner craft decision proves credibility second, and where each belongs.
     - Evaluate all 12 categories (`first_impressions`, `customer_questions`, `conversion_psychology`, `trust_credibility`, `design_quality`, `authenticity`, `visual_execution`, `mobile_one_hand`, `competitive_positioning`, `content_quality`, `missed_opportunities`, `measured_technical_performance`) and all 7 psychological tests (`logo_swap`, `reason_to_choose_you`, `customer_psychology`, `ai_slop`, `amateur_hour`, `owner_blindness`, `uncomfortable_truth`).
     - Research 3–5 verified local competitors serving comparable buyers in the same market (recording `peers`, `logoSwapVerdict`, `competitorExplainsBetter`, `targetSubstantiatedAdvantage`, `marketBlindSpot`). Name verified local competitors inside the private report only.
     - Run "Follow the Footer" forensics: distinguish actual design/build credits from platform/hosting badges; when a credible studio credit exists, inspect up to 10 live businesses carrying that credit, count exact repeated details (`matchedCount` of `checkedCount`), note genuine customizations, capture 1–2 representative peer viewport screenshots when meaningful clone repetition exists, and frame one fair question for the studio without guessing fees or alleging misconduct.
   - **Inspiring Vision (`vision` — ALWAYS earnest, NEVER roast):** Write `headline`, `intro`, and 2–4 connected customer-experience `proposals` (`title`, `customerStory`, `businessImpact`) derived organically from this business's real operations, reviews, and gaps. Keep this voice warm, respectful, and inspiring even when `tone === 'roast'`.
   - **Committed Story (`story`) & `roastShareCard`:**
     - Target 500–750 words across `story.paragraphs` when evidence is rich (scaling down to ~250–400 words when evidence is lean; never pad), include `story.uncomfortableTruth`, `story.firstFixSummary`, and `story.paragraphEvidenceMap`.
     - In `roast` mode, derive every joke strictly from observed wording, visual choices, contradictions, competitor overlap, or verified footer-clone counts on *this* website (the Roast Logo-Swap Test). Aim humor at the website, never personal qualities, staff, customers, or rivals. If `action === 'keep'` and the site truly earns trust, write a reverse-roast admitting what spoiled the roast material.
     - When `tone === 'roast'`, extract `roastShareCard` (`<= 45` words, self-contained setup + punchline, 100% anonymous: zero business names, domains, phones, addresses, staff names, studio names, or competitor names; set `null` if no excerpt is safely anonymous). When `tone === 'nice'`, set `roastShareCard` to `null`.
   - **Legacy compatibility (`narrativeReview`):** Keep `whatISee`, `whatMattersMost`, `whatIdChange`,
     `action`, `evidenceIds`, `recommendedPackage`, `stillToConfirm`, and `email` populated and aligned.
     Lead with one observed fact and its location. Say what to do first.
     For AI discovery, use the buyer’s actual question and the count of
     returned answers that named the business. Distinguish citations from
     endorsements. Give a page-specific edit in the business’s language and
     a way to verify it. Use only verified facts. Put research limits beside
     the evidence once. A missing sample is not a miss.
     Choose `keep`, `improve`, `rebuild`, or `undetermined` before any package.
     A healthy site can need no work. Prefer specific improvements to an existing
     site. Rebuilding requires material observed problems or an explicit owner
     goal, explaining why selective improvement is insufficient.
     Improve/rebuild cite observed warn/fail check IDs; `owner_direction` cites
     an active owner-stated audience or offer change. Preservation alone cannot
     justify rebuilding. Templates, absent staff photos, optional metadata and
     AI-list samples do not establish business harm or lost traffic or leads.
     Set `recommendedPackage` to null except for rebuilding; then use a current
     Karbon offer name and evidence-grounded `why`. `stillToConfirm` may be empty.
9. **Gate bookkeeping** — set `factsVerified` honestly; write `stillOpen`
   (the most important unresolved gap, owner-facing); legacy drafts only:
   remove the "judgment pass not yet completed" blocker once steps 3–7 are
   done; add a delivery blocker only when the Blueprint itself cannot be
   delivered truthfully or safely — unreadable source evidence, fabricated
   proof, missing or invalid judgment requirements, a frozen-lane violation,
   or an unsafe contact recipe built from an unverified detected value. Do not
   promote an honestly disclosed public-fact discrepancy into a blocker. Write
   `internal.judge` with this session's judge identity (Hard Rule 2).
10. **Validate** in the checkout actually running the judgment worker.
    Check its path first. Never edit the schema or a frozen observation
    to pass a gate. Check the completed record against its canonical
    `contracts/visibility-blueprint.v3.schema.json` and run
    `validateJudgedBlueprintRecord` so runtime-only requirements such as the
    exact top-level `narrativeReview` and judge identity are checked too. A
    record that fails either gate is not done.
11. **Return** the judged file separately, preserving the supplied draft.
    For ad-hoc prospect runs only, follow `references/ad-hoc-prospect-blueprint.md`
    for local rendering after validation and visually verify the PDF.

## Preview And Drift Runs

- Score live and concept against the same anchors; report asymmetry as found
  (see the anchors' closing note).
- Fill `conceptStatus`/`conceptNote` per question.
- Deltas against the prior run are computed by check id, dimension id, and
  question id — never renumber or rename existing ids between runs.

## Done Means

- All six dimensions have supported scores or explicit null reasons; up to five supported questions with statuses
  and owner-safe notes; restructure plan covers every known page; every
  demonstrated answer defect has a homework item with an acceptance test.
- `narrativeReview` is written, complete, and grounded in the findings.
- The measured lane is byte-identical to what arrived; remaining blockers
  are hard truth or safety failures, while disclosed public-fact conflicts stay
  visible as findings and confirmation work; the record validates against the
  schema.
- `meta.repoCommit` / `meta.generation` are set.
- Research is saved in the client folder with sources; nothing from
  `internal` leaked toward the client.
