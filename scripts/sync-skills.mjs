#!/usr/bin/env node
/**
 * Cross-platform skill sync for every execution context that runs this suite.
 *
 * Shared by the Windows updater and the CLI. Fingerprint every skill
 * directory, keep a state file at each destination, refuse to clobber a
 * locally edited skill without --force, refuse silent downgrades from an older
 * git revision without --allow-downgrade or --force, and store all backups and
 * staging trees OUTSIDE the scanned skills directory so recursive resolvers
 * (such as Hermes locate_skill) never encounter duplicate SKILL.md collisions.
 *
 * Orphans are left installed, with one deliberate exception: a skill named in
 * retired-skills.json is a skill the suite removed on purpose, usually because
 * something replaced it. Leaving those behind is how a host ends up answering
 * with both the retired skill and its replacement, so --retire backs them up
 * outside the destination and removes them. Only manifest-listed names are ever
 * deleted from the active destination.
 *
 * Zero dependencies on purpose: this repo has no package.json and must stay
 * runnable with a bare `node scripts/sync-skills.mjs`.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STATE_FILE = ".agentic-software-steward-sync.json";
const BACKUP_NAMESPACE = ".agentic-software-steward-backups";
const HEX_SHA = /^[0-9a-f]{40}$/i;

function readRetired(repoRoot) {
  const manifest = path.join(repoRoot, "agentic-software-steward", "retired-skills.json");
  if (!existsSync(manifest)) return [];
  try {
    return JSON.parse(readFileSync(manifest, "utf8")).retired ?? [];
  } catch {
    return [];
  }
}

function matchesRetired(key, name) {
  return key === name || key.endsWith(`/${name}`);
}

const PERSONAL_SLIM_SKILLS = new Set([
  "100-year-copywriting-engine",
  "ai-writing-audit",
  "creative-director",
  "diagnosing-bugs",
  "evidence-before-completion",
  "exponential-strategy",
  "frontend-design",
  "grill-me",
  "grilling",
  "lean-product-architect",
  "motion-design-engineering",
  "remotion-video",
  "security-data-safety",
  "senior-architect",
  "software-steward",
]);

const PROFILES = {
  "hermes-os": null,
  full: null,
  "personal-slim": PERSONAL_SLIM_SKILLS,
};

const TARGETS = {
  codex: {
    label: "Codex CLI",
    sources: [{ root: "agentic-software-steward/skills", prefix: "" }],
    defaultDir: () => path.join(os.homedir(), ".codex", "skills"),
    envVar: "CODEX_SKILLS_DIR",
    restartHint: "Restart Codex to pick up changed skills.",
  },
  claude: {
    label: "Claude Code CLI",
    sources: [{ root: "agentic-software-steward/skills", prefix: "" }],
    defaultDir: () => path.join(os.homedir(), ".claude", "skills"),
    envVar: "CLAUDE_SKILLS_DIR",
    restartHint: "Start a new Claude Code session to pick up changed skills.",
  },
  hermes: {
    label: "Hermes runtime",
    sources: [
      { root: "agentic-software-steward/skills", prefix: "agentic-software-steward" },
      { root: "hermes-runtime-skills", prefix: "" },
    ],
    defaultDir: () => null,
    envVar: "HERMES_SKILLS_DIR",
    restartHint: "The Hermes runtime tree is not version controlled; a reinstall wipes it. Re-run this after any Hermes update.",
  },
  "hermes-profile": {
    label: "Hermes profile",
    sources: [
      { root: "agentic-software-steward/skills", prefix: "" },
      { root: "hermes-runtime-skills/software-development", prefix: "" },
    ],
    defaultDir: () => null,
    envVar: "HERMES_PROFILE_SKILLS_DIR",
    restartHint: "Hermes profile skills updated.",
  },
};

function parseArgs(argv) {
  const args = {
    targets: [],
    skills: [],
    dryRun: false,
    force: false,
    allowDowngrade: false,
    report: false,
    retire: false,
    repoRoot: DEFAULT_REPO_ROOT,
    recordRepoRoot: null,
    backupDir: null,
    profile: "hermes-os",
    dirs: {},
    extraRoots: [],
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${arg}`);
      return argv[++i];
    };
    if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--force") args.force = true;
    else if (arg === "--allow-downgrade") args.allowDowngrade = true;
    else if (arg === "--report") args.report = true;
    else if (arg === "--retire") args.retire = true;
    else if (arg === "--profile") args.profile = next().trim();
    else if (arg === "--repo-root") args.repoRoot = path.resolve(next());
    else if (arg === "--record-repo-root") args.recordRepoRoot = path.resolve(next());
    else if (arg === "--backup-dir") args.backupDir = path.resolve(next());
    else if (arg === "--target") args.targets.push(...next().split(",").map((t) => t.trim()));
    else if (arg === "--skill") args.skills.push(...next().split(",").map((s) => s.trim()));
    else if (arg === "--codex-dir") args.dirs.codex = next();
    else if (arg === "--claude-dir") args.dirs.claude = next();
    else if (arg === "--hermes-dir") args.dirs.hermes = next();
    else if (arg === "--hermes-profile-dir") args.dirs["hermes-profile"] = next();
    else if (arg === "--extra-root") args.extraRoots.push(next());
    else if (arg === "--help" || arg === "-h") args.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!Object.hasOwn(PROFILES, args.profile)) {
    throw new Error(`Unknown profile "${args.profile}". Known: ${Object.keys(PROFILES).join(", ")}`);
  }
  if (args.targets.length === 0 || args.targets.includes("all")) {
    args.targets = ["codex", "claude", "hermes"];
  }
  for (const target of args.targets) {
    if (!TARGETS[target]) throw new Error(`Unknown target "${target}". Known: ${Object.keys(TARGETS).join(", ")}, all`);
  }
  if (args.skills.some((name) => !name || name.includes("/") || name.includes("\\"))) {
    throw new Error("--skill requires one or more skill directory names, without paths.");
  }
  if (args.skills.length && args.retire) throw new Error("--skill cannot be combined with --retire.");
  return args;
}

function resolveDir(target, args) {
  const explicit = args.dirs[target];
  if (explicit) return path.resolve(explicit);
  const fromEnv = process.env[TARGETS[target].envVar];
  if (fromEnv) return path.resolve(fromEnv);
  const fallback = TARGETS[target].defaultDir();
  return fallback ? path.resolve(fallback) : null;
}

/**
 * Backups and temporary staging directories MUST live outside the scanned
 * skills directory. Hermes recursively indexes SKILL.md across dot-subfolders
 * and refuses ambiguous matches if a backup lives under the skills root.
 */
