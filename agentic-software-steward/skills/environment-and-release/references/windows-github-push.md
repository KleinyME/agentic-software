# Windows GitHub push stalls

When GitHub CLI API access works but Git push or ls-remote stalls, first inspect the remote branch through `gh api repos/OWNER/REPO/branches`; a timeout is not proof the push failed.

Retry only the scoped Git operation with the authenticated CLI credential helper rather than changing global credential configuration:

```bash
GIT_TERMINAL_PROMPT=0 git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin BRANCH
```

Use a bounded timeout and verify the exact remote SHA afterward. Never put a token in a command, remote URL, log, or repository. Do not change another repository's credentials or kill unrelated Git processes.
