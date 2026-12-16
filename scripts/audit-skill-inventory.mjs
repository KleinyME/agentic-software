#!/usr/bin/env node
// Static local inventory. Never start a host, import a skill, or run an installer.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const roles = ['karbon-abel', 'ceo', 'coo', 'marketing', 'designer', 'software-architect',
  'chet-builder', 'claude-builder', 'codex-builder', 'verifier', 'toby-observer', 'weirdo'];
const syncState = '.agentic-software-steward-sync.json';
const sorted = names => [...new Set(names)].sort();
const namesOf = rows => sorted(rows.map(row => row.name));
const skillId = /^[\w.:-]+(?:\/[\w.:-]+)*$/;
const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
const archive = /(^\.|^(?:node_modules|venv|site-packages|__pycache__)$|^(?:archive[ds]?|backups?|legacy|retired)(?:[-_. ]|$)|\.(?:bak|backup|orig)$)/i;

function json(path, warnings) {
  if (!existsSync(path)) return null;
  try { return JSON.parse(read(path)); }
  catch { warnings.push('Unreadable JSON at ' + path); return null; }
}

// Return only routing metadata from the YAML process, even on malformed input.
// Never emit a configuration, traceback, prompt, command or environment value.
function profileConfigs(python, hermes) {
  const script = String.raw`
import ast, json, sys, yaml
from pathlib import Path
def seq(v):
    if isinstance(v, str):
        if v.startswith('['):
            v = ast.literal_eval(v)
        else:
            v = [v]
    return [s.strip() for s in v if isinstance(s, str) and s.strip()] if isinstance(v, list) else []
result = {}
for role in sys.argv[2:]:
    p = Path(sys.argv[1])/'profiles'/role/'config.yaml'
    try:
        c = yaml.safe_load(p.read_text(encoding='utf-8-sig'))
        s = c.get('skills') or {}
        tools = c.get('toolsets')
        cli = (c.get('platform_toolsets') or {}).get('cli', tools)
        access = ('tool-free' if tools == [] or cli == [] else
                  'skills' if 'skills' in seq(cli) else 'restricted' if isinstance(cli, list) and 'hermes-cli' not in cli else 'unknown')
        result[role] = dict(cli=access, external=seq(s.get('external_dirs')), create=seq(s.get('create_dir')),
            trusted=seq(s.get('trusted_project_dirs')) if s.get('project_discovery') is not False else [],
            disabled=seq(s.get('disabled')) + seq((s.get('platform_disabled') or {}).get('cli')),
            autoLoad=seq(s.get('auto_load')))
    except Exception:
        pass
print(json.dumps(result))
`;
  const proc = spawnSync(python, ['-IB', '-c', script, hermes, ...roles],
    { encoding: 'utf8', windowsHide: true, timeout: 15_000 });
  if (proc.status !== 0) return {};
  try { return JSON.parse(proc.stdout); } catch { return {}; }
}

function categories(name, origin) {
  const families = [];
  if (/\bimpeccable\b/i.test(origin)) families.push('Impeccable');
  if (/\b(?:seo|aeo|visibility|answer-engine|citation-map)\b/i.test(origin)) families.push('SEO/AEO');
  if (/\bgraphed\b/i.test(origin)) families.push('Graphed');
  if (/marketing|ad-creative|analytics|prospector|conversion-tracking|copywriting|\b(?:cro|ads|social)\b/i.test(origin)) families.push('Marketing');
  if (/design|frontend|visual|brand|theme|creative|animation|transitions|generative_ui|typography|(?:^|-)(?:ux|ui)(?:-|$)/i.test(name)
      || families.includes('Impeccable')) families.push('Design');
  return families;
}

