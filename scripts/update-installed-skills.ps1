param(
  [string]$RepoRoot,
  [string]$CodexSkillsDir,
  [switch]$NoPull,
  [switch]$DryRun,
  [switch]$Force
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version 2.0

if (-not $RepoRoot -or $RepoRoot.Trim() -eq "") {
  $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
  $RepoRoot = Resolve-Path (Join-Path $scriptDir "..")
}

if (-not $CodexSkillsDir -or $CodexSkillsDir.Trim() -eq "") {
  $CodexSkillsDir = Join-Path $env:USERPROFILE ".codex\skills"
}

$RepoRoot = (Resolve-Path -LiteralPath $RepoRoot).Path
$sourceSkillsDir = Join-Path $RepoRoot "agentic-software-steward\skills"
if (-not (Test-Path -LiteralPath $sourceSkillsDir)) {
  throw "Missing skill source directory: $sourceSkillsDir"
}

if (-not $NoPull) {
  Write-Host "Pulling latest changes for $RepoRoot ..."
  if ($DryRun) {
    Write-Host "[dry-run] git -C `"$RepoRoot`" pull --ff-only"
  } else {
    & git -C $RepoRoot pull --ff-only
    if ($LASTEXITCODE -ne 0) {
      throw "git pull --ff-only failed with exit code $LASTEXITCODE. Installed skills were not changed."
    }
  }
}

# One installer owns staging, drift detection, backups and Codex metadata.
$sync = Join-Path $RepoRoot "scripts\sync-skills.mjs"
$arguments = @($sync, "--target", "codex", "--codex-dir", $CodexSkillsDir)
if ($DryRun) { $arguments += "--dry-run" }
if ($Force) { $arguments += "--force" }
& node @arguments
if ($LASTEXITCODE -ne 0) { throw "Codex skill sync failed with exit code $LASTEXITCODE." }
