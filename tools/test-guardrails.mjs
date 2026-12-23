#!/usr/bin/env node
// Tests for the guardrail script and the guard hook. Run: node tools/test-guardrails.mjs
// Each test installs the package's project files into an empty folder, writes a profile, and runs the real script.
// No dependencies, Node 18 or later.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = path.join(ROOT, 'guardrails', 'files');

function project(values = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guardrails-test-'));
  fs.cpSync(path.join(FILES, 'docs'), path.join(dir, 'docs'), { recursive: true });
  fs.cpSync(path.join(FILES, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
  fs.cpSync(path.join(FILES, 'dot-claude', 'hooks'), path.join(dir, '.claude', 'hooks'), { recursive: true });
  const profile = { tier: 'S', assurance: 'standard', ui: 'no', ai: 'no', 'multi-tenant': 'no', 'personal-data': 'no', entitlements: 'no', ...values };
  const file = path.join(dir, 'docs', 'guardrails', 'project-profile.md');
  let text = fs.readFileSync(file, 'utf8');
  for (const [key, value] of Object.entries(profile)) {
    if (value === null) text = text.replace(new RegExp(`^- ${key}: .*\\n`, 'm'), '');
    else text = text.replace(new RegExp(`^- ${key}: .*$`, 'm'), `- ${key}: ${value}`);
  }
  fs.writeFileSync(file, text);
  return dir;
}

const run = (dir, ...args) => spawnSync('node', [path.join(dir, 'scripts', 'guardrails.mjs'), ...args], { encoding: 'utf8' });
const active = (dir) => new Set([...run(dir, 'list').stdout.matchAll(/^([A-Z]{3}-\d{2}) /gm)].map((m) => m[1]));
const json = (dir, ...args) => JSON.parse(run(dir, ...args, '--json').stdout);

function record(dir, number, lines) {
  const header = { Status: 'Accepted', 'Exception-to': 'none', Expires: 'none', Allows: 'none', Component: 'none', Supersedes: 'none', Amends: 'none', ...lines };
  const body = Object.entries(header).map(([key, value]) => `- ${key}: ${value}`).join('\n');
  fs.writeFileSync(path.join(dir, 'docs', 'decisions', `${number}-test.md`), `# ${number} Test\n\n${body}\n`);
}

function sizing(dir, lines) {
  const file = path.join(dir, 'docs', 'guardrails', 'sizing.md');
  // Only the part under "## Numbers" is changed; the example above it stays as it is.
  let [intro, numbers] = fs.readFileSync(file, 'utf8').split('## Numbers');
  for (const [key, value] of Object.entries(lines)) numbers = numbers.replace(new RegExp(`^- ${key}: .*$`, 'm'), `- ${key}: ${value}`);
  fs.writeFileSync(file, `${intro}## Numbers${numbers}`);
}

function moduleMap(dir, count) {
  const file = path.join(dir, 'docs', 'guardrails', 'project-profile.md');
  const rows = Array.from({ length: count }, (_, i) => `| module-${i + 1} | things | no | none | no |`).join('\n');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('| ? | ? | ? | ? | ? |', rows));
}

const hook = (dir, command) =>
  spawnSync('node', [path.join(dir, '.claude', 'hooks', 'guard.mjs')], {
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, CLAUDE_PLUGIN_ROOT: '', GUARDRAILS_UNLOCK: '' },
  });

test('the package as shipped passes its own check for every size', () => {
  for (const tier of ['S', 'M', 'L']) {
    for (const assurance of ['standard', 'high']) {
      const dir = project({ tier, assurance, 'application-size': tier });
      assert.equal(run(dir, 'build').status, 0);
      const result = run(dir, 'check');
      assert.equal(result.status, 0, result.stdout);
    }
  }
});

