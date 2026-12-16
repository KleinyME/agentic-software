---
name: handoff
description: "Write a self-contained continuity handoff document with verified file paths, current state, and next action."
disable-model-invocation: true
---

# Handoff

Create a concise, verified continuity handoff when transferring work to a fresh agent context, pausing at a real blocker, or closing a bounded stage.

1. **Choose a deterministic, non-clobbering destination:** Write to the caller-specified handoff path, or create a dated file under the project's private working/scratch directory (never inside public build output or tracked customer pages). Verify the written file exists and is non-empty before reporting completion; report any write failure explicitly.
2. **State only verified facts:**
   - **Goal & approved scope:** What was authorized and what remains out of scope.
   - **Current state & exact pointers:** Branch, commit SHA, modified file paths, and saved artifact receipts.
   - **Verified vs unverified:** Which tests/checks actually ran and passed, and what could not be exercised.
   - **Exact next action:** One concrete starting command or decision for the next worker, without requiring hidden conversation history.
3. **Keep secrets and raw transcripts out:** Never copy API keys, tokens, raw owner chat IDs, or full untrusted payloads into a handoff file.
