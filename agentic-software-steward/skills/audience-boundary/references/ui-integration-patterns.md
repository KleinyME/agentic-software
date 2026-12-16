# UI Integration Patterns

Use these patterns whenever AI-generated, reviewed, or internally annotated content may enter a UI.

## Required Data Flow

```text
model or internal source
  -> private generation envelope
  -> server-side validation and public projection
  -> public DTO
  -> UI component
```

Never use:

```text
model response -> component props
model response -> JSON API -> browser filtering
internal object -> hidden DOM attributes
```

## Generation Envelope

Keep public content and private process fields distinct at creation time:

```ts
type GenerationEnvelope = {
  publicOutput: {
    title: string;
    body: string;
    actionLabel?: string;
  };
  reviewNotes?: {
    claimsToConfirm?: string[];
    decisions?: string[];
  };
  internalTrace?: {
    promptVersion?: string;
    model?: string;
    diagnosticSummary?: string;
  };
};
```

Do not request or store private chain-of-thought. Use concise decision summaries and evidence references when auditability is needed.

## Public Projection

Project on the server or another trusted boundary:

```ts
type PublicCopy = Readonly<{
  title: string;
  body: string;
  actionLabel?: string;
}>;

function toPublicCopy(value: GenerationEnvelope): PublicCopy {
  return Object.freeze({
    title: value.publicOutput.title,
    body: value.publicOutput.body,
    ...(value.publicOutput.actionLabel
      ? { actionLabel: value.publicOutput.actionLabel }
      : {}),
  });
}
```

In a real application, validate types, lengths, URLs, markup, locale, and content policy with the project's schema library before projection. Prefer a strict schema that rejects unknown keys.

## Component Boundary

Let public components accept only the public type:

```tsx
function PublicMessage({ copy }: { copy: PublicCopy }) {
  return (
    <section>
      <h2>{copy.title}</h2>
      <p>{copy.body}</p>
      {copy.actionLabel ? <button>{copy.actionLabel}</button> : null}
    </section>
  );
}
```

Do not pass the generation envelope through props, context, server-component serialization, page data, query caches, or hydration state.

## Fail Closed

If generation or validation fails:

- use approved static fallback copy when one exists;
- return a user-safe error and correlation ID;
- log only redacted diagnostics;
- do not display the raw provider response;
- do not publish partial fields by guessing which ones are safe.

## Locked Copy Decks

1. Validate the authoritative deck before building. Resolve required IDs, reject missing or empty entries, and bind the checkpoint to a digest of the validated deck. Regenerate the public-only map if that digest changes; a successful old build can still serve stale copy.
2. Project only public strings at build time. If a clean checkout uses a public fallback, compare the parsed map with the current approved projection, then build in a separate clean directory without the private inputs. Do not remove the working deck to simulate this case.
3. Run the repository's copy gate on the final built pages. Require nonempty page and match counts, all required phrases in their intended surfaces, no unexpected authored strings and no private values. If markup joins or splits approved phrases, fix the binding or text boundaries and rebuild; do not edit the words to pass the check.
4. Exercise browser-only states and inspect accessibility names, metadata and actual downloaded bytes against the same map. Distinguish user-entered values from authored labels. A static HTML pass does not cover client-generated text.

## Boundary Tests

Test the serialized result, not only the component snapshot:

```ts
const response = await requestPublicCopy();
const serialized = JSON.stringify(response);

expect(response).toEqual({
  title: "Your report is ready",
  body: "Review the results and choose what to share.",
  actionLabel: "Review report",
});
expect(serialized).not.toContain("systemPrompt");
expect(serialized).not.toContain("internalTrace");
expect(serialized).not.toContain("claimsToConfirm");
```

Also inspect:

- actual network responses;
- server-rendered HTML and hydration payloads;
- DOM attributes and accessibility text;
- metadata and structured data;
- analytics events and error reporting;
- emails, notifications, downloads, and exports.

Sentinel-string tests can expose a path: insert a recognizable private value in a test-only internal field and prove it never appears in any public sink.