function scan(path, scope, warnings, sources = {}) {
  const state = json(join(path, syncState), warnings);
  const managed = Object.keys(state?.skills ?? {}).filter(id => skillId.test(id));
  const skills = [];
  let status = 'ok';
  function visit(dir) {
    try {
      for (const d of readdirSync(dir, { withFileTypes: true })) {
        const file = join(dir, d.name);
        if (d.isDirectory() && !archive.test(d.name)) {
          if (['scripts', 'references', 'templates', 'assets'].includes(d.name) && existsSync(join(dir, 'SKILL.md'))) continue;
          visit(file);
        }
        if (!d.isFile() || d.name !== 'SKILL.md') continue;
        const key = relative(path, dir).split(sep).join('/') || '.';
        const text = read(file);
        const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)?.[1] || '';
        const id = /^name:[ \t]*['"]?([\w.:-]+)['"]?[ \t]*(?:#.*)?$/m.exec(front)?.[1];
        const name = id || basename(dir);
        const yaml = join(dir, 'agents', 'openai.yaml');
        const manual = /^disable-model-invocation:\s*true\b/m.test(front);
        const explicit = existsSync(yaml) && /^\s*allow_implicit_invocation:\s*false\b/m.test(read(yaml));
        const origin = [key, name, sources[name]?.source].join(' ');
        const row = { name, key, managed: managed.includes(key), families: categories(name, origin) };
        if (!id) row.inferredName = true;
        if (manual) row.manualHeader = true;
        if (explicit) row.codexExplicit = true;
        if (/^\s*(?:platforms|requires_apps|requires_tools|requires_toolsets|session_platforms|fallback_for_tools|fallback_for_toolsets):/m.test(front)) row.conditional = true;
        // Codex's installer moves the manual flag into agents/openai.yaml.
        const digest = text.replace(/\r\n/g, '\n').replace(/^disable-model-invocation: true\n/m, '');
        Object.defineProperty(row, 'hash', { value: createHash('sha256').update(digest).digest('hex') });
        skills.push(row);
      }
    } catch { status = 'partial'; warnings.push('Incomplete scan at ' + dir); }
  }
  if (existsSync(path)) visit(path);
  else status = 'absent';
  return { path, scope, status, skills, missingManaged: managed.filter(key => !skills.some(row => row.key === key)) };
}

function byName(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.name)) groups.set(row.name, []);
    groups.get(row.name).push(row);
  }
  return groups;
}

function checkProfile(role, cfg, roots, tiers, collisions) {
  const cli = cfg?.cli || 'unknown';
  const disabled = sorted(cfg?.disabled || []).filter(name => name !== 'hermes-agent' && skillId.test(name));
  const autoLoad = sorted(cfg?.autoLoad || []).filter(name => skillId.test(name));
  const candidates = [], suppressed = [], unresolved = [], conditional = [];
  const rows = tiers.flatMap((ids, tier) => ids.flatMap(id =>
    roots[id].skills.map(row => ({ name: row.name, key: row.key, hash: row.hash, conditional: row.conditional, tier, id }))));
  for (const [name, group] of byName(rows)) {
    const top = group.filter(row => row.tier === group[0].tier);
    const depth = Math.min(...top.map(row => row.key.split('/').length));
    const identical = top.every(row => row.hash === top[0].hash && row.id === top[0].id);
    const ambiguous = top.length > 1 && (!identical || top.filter(row => row.key.split('/').length === depth).length !== 1);
    if (group.length > 1) collisions.push({ scope: role, name, kind: ambiguous ? 'ambiguous' : 'shadowed',
      copies: group.map(row => row.id + '/' + row.key) });
    if (disabled.includes(name)) suppressed.push(name);
    else if (ambiguous) unresolved.push(name);
    else if (cli === 'skills') {
      candidates.push(name);
      if (top.some(row => row.conditional)) conditional.push(name);
    }
  }
  return { cli, roots: tiers.flat(), disabled, autoLoad, candidates: sorted(candidates), conditional: sorted(conditional),
    suppressed: sorted(suppressed), ambiguous: sorted(unresolved),
    unresolvedAutoLoad: autoLoad.filter(name => !candidates.includes(name)) };
}

