import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
const { tmpdir } = os;
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "sync-skills.mjs");

function run(args, env = process.env) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", env });
}

function externalBackupsFor(target) {
  return path.join(path.dirname(target), ".agentic-software-steward-backups", path.basename(target));
}

test("Hermes sync installs the canonical suite and runtime-specific skills", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "agentic-hermes-sync-"));
  const target = path.join(root, "skills");
  try {
    const first = run(["--target", "hermes", "--hermes-dir", target]);
    assert.equal(first.status, 0, first.stderr || first.stdout);
    assert.equal(
      existsSync(path.join(target, "agentic-software-steward", "workflow-automation-architect", "SKILL.md")),
      true,
    );
    assert.equal(
      existsSync(path.join(target, "software-development", "client-website-delivery", "SKILL.md")),
      true,
    );
    assert.equal(existsSync(path.join(target, ".agentic-software-steward-backups")), false);

    const second = run(["--target", "hermes", "--hermes-dir", target, "--dry-run"]);
    assert.equal(second.status, 0, second.stderr || second.stdout);
    assert.match(second.stdout, /\[unchanged\] agentic-software-steward\/workflow-automation-architect/);
    assert.match(second.stdout, /\[unchanged\] software-development\/client-website-delivery/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Hermes sync refuses local drift without overwriting it", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "agentic-hermes-conflict-"));
  const target = path.join(root, "skills");
  try {
    const first = run(["--target", "hermes", "--hermes-dir", target]);
    assert.equal(first.status, 0, first.stderr || first.stdout);

    const skillPath = path.join(target, "agentic-software-steward", "site-scorecard", "SKILL.md");
    appendFileSync(skillPath, "\nlocal runtime note\n", "utf8");

    const conflict = run(["--target", "hermes", "--hermes-dir", target]);
    assert.equal(conflict.status, 1, conflict.stderr || conflict.stdout);
    assert.match(conflict.stderr, /Refusing to overwrite locally changed or unrecognised skills: .*site-scorecard/);
    assert.match(readFileSync(skillPath, "utf8"), /local runtime note/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("selected sync preserves unrelated local changes and their recorded baselines", () => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-selected-sync-"));
  const target = path.join(root, "skills");
  try {
    assert.equal(run(["--target", "claude", "--claude-dir", target]).status, 0);
    const statePath = path.join(target, ".agentic-software-steward-sync.json");
    const before = JSON.parse(readFileSync(statePath, "utf8"));
    const localPath = path.join(target, "software-steward", "SKILL.md");
    appendFileSync(localPath, "\nlocal instruction to preserve\n");
    const localBytes = readFileSync(localPath);
    const selectedDir = path.join(target, "project-memory-steward");
    rmSync(selectedDir, { recursive: true });

    const sync = run(["--target", "claude", "--claude-dir", target, "--skill", "project-memory-steward"]);
    assert.equal(sync.status, 0, sync.stderr || sync.stdout);
    assert.ok(existsSync(path.join(selectedDir, "references", "shared-memory.md")));
    assert.deepEqual(readFileSync(localPath), localBytes);
    const after = JSON.parse(readFileSync(statePath, "utf8"));
    assert.deepEqual(after.skills, before.skills, "untouched fingerprints must not adopt local edits");
    assert.deepEqual(after.selected_skills, ["project-memory-steward"]);
    assert.equal(run(["--target", "claude", "--claude-dir", target, "--dry-run"]).status, 1,
      "a full sync must still detect the preserved local conflict");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("selected Hermes skills use nested paths and store backups OUTSIDE the scanned skills tree", () => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-selected-hermes-"));
  const target = path.join(root, "skills");
  try {
    const args = ["--target", "hermes", "--hermes-dir", target, "--skill", "project-memory-steward,project-steward"];
    assert.equal(run(args).status, 0);
    const localPath = path.join(target, "agentic-software-steward", "project-memory-steward", "SKILL.md");
    appendFileSync(localPath, "\nprevious local version\n");
    assert.equal(run(args).status, 1, "selection must not bypass conflict protection");
    assert.equal(run([...args, "--force"]).status, 0);
    assert.equal(existsSync(path.join(target, ".agentic-software-steward-backups")), false,
      "backups must never sit inside the scanned skills directory");
    const backups = externalBackupsFor(target);
    assert.ok(readdirSync(backups).some(stamp =>
      readFileSync(path.join(backups, stamp, "agentic-software-steward", "project-memory-steward", "SKILL.md"), "utf8")
        .includes("previous local version")));
    assert.equal(existsSync(path.join(target, "agentic-software-steward", "software-steward")), false);
    const before = readFileSync(path.join(target, ".agentic-software-steward-sync.json"));
    assert.equal(run([...args, "--dry-run"]).status, 0);
    assert.deepEqual(readFileSync(path.join(target, ".agentic-software-steward-sync.json")), before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("invalid selections, unsafe backup paths, and retirement combinations fail before installing anything", () => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-invalid-selection-"));
  const target = path.join(root, "skills");
  mkdirSync(target);
  try {
    for (const selection of [
      ["--skill", "no-such-skill"],
      ["--skill", "../project-steward"],
      ["--skill", "project-steward", "--retire"],
      ["--backup-dir", target],
    ]) {
      assert.equal(run(["--target", "claude", "--claude-dir", target, ...selection]).status, 1);
      assert.deepEqual(readdirSync(target), []);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("retires only manifest-listed skills, backing them up outside the destination", () => {
  const root = mkdtempSync(path.join(tmpdir(), "retire-"));
  const target = path.join(root, "skills");
  try {
    for (const name of ["release-steward", "someone-elses-skill"]) {
      mkdirSync(path.join(target, name), { recursive: true });
      writeFileSync(
        path.join(target, name, "SKILL.md"),
        `---\nname: ${name}\ndescription: stale copy.\n---\n\nold\n`,
      );
    }

    const res = run(["--target", "claude", "--claude-dir", target, "--retire"]);
    assert.equal(res.status, 0, res.stderr || res.stdout);

    assert.equal(existsSync(path.join(target, "release-steward")), false, "retired skill should be removed");
    assert.equal(existsSync(path.join(target, "someone-elses-skill")), true, "an orphan we never retired must survive");
    assert.equal(existsSync(path.join(target, ".agentic-software-steward-backups")), false);

    const backups = externalBackupsFor(target);
    const stamps = readdirSync(backups);
    assert.ok(
      stamps.some((stamp) => existsSync(path.join(backups, stamp, "release-steward", "SKILL.md"))),
      "the retired skill must be recoverable from an external backup",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Codex receives its own manual invocation policy and Claude retains its header", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-invocation-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const args = ["--target", "codex,claude", "--codex-dir", path.join(root, "codex"),
    "--claude-dir", path.join(root, "claude"), "--skill", "site-scorecard,brand-copy-steward"];
  const first = run(args);
  assert.equal(first.status, 0, first.stderr);
  const read = (target, file = "SKILL.md") =>
    readFileSync(path.join(root, target, "site-scorecard", file), "utf8");
  assert.match(read("claude"), /^disable-model-invocation: true$/m);
  assert.equal(read("codex"), read("claude").replace(/^disable-model-invocation: true\r?\n/m, ""));
  assert.match(read("codex", "agents/openai.yaml"), /^policy:\r?\n  allow_implicit_invocation: false$/m);
  const automatic = (target) => readFileSync(path.join(root, target, "brand-copy-steward", "SKILL.md"));
  assert.deepEqual(automatic("codex"), automatic("claude"));
  const again = run([...args, "--dry-run"]);
  assert.equal(again.status, 0, again.stderr);
  assert.equal(again.stdout.match(/\[unchanged\]/g)?.length, 4);
  const entry = path.join(root, "codex", "site-scorecard", "SKILL.md");
  appendFileSync(entry, "\nlocal change\n");
  const conflict = run(args);
  assert.equal(conflict.status, 1);
  assert.match(read("codex"), /local change/);
});

test("a previous Windows install upgrades safely, without assuming an untracked edit is old", (t) => {
  const outer = mkdtempSync(path.join(tmpdir(), "agentic-legacy-"));
  const root = path.join(outer, "skills");
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const args = ["--target", "codex", "--codex-dir", root, "--skill", "site-scorecard"];
  const dir = path.join(root, "site-scorecard");
  mkdirSync(dir, { recursive: true });
  const previous = "prior contents";
  const file = path.join(dir, "SKILL.md");
  const sha = (s) => createHash("sha256").update(s).digest("hex");
  const legacy = { skills: { "site-scorecard": sha("SKILL.md\t" + sha(previous)) } };
  writeFileSync(path.join(root, ".agentic-software-steward-sync.json"), "\uFEFF" + JSON.stringify(legacy));
  writeFileSync(file, previous + " with a local edit");
  assert.equal(run(args).status, 1);
  assert.match(readFileSync(file, "utf8"), /local edit/);
  writeFileSync(file, previous);
  const synced = run(args);
  assert.equal(synced.status, 0, synced.stderr);
  assert.match(synced.stdout, /\[update\] site-scorecard/);
  assert.match(run([...args, "--dry-run"]).stdout, /\[unchanged\] site-scorecard/);
});

test("a missing Codex policy fails before any manual skill is installed", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-incomplete-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const scripts = path.join(root, "scripts");
  const source = path.join(root, "agentic-software-steward", "skills", "manual");
  const dest = path.join(root, "installed");
  mkdirSync(scripts);
  mkdirSync(path.join(source, "agents"), { recursive: true });
  const script = path.join(scripts, "sync-skills.mjs");
  writeFileSync(script, readFileSync(SCRIPT));
  writeFileSync(path.join(source, "SKILL.md"),
    "---\nname: manual\ndescription: Manual.\ndisable-model-invocation: true\n---\n");
  writeFileSync(path.join(source, "agents", "openai.yaml"), "interface:\n  display_name: Manual\n");
  const result = spawnSync(process.execPath, [script, "--target", "codex", "--codex-dir", dest], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /manual invocation policy/);
  assert.equal(existsSync(dest), false);
});

test("Codex keeps its built-in .system skills while legacy backups move outside the skills tree", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-codex-system-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const target = path.join(root, "skills");
  const builtin = path.join(target, ".system", "skill-creator", "SKILL.md");
  const backup = path.join(target, ".agentic-software-steward-backups", "old", "SKILL.md");
  for (const file of [builtin, backup]) mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(builtin, "Built-in skill\n");
  writeFileSync(backup, "Old copy\n");
  const args = ["--target", "codex", "--codex-dir", target, "--skill", "project-steward"];
  const preview = run([...args, "--dry-run"]);
  assert.equal(preview.status, 0, preview.stderr);
  assert.doesNotMatch(preview.stdout, /\[hidden-collision\] \.system/);
  const sync = run(args);
  assert.equal(sync.status, 0, sync.stderr);
  assert.equal(readFileSync(builtin, "utf8"), "Built-in skill\n");
  assert.equal(existsSync(backup), false);
  const backups = externalBackupsFor(target);
  const [stamp] = readdirSync(backups);
  assert.equal(readFileSync(path.join(backups, stamp, "_evacuated", path.relative(target, backup)), "utf8"), "Old copy\n");
});

test("legacy in-tree dot-folder SKILL.md collisions (.agentic-software-steward-backups and .archive) are evacuated non-destructively", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-evacuate-"));
  const target = path.join(root, "skills");
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const args = ["--target", "hermes", "--hermes-dir", target, "--skill", "software-steward,lean-product-architect"];
  assert.equal(run(args).status, 0);

  // Simulate legacy in-tree backup and .archive dot-folders containing colliding SKILL.md files.
  const inTreeBackup = path.join(target, ".agentic-software-steward-backups", "2026-12-12", "agentic-software-steward", "software-steward");
  const inTreeArchive = path.join(target, ".archive", "retired-helper");
  mkdirSync(inTreeBackup, { recursive: true });
  mkdirSync(inTreeArchive, { recursive: true });
  writeFileSync(path.join(inTreeBackup, "SKILL.md"), "---\nname: software-steward\ndescription: Old colliding copy.\n---\nold\n");
  writeFileSync(path.join(inTreeArchive, "SKILL.md"), "---\nname: retired-helper\ndescription: Archived skill.\n---\narchived\n");

  const reportBefore = run(["--report", "--hermes-dir", target]);
  assert.match(reportBefore.stdout, /AMBIGUOUS COLLISIONS \(1\): software-steward/);

  // Re-running sync even when active skills are unchanged evacuates the hidden collisions.
  const repaired = run(args);
  assert.equal(repaired.status, 0, repaired.stderr || repaired.stdout);
  assert.match(repaired.stdout, /evacuated hidden collision dir\(s\): \.agentic-software-steward-backups, \.archive/);
  assert.equal(existsSync(path.join(target, ".agentic-software-steward-backups")), false);
  assert.equal(existsSync(path.join(target, ".archive")), false);

  const backups = externalBackupsFor(target);
  const stamps = readdirSync(backups);
  assert.ok(stamps.some((s) => existsSync(path.join(backups, s, "_evacuated", ".archive", "retired-helper", "SKILL.md"))));
  assert.ok(stamps.some((s) => existsSync(path.join(backups, s, "_evacuated", ".agentic-software-steward-backups", "2026-12-12", "agentic-software-steward", "software-steward", "SKILL.md"))));

  const reportAfter = run(["--report", "--hermes-dir", target]);
  assert.match(reportAfter.stdout, /0 ambiguous skill-name collisions/);
});

test("git commit ancestry blocks silent downgrades from an older checkout until --allow-downgrade or --force is given", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-downgrade-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = path.join(root, "repo");
  const dest = path.join(root, "dest", "skills");
  mkdirSync(path.join(repo, "scripts"), { recursive: true });
  mkdirSync(path.join(repo, "agentic-software-steward", "skills", "demo"), { recursive: true });
  cpSync(SCRIPT, path.join(repo, "scripts", "sync-skills.mjs"));

  const git = (...gitArgs) => {
    const r = spawnSync("git", ["-C", repo, ...gitArgs], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr || r.stdout);
    return r.stdout.trim();
  };
  git("init");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "Tester");

  const skillMd = path.join(repo, "agentic-software-steward", "skills", "demo", "SKILL.md");
  writeFileSync(skillMd, "---\nname: demo\ndescription: v1.\n---\nversion 1\n");
  git("add", ".");
  git("commit", "-m", "v1");
  const v1 = git("rev-parse", "HEAD");

  writeFileSync(skillMd, "---\nname: demo\ndescription: v2.\n---\nversion 2\n");
  git("add", ".");
  git("commit", "-m", "v2");
  const v2 = git("rev-parse", "HEAD");

  const runRepo = (extraArgs) =>
    spawnSync(process.execPath, [path.join(repo, "scripts", "sync-skills.mjs"), "--target", "claude", "--claude-dir", dest, ...extraArgs], {
      encoding: "utf8",
    });

  // Install v2 first.
  const installV2 = runRepo([]);
  assert.equal(installV2.status, 0, installV2.stderr || installV2.stdout);
  assert.equal(JSON.parse(readFileSync(path.join(dest, ".agentic-software-steward-sync.json"), "utf8")).source_commit, v2);

  // Check out older commit v1 and attempt an ordinary sync: must be refused!
  git("checkout", "--quiet", v1);
  const downgradeAttempt = runRepo([]);
  assert.equal(downgradeAttempt.status, 1);
  assert.match(downgradeAttempt.stderr, /Refusing to overwrite installed skills synced from/);
  assert.match(readFileSync(path.join(dest, "demo", "SKILL.md"), "utf8"), /version 2/);

  // Explicit --allow-downgrade permits controlled rollback while backing up v2 externally.
  const rollback = runRepo(["--allow-downgrade"]);
  assert.equal(rollback.status, 0, rollback.stderr || rollback.stdout);
  assert.match(readFileSync(path.join(dest, "demo", "SKILL.md"), "utf8"), /version 1/);
  assert.equal(JSON.parse(readFileSync(path.join(dest, ".agentic-software-steward-sync.json"), "utf8")).source_commit, v1);
});

test("personal-slim profile installs curated personal skills, retires business-only skills externally, and preserves third-party extras", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-personal-slim-"));
  const dest = path.join(root, "codex-skills");
  t.after(() => rmSync(root, { recursive: true, force: true }));

  // First install full suite + one third-party extra skill.
  assert.equal(run(["--target", "codex", "--codex-dir", dest]).status, 0);
  mkdirSync(path.join(dest, "custom-third-party"), { recursive: true });
  writeFileSync(path.join(dest, "custom-third-party", "SKILL.md"), "---\nname: custom-third-party\ndescription: keep me.\n---\n");
  assert.equal(existsSync(path.join(dest, "brand-copy-steward", "SKILL.md")), true);

  // Switch destination to personal-slim with --retire.
  const slim = run(["--target", "codex", "--codex-dir", dest, "--profile", "personal-slim", "--retire"]);
  assert.equal(slim.status, 0, slim.stderr || slim.stdout);
  assert.equal(existsSync(path.join(dest, "software-steward", "SKILL.md")), true);
  assert.equal(existsSync(path.join(dest, "frontend-design", "SKILL.md")), true);
  assert.equal(existsSync(path.join(dest, "motion-design-engineering", "SKILL.md")), true);
  assert.equal(existsSync(path.join(dest, "remotion-video", "SKILL.md")), true);
  assert.equal(existsSync(path.join(dest, "brand-copy-steward")), false, "business-only skill must retire from personal-slim");
  assert.equal(existsSync(path.join(dest, "local-client-prospector")), false);
  assert.equal(existsSync(path.join(dest, "custom-third-party", "SKILL.md")), true, "third-party skill must remain untouched");
  const state = JSON.parse(readFileSync(path.join(dest, ".agentic-software-steward-sync.json"), "utf8"));
  assert.equal(state.profile, "personal-slim");
});

test("hermes-profile target installs flat core suite plus client-website-delivery", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "agentic-hermes-profile-"));
  const dest = path.join(root, "skills");
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const res = run(["--target", "hermes-profile", "--hermes-profile-dir", dest, "--profile", "hermes-os", "--retire"]);
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.equal(existsSync(path.join(dest, "software-steward", "SKILL.md")), true);
  assert.equal(existsSync(path.join(dest, "client-website-delivery", "SKILL.md")), true);
  assert.equal(existsSync(path.join(dest, "client-website-delivery", "references", "static-site-preview-verification.md")), true);
});

