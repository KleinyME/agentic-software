import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('audit-skill-inventory.mjs', import.meta.url));
const python = process.env.HERMES_PYTHON || (process.platform === 'win32'
  ? 'D:/Hermes/Runtime/karbon/hermes-agent/venv/Scripts/python.exe' : 'python3');
const yamlAvailable = spawnSync(python, ['-IB', '-c', 'import yaml']).status === 0;

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'skill-audit-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  function write(file, text) {
    const path = join(base, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    return path;
  }
  function skill(path, name = path.split('/').at(-1)) {
    return write(path + '/SKILL.md', '---\nname: ' + name + '\ndescription: private-sentinel\n---\n');
  }
  function audit(...extra) {
    const args = [script, '--home', join(base, 'user'), '--project', join(base, 'project'), '--project', join(base, 'second'),
      '--hermes-home', join(base, 'runtime'), '--json', ...extra];
    const result = spawnSync(process.execPath, args, { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, /private-sentinel/);
    return JSON.parse(result.stdout);
  }
  return { write, skill, audit };
}

test('separates assigned native and project methods and flags broken routes without exposing the prompt', {skip:!yamlAvailable}, t => {
  const {write,skill,audit} = fixture(t);
  write('runtime/profiles/coo/config.yaml','toolsets: [hermes-cli]\nplatform_toolsets: {cli: [skills]}\nskills: {disabled: [off-duty]}\n');
  write('runtime/profiles/coo/SOUL.md', 'private-sentinel\n<!-- karbon-routes:v1 -->\n- private-sentinel → workflow-automation-architect, graph-engineering, off-duty\n- design → impeccable (project), missing (project)\n<!-- /karbon-routes:v1 -->\n- ignored → nope');
  skill('runtime/profiles/coo/skills/workflow-automation-architect');
  skill('runtime/profiles/coo/skills/graph-engineering');
  skill('runtime/profiles/coo/skills/off-duty');
  skill('project/skills/impeccable');
  const report = audit('--python', python);
  assert.deepEqual(report.profiles.coo.guidance, {
    native: ['graph-engineering','off-duty','workflow-automation-architect'],
    project: ['impeccable','missing'], missing:['missing','off-duty']
  });
});

test('counts distinct roots and collisions without treating the project, archives or system tools as user installs', t => {
  const { write, skill, audit } = fixture(t);
  const file = skill('user/.codex/skills/project-steward');
  write('user/.codex/skills/another/SKILL.md', '---\nname: project-steward\n---\n');
  write('user/.codex/skills/.agentic-software-steward-sync.json', JSON.stringify({ skills: {
    'project-steward': 'hash', 'not-installed': 'hash',
  } }));
  skill('user/.codex/skills/.system/skill-creator');
  skill('user/.codex/skills/.agentic-software-steward-backups/foo');
  skill('user/.codex/skills/project-steward/references/wrapper');
  skill('user/.claude/skills/archive-2025/bar');
  skill('user/.agents/skills/polish');
  write('user/.agents/.skill-lock.json', '{"skills":{"polish":{"source":"pbakaus/impeccable"}}}');
  skill('user/.gemini/antigravity/builtin/skills/theme');
  skill('project/skills/karbon-aeo-audit');
  skill('project/plugins/karbon-blueprint/skills/visibility-blueprint');
  skill('project/.agents/skills/project-steward');
  const report = audit();
  assert.equal(report.roots.codex.skills.length, 2);
  assert.deepEqual(report.roots.codex.missingManaged, ['not-installed']);
  assert.equal(report.roots['codex-system'].skills.length, 1);
  assert.equal(report.roots.claude.skills.length, 0);
  assert.equal(report.roots.project.scope, 'source');
  assert.equal(report.roots['project-plugins'].skills[0].name, 'visibility-blueprint');
  assert.ok(report.families.Impeccable.includes('polish'));
  assert.ok(report.families['SEO/AEO'].includes('karbon-aeo-audit'));
  assert.ok(report.collisions.some(c => c.name === 'project-steward' && c.scope === 'codex'));
  assert.equal(report.roots['antigravity-builtin'].skills[0].name, 'theme');
  assert.match(readFileSync(file, 'utf8'), /private-sentinel/);
});

