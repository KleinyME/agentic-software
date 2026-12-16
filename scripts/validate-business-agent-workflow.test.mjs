import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const validator = path.join(root, "agentic-software-steward", "skills", "workflow-automation-architect", "scripts", "validate-business-agent-workflow.mjs");
const example = path.join(root, "agentic-software-steward", "skills", "workflow-automation-architect", "references", "examples", "sales-marketing.workflow.json");

function run(file) {
  return spawnSync(process.execPath, [validator, file], { encoding: "utf8" });
}

test("portable Sales and Marketing example validates", () => {
  const result = run(example);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /sales-marketing-opportunity-preparation@1\.0\.0 OK/);
});

test("allowed consequential action fails above the declared ceiling", () => {
  const temp = mkdtempSync(path.join(os.tmpdir(), "business-agent-workflow-"));
  try {
    const workflow = JSON.parse(readFileSync(example, "utf8"));
    workflow.actions.find((action) => action.id === "contact-prospect").status = "allowed";
    const target = path.join(temp, "invalid.json");
    writeFileSync(target, JSON.stringify(workflow, null, 2));
    const result = run(target);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /exceeds the action class ceiling/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("mutable ports require one declared writer", () => {
  const temp = mkdtempSync(path.join(os.tmpdir(), "business-agent-workflow-"));
  try {
    const workflow = JSON.parse(readFileSync(example, "utf8"));
    workflow.ports.find((port) => port.id === "private-review").single_writer = null;
    const target = path.join(temp, "invalid.json");
    writeFileSync(target, JSON.stringify(workflow, null, 2));
    const result = run(target);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /single_writer is required/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