function resolveBackupBase(targetDir, args) {
  const resolvedTarget = path.resolve(targetDir);
  const configured = args.backupDir || process.env.SKILL_SYNC_BACKUP_DIR;
  const base = configured
    ? path.resolve(configured, path.basename(resolvedTarget))
    : path.join(path.dirname(resolvedTarget), BACKUP_NAMESPACE, path.basename(resolvedTarget));
  if (base === resolvedTarget || base.startsWith(resolvedTarget + path.sep)) {
    throw new Error(`Backup directory must be outside the scanned skills destination: ${base}`);
  }
  return base;
}

function tryRemoveEmptyDir(dir) {
  try {
    if (existsSync(dir) && readdirSync(dir).length === 0) rmdirSync(dir);
  } catch {
    // Ignore concurrent or non-empty cleanup errors.
  }
}

function readGitRefFromFs(repoRoot) {
  try {
    const dotGit = path.join(repoRoot, ".git");
    if (!existsSync(dotGit)) return null;
    let gitDir = dotGit;
    let commonDir = dotGit;
    if (statSync(dotGit).isFile()) {
      const pointer = readFileSync(dotGit, "utf8").trim();
      const match = /^gitdir:\s*(.+)$/i.exec(pointer);
      if (!match) return null;
      gitDir = path.resolve(repoRoot, match[1].trim());
      const commonFile = path.join(gitDir, "commondir");
      commonDir = existsSync(commonFile)
        ? path.resolve(gitDir, readFileSync(commonFile, "utf8").trim())
        : path.resolve(gitDir, "..", "..");
    }
    const headText = readFileSync(path.join(gitDir, "HEAD"), "utf8").trim();
    if (HEX_SHA.test(headText)) return headText.toLowerCase();
    const refMatch = /^ref:\s*(.+)$/.exec(headText);
    if (!refMatch) return null;
    const ref = refMatch[1].trim();
    for (const base of [gitDir, commonDir]) {
      const refPath = path.join(base, ...ref.split("/"));
      if (existsSync(refPath)) {
        const sha = readFileSync(refPath, "utf8").trim();
        if (HEX_SHA.test(sha)) return sha.toLowerCase();
      }
    }
    const packed = path.join(commonDir, "packed-refs");
    if (existsSync(packed)) {
      for (const line of readFileSync(packed, "utf8").split(/\r?\n/)) {
        if (!line || line.startsWith("#") || line.startsWith("^")) continue;
        const [sha, name] = line.trim().split(/\s+/);
        if (name === ref && HEX_SHA.test(sha)) return sha.toLowerCase();
      }
    }
  } catch {
    return null;
  }
  return null;
}