test('a profile without application-size uses the scale tier in its place', () => {
  const before = active(project({ tier: 'M', 'application-size': null }));
  const same = active(project({ tier: 'M', 'application-size': 'M' }));
  const unset = active(project({ tier: 'M', 'application-size': '?' }));
  assert.deepEqual([...before].sort(), [...same].sort());
  assert.deepEqual([...unset].sort(), [...same].sort());
});

test('a large application with little load gets the structure rules and no capacity rules', () => {
  const rules = active(project({ tier: 'S', 'application-size': 'L' }));
  for (const id of ['COD-04', 'COD-06', 'COD-08', 'COD-09', 'GOV-06']) assert.ok(rules.has(id), `${id} should be active`);
  for (const id of ['SCL-04', 'SCL-16', 'REL-08', 'BND-16']) assert.ok(!rules.has(id), `${id} should not be active`);
});

test('a small application with heavy load gets the capacity rules and no extra structure rules', () => {
  const rules = active(project({ tier: 'L', 'application-size': 'S' }));
  for (const id of ['SCL-16', 'REL-08', 'OBS-03']) assert.ok(rules.has(id), `${id} should be active`);
  for (const id of ['COD-04', 'COD-08', 'GOV-06']) assert.ok(!rules.has(id), `${id} should not be active`);
});

test('the limits, a caught error and the plain way hold on the smallest profile', () => {
  const rules = active(project({ tier: 'S', 'application-size': 'S' }));
  for (const id of ['COD-01', 'COD-02', 'COD-03', 'COD-07', 'GOV-08', 'GOV-10']) assert.ok(rules.has(id), `${id} should be active`);
});

test('high assurance still switches the code rules on, whatever the sizes', () => {
  const rules = active(project({ tier: 'S', 'application-size': 'S', assurance: 'high' }));
  for (const id of ['COD-04', 'COD-08']) assert.ok(rules.has(id), `${id} should be active`);
});

test('an application size that is not S, M or L fails the check', () => {
  const result = run(project({ 'application-size': 'XL' }), 'check');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /application-size is not S, M or L/);
});

test('a component added by an accepted record is removed again by a record that supersedes it', () => {
  const dir = project();
  assert.ok(!active(dir).has('SCL-07'));
  record(dir, '0002', { Component: 'cache', Allows: 'kafka' });
  assert.ok(active(dir).has('SCL-07'));
  assert.equal(hook(dir, 'npm install kafka').status, 0);
  record(dir, '0003', { Supersedes: '0002' });
  assert.ok(!active(dir).has('SCL-07'));
  assert.equal(hook(dir, 'npm install kafka').status, 2);
  const report = json(dir, 'report');
  assert.equal(report.decisionsInEffect, 1);
  assert.equal(report.decisionsSuperseded, 1);
  assert.deepEqual(report.components, []);
});

test('a record that is only proposed supersedes nothing', () => {
  const dir = project();
  record(dir, '0002', { Component: 'cache' });
  record(dir, '0003', { Status: 'Proposed', Supersedes: '0002' });
  assert.ok(active(dir).has('SCL-07'));
});

test('an exception that was superseded no longer fails the check when it expires', () => {
  const dir = project();
  record(dir, '0002', { 'Exception-to': 'COD-01', Expires: '2020-01-01' });
  run(dir, 'build');
  assert.equal(run(dir, 'check').status, 1);
  record(dir, '0003', { Supersedes: '0002' });
  run(dir, 'build');
  assert.equal(run(dir, 'check').status, 0, run(dir, 'check').stdout);
});

test('superseding a record that does not exist, or a later one, fails the check', () => {
  const dir = project();
  record(dir, '0002', { Supersedes: '0009' });
  run(dir, 'build');
  const result = run(dir, 'check');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /supersedes 0009/);
});