// Only read skill IDs in the managed role block. Never include a profile's
// instructions, examples or surrounding owner text in the inventory.
function inspectRoutes(base, profile, projectNames, warnings, role) {
  const file = join(base, 'SOUL.md');
  if (!existsSync(file)) return null;
  try {
    const raw = read(file);
    const block = raw.match(/<!-- karbon-routes:v1 -->([\s\S]*?)<!-- \/karbon-routes:v1 -->/);
    if (!block && !raw.includes('karbon-routes:v1')) return null;
    const native = [], project = [];
    for (const line of (block?.[1] || '').split(/\r?\n/)) {
      if (!line.startsWith('- ') || !line.includes(' → ')) continue;
      for (const word of line.split(' → ').at(-1).split(', ')) {
        const item = /^([\w.-]+)( \(project\))?$/.exec(word);
        if (item) (item[2] ? project : native).push(item[1]);
      }
    }
    if (!native.length && !project.length) warnings.push(role + ' managed role block missing or unreadable');
    const missing = sorted([...native.filter(x => !profile.candidates.includes(x)),
      ...project.filter(x => !projectNames.has(x) || profile.disabled.includes(x))]);
    if (missing.length) warnings.push(role + ' unresolved role guidance: ' + missing.join(', '));
    return {native: sorted(native), project: sorted(project), missing};
  } catch {
    warnings.push(role + ' guidance could not be checked');
    return null;
  }
}