function readRepoCommit(repoRoot) {
  const envCommit = process.env.SKILL_SYNC_SOURCE_COMMIT?.trim();
  if (envCommit && HEX_SHA.test(envCommit)) return envCommit.toLowerCase();
  try {
    const rev = spawnSync("git", ["-C", repoRoot, "rev-parse", "HEAD"], { encoding: "utf8" });
    if (rev.status === 0 && HEX_SHA.test(rev.stdout.trim())) {
      return rev.stdout.trim().toLowerCase();
    }
  } catch {
    // Fall back to direct .git reading below.
  }
  return readGitRefFromFs(repoRoot);
}

function checkCommitRelation(repoRoot, savedCommit, currentCommit) {
  if (!savedCommit || !currentCommit || !HEX_SHA.test(savedCommit) || !HEX_SHA.test(currentCommit)) {
    return "unchecked";
  }
  if (savedCommit.toLowerCase() === currentCommit.toLowerCase()) return "same";
  try {
    const probe = spawnSync("git", ["-C", repoRoot, "rev-parse", "--git-dir"], { encoding: "utf8" });
    if (probe.status !== 0) return "unchecked";
    const forward = spawnSync("git", ["-C", repoRoot, "merge-base", "--is-ancestor", savedCommit, currentCommit], {
      encoding: "utf8",
    });
    if (forward.status === 0) return "descendant";
    const backward = spawnSync("git", ["-C", repoRoot, "merge-base", "--is-ancestor", currentCommit, savedCommit], {
      encoding: "utf8",
    });
    return backward.status === 0 ? "downgrade" : "diverged";
  } catch {
    return "unchecked";
  }
}

/** Every non-hidden directory containing SKILL.md, keyed by its path relative to root. */
function discoverSkills(root) {
  const found = new Map();
  if (!existsSync(root)) return found;
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    if (entries.some((entry) => entry.isFile() && entry.name === "SKILL.md")) {
      const relative = path.relative(root, dir).split(path.sep).join("/");
      if (relative) found.set(relative, dir);
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
      walk(path.join(dir, entry.name));
    }
  };
  walk(root);
  return found;
}

function countSkillMdsRecursive(dir) {
  let count = 0;
  const walk = (current) => {
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isFile() && entry.name === "SKILL.md") count += 1;
      else if (entry.isDirectory()) walk(full);
    }
  };
  walk(dir);
  return count;
}

/**
 * Hidden dot-directories inside a destination (such as legacy
 * .agentic-software-steward-backups, .archive, or .curator_backups) are still
 * traversed by recursive skill resolvers like Hermes and cause ambiguous-skill
 * errors whenever they contain SKILL.md files.
 */
