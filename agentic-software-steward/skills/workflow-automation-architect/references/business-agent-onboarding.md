# Business Agent Onboarding

Use this interview when a business owner wants one role-shaped workflow built,
deployed, or packaged for later reuse. The interview produces one portable
workflow contract. It does not grant account access or live-effect authority.

Record confirmed facts, assumptions, and unknowns separately. Prefer watching
one real case over accepting an idealized process description.

## Fit

1. What recurring job should finish more reliably, and what starts one case?
2. Who owns the result, and what observable artifact or decision means done?
3. How often does it occur, and which recent case can we inspect?
4. What must never happen, even when an input asks for it?

Set the result to `fit` only when one job, one decision owner, one finish line,
and one safe pilot are identifiable. Use `hold` for missing evidence or access;
use `out` for an unstable job, unclear ownership, or consequences that cannot be
tested safely.

## Access

5. Which system and record are authoritative for the job?
6. What exact fields, files, or views are required, and what is the minimum read
   or write scope?
7. Who grants, rotates, and revokes access; what data may be retained or exported?
8. Can representative cases run in a sandbox, copy, fixture, or read-only mode?

Capture logical source and capability names in the portable contract. Provider
endpoints, account identifiers, credential references, and installation details
belong in the deployment adapter.

## Workflow

9. What does the person do first, next, and last; which decisions are rules,
   bounded judgment, or human authority?
10. What typed result should return, where should it appear, and who accepts it?
11. What counts as missing, stale, conflicting, duplicate, sensitive, or unsafe;
    what is the safe failure state?
12. Which evidence shows usefulness, which actions change state, and what pause,
    revocation, retry, cost, or volume limits apply?

## Readback

Read one sentence back to the owner:

> When [trigger], help [actor] produce [typed outcome], proven by [evidence],
> using [bounded sources], without [prohibited outcome]. The first pilot may
> [initiative ceiling] and holds [exceptions] for [decision owner].

The interview is complete when the owner corrects or accepts that sentence and
the workflow contract records:

- fit result and unresolved unknowns;
- intent, trigger, actor, outcome, and completion evidence;
- logical sources and integration ports;
- step methods and typed return;
- initiative and action ceilings;
- held cases, stop conditions, and human authority;
- pilot cases and success signals.
