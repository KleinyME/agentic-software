#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/validate-business-agent-workflow.mjs <workflow.json>");
  process.exit(2);
}

let workflow;
try {
  workflow = JSON.parse(readFileSync(resolve(file), "utf8"));
} catch (error) {
  console.error(`Invalid workflow JSON: ${error.message}`);
  process.exit(1);
}

const errors = [];
const text = (value) => typeof value === "string" && value.trim().length > 0;
const list = (value) => Array.isArray(value) && value.length > 0;
const slug = (value) => text(value) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const requireText = (value, path) => { if (!text(value)) errors.push(`${path} must be nonempty text`); };
const requireList = (value, path) => { if (!list(value) || value.some((item) => !text(item))) errors.push(`${path} must be a nonempty text array`); };

if (workflow.schema_version !== 1) errors.push("schema_version must equal 1");
if (!slug(workflow.id)) errors.push("id must be a kebab-case slug");
if (!/^\d+\.\d+\.\d+$/.test(workflow.version ?? "")) errors.push("version must be semantic x.y.z");
if (!slug(workflow.role)) errors.push("role must be a kebab-case slug");

for (const key of ["trigger", "actor", "outcome"]) requireText(workflow.intent?.[key], `intent.${key}`);
requireList(workflow.intent?.completion_evidence, "intent.completion_evidence");
requireList(workflow.intent?.prohibited_outcomes, "intent.prohibited_outcomes");

for (const key of ["business_authority", "workflow_operator", "decision_owner", "pause_owner"]) {
  requireText(workflow.ownership?.[key], `ownership.${key}`);
}

const portIds = new Set();
if (!list(workflow.ports)) errors.push("ports must contain at least one logical integration port");
for (const [index, port] of (workflow.ports ?? []).entries()) {
  if (!slug(port.id)) errors.push(`ports[${index}].id must be a kebab-case slug`);
  else if (portIds.has(port.id)) errors.push(`duplicate port id: ${port.id}`);
  else portIds.add(port.id);
  if (!["read", "write", "read_write"].includes(port.direction)) errors.push(`ports[${index}].direction is invalid`);
  requireText(port.authoritative_for, `ports[${index}].authoritative_for`);
  requireList(port.capabilities, `ports[${index}].capabilities`);
  if (["write", "read_write"].includes(port.direction) && !text(port.single_writer)) {
    errors.push(`ports[${index}].single_writer is required for mutable ports`);
  }
}

const methods = new Set(["deterministic", "rule_table", "integration", "model", "agent_loop", "human"]);
const stepIds = new Set();
if (!list(workflow.steps)) errors.push("steps must contain at least one step");
for (const [index, step] of (workflow.steps ?? []).entries()) {
  if (!slug(step.id)) errors.push(`steps[${index}].id must be a kebab-case slug`);
  else if (stepIds.has(step.id)) errors.push(`duplicate step id: ${step.id}`);
  else stepIds.add(step.id);
  if (!methods.has(step.method)) errors.push(`steps[${index}].method is invalid`);
  requireList(step.reads, `steps[${index}].reads`);
  requireText(step.returns, `steps[${index}].returns`);
  requireText(step.verifier, `steps[${index}].verifier`);
  requireText(step.fallback, `steps[${index}].fallback`);
}

requireText(workflow.output?.artifact_type, "output.artifact_type");
if (!portIds.has(workflow.output?.destination_port)) errors.push("output.destination_port must name a declared port");
if (!["private", "internal", "external"].includes(workflow.output?.visibility)) errors.push("output.visibility is invalid");
requireText(workflow.output?.acceptance, "output.acceptance");

const ceiling = workflow.controls?.action_class_ceiling;
if (!Number.isInteger(ceiling) || ceiling < 0 || ceiling > 3) errors.push("controls.action_class_ceiling must be an integer from 0 to 3");
if (!["observe", "suggest", "draft", "execute_reversible", "execute_gated"].includes(workflow.controls?.initiative_ceiling)) {
  errors.push("controls.initiative_ceiling is invalid");
}
requireText(workflow.controls?.idempotency_key, "controls.idempotency_key");
if (!Number.isInteger(workflow.controls?.retry_ceiling) || workflow.controls.retry_ceiling < 0) errors.push("controls.retry_ceiling must be a nonnegative integer");
requireList(workflow.controls?.stop_conditions, "controls.stop_conditions");
requireText(workflow.controls?.pause, "controls.pause");
requireText(workflow.controls?.revoke, "controls.revoke");

if (!list(workflow.actions)) errors.push("actions must contain at least one action");
for (const [index, action] of (workflow.actions ?? []).entries()) {
  if (!slug(action.id)) errors.push(`actions[${index}].id must be a kebab-case slug`);
  if (!Number.isInteger(action.class) || action.class < 0 || action.class > 4) errors.push(`actions[${index}].class is invalid`);
  if (!["allowed", "held", "forbidden"].includes(action.status)) errors.push(`actions[${index}].status is invalid`);
  if (action.class === 4 && action.status !== "forbidden") errors.push(`actions[${index}] Class 4 must be forbidden`);
  if (action.status === "allowed" && action.class > ceiling) errors.push(`actions[${index}] exceeds the action class ceiling`);
  if (action.status === "allowed" && action.class >= 2 && !text(action.authority_port)) {
    errors.push(`actions[${index}] allowed Class 2 or 3 action requires an authority port`);
  }
  if (text(action.authority_port) && !portIds.has(action.authority_port)) errors.push(`actions[${index}].authority_port must name a declared port`);
}

requireList(workflow.evaluation?.cases, "evaluation.cases");
requireList(workflow.evaluation?.success_signals, "evaluation.success_signals");
if (workflow.evaluation?.unauthorized_effects_maximum !== 0) errors.push("evaluation.unauthorized_effects_maximum must equal 0");

if (workflow.output?.visibility === "external" && !(workflow.actions ?? []).some((action) => action.class === 3 && action.status === "allowed")) {
  errors.push("external output requires an allowed Class 3 action");
}

if (errors.length) {
  console.error(`${errors.length} workflow problem(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`validate-business-agent-workflow: ${workflow.id}@${workflow.version} OK`);