test('multiple projects, local registry names and plugin cache stay distinct', t => {
  const { write, skill, audit } = fixture(t);
  skill('second/skills/graphed');
  skill('user/.codex/plugins/cache/vendor/sample/1.0.0/skills/visual');
  write('user/.codex/config.toml', '[plugins."sample@vendor"]\nenabled = false\nprivate = "private-sentinel"\n');
  write('user/.gemini/antigravity/skills.json', '{"skills":[{"name":"example", "token":"private-sentinel"}]}');
  const report = audit();
  assert.deepEqual(report.families.Graphed, ['graphed']);
  assert.equal(report.roots['project-2'].scope, 'source');
  assert.deepEqual(report.registries[0].names, ['example']);
  assert.deepEqual(report.plugins.cachedNames, ['visual']);
  assert.equal(report.plugins.settings['sample@vendor'], false);
  assert.equal(report.plugins.sessionVisibility, 'unknown');
  assert.ok(!report.families.Design.includes('visual'));
});

test('unknown profile reachability stays unknown without the YAML reader', t => {
  const { write, skill, audit } = fixture(t);
  skill('runtime/profiles/karbon-abel/skills/local');
  skill('runtime/profiles/parts-abel/skills/private-sentinel');
  write('runtime/profiles/karbon-abel/config.yaml', 'toolsets: []');
  const { profiles } = audit('--python', 'missing-python');
  assert.equal(Object.keys(profiles).length, 12);
  assert.equal(profiles['karbon-abel'].cli, 'unknown');
  assert.deepEqual(profiles['karbon-abel'].candidates, []);
});

test('uses role config, suppresses disabled names and distinguishes tool-free CLI and shadowed external skills',
  { skip: !yamlAvailable }, t => {
    const { skill, write, audit } = fixture(t);
    skill('runtime/skills/karbon-marketing/analytics');
    skill('runtime/skills/karbon-marketing/social');
    skill('runtime/skills/karbon-marketing/ads');
    skill('runtime/skills/unrelated');
    skill('runtime/profiles/marketing/skills/social');
    skill('runtime/profiles/marketing/skills/local');
    skill('runtime/profiles/designer/skills/design');
    skill('project/.agents/skills/extra');
    write('runtime/profiles/designer/config.yaml', 'toolsets: []');
    write('runtime/profiles/marketing/config.yaml', [
      'toolsets: [hermes-cli]', 'platform_toolsets: {cli: [skills]}', 'key: private-sentinel',
      'skills:', '  external_dirs: [../../skills/karbon-marketing]', '  disabled: [ads]',
      '  platform_disabled: {cli: [local]}', '  auto_load: [analytics, ads, missing]',
    ].join('\n'));
    const report = audit('--python', python);
    const profile = report.profiles.marketing;
    assert.equal(profile.cli, 'skills');
    assert.deepEqual(profile.candidates, ['analytics', 'social']);
    assert.deepEqual(profile.suppressed, ['ads', 'local']);
    assert.deepEqual(profile.unresolvedAutoLoad, ['ads', 'missing']);
    assert.ok(report.collisions.some(c => c.name === 'social' && c.scope === 'marketing' && c.kind === 'shadowed'));
    assert.equal(report.profiles.designer.cli, 'tool-free');
    assert.deepEqual(report.profiles.designer.candidates, []);
  });

test('external roots honor precedence, ambiguity, project trust and scope', { skip: !yamlAvailable }, t => {
  const { skill, write, audit } = fixture(t);
  skill('runtime/skills/a/social');
  skill('runtime/skills/b/social');
  skill('runtime/skills/archive/old');
  skill('runtime/profiles/parts-abel/skills/private-sentinel');
  skill('project/.agents/skills/example');
  write('project/.git/HEAD', '');
  write('runtime/profiles/ceo/config.yaml', [
    'toolsets: [skills]', 'skills:', '  trusted_project_dirs: [../../../project]',
    '  external_dirs: [../../skills/a, ../../skills/b, ../../skills/archive, ../parts-abel/skills]',
  ].join('\n'));
  const report = audit('--python', python);
  assert.deepEqual(report.profiles.ceo.ambiguous, ['social']);
  assert.deepEqual(report.profiles.ceo.candidates, ['example']);
  assert.ok(report.warnings.some(s => s.includes('out-of-scope')));
});