test('a record that amends another leaves it in effect, with what it allows', () => {
  const dir = project();
  record(dir, '0002', { Component: 'cache', Allows: 'kafka' });
  record(dir, '0003', { Amends: '0002' });
  assert.ok(active(dir).has('SCL-07'));
  assert.equal(hook(dir, 'npm install kafka').status, 0);
  const report = json(dir, 'report');
  assert.equal(report.decisionsInEffect, 2);
  assert.equal(report.decisionsSuperseded, 0);
  assert.equal(report.decisionsAmended, 1);
  assert.deepEqual(report.amendments, { '0002': ['0003'] });
  assert.match(run(dir, 'report').stdout, /0002 is amended by 0003/);
  record(dir, '0004', { Supersedes: '0003' });
  assert.deepEqual(json(dir, 'report').amendments, {}, 'an amendment that was itself superseded no longer amends');
  fs.rmSync(path.join(dir, 'docs', 'decisions', '0004-test.md'));
  run(dir, 'build');
  assert.equal(run(dir, 'check').status, 0, run(dir, 'check').stdout);
});

test('an amendment adds its own component, and one that is only proposed is not counted', () => {
  const dir = project();
  record(dir, '0002', {});
  record(dir, '0003', { Status: 'Proposed', Amends: '0002', Component: 'cache' });
  assert.ok(!active(dir).has('SCL-07'));
  assert.equal(json(dir, 'report').decisionsAmended, 0);
  record(dir, '0003', { Amends: '0002', Component: 'cache' });
  assert.ok(active(dir).has('SCL-07'));
});

test('superseding a record does not end the records that amended it', () => {
  const dir = project();
  record(dir, '0002', { Allows: 'kafka' });
  record(dir, '0003', { Amends: '0002', Component: 'cache' });
  record(dir, '0004', { Supersedes: '0002' });
  assert.equal(hook(dir, 'npm install kafka').status, 2);
  assert.ok(active(dir).has('SCL-07'));
  const report = json(dir, 'report');
  assert.equal(report.decisionsInEffect, 2);
  assert.deepEqual(report.amendments, {});
  run(dir, 'build');
  assert.equal(run(dir, 'check').status, 0, run(dir, 'check').stdout);
});

test('amending a record that does not exist, a later one, or one named on both lines fails the check', () => {
  const dir = project();
  record(dir, '0002', { Amends: '0009' });
  record(dir, '0003', { Amends: '0004' });
  record(dir, '0004', {});
  record(dir, '0005', { Amends: '0004', Supersedes: '0004' });
  run(dir, 'build');
  const result = run(dir, 'check');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /0002-test\.md amends 0009, and there is no decision record/);
  assert.match(result.stdout, /0003-test\.md amends 0004, which is not an earlier record/);
  assert.match(result.stdout, /0005-test\.md names 0004 on both/);
});

test('amending a record that was already superseded fails the check and names the successor', () => {
  const dir = project();
  record(dir, '0002', {});
  record(dir, '0003', { Supersedes: '0002' });
  record(dir, '0004', { Status: 'Proposed', Amends: '0002' });
  run(dir, 'build');
  const result = run(dir, 'check');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /0004-test\.md amends 0002, which 0003-test\.md already superseded\. Amend 0003 instead/);
});

test('numbers become sizes: a known request rate decides over the user count', () => {
  const dir = project();
  assert.deepEqual(json(dir, 'size', '--users', '1500', '--rps', '25', '--modules', '8', '--integrations', '3').sizes, { scale: 'S', application: 'M' });
  assert.deepEqual(json(dir, 'size', '--users', '100000', '--rps', '500', '--modules', '3').sizes, { scale: 'L', application: 'S' });
  assert.deepEqual(json(dir, 'size', '--users', '50000', '--rps', '30').sizes, { scale: 'S', application: null });
  const usersOnly = json(dir, 'size', '--users', '3000');
  assert.equal(usersOnly.sizes.scale, 'M');
  assert.equal(usersOnly.estimatedPeakRps, 60);
});