export function inventory(options = {}) {
  const home = resolve(options.home || homedir());
  const hermes = resolve(options['hermes-home'] || (process.platform === 'win32' ? 'D:/Hermes/Runtime/karbon' : join(home, '.hermes')));
  const projects = (options.project || (process.platform === 'win32'
    ? ['D:/Karbon-AI-active', 'D:/Mission Control/mission-control-release'] : [process.cwd()])).map(p => resolve(p));
  const python = options.python || process.env.HERMES_PYTHON || join(hermes, 'hermes-agent/venv',
    process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  const warnings = [], collisions = [], roots = {};
  const add = (id, path, scope = 'installed', sources) => {
    roots[id] = scan(path, scope, warnings, sources);
    return id;
  };
  const suite = [...scan(join(repo, 'agentic-software-steward/skills'), 'source', warnings).skills,
    ...scan(join(repo, 'hermes-runtime-skills'), 'source', warnings).skills];
  const catalog = new Map(suite.map(row => [row.name, row]));
  add('codex', join(home, '.codex/skills'));
  add('codex-system', join(home, '.codex/skills/.system'), 'system');
  add('agents', join(home, '.agents/skills'), 'installed', json(join(home, '.agents/.skill-lock.json'), warnings)?.skills);
  add('claude', join(home, '.claude/skills'));
  add('hermes', join(hermes, 'skills'), 'shared');
  const ag = join(home, '.gemini/antigravity');
  add('antigravity', join(ag, 'skills'));
  add('antigravity-builtin', join(ag, 'builtin/skills'), 'system');
  add('antigravity-contrib', join(ag, 'builtin/contrib/skills'), 'system');
  add('antigravity-user', join(home, '.antigravity/skills'));
  add('antigravity-cli', join(home, '.gemini/antigravity-cli/skills'));
  add('antigravity-ide', join(home, '.gemini/antigravity-ide/skills'));
  add('claude-plugins', join(home, '.claude/plugins/cache'), 'cache');
  add('cursor', join(home, '.cursor/skills'));
  add('cursor-builtin', join(home, '.cursor/skills-cursor'), 'system');
  add('gemini', join(home, '.gemini/skills'));
  const registries = [];
  const paths = [join(ag, 'skills.json'), join(home, '.antigravity/skills.json'), join(home, '.gemini/config/skills.json')];
  const projectRoots = projects.map((p, i) => {
    const id = i ? 'project-' + (i + 1) : 'project';
    add(id, join(p, 'skills'), 'source');
    add(id + '-plugins', join(p, 'plugins'), 'project');
    add(id + '-agent', join(p, '.agent/skills'), 'project');
    add(id + '-agents', join(p, '.agents/skills'), 'project', json(join(p, 'skills-lock.json'), warnings)?.skills);
    add(id + '-hermes', join(p, '.hermes/skills'), 'project');
    add(id + '-claude', join(p, '.claude/skills'), 'project');
    paths.push(join(p, 'skills.json'), join(p, '.agent/skills.json'));
    return id;
  });
  for (const path of [...paths, ...(options['skills-json'] || [])]) {
    const data = json(path, warnings);
    if (!data) continue;
    const entries = data.skills ?? (Array.isArray(data) ? data : []);
    const names = Array.isArray(entries) ? entries.map(v => typeof v === 'string' ? v : v?.name) : Object.keys(entries);
    registries.push({ path, names: sorted(names.filter(name => typeof name === 'string' && skillId.test(name))) });
  }

  // Many old plugin versions can coexist in cache. Local settings indicate
  // configuration only. Neither one establishes what a running session sees.
  const cache = scan(join(home, '.codex/plugins/cache'), 'cache', warnings);
  const settings = join(home, '.codex/config.toml');
  const enabled = new Map();
  if (existsSync(settings)) {
    try {
      for (const m of read(settings).matchAll(/^\[plugins\."([\w.-]+@[\w.-]+)"\][^\n]*\n((?:[^\[\n].*\n?)*)/gm)) {
        const value = /^enabled\s*=\s*(true|false)\b/m.exec(m[2])?.[1];
        if (value) enabled.set(m[1], value === 'true');
      }
    } catch { warnings.push('Cannot read Codex plugin settings'); }
  }
  const plugins = { path: cache.path, status: cache.status, cachedEntries: cache.skills.length,
    cachedNames: namesOf(cache.skills), settings: Object.fromEntries(enabled), sessionVisibility: 'unknown' };

  const profiles = {};
  const configs = profileConfigs(python, hermes);
  const allowed = Object.values(roots).map(root => root.path);
  for (const role of roles) {
    const base = join(hermes, 'profiles', role);
    const cfg = configs[role];
    const local = add(role, join(base, 'skills'), 'profile');
    if (!cfg) warnings.push(role + ' CLI unknown. Check config.yaml and Python with PyYAML.');
    const expand = path => resolve(base, path.replace(/^~(?=[\\/]|$)/, home));
    const trusted = projectRoots.flatMap((id, i) => cfg?.trusted.some(p => expand(p) === projects[i])
      && existsSync(join(projects[i], '.git')) ? [id + '-hermes', id + '-agents'] : []);
    const seen = new Set([roots[local].path]);
    function extra(list, type) {
      return (list || []).flatMap((raw, i) => {
        const path = expand(raw);
        if (seen.has(path)) return [];
        seen.add(path);
        // Do not expand environment variables, network paths or unrelated profiles.
        if (!allowed.some(root => path === root || (path.startsWith(root + sep) && !relative(root, path).split(sep).some(part => archive.test(part)))) || /[$%]/.test(raw)) {
          warnings.push(role + ' has an out-of-scope ' + type + ' root. Reachability unknown.');
          return [];
        }
        const existing = Object.keys(roots).find(id => roots[id].path === path);
        const key = existing || add(role + '-' + type + '-' + i, path, 'external');
        if (roots[key].status !== 'ok') warnings.push(role + ' cannot fully inspect ' + type + ' root ' + key);
        return [key];
      });
    }
    profiles[role] = checkProfile(role, cfg, roots, [trusted, [local], extra(cfg?.create, 'create'), extra(cfg?.external, 'external')], collisions);
    const projectNames = new Set(projectRoots.flatMap(key => namesOf(roots[key].skills)));
    profiles[role].guidance = inspectRoutes(base, profiles[role], projectNames, warnings, role);
  }

  const rows = [];
  const families = { Impeccable: [], 'SEO/AEO': [], Graphed: [], Marketing: [], Design: [] };
  for (const [id, root] of Object.entries(roots)) {
    for (const row of root.skills) {
      const source = catalog.get(row.name);
      if (source) row.suiteEntry = source.hash === row.hash ? 'match' : 'differs';
      for (const family of row.families) families[family].push(row.name);
      if (root.scope !== 'external') rows.push({ ...row, id, scope: root.scope });
    }
    if (root.scope === 'profile') continue;
    for (const [name, group] of byName(root.skills)) {
      if (group.length > 1) collisions.push({ scope: id, name, kind: 'duplicate', copies: group.map(row => row.key) });
    }
  }
  for (const family of Object.keys(families)) families[family] = sorted(families[family]);
  const suiteCopies = {}, suiteDifferences = {}, overlaps = {};
  for (const [name, group] of byName(rows)) {
    const installed = group.filter(row => !['source', 'project'].includes(row.scope));
    const copies = installed.filter(row => row.suiteEntry && (row.managed || row.suiteEntry === 'match'));
    if (copies.length) suiteCopies[name] = copies.map(row => row.id + '/' + row.key);
    const differs = installed.filter(row => row.suiteEntry === 'differs');
    if (differs.length) suiteDifferences[name] = differs.map(row => row.id + '/' + row.key);
    if (group.length > 1 && copies.length !== group.length) overlaps[name] = group.map(row => row.id);
  }
  return { roots, profiles, plugins, registries, families, collisions, suiteCopies, suiteDifferences, overlaps, warnings };
}

export function formatInventory(report) {
  const lines = ['\nLocal skill inventory (static candidates only)'];
  const counts = Object.entries(report.roots).filter(([, r]) => r.scope !== 'profile' && r.scope !== 'external' && r.status !== 'absent')
    .map(([id, r]) => id + ' ' + r.skills.length);
  lines.push(counts.join(' · '));
  lines.push('Codex plugin cache ' + report.plugins.cachedEntries + ' files, session visibility unknown');
  const copies = Object.values(report.suiteCopies);
  lines.push('Suite ' + copies.length + ' names across ' + copies.flat().length + ' installed copies');
  for (const [name, locations] of Object.entries(report.suiteDifferences)) {
    lines.push('Different SKILL.md content for ' + name + ' in ' + locations.length + ' locations');
  }
  for (const file of report.registries) lines.push('Skill registry ' + file.path + ' — ' + file.names.length + ' names');
  for (const [id, root] of Object.entries(report.roots)) {
    if (root.missingManaged.length) lines.push('Missing managed in ' + id + ' — ' + root.missingManaged.join(', '));
  }
  for (const [role, p] of Object.entries(report.profiles)) {
    lines.push('  ' + role + ' CLI ' + p.cli + ', ' + p.candidates.length + ' candidates (' + p.conditional.length + ' conditional), ' + p.suppressed.length
      + ' suppressed, ' + p.autoLoad.length + ' auto-load' + (p.unresolvedAutoLoad.length ? ' unresolved ' + p.unresolvedAutoLoad.join(', ') : '')
      + (p.guidance ? ', role guidance ' + p.guidance.native.length + ' native and ' + p.guidance.project.length + ' by project path' : ''));
  }
  lines.push(Object.entries(report.families).map(([name, rows]) => name + ' ' + rows.length).join(' · '));
  lines.push('Cross-root overlaps outside suite replicas — ' + Object.keys(report.overlaps).length + ' names (see --json)');
  lines.push('Local collisions — ' + (report.collisions.map(c => c.scope + '/' + c.name + ' ' + c.kind).join(', ') || 'none'));
  return [...lines, ...report.warnings.map(s => 'Warning — ' + s)].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: {
    home: { type: 'string' }, 'hermes-home': { type: 'string' }, python: { type: 'string' },
    project: { type: 'string', multiple: true }, 'skills-json': { type: 'string', multiple: true }, json: { type: 'boolean' },
  } });
  const report = inventory(values);
  console.log(values.json ? JSON.stringify(report, null, 2) : formatInventory(report));
}
