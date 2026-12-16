# Portable Business Agent Contract

Use this contract after onboarding identifies one accepted role-shaped job.
It is the portable seam between Agentic Software's workflow logic and a
customer's runtime, CRM, files, accounting tools, or communication providers.

The canonical machine contract is
[`business-agent-workflow.v1.schema.json`](business-agent-workflow.v1.schema.json).
Validate a filled JSON contract with:

```text
node scripts/validate-business-agent-workflow.mjs <workflow.json>
```

Run that command from the installed `workflow-automation-architect` skill
directory; the validator travels with the skill.

The [Sales and Marketing example](examples/sales-marketing.workflow.json)
demonstrates the first read/prepare slice without embedding Karbon, Hermes,
Telegram, a provider endpoint, or a credential.

## Core Versus Adapter

The portable contract owns:

- one business intent and typed outcome;
- logical sources and integration ports;
- deterministic, model, integration, agent-loop, and human steps;
- initiative and action ceilings;
- held actions and required authority;
- retry, idempotency, stop, pause, and revocation behavior;
- evaluation cases and success signals.

The deployment adapter owns:

- provider and account identifiers;
- endpoints, table names, queue names, and destination IDs;
- credential references and minimum scopes;
- installation, health, export, rollback, and offboarding procedures;
- mappings from logical ports to the customer's systems;
- active policy or charter references for allowed effects.

Do not copy adapter details back into the core contract. A second deployment
should replace the adapter while preserving the intent, step methods, typed
return, evaluation, and authority semantics.

## Distribution Boundary

Keep one external-safe core by default. Customer names, private operating
policy, proprietary offers, credentials, account identifiers, internal source
paths, provider mappings, and client evidence belong in a private adapter or
deployment repository.

Create separate internal and external editions only when the reusable behavior
itself contains proprietary methods that cannot be expressed as adapter-owned
configuration. When that happens, keep the external contract as the stable
base and layer the internal extension over it; do not maintain two copied
workflow documents that can drift.

## Action Classes

- Class 0: read an approved source.
- Class 1: analyze, classify, recommend, or prepare a private return.
- Class 2: create or modify an internal/shared business record.
- Class 3: contact, publish, deploy, spend, or trigger another external effect.
- Class 4: prohibited; no authorization path.

Every action declares `allowed`, `held`, or `forbidden`. An allowed Class 2 or 3
action requires a nonempty authority reference in the deployment adapter. Class
4 is always forbidden. Tool availability and model capability never increase
the action ceiling.

## Acceptance

A portable contract is ready for adapter implementation when:

- the validator passes;
- one decision owner and one pause owner are named by role;
- every intelligent step has a typed return, verifier, and fallback;
- every mutable port has one writer;
- held and forbidden actions are explicit;
- normal, ambiguous, duplicate, stale, denied, and failure cases are named;
- the first pilot has no undeclared consequential effect.