test('the ends of the ranges belong to the smaller size', () => {
  const dir = project();
  assert.equal(json(dir, 'size', '--rps', '40').sizes.scale, 'S');
  assert.equal(json(dir, 'size', '--rps', '41').sizes.scale, 'M');
  assert.equal(json(dir, 'size', '--users', '10000').sizes.scale, 'M');
  assert.equal(json(dir, 'size', '--modules', '15').sizes.application, 'M');
  assert.equal(json(dir, 'size', '--modules', '16').sizes.application, 'L');
  assert.equal(json(dir, 'size', '--modules', '2', '--integrations', '9').sizes.application, 'L');
});

test('the sizing page is compared with the profile and never changes it', () => {
  const dir = project({ tier: 'S', 'application-size': 'S' });
  moduleMap(dir, 7);
  sizing(dir, { 'active-users-target': '5,000 (estimated, review 2099-01-01)', 'peak-rps-now': 'unknown', 'tested-peak-rps': '250 (measured)' });
  const profileBefore = fs.readFileSync(path.join(dir, 'docs', 'guardrails', 'project-profile.md'), 'utf8');
  const result = json(dir, 'size');
  assert.deepEqual(result.sizes, { scale: 'M', application: 'M' });
  assert.equal(result.input.modules, 7);
  assert.equal(result.estimatedPeakRps, 100);
  assert.ok(result.notes.some((note) => /point to scale M; the profile says S/.test(note)));
  assert.ok(result.notes.some((note) => /Tested capacity: 250 requests per second, 2\.5 times/.test(note)));
  assert.equal(fs.readFileSync(path.join(dir, 'docs', 'guardrails', 'project-profile.md'), 'utf8'), profileBefore);
});

test('the example on the sizing page is not read as a number', () => {
  assert.deepEqual(json(project(), 'size').input, { users: null, rps: null, modules: null, integrations: null });
});

test('an estimate past its review date is a warning, and a malformed line is an error', () => {
  const dir = project();
  sizing(dir, { 'active-users-now': '500 (estimated, review 2020-01-01)' });
  run(dir, 'build');
  let result = run(dir, 'check');
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /WARN .*past their review date: active-users-now/);
  assert.deepEqual(json(dir, 'report').sizing.pastReviewDate.length, 1);
  sizing(dir, { 'active-users-now': 'roughly five hundred' });
  result = run(dir, 'check');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /sizing\.md: "active-users-now"/);
});

test('the hook still blocks an agent from editing a profile that is set', () => {
  const dir = project();
  const result = spawnSync('node', [path.join(dir, '.claude', 'hooks', 'guard.mjs')], {
    input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: path.join(dir, 'docs', 'guardrails', 'project-profile.md'), new_string: '- tier: L' }, cwd: dir }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, CLAUDE_PLUGIN_ROOT: '', GUARDRAILS_UNLOCK: '' },
  });
  assert.equal(result.status, 2);
  const sizingEdit = spawnSync('node', [path.join(dir, '.claude', 'hooks', 'guard.mjs')], {
    input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: path.join(dir, 'docs', 'guardrails', 'sizing.md'), new_string: '- modules: 8 (measured)' }, cwd: dir }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, CLAUDE_PLUGIN_ROOT: '', GUARDRAILS_UNLOCK: '' },
  });
  assert.equal(sizingEdit.status, 0, sizingEdit.stderr);
});

// The guard as a tool call sees it: any tool name, any input, run inside a project folder.
const guardEnv = (dir) => ({ ...process.env, CLAUDE_PROJECT_DIR: dir, CLAUDE_PLUGIN_ROOT: '', GUARDRAILS_UNLOCK: '' });
const guard = (dir, tool_name, tool_input) =>
  spawnSync('node', [path.join(dir, '.claude', 'hooks', 'guard.mjs')], {
    input: JSON.stringify({ tool_name, tool_input, cwd: dir }),
    encoding: 'utf8',
    env: guardEnv(dir),
  });
