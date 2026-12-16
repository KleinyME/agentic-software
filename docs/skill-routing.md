# Designing Agentic Software for autonomous work

When a role receives a real assignment, it should find the smallest useful method, get the inputs it needs, and return evidence within its existing authority. The coordinator must be able to tell whether the method was available, selected, supplied to a worker, used, and independently checked. These are five different observations.

## Where the two planning skills fit

Use `workflow-automation-architect` to decide whether work is worth repeating. Establish the trigger, outcome, authority, cost, reliable inputs and a verification method. Give code the inventory and comparison work. Reserve judgment for selecting an appropriate method, preserving intent and resolving exceptions.

Use `graph-engineering` for independent branches, long waits, retries and handoffs that need separate evidence. A typo, an isolated copy edit or one deterministic check stays in one loop. A new role needs a distinct work queue, tools or recovery responsibility. Adding a role solely because two search disciplines have different names would duplicate access and review.

## Source and execution

The suite owns reusable methods and the inventory command. Karbon owns business procedures, product facts, design references and the website pipeline. Mission Control owns the handoff format and runner. Hermes owns assignments, durable state and operations. Vendor tools retain their own installers. The inventory is a view of these sources. It cannot grant access or attest that another host loaded a file.

```mermaid
flowchart LR
    I["Read-only inventory"] -->|reports candidates and gaps| A["AbeL decides scope"]
    A -->|market brief| M["Marketing and search"]
    A -->|change request| B["Builder or Designer"]
    M -->|approved claims when needed| B
    M -->|draft and sources| V["Independent Verifier"]
    B -->|diff and preview| V
    V -->|evidence or defects| A
    A -->|approved scope only| G{"Authority check"}
    G -->|permitted| O["Bounded outcome and receipt"]
    G -->|missing| D["Retain draft and flag decision"]
```

This diagram is a proposed operating contract. A persistent graph engine is unnecessary. Use the existing Hermes task key, files and board. For strategic decisions only, independent Marketing evidence and an optional read-only challenge feed the CEO decision, which a fresh COO context turns into a job. Preserve a single assembler and avoid recursive delegation.

| Owner | Reads and tools | Output and write scope | Proof and failure |
| --- | --- | --- | --- |
| Inventory | Local files, managed manifests and filtered settings | Local inventory and unresolved guidance | Show path, host, installed variant and conditional status. Unknown roots remain unknown |
| AbeL | Current authority, owner intent, inventory, relevant run state | One accountable task and scoped packet | Identify named source, dependencies, budget and stop condition. Reconcile existing work first |
| Marketing | Authorized buyer evidence and search results | Private market brief or named draft | Separate indexing, search traffic, AI mentions, citations and inquiries. Carry unknowns forward |
| Builder or Designer | Approved brief, constraints and selected references | Assigned diff or design response only | Preserve approved content. Return acceptance evidence and untested states |
| Verifier | Actual artifacts, prior state and acceptance contract | Read-only assurance report | Independent checks including wrong account, missing evidence, blocked operation and absent mobile views |
| AbeL as assembler | Verified outputs and authority | Final internal outcome, narrow approved effects and receipts | A claim, deployment status or saved draft alone cannot establish delivery |

The role-to-skill guidance is in the Karbon runtime source. Run `node scripts/validate-suite.mjs --report --inventory` for a summary or `node scripts/audit-skill-inventory.mjs --json` for names and missing routes. A (project) method is read by repository path. A native method is discovered by the assigned profile. A tool-free worker needs the relevant brief inside its packet. A CLI has its own settings and session. Preserve both the source version and what the caller actually passed.

## Execution edges and state

| Relation | Condition | Recovery or limit |
| --- | --- | --- |
| routes_on | Business task and available role tools match | Return the gap if evidence or access is absent |
| depends_on | A producer actually needs another output | Parallelize only independent work on disjoint artifacts |
| produces | Named versioned artifact is saved | Record its hash, time and owner before a slow operation |
| verifies | Independent reader has the relevant artifact and criteria | Return tested facts, unknowns and any blocking defect |
| retries | Prior effects reconciled and a changed approach is possible | Reuse the same key within the remaining budget |
| requires_approval | A new capability or external effect exceeds the assignment | Preserve a private draft and continue independent safe work |
| supersedes | A corrected artifact replaces a prior version | Recheck changed claims and retain provenance |

A worker returns `{task_key, role, method_ids, evidence_refs, artifact_hash, result, limitations, next_action}`. The coordinator owns status and final assembly. Producers own disjoint artifacts, the verifier owns its findings and the operator owns any real receipt. Only the coordinator can accept a correction. Prefer observed effects to inferred success, current approved scope to older instructions and an unresolved conflict to invented consensus. Keep secrets and private conversation data out of the inventory.

For the Karbon daily chain, use the existing 60-minute limit, first checkpoint within five minutes, wrap-up by minute 50 and configured retry budget. Do not spawn nested reviewers, spend money or automatically reset stopped tasks. Cancellation blocks new effects. A resumed task reconciles its last checkpoint and account state before another attempt. Other workflows use their own approved budgets. The inventory needs no model calls. Skill installation remains a separate decision.

## Evaluate the design

Start from the actual previous run. Compare task completion with proof, elapsed time, repeated work, owner interventions, incorrect transfers and unexpected effects. Check a normal request, a complicated request, an ambiguous one, a failed handoff and an unrelated task. Record when a model could see only excerpts. Retain failures and test the same evidence again after a targeted fix.

Use a small relationship table before a graph database. Track method ID, owning path, content digest, role, discovery type, evidence timestamp and current validity. Query which version a role can reach, which assignments can stall on a missing dependency and which reviews lack proof. Keep conflicting versions separate. Feed only the matching paths to an agent. Toby can report repeated friction under a stable key. It cannot change the workflow.

**Proposed pilot.** Classify the inventory and missing-route check as `should_automate` at read-only scope. Trigger it on a suite audit. Keep broader routing design as `architecture_input` pending evidence from real work. Review Marketing queue delays and rejected evidence after several completed search assignments. Split out one search specialist only if the queue, access separation or repeated handoff failures justify it. No additional schedule, storage service or external memory write is required.