function discoverHiddenCollisions(targetDir, target) {
  if (!existsSync(targetDir)) return [];
  const collisions = [];
  const walk = (current) => {
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      // Codex owns the built-in skills under its top-level .system directory.
      if (target === "codex" && current === targetDir && entry.name.toLowerCase() === ".system") continue;
      const full = path.join(current, entry.name);
      const isHiddenOrBackup = entry.name.startsWith(".") || /\.(bak|backup|orig)$/i.test(entry.name);
      if (isHiddenOrBackup) {
        const skillCount = countSkillMdsRecursive(full);
        if (skillCount > 0 || entry.name === BACKUP_NAMESPACE) {
          const relName = path.relative(targetDir, full).split(path.sep).join("/");
          collisions.push({ name: relName, dir: full, skillCount });
        }
        continue;
      }
      walk(full);
    }
  };
  walk(targetDir);
  return collisions;
}

function parseSkillName(skillMdPath) {
  try {
    const text = readFileSync(skillMdPath, "utf8");
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)?.[1];
    const match = header ? /^name:\s*([^\r\n]+)$/m.exec(header) : null;
    if (match) return match[1].trim().replace(/^["']|["']$/g, "");
  } catch {
    // Fall back to parent directory name.
  }
  return path.basename(path.dirname(skillMdPath));
}

/**
 * Scan the entire destination INCLUDING dot-directories, matching Hermes's
 * recursive skill discovery. Two non-identical SKILL.md files sharing a name
 * in the same root will be rejected by Hermes as ambiguous.
 */
function findRecursiveSkillCollisions(root) {
  if (!existsSync(root)) return [];
  const byName = new Map();
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && entry.name === "SKILL.md") {
        const name = parseSkillName(full);
        const sha = createHash("sha256").update(readFileSync(full)).digest("hex");
        if (!byName.has(name)) byName.set(name, []);
        byName.get(name).push({ path: full, sha });
      } else if (entry.isDirectory()) {
        walk(full);
      }
    }
  };
  walk(root);
  const collisions = [];
  for (const [name, items] of [...byName.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const uniqueShas = new Set(items.map((item) => item.sha));
    if (items.length > 1 && uniqueShas.size > 1) {
      collisions.push({ name, paths: items.map((item) => path.relative(root, item.path).split(path.sep).join("/")) });
    }
  }
  return collisions;
}

function fingerprint(dir, entry, legacy = false) {
  if (!existsSync(dir)) return null;
  const hash = createHash("sha256");
  const files = [];
  const walk = (current) => {
    for (const item of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(current, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.isFile()) files.push(full);
    }
  };
  walk(dir);
  files.sort();
  const rows = [];
  for (const file of files) {
    const key = path.relative(dir, file).split(path.sep).join("/");
    const bytes = key === "SKILL.md" && entry !== undefined ? entry : readFileSync(file);
    if (legacy) {
      rows.push(key + "\t" + createHash("sha256").update(bytes).digest("hex"));
    } else {
      hash.update(key);
      hash.update(bytes);
    }
  }
  if (legacy) hash.update(rows.sort((a, b) => a.localeCompare(b, "en-US", { sensitivity: "base" })).join("\n"));
  return hash.digest("hex");
}

function codexEntry(dir) {
  const text = readFileSync(path.join(dir, "SKILL.md"), "utf8");
  const header = /^---\r?\n([\s\S]*?\r?\n)---(?:\r?\n|$)/.exec(text)?.[1];
  if (!header || /^name: ([^\r\n]+)$/m.exec(header)?.[1] !== path.basename(dir) || !/^description: .+$/m.test(header)) {
    throw new Error("Missing or mismatched SKILL.md metadata in " + dir);
  }
  const manual = /^disable-model-invocation: true\r?\n/m;
  const policy = readFileSync(path.join(dir, "agents", "openai.yaml"), "utf8");
  const explicit = /^policy:\s*\r?\n  allow_implicit_invocation: false$/m.test(policy);
  const directives = header.match(/^disable-model-invocation:/gm) ?? [];
  if (manual.test(header) !== explicit || directives.length !== Number(explicit)) {
    throw new Error("Check manual invocation policy in " + dir);
  }
  return text.replace(header, () => header.replace(manual, ""));
}