const SHELLS = ['Bash', 'PowerShell'];
function expectCommand(dir, command, status) {
  for (const tool of SHELLS) {
    const result = guard(dir, tool, { command });
    assert.equal(result.status, status, `${tool}: ${command}\n${result.stderr}`);
  }
}

test('the guard is registered for both shells, every file tool and reads, and blocks when it fails', () => {
  const wanted = ['Bash', 'PowerShell', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Read', 'Grep'];
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, 'guardrails', 'hooks', 'hooks.json'), 'utf8'));
  const fragment = JSON.parse(fs.readFileSync(path.join(ROOT, 'guardrails', 'settings.fragment.json'), 'utf8'));
  for (const [name, config] of [['hooks.json', plugin], ['settings.fragment.json', fragment]]) {
    const groups = config.hooks.PreToolUse.filter((g) => g.hooks.some((h) => (h.args || []).some((a) => a.endsWith('guard.mjs'))));
    assert.equal(groups.length, 1, `${name}: one guard entry`);
    const tools = groups[0].matcher.split('|');
    for (const tool of wanted) assert.ok(tools.includes(tool), `${name}: the matcher names ${tool}`);
    assert.match(groups[0].matcher, /^[A-Za-z|]+$/, `${name}: the matcher is a list of exact names`);
    for (const h of groups[0].hooks) assert.equal(h.onFailure, 'block', `${name}: a failing guard blocks the call`);
  }
});

test('the guard checks PowerShell commands as it checks Bash commands', () => {
  const dir = project();
  for (const command of [
    'git push --force origin feature/x',
    'git reset --hard HEAD~1',
    'git clean -fd',
    'git commit --no-verify -m "x"',
    'psql -c "DROP TABLE users"',
    'terraform destroy',
    'npm install kafkajs',
  ]) {
    const result = guard(dir, 'PowerShell', { command });
    assert.equal(result.status, 2, `PowerShell: ${command}\n${result.stderr}`);
  }
  assert.equal(guard(dir, 'PowerShell', { command: 'Get-ChildItem -Recurse' }).status, 0);
});

test('git commands are recognised with git options before the subcommand, in both shells', () => {
  const dir = project();
  const blocked = [
    'push --force origin feature/x',
    'push -f origin main',
    'reset --hard',
    'clean -fdx',
    'commit --no-verify -m "x"',
    'merge --no-verify feature/x',
    'push --no-verify origin feature/x',
  ];
  const prefixes = ['git', 'git -C C:/work/app', 'git -C "C:/my work/app"', 'git -c user.name=test', 'git --git-dir=.git', 'git --no-pager -C ../app'];
  for (const sub of blocked) for (const prefix of prefixes) expectCommand(dir, `${prefix} ${sub}`, 2);
  for (const command of [
    'git -C C:/work/app status',
    'git -C C:/work/app push origin feature/x',
    'git -C "C:/my work/app" push -u origin fix/guard-holes',
    'git -C C:/work/app commit -m "Fix the reset of the form"',
    'git -C C:/work/app commit --amend --no-edit',
    'git -c user.name=test commit -m "x"',
    'git -C C:/work/app log --oneline -5',
    'git -C C:/work/app push --follow-tags origin feature/x',
    'git -C C:/work/app reset HEAD file.txt',
    'git -C C:/work/app clean -n',
  ]) expectCommand(dir, command, 0);
});

test('git commit -n and a git option that points the hooks elsewhere skip the checks and are blocked', () => {
  const dir = project();
  expectCommand(dir, 'git commit -n -m "x"', 2);
  expectCommand(dir, 'git -C C:/work/app commit -am "x" -n', 2);
  expectCommand(dir, 'git -c core.hooksPath=/dev/null commit -m "x"', 2);
  expectCommand(dir, 'git -c core.hookspath=nul -C C:/work/app push origin feature/x', 2);
});