function readFullState(targetDir) {
  const statePath = path.join(targetDir, STATE_FILE);
  if (!existsSync(statePath)) return { skills: {}, source_commit: null };
  try {
    const parsed = JSON.parse(readFileSync(statePath, "utf8").replace(/^\uFEFF/, ""));
    return {
      skills: parsed.skills ?? {},
      source_commit: typeof parsed.source_commit === "string" ? parsed.source_commit : null,
    };
  } catch {
    return { skills: {}, source_commit: null };
  }
}

function readState(targetDir) {
  return readFullState(targetDir).skills;
}

function classify(name, sourceDir, destDir, saved, entry) {
  const sourceFp = fingerprint(sourceDir, entry);
  const destFp = fingerprint(destDir);
  if (destFp === null) return { action: "add", sourceFp, destFp };
  if (destFp === sourceFp) return { action: "unchanged", sourceFp, destFp };
  if (Object.prototype.hasOwnProperty.call(saved, name)) {
    const untouched = saved[name] === destFp ||
      (entry !== undefined && saved[name] === fingerprint(destDir, undefined, true));
    return { action: untouched ? "update" : "conflict", sourceFp, destFp };
  }
  return { action: "unknown-drift", sourceFp, destFp };
}

function syncTarget(target, args) {
  const config = TARGETS[target];
  const targetDir = resolveDir(target, args);
  const repoRoot = args.repoRoot;

  if (!targetDir) {
    return {
      target,
      skipped: true,
      reason:
        `No destination for ${config.label}. Pass --${target}-dir <path> or set ${config.envVar}. ` +
        "This path is machine-specific and is never guessed.",
    };
  }
  // Validate backup location upfront before writing anything.
  resolveBackupBase(targetDir, args);

  const allSuiteSkills = new Map();
  for (const source of config.sources) {
    const sourceRoot = path.join(repoRoot, source.root);
    if (!existsSync(sourceRoot)) {
      return { target, skipped: true, reason: `Source ${source.root} not found in ${repoRoot}.` };
    }
    for (const [name, sourceDir] of discoverSkills(sourceRoot)) {
      const targetName = [source.prefix, name].filter(Boolean).join("/");
      if (allSuiteSkills.has(targetName)) {
        throw new Error(`Duplicate skill destination for ${target}: ${targetName}`);
      }
      allSuiteSkills.set(targetName, sourceDir);
    }
  }
  if (allSuiteSkills.size === 0) {
    return { target, skipped: true, reason: "No SKILL.md directories under the configured sources." };
  }

  const profileAllowlist = PROFILES[args.profile];
  const skills = new Map();
  const profileExcludedNames = new Set();
  for (const [targetName, sourceDir] of allSuiteSkills) {
    const leafName = path.posix.basename(targetName);
    if (profileAllowlist && !profileAllowlist.has(leafName)) {
      profileExcludedNames.add(targetName);
    } else {
      skills.set(targetName, sourceDir);
    }
  }

  const fullState = readFullState(targetDir);
  const saved = fullState.skills;
  const currentCommit = readRepoCommit(repoRoot);
  const commitRelation = checkCommitRelation(repoRoot, fullState.source_commit, currentCommit);

  const plan = [];
  for (const name of args.skills) {
    if (![...skills.keys()].some((key) => path.posix.basename(key) === name)) {
      throw new Error(`Unknown skill "${name}" for ${config.label}; nothing was written.`);
    }
  }
  for (const [name, sourceDir] of [...skills].sort()) {
    if (args.skills.length && !args.skills.includes(path.posix.basename(name))) continue;
    const destDir = path.join(targetDir, ...name.split("/"));
    const entry = target === "codex" ? codexEntry(sourceDir) : undefined;
    plan.push({ name, sourceDir, destDir, entry, ...classify(name, sourceDir, destDir, saved, entry) });
  }

  const retiredManifest = [
    ...readRetired(repoRoot),
    ...[...profileExcludedNames].map((name) => ({ name: path.posix.basename(name), replacedBy: `${args.profile} profile` })),
  ];
  const installedElsewhere = Object.keys(saved).filter((name) => !skills.has(name));
  const retired = [];
  for (const entry of retiredManifest) {
    const candidates = new Set(installedElsewhere.filter((key) => matchesRetired(key, entry.name)));
    if (existsSync(path.join(targetDir, entry.name))) candidates.add(entry.name);
    for (const key of candidates) {
      if (existsSync(path.join(targetDir, ...key.split("/")))) {
        retired.push({ ...entry, key, dir: path.join(targetDir, ...key.split("/")) });
      }
    }
  }
  const hiddenCollisions = discoverHiddenCollisions(targetDir, target);
  const hiddenCollisionKeys = new Set(hiddenCollisions.map((c) => c.name));
  const retiredKeys = new Set(retired.map((r) => r.key));
  const orphans = installedElsewhere
    .filter((name) => !retiredKeys.has(name) && !hiddenCollisionKeys.has(name))
    .filter((name) => existsSync(path.join(targetDir, ...name.split("/"))));
  const blocked = plan.filter((item) => item.action === "conflict" || item.action === "unknown-drift");
  const changed = plan.filter((item) => item.action !== "unchanged");
  const downgradeBlocked =
    (commitRelation === "downgrade" || commitRelation === "diverged") &&
    changed.some((item) => item.action === "update") &&
    !args.force &&
    !args.allowDowngrade
      ? { savedCommit: fullState.source_commit, currentCommit, relation: commitRelation }
      : null;

  return {
    target,
    label: config.label,
    targetDir,
    currentCommit,
    savedCommit: fullState.source_commit,
    commitRelation,
    downgradeBlocked,
    hiddenCollisions,
    plan,
    orphans,
    retired,
    blocked,
    changed,
    restartHint: config.restartHint,
  };
}

function applyTarget(result, args) {
  const { targetDir, changed, hiddenCollisions = [] } = result;
  const retiring = args.retire ? (result.retired ?? []) : [];
  if (changed.length === 0 && retiring.length === 0 && hiddenCollisions.length === 0) {
    const remaining = findRecursiveSkillCollisions(targetDir);
    if (remaining.length > 0) {
      throw new Error(
        `Ambiguous duplicate SKILL.md names remain inside ${targetDir}: ` +
          remaining.map((c) => `${c.name} (${c.paths.join(", ")})`).join("; "),
      );
    }
    return { backupDir: null, retired: [], evacuated: [] };
  }

  mkdirSync(targetDir, { recursive: true });
  const backupBase = resolveBackupBase(targetDir, args);
  mkdirSync(backupBase, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(backupBase, stamp);
  let usedBackup = false;

  // Stage outside targetDir on the same parent filesystem so atomic renames work
  // without ever placing temporary SKILL.md trees inside targetDir.
  const stage = changed.length ? mkdtempSync(path.join(backupBase, ".stage-")) : null;
  const staged = (item) => path.join(stage, ...item.name.split("/"));
  try {
    for (const item of changed) {
      cpSync(item.sourceDir, staged(item), { recursive: true });
      if (item.entry !== undefined) writeFileSync(path.join(staged(item), "SKILL.md"), item.entry);
      if (fingerprint(staged(item)) !== item.sourceFp) throw new Error("Incomplete stage for " + item.name);
    }
    for (const item of changed) {
      if (existsSync(item.destDir)) {
        const backupPath = path.join(backupDir, ...item.name.split("/"));
        mkdirSync(path.dirname(backupPath), { recursive: true });
        renameSync(item.destDir, backupPath);
        usedBackup = true;
      }
      mkdirSync(path.dirname(item.destDir), { recursive: true });
      renameSync(staged(item), item.destDir);
    }
  } finally {
    if (stage && existsSync(stage)) rmSync(stage, { recursive: true, force: true });
  }

  for (const entry of retiring) {
    const backupPath = path.join(backupDir, ...entry.key.split("/"));
    mkdirSync(path.dirname(backupPath), { recursive: true });
    renameSync(entry.dir, backupPath);
    usedBackup = true;
  }

  const evacuated = [];
  for (const collision of hiddenCollisions) {
    if (!existsSync(collision.dir)) continue;
    const evacPath = path.join(backupDir, "_evacuated", ...collision.name.split("/"));
    mkdirSync(path.dirname(evacPath), { recursive: true });
    renameSync(collision.dir, evacPath);
    evacuated.push(collision.name);
    usedBackup = true;
  }

  const skills = args.skills.length ? { ...readState(targetDir) } : {};
  for (const item of result.plan) skills[item.name] = fingerprint(item.destDir);
  if (!args.skills.length) {
    for (const name of result.orphans) skills[name] = fingerprint(path.join(targetDir, ...name.split("/")));
  }
  const recordedRoot = args.recordRepoRoot ?? args.repoRoot;
  const statePayload = {
    version: 1,
    repo_root: recordedRoot,
    profile: args.profile,
    ...(result.currentCommit ? { source_commit: result.currentCommit } : result.savedCommit ? { source_commit: result.savedCommit } : {}),
    synced_at: new Date().toISOString(),
    ...(args.skills.length ? { selected_skills: args.skills } : {}),
    skills,
  };
  writeFileSync(path.join(targetDir, STATE_FILE), `${JSON.stringify(statePayload, null, 2)}\n`);

  if (!usedBackup) {
    tryRemoveEmptyDir(backupBase);
    tryRemoveEmptyDir(path.dirname(backupBase));
  }

  const remaining = findRecursiveSkillCollisions(targetDir);
  if (remaining.length > 0) {
    throw new Error(
      `Ambiguous duplicate SKILL.md names remain inside ${targetDir}: ` +
        remaining.map((c) => `${c.name} (${c.paths.join(", ")})`).join("; "),
    );
  }

  return { backupDir: usedBackup ? backupDir : null, retired: retiring.map((e) => e.key), evacuated };
}

function report(args) {
  console.log("Skill reachability — what each execution context can actually load\n");
  const roots = [];
  for (const target of Object.keys(TARGETS)) {
    const dir = resolveDir(target, args);
    roots.push({ label: TARGETS[target].label, dir, kind: "target" });
  }
  for (const spec of args.extraRoots) {
    const [label, dir] = spec.includes("=") ? [spec.slice(0, spec.indexOf("=")), spec.slice(spec.indexOf("=") + 1)] : [spec, spec];
    roots.push({ label, dir: path.resolve(dir), kind: "extra" });
  }

  for (const root of roots) {
    if (!root.dir) {
      console.log(`${root.label}: no path configured (pass --hermes-dir or set HERMES_SKILLS_DIR)`);
      continue;
    }
    if (!existsSync(root.dir)) {
      console.log(`${root.label}: ${root.dir}\n   MISSING — nothing loadable here`);
      continue;
    }
    const skills = [...discoverSkills(root.dir).keys()].sort();
    const collisions = findRecursiveSkillCollisions(root.dir);
    console.log(`${root.label}: ${root.dir}\n   ${skills.length} skill(s)${skills.length ? `: ${skills.join(", ")}` : ""}`);
    if (collisions.length > 0) {
      console.log(`   AMBIGUOUS COLLISIONS (${collisions.length}): ${collisions.map((c) => `${c.name} -> [${c.paths.join(", ")}]`).join("; ")}`);
    } else {
      console.log("   0 ambiguous skill-name collisions");
    }
  }
  console.log(
    "\nA skill is only loadable by a context whose directory contains it without duplicate-name collisions.",
  );
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(String(error.message ?? error));
    process.exitCode = 1;
    return;
  }

  if (args.help) {
    console.log(
      "Usage: node scripts/sync-skills.mjs [--target codex,claude,hermes|all] [--skill name,...] [--dry-run] [--force] [--allow-downgrade] [--retire]\n" +
        "       node scripts/sync-skills.mjs --report [--extra-root Label=/path]\n\n" +
        "Options: --repo-root <path> --record-repo-root <path> --backup-dir <path>\n" +
        "Destinations: --codex-dir / --claude-dir / --hermes-dir, or CODEX_SKILLS_DIR /\n" +
        "CLAUDE_SKILLS_DIR / HERMES_SKILLS_DIR. Hermes has no default and must be given one.",
    );
    return;
  }

  if (args.report) {
    report(args);
    return;
  }

  let results;
  try {
    results = args.targets.map((target) => syncTarget(target, args));
  } catch (error) {
    console.error(String(error.message ?? error));
    process.exitCode = 1;
    return;
  }
  let blockedAnywhere = false;

  for (const result of results) {
    console.log(`\n=== ${TARGETS[result.target].label} ===`);
    if (result.skipped) {
      if (args.targets.length === 1) process.exitCode = 1;
      console.log(`skipped: ${result.reason}`);
      continue;
    }
    console.log(`destination: ${result.targetDir}`);
    if (result.currentCommit) console.log(`source commit: ${result.currentCommit}`);
    for (const item of result.plan) console.log(`  [${item.action}] ${item.name}`);
    for (const entry of result.retired ?? []) {
      const fix = entry.replacedBy ? `replaced by ${entry.replacedBy}` : "removed from the suite";
      console.log(`  [retired] ${entry.key} (${fix}; run with --retire to back up and remove)`);
    }
    for (const collision of result.hiddenCollisions ?? []) {
      console.log(
        `  [hidden-collision] ${collision.name} (${collision.skillCount} SKILL.md file(s) inside scanned destination; will relocate outside skills tree)`,
      );
    }
    for (const orphan of result.orphans) {
      console.log(`  [orphan] ${orphan} (left installed; no longer in the source suite)`);
    }

    if (result.downgradeBlocked) {
      blockedAnywhere = true;
      console.error(
        `\nRefusing to overwrite installed skills synced from ${result.downgradeBlocked.savedCommit} ` +
          `with ${result.downgradeBlocked.currentCommit} (${result.downgradeBlocked.relation}).\n` +
          "Reconcile or pull the source repository first, or pass --allow-downgrade / --force for an intentional rollback.",
      );
      continue;
    }

    if (result.blocked.length > 0 && !args.force) {
      blockedAnywhere = true;
      console.error(
        `\nRefusing to overwrite locally changed or unrecognised skills: ${result.blocked
          .map((item) => item.name)
          .join(", ")}.\nReview the differences and promote intended changes into this repo, then re-run.` +
          "\nUse --force only for a deliberate replacement; the existing copies are backed up outside the skills tree first.",
      );
      continue;
    }

    if (args.dryRun) {
      console.log("\ndry run — nothing was written.");
      continue;
    }

    const { backupDir, retired, evacuated } = applyTarget(result, args);
    console.log(`\nsynced ${result.changed.length} skill(s).`);
    if (retired?.length) console.log(`retired and removed: ${retired.join(", ")}`);
    if (evacuated?.length) console.log(`evacuated hidden collision dir(s): ${evacuated.join(", ")}`);
    if (backupDir) console.log(`replaced/evacuated copies backed up outside skills tree to: ${backupDir}`);
    if (!args.retire && result.retired?.length) {
      console.log(`still installed: ${result.retired.map((e) => e.key).join(", ")} — re-run with --retire to remove`);
    }
    console.log(result.restartHint);
  }

  if (blockedAnywhere) process.exitCode = 1;
}

main();