test('every form of force push is blocked on every branch, and deleting the main branch is blocked', () => {
  const dir = project();
  for (const command of [
    'git push --force-with-lease origin feature/x',
    'git push --force-with-lease=feature/x:abc123 origin feature/x',
    'git push origin +feature/x',
    'git push origin +HEAD:feature/x',
    'git push --mirror origin',
    'git push origin --delete main',
    'git push origin -d master',
    'git push origin :main',
    'git -C C:/work/app push --force-with-lease origin feature/x',
  ]) expectCommand(dir, command, 2);
  for (const command of ['git push origin feature/x', 'git push -u origin feature/x', 'git push origin --delete feature/x', 'git push origin HEAD:feature/x']) {
    expectCommand(dir, command, 0);
  }
});

test('PowerShell forms of a recursive delete of the root, home or current folder are blocked', () => {
  const dir = project();
  for (const command of [
    'Remove-Item -Recurse -Force .',
    'Remove-Item . -Recurse',
    'Remove-Item -Path ~ -Recurse -Force',
    'Remove-Item -Recurse -Force $HOME',
    'Remove-Item -Recurse -Force $env:USERPROFILE',
    'Remove-Item -Recurse -Force C:\\',
    'Remove-Item -LiteralPath "C:/" -Recurse',
    'rm -r -fo *',
    'ri -Recurse ..',
    'Remove-Item -Recurse -Force .\\*',
    'cmd /c rd /s /q .',
    'rmdir /s /q C:\\',
  ]) expectCommand(dir, command, 2);
  for (const command of [
    'Remove-Item -Recurse -Force .\\dist',
    'Remove-Item -Recurse -Force ./node_modules',
    'Remove-Item .\\notes.txt',
    'Remove-Item -Force .\\build\\out.log',
  ]) expectCommand(dir, command, 0);
});

test('the guard blocks when it cannot read its input or its configuration', () => {
  const dir = project();
  const broken = spawnSync('node', [path.join(dir, '.claude', 'hooks', 'guard.mjs')], { input: '{not json', encoding: 'utf8', env: guardEnv(dir) });
  assert.equal(broken.status, 2, broken.stderr);
  assert.match(broken.stderr, /could not run/);
  fs.writeFileSync(path.join(dir, '.claude', 'hooks', 'guard-config.json'), '{');
  const noConfig = guard(dir, 'Bash', { command: 'ls' });
  assert.equal(noConfig.status, 2, noConfig.stderr);
});

test('reading a secret file is blocked anywhere, and an example file is not', () => {
  const dir = project();
  for (const file of ['.env', 'api/.env', 'api/.env.local', 'secrets/db.txt', 'deploy/keys/server.pem', 'certs/site.key', 'C:/elsewhere/.env', '../other/.env.production']) {
    const result = guard(dir, 'Read', { file_path: file });
    assert.equal(result.status, 2, `Read ${file}\n${result.stderr}`);
  }
  assert.equal(guard(dir, 'Grep', { pattern: 'KEY', path: 'api/.env' }).status, 2);
  for (const file of ['.env.example', 'api/.env.sample', 'src/environment.ts', 'docs/secrets-handling.md']) {
    const result = guard(dir, 'Read', { file_path: file });
    assert.equal(result.status, 0, `Read ${file}\n${result.stderr}`);
  }
  assert.equal(guard(dir, 'Grep', { pattern: 'x', path: 'src' }).status, 0);
  assert.equal(guard(dir, 'Grep', { pattern: 'x' }).status, 0);
});

test('the permission rules deny reading secret files on any path', () => {
  const deny = JSON.parse(fs.readFileSync(path.join(ROOT, 'guardrails', 'settings.fragment.json'), 'utf8')).permissions.deny;
  for (const rule of ['Read(./.env)', 'Read(./.env.*)', 'Read(./secrets/**)', 'Read(//**/.env)', 'Read(.env.*)', 'Read(//**/secrets/**)', 'Read(//**/*.pem)', 'Read(//**/*.key)', 'Read(//**/*.pfx)', 'Read(//**/id_rsa*)', 'Read(//**/credentials.json)']) {
    assert.ok(deny.includes(rule), `deny has ${rule}`);
  }
  // No carve-out: Read(./.env.*) always blocked .env.example too, and a carve-out would loosen it.
  assert.ok(!deny.some((rule) => rule.startsWith('Read(!')), 'no rule carves an example file out');
});

test('setting a decision record to Accepted is blocked whatever the size of the edit', () => {
  const dir = project();
  record(dir, '0002', { Status: 'Proposed' });
  const file = path.join(dir, 'docs', 'decisions', '0002-test.md');
  const text = fs.readFileSync(file, 'utf8');
  const cases = [
    ['Edit', { file_path: file, old_string: '- Status: Proposed', new_string: '- Status: Accepted' }],
    ['Edit', { file_path: file, old_string: 'Proposed', new_string: 'Accepted' }],
    ['Edit', { file_path: file, old_string: 'Status: Proposed', new_string: 'Status: Accepted' }],
    ['MultiEdit', { file_path: file, edits: [{ old_string: 'Propos', new_string: 'Accept' }] }],
    ['Write', { file_path: file, content: text.replace('Proposed', 'Accepted') }],
    ['Write', { file_path: path.join(dir, 'docs', 'decisions', '0003-new.md'), content: '# 0003 New\n\n- Status: Accepted\n' }],
  ];
  for (const [tool, input] of cases) {
    const result = guard(dir, tool, input);
    assert.equal(result.status, 2, `${tool} ${JSON.stringify(input)}\n${result.stderr}`);
  }
  assert.equal(guard(dir, 'Edit', { file_path: file, old_string: '# 0002 Test', new_string: '# 0002 A better title' }).status, 0);
});

test('an edit of an accepted record that leaves the status alone passes', () => {
  const dir = project();
  record(dir, '0002', {});
  const file = path.join(dir, 'docs', 'decisions', '0002-test.md');
  const result = guard(dir, 'Edit', { file_path: file, old_string: '# 0002 Test', new_string: '# 0002 Test, with a clearer title' });
  assert.equal(result.status, 0, result.stderr);
  // Text that writes the Accepted line itself stays blocked, as in earlier versions, also when the record was accepted already.
  // So a rewrite of the header, such as its Allows line, still needs a person.
  const rewrite = guard(dir, 'Write', { file_path: file, content: fs.readFileSync(file, 'utf8') + '\nA note.\n' });
  assert.equal(rewrite.status, 2, rewrite.stderr);
});

test('an update replaces the guard entry of an earlier local install instead of adding a second one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guardrails-install-'));
  const old = {
    hooks: {
      PreToolUse: [
        { matcher: 'Bash|Edit|Write', hooks: [{ type: 'command', command: 'node', args: ['${CLAUDE_PROJECT_DIR}/.claude/hooks/guard.mjs'] }] },
        { matcher: 'Bash', hooks: [{ type: 'command', command: 'node', args: ['tools/own-hook.mjs'] }] },
      ],
    },
  };
  fs.mkdirSync(path.join(dir, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude', 'settings.json'), JSON.stringify(old));
  const result = spawnSync('node', [path.join(ROOT, 'guardrails', 'tools', 'install.mjs'), dir, '--update'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const groups = JSON.parse(fs.readFileSync(path.join(dir, '.claude', 'settings.json'), 'utf8')).hooks.PreToolUse;
  const guards = groups.filter((g) => g.hooks.some((h) => (h.args || []).some((a) => a.endsWith('guard.mjs'))));
  assert.equal(guards.length, 1);
  assert.ok(guards[0].matcher.split('|').includes('PowerShell'));
  assert.equal(guards[0].hooks[0].onFailure, 'block');
  assert.ok(groups.some((g) => g.hooks[0].args[0] === 'tools/own-hook.mjs'), 'a hook of the project stays');
});
