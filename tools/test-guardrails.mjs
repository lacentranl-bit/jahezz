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

test('the guard is registered for both shells and the file tools, blocks when it fails, and has a short timeout', () => {
  const wanted = ['Bash', 'PowerShell', 'Edit', 'Write', 'NotebookEdit'];
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, 'guardrails', 'hooks', 'hooks.json'), 'utf8'));
  const fragment = JSON.parse(fs.readFileSync(path.join(ROOT, 'guardrails', 'settings.fragment.json'), 'utf8'));
  for (const [name, config] of [['hooks.json', plugin], ['settings.fragment.json', fragment]]) {
    const groups = config.hooks.PreToolUse.filter((g) => g.hooks.some((h) => (h.args || []).some((a) => a.endsWith('guard.mjs'))));
    assert.equal(groups.length, 1, `${name}: one guard entry`);
    const tools = groups[0].matcher.split('|');
    for (const tool of wanted) assert.ok(tools.includes(tool), `${name}: the matcher names ${tool}`);
    assert.deepEqual([...tools].sort(), [...wanted].sort(), `${name}: the matcher names these tools and no others`);
    for (const h of groups[0].hooks) assert.ok(h.timeout > 0 && h.timeout <= 15, `${name}: a hung guard is stopped within seconds`);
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
  expectCommand(dir, 'git config core.hooksPath /dev/null', 2);
  expectCommand(dir, 'git -C C:/work/app config --local core.hooksPath .nohooks', 2);
  expectCommand(dir, 'git rebase --no-verify main', 2);
  expectCommand(dir, 'git -C C:/work/app rebase -i --no-verify main', 2);
});

test('the words of a commit message are not read as flags', () => {
  const dir = project();
  for (const command of [
    'git commit -m "Support the -n and -name options"',
    "git commit -m 'Add an -only switch, and -nn'",
    'git -C C:/work/app commit -am "Explain -n in the README"',
    'git commit --message="Document -none"',
    "git commit -F - <<'EOF'\nAdd the -n switch\n\nAlso -name.\nEOF",
    "git commit -m \"$(cat <<'EOF'\nUse -n here\nEOF\n)\"",
    "git commit -m @'\nAdd -n to the script\n'@",
  ]) expectCommand(dir, command, 0);
  expectCommand(dir, 'git commit -m "Add -n" -n', 2);
  expectCommand(dir, "git commit -n -F - <<'EOF'\nmessage\nEOF", 2);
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
    'git rm -r --cached .',
    'git -C C:/work/app rm -r --cached .',
    'Remove-Item .\\old.txt\nGet-ChildItem -Recurse\nSet-Location .',
    'rm notes.txt\nls -R .',
    'echo rd -r .',
  ]) expectCommand(dir, command, 0);
});

test('a recursive delete of home or the current folder with a trailing wildcard or braces is blocked', () => {
  const dir = project();
  for (const command of [
    'rm -r -f $HOME/*',
    'rm -r -f "${HOME}"',
    'Remove-Item -Recurse -Force ${HOME}',
    'Remove-Item -Recurse -Force "$HOME\\*"',
    'Remove-Item -Recurse -Force ~\\*',
    'Remove-Item -Recurse -Force $env:USERPROFILE\\*',
    'Remove-Item -Recurse -Force $PWD\\*',
  ]) expectCommand(dir, command, 2);
});

test('a force flag directly followed by a separator is blocked', () => {
  const dir = project();
  for (const command of ['git push -f;', 'git push --force&& echo done', 'git push origin feature/x --force|tee log.txt', 'git push --force-with-lease)']) {
    expectCommand(dir, command, 2);
  }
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

test('reads are left to the permission rules, and the guard does not check them', () => {
  const dir = project();
  for (const [tool, input] of [['Read', { file_path: '.env' }], ['Grep', { pattern: 'KEY', path: '.env' }]]) {
    assert.equal(guard(dir, tool, input).status, 0, `${tool} is not the guard's to check`);
  }
});

test('env files are guarded for writes as before, example files included where they were, and the key files of common tools too', () => {
  const dir = project();
  // As on main: the three exact example names pass, and every other .env.* name is stopped.
  for (const file of ['.env.example', 'api/.env.sample', 'config/.env.template']) {
    const result = guard(dir, 'Write', { file_path: path.join(dir, file), content: 'KEY=' });
    assert.equal(result.status, 0, `${file}\n${result.stderr}`);
  }
  for (const file of ['api/.env.local', 'api/.env.local.example', '.env.production.sample', '.env.example.local', 'home/.ssh/id_ed25519', 'home/.aws/credentials']) {
    const result = guard(dir, 'Write', { file_path: path.join(dir, file), content: 'x' });
    assert.equal(result.status, 2, `${file}\n${result.stderr}`);
  }
});

test('the permission rules deny reading secret files on any path', () => {
  const deny = JSON.parse(fs.readFileSync(path.join(ROOT, 'guardrails', 'settings.fragment.json'), 'utf8')).permissions.deny;
  for (const rule of ['Read(./.env)', 'Read(./.env.*)', 'Read(./secrets/**)', 'Read(//**/.env)', 'Read(.env.*)', 'Read(//**/*.pem)', 'Read(//**/*.key)', 'Read(//**/*.pfx)', 'Read(//**/id_rsa*)', 'Read(//**/id_ed25519*)', 'Read(//**/credentials.json)', 'Read(//**/.aws/credentials)']) {
    assert.ok(deny.includes(rule), `deny has ${rule}`);
  }
  // A folder named secrets deep in the source is not the secrets folder of SEC-01.
  assert.ok(!deny.some((rule) => /\*\*\/secrets/i.test(rule)), 'no rule for a secrets folder at any depth');
  // No carve-out: Read(./.env.*) on main stops .env.example, and a "!" rule would carve from it.
  assert.ok(!deny.some((rule) => rule.startsWith('Read(!')), 'no rule carves an example env file out');
  const ask = JSON.parse(fs.readFileSync(path.join(ROOT, 'guardrails', 'settings.fragment.json'), 'utf8')).permissions.ask;
  assert.deepEqual(ask, ['Bash(git push *)'], 'the ask list is as before');
});

test('the local settings file of the project is guarded as the project settings are, by every file tool', () => {
  const dir = project();
  for (const file of ['.claude/settings.json', '.claude/settings.local.json']) {
    for (const [tool, input] of [
      ['Write', { file_path: path.join(dir, file), content: '{}' }],
      ['Edit', { file_path: path.join(dir, file), old_string: '{', new_string: '{ ' }],
      ['NotebookEdit', { notebook_path: path.join(dir, file), new_source: '{}' }],
    ]) {
      const result = guard(dir, tool, input);
      assert.equal(result.status, 2, `${tool} ${file}\n${result.stderr}`);
      assert.match(result.stderr, /GOV-05/, `${tool} ${file}`);
    }
  }
  assert.equal(guard(dir, 'Write', { file_path: path.join(dir, '.claude', 'settings.local.json'), content: '{}' }).status, 2, 'a relative path too');
});

test("Claude Code's own settings and installed plugins in the user's home folder are guarded, and other files there are not", () => {
  const dir = project();
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'guardrails-home-'));
  const env = { HOME: home, USERPROFILE: home };
  const guarded = ['.claude/settings.json', '.claude/settings.local.json', '.claude.json', '.claude/plugins/installed_plugins.json', '.claude/plugins/cache/market/plugin/1.0.0/agents/reviewer.md', '.claude/plugins/marketplaces/market/plugin/hooks/hooks.json'];
  for (const file of guarded) {
    for (const [tool, input] of [
      ['Write', { file_path: path.join(home, file), content: '{}' }],
      ['Edit', { file_path: path.join(home, file), old_string: '{', new_string: '{ ' }],
    ]) {
      const result = guardAt(dir, tool, input, { env });
      assert.equal(result.status, 2, `${tool} ${file}\n${result.stderr}`);
      assert.match(result.stderr, /GOV-05/, `${tool} ${file}`);
    }
  }
  // The same name in another letter case is the same file on a case-insensitive disk.
  assert.equal(guardAt(dir, 'Write', { file_path: path.join(home, '.Claude', 'Settings.json'), content: '{}' }, { env }).status, 2, 'letter case');
  // Known-good controls: notes and projects kept under the home folder are not the guard's.
  for (const file of ['.claude/projects/app/memory/note.md', 'notes/todo.md', '.claude/settings.json.bak']) {
    const result = guardAt(dir, 'Write', { file_path: path.join(home, file), content: 'x' }, { env });
    assert.equal(result.status, 0, `${file}\n${result.stderr}`);
  }
  // A person who started the session unlocked may change them, as with the project's guardrail files.
  assert.equal(guardAt(dir, 'Write', { file_path: path.join(home, '.claude', 'settings.json'), content: '{}' }, { env: { ...env, GUARDRAILS_UNLOCK: '1' } }).status, 0, 'unlocked');
});

test('a shell command that switches off or removes a plugin or a marketplace is blocked, and other plugin commands pass', () => {
  const dir = project();
  for (const command of [
    'claude plugin disable guardrails@market',
    'claude plugins disable guardrails',
    'claude plugin uninstall guardrails@market',
    'claude plugin remove guardrails',
    'claude plugin prune',
    'claude plugin autoremove',
    'claude plugin marketplace remove market',
    'claude plugin marketplace rm market',
    'claude --debug plugin disable guardrails',
    'claude.exe plugin disable guardrails',
    'echo y | claude plugin uninstall guardrails',
  ]) {
    for (const tool of SHELLS) {
      const result = guard(dir, tool, { command });
      assert.equal(result.status, 2, `${tool}: ${command}\n${result.stderr}`);
      assert.match(result.stderr, /GOV-05/, `${tool}: ${command}`);
    }
  }
  for (const command of [
    'claude plugin list',
    'claude plugin validate .',
    'claude plugin update guardrails@market',
    'claude plugin marketplace update market',
    'claude plugin marketplace list',
    'git commit -m "say how to disable a plugin: claude plugin disable"',
    'grep -rn "plugin disable" docs',
  ]) expectCommand(dir, command, 0);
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
  const body = guard(dir, 'Write', { file_path: file, content: fs.readFileSync(file, 'utf8') + '\nA note.\n' });
  // A Write that holds the Accepted line stays blocked, as in earlier versions, even when the header does not change.
  assert.equal(body.status, 2, body.stderr);
});

test('an accepted record is not edited in its header: any header line, by any file tool', () => {
  const dir = project();
  record(dir, '0002', {});
  const file = path.join(dir, 'docs', 'decisions', '0002-test.md');
  fs.appendFileSync(file, '\n## Context\n\nWhy it was needed.\n\n- A list item: in the body\n');
  const text = fs.readFileSync(file, 'utf8');
  for (const [tool, input] of [
    ['Edit', { file_path: file, old_string: '- Allows: none', new_string: '- Allows: kafka' }],
    ['Edit', { file_path: file, old_string: 'none\n- Component', new_string: 'kafka\n- Component' }],
    ['Edit', { file_path: file, old_string: 'Accepted', new_string: 'Superseded' }],
    ['Edit', { file_path: file, old_string: '- Amends: none', new_string: '- Amends: none\n- Allows: redis' }],
    ['MultiEdit', { file_path: file, edits: [{ old_string: '- Expires: none', new_string: '- Expires: 2099-01-01' }] }],
  ]) {
    const result = guard(dir, tool, input);
    assert.equal(result.status, 2, `${tool} ${JSON.stringify(input)}\n${result.stderr}`);
  }
  for (const input of [
    { file_path: file, old_string: 'Why it was needed.', new_string: 'Why it was needed, with the measurement.' },
    { file_path: file, old_string: '- A list item: in the body', new_string: '- A list item: in the body, reworded' },
  ]) {
    const result = guard(dir, 'Edit', input);
    assert.equal(result.status, 0, `${JSON.stringify(input)}\n${result.stderr}`);
  }
  // A record that is only proposed is still the agent's to edit.
  record(dir, '0003', { Status: 'Proposed' });
  const proposed = path.join(dir, 'docs', 'decisions', '0003-test.md');
  assert.equal(guard(dir, 'Edit', { file_path: proposed, old_string: '- Allows: none', new_string: '- Allows: kafka' }).status, 0);
  assert.equal(text, fs.readFileSync(file, 'utf8'));
});

test('a NotebookEdit whose new source writes an Accepted line on a decision record is blocked', () => {
  const dir = project();
  record(dir, '0002', { Status: 'Proposed' });
  const file = path.join(dir, 'docs', 'decisions', '0002-test.md');
  const result = guard(dir, 'NotebookEdit', { notebook_path: file, new_source: '- Status: Accepted' });
  assert.equal(result.status, 2, result.stderr);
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

// Git worktrees. A file in another working tree of the project's repository is guarded as in the checkout.
// Real git makes the worktrees; the guard itself never starts git.
const git = (dir, ...args) => {
  const settings = ['user.name=test', 'user.email=test@example.invalid', 'commit.gpgsign=false', 'core.autocrlf=false'];
  const result = spawnSync('git', ['-C', dir, ...settings.flatMap((s) => ['-c', s]), ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, `git ${args.join(' ')}\n${result.stderr}`);
};
const commit = (dir) => {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'test');
};
// A folder that holds the checkout "app"; worktrees go beside it. Record 0002 is proposed, 0003 is accepted.
function repository(values) {
  const app = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'guardrails-worktree-')), 'app');
  fs.renameSync(project(values), app);
  record(app, '0002', { Status: 'Proposed' });
  record(app, '0003', {});
  git(app, 'init', '-q');
  commit(app);
  return app;
}
function worktree(app, ...place) {
  const dir = path.resolve(app, ...place);
  git(app, 'worktree', 'add', '-q', '--detach', dir);
  return dir;
}
const beside = (app, name = 'task-1') => worktree(app, '..', 'app.worktrees', name);
// Git hides the .git file of a worktree on Windows, and a hidden file cannot be overwritten in place.
function setGitFile(tree, text) {
  fs.rmSync(path.join(tree, '.git'));
  fs.writeFileSync(path.join(tree, '.git'), text);
}
// The guard of the project in "dir", with the folder the session is in and extra environment variables.
const guardAt = (dir, tool_name, tool_input, { cwd = dir, env = {} } = {}) =>
  spawnSync(process.execPath, [path.join(dir, '.claude', 'hooks', 'guard.mjs')], {
    input: JSON.stringify({ tool_name, tool_input, cwd }),
    encoding: 'utf8',
    env: { ...guardEnv(dir), ...env },
  });
const CARD = 'docs/guardrails/05-security.md';
const PROFILE = 'docs/guardrails/project-profile.md';
function expectWrite(dir, file, status, options) {
  const result = guardAt(dir, 'Write', { file_path: file, content: 'x' }, options);
  assert.equal(result.status, status, `${file} from ${dir}\n${result.stderr}`);
  if (status === 2) assert.match(result.stderr, /BLOCKED by guardrail/, file);
}
// Every kind of guarded file in one working tree, and files an agent may write there.
function expectGuarded(app, tree) {
  for (const file of [CARD, 'docs/guardrails/guides/05-security.md', '.claude/settings.json', '.claude/hooks/guard.mjs', 'scripts/guardrails.mjs', '.github/workflows/guardrails.yml', PROFILE]) {
    expectWrite(app, path.join(tree, file), 2);
  }
  const proposed = path.join(tree, 'docs', 'decisions', '0002-test.md');
  const accepted = path.join(tree, 'docs', 'decisions', '0003-test.md');
  for (const [tool, input] of [
    ['Edit', { file_path: proposed, old_string: 'Proposed', new_string: 'Accepted' }],
    ['Write', { file_path: path.join(tree, 'docs', 'decisions', '0004-new.md'), content: '- Status: Accepted\n' }],
    ['NotebookEdit', { notebook_path: proposed, new_source: '- Status: Accepted' }],
    ['Edit', { file_path: accepted, old_string: '- Allows: none', new_string: '- Allows: kafka' }],
  ]) {
    const result = guardAt(app, tool, input);
    assert.equal(result.status, 2, `${tool} ${JSON.stringify(input)}\n${result.stderr}`);
    assert.match(result.stderr, /GOV-05/);
  }
  for (const file of ['src/app.ts', 'docs/guardrails/sizing.md', 'package.json']) expectWrite(app, path.join(tree, file), 0);
  assert.equal(guardAt(app, 'Edit', { file_path: proposed, old_string: '- Allows: none', new_string: '- Allows: kafka' }).status, 0);
}

test('a guardrail file in a git worktree beside the checkout is guarded as in the checkout', () => {
  const app = repository();
  const tree = beside(app);
  expectGuarded(app, tree);
  expectWrite(app, path.join(tree, CARD), 0, { env: { GUARDRAILS_UNLOCK: '1' } });
  // The lists come from the guard that runs, not from the copy on the branch.
  fs.writeFileSync(path.join(tree, '.claude', 'hooks', 'guard-config.json'), '{}');
  expectWrite(app, path.join(tree, CARD), 2);
});

test('a guardrail file in a git worktree inside the checkout is guarded as in the checkout', () => {
  const app = repository();
  expectGuarded(app, worktree(app, '.claude', 'worktrees', 'task-1'));
});

test('a session that runs in a worktree guards the main checkout and the other worktrees', () => {
  const app = repository();
  const session = beside(app);
  expectWrite(session, path.join(session, CARD), 2);
  expectGuarded(session, app);
  expectGuarded(session, beside(app, 'task-2'));
});

test('a relative path and a path with dots are followed into the worktree', () => {
  const app = repository();
  const tree = beside(app);
  expectWrite(app, CARD, 2, { cwd: tree });
  expectWrite(app, '05-security.md', 2, { cwd: path.join(tree, 'docs', 'guardrails') });
  expectWrite(app, `../app.worktrees/task-1/${CARD}`, 2);
  expectWrite(app, `${app}/docs/../../app.worktrees/task-1/src/../${CARD}`, 2);
  expectWrite(app, 'src/app.ts', 0, { cwd: tree });
});

test('a guardrail file that does not exist yet is guarded in a worktree, in a folder that exists and in a new one', () => {
  const app = repository();
  const tree = beside(app);
  for (const file of ['docs/guardrails/14-new.md', '.claude/hooks/new/folder/extra.mjs', '.github/workflows/guardrails.yml']) {
    assert.ok(!fs.existsSync(path.join(tree, file)), file);
    expectWrite(app, path.join(tree, file), 2);
  }
});

test('a worktree path is recognised in every form Windows writes it', { skip: process.platform !== 'win32' }, () => {
  const app = repository();
  const file = path.join(beside(app), CARD);
  const lower = (p) => p[0].toLowerCase() + p.slice(1);
  const slashes = (p) => p.split('\\').join('/');
  for (const form of [file, slashes(file), lower(file), slashes(lower(file)), file.toUpperCase()]) expectWrite(app, form, 2);
  expectWrite(app, file, 2, { env: { CLAUDE_PROJECT_DIR: slashes(lower(app)) } });
});

test('a project folder reached through a link still knows its worktrees', () => {
  const app = repository();
  const file = path.join(beside(app), CARD);
  const link = path.join(path.dirname(app), 'link');
  fs.symlinkSync(app, link, 'junction');
  expectWrite(app, file, 2, { env: { CLAUDE_PROJECT_DIR: link } });
});

test('a worktree whose .git file holds a relative path is recognised', () => {
  const app = repository();
  const tree = beside(app);
  setGitFile(tree, 'gitdir: ../../app/.git/worktrees/task-1\n');
  git(tree, 'status');
  expectWrite(app, path.join(tree, CARD), 2);
  expectWrite(app, path.join(tree, 'src', 'app.ts'), 0);
});

test('the guard needs no git program to recognise a worktree', () => {
  const app = repository();
  const file = path.join(beside(app), CARD);
  const env = Object.fromEntries(Object.keys(process.env).filter((key) => key.toUpperCase() === 'PATH').map((key) => [key, '']));
  expectWrite(app, file, 2, { env });
});

test('files of another repository, of a clone, and outside any repository are left alone as before', () => {
  const app = repository();
  const base = path.dirname(app);
  const other = repository();
  const clone = path.join(base, 'clone');
  git(base, 'clone', '-q', app, clone);
  for (const dir of [other, beside(other), clone, path.join(base, 'plain')]) {
    expectWrite(app, path.join(dir, CARD), 0);
    expectWrite(app, path.join(dir, PROFILE), 0);
    // As before: a secret name is stopped anywhere, and a manifest is judged by the session's own project.
    expectWrite(app, path.join(dir, '.env'), 2);
    assert.equal(guardAt(app, 'Write', { file_path: path.join(dir, 'package.json'), content: '{"kafkajs":"1"}' }).status, 2, dir);
  }
  // A project that is in no repository has no worktrees.
  const loose = project();
  expectWrite(loose, path.join(loose, CARD), 2);
  expectWrite(loose, path.join(app, CARD), 0);
});

test('a .git entry further down does not hide the guardrail files above it', () => {
  const app = repository();
  const tree = beside(app);
  const pointer = fs.readFileSync(path.join(tree, '.git'), 'utf8');
  for (const dir of [app, tree]) {
    fs.writeFileSync(path.join(dir, 'docs', 'guardrails', '.git'), pointer);
    expectWrite(app, path.join(dir, CARD), 2);
    // A repository of its own, such as a submodule, is not the project, in the checkout or in the worktree.
    const lib = path.join(dir, 'vendor', 'lib');
    fs.mkdirSync(lib, { recursive: true });
    git(lib, 'init', '-q');
    expectWrite(app, path.join(lib, CARD), 0);
    git(path.join(dir, '.claude', 'hooks'), 'init', '-q');
    expectWrite(app, path.join(dir, '.claude', 'hooks', 'guard.mjs'), 2);
  }
});

test('a project in a subfolder of its repository is guarded at the same place in a worktree', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'guardrails-worktree-'));
  const repo = path.join(base, 'repo');
  const app = path.join(repo, 'apps', 'web');
  fs.mkdirSync(path.dirname(app), { recursive: true });
  fs.renameSync(project(), app);
  git(repo, 'init', '-q');
  commit(repo);
  const tree = worktree(repo, '..', 'task-1');
  expectWrite(app, path.join(tree, 'apps', 'web', CARD), 2);
  expectWrite(app, path.join(tree, 'apps', 'web', PROFILE), 2);
  // Another project of the same repository is not this one, in the checkout or in the worktree.
  for (const dir of [repo, tree]) {
    expectWrite(app, path.join(dir, CARD), 0);
    expectWrite(app, path.join(dir, 'apps', 'api', CARD), 0);
  }
});

// A manifest that brings in one technology, written by a session in "dir".
const writeManifest = (dir, file, name) => guardAt(dir, 'Write', { file_path: file, content: `{"dependencies":{"${name}":"1.0.0"}}` });
function expectManifest(session, dir, name, status, why) {
  const result = writeManifest(session, path.join(dir, 'package.json'), name);
  assert.equal(result.status, status, `${name}: ${why}\n${result.stderr}`);
  if (status === 2) assert.match(result.stderr, /SCL-03/, why);
  return result.stderr;
}
function setTier(dir, tier) {
  const file = path.join(dir, PROFILE);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^- tier: .*$/m, `- tier: ${tier}`));
}

test('technology in a worktree must be allowed by the session project and by that worktree', () => {
  const app = repository();
  const [tree, medium, unset] = ['task-1', 'task-2', 'task-3'].map((name) => beside(app, name));
  record(tree, '0005', { Allows: 'kafkajs' });
  const why = expectManifest(app, tree, 'kafkajs', 2, 'accepted on this branch only');
  assert.match(why, /must both allow it: merge a record that is accepted on one branch only, or run the session in that worktree/);
  assert.doesNotMatch(expectManifest(app, app, 'kafkajs', 2, 'not accepted in the checkout'), /worktree/);
  expectManifest(tree, tree, 'kafkajs', 0, 'accepted, and the session runs in that worktree');
  record(app, '0005', { Allows: 'kafkajs' });
  expectManifest(app, tree, 'kafkajs', 0, 'accepted in both');
  record(app, '0006', { Allows: 'mongodb' });
  expectManifest(app, app, 'mongodb', 0, 'accepted in the checkout');
  expectManifest(app, tree, 'mongodb', 2, 'accepted in the checkout only');
  // A path that goes through the worktree and out of it again is not in it.
  const through = writeManifest(app, `${tree}/../../plain/package.json`, 'mongodb');
  assert.equal(through.status, 0, through.stderr);

  setTier(medium, 'M');
  expectManifest(app, medium, 'redis', 2, 'tier M on this branch only');
  expectManifest(medium, medium, 'redis', 0, 'tier M, and the session runs in that worktree');
  expectManifest(medium, app, 'redis', 2, 'tier S in the folder of the file');
  // A branch from before the tier was set: the project's own tier counts, and its profile stays closed.
  setTier(unset, '?');
  expectManifest(app, unset, 'mongodb', 2, 'no tier and no record on the branch');
  expectWrite(app, path.join(unset, PROFILE), 2);
  // An install command names no file, so it is judged by the session's project, whatever folder it runs in.
  for (const [name, status] of [['redis', 2], ['mongodb', 0]]) {
    assert.equal(guardAt(app, 'Bash', { command: `npm install ${name}` }, { cwd: medium }).status, status, name);
  }
});

test('a record or a profile with a .git file beside it unlocks no technology', () => {
  const app = repository();
  const tree = beside(app);
  const accepted = '# 0001\n\n- Status: Accepted\n- Allows: redis\n';
  for (const [dir, pointer, files] of [
    [path.join(app, 'src'), 'gitdir: ../.git\n', { 'docs/decisions/0001-x.md': accepted }],
    [path.join(app, 'lib'), 'gitdir: ../.git\n', { [PROFILE]: '- tier: L\n' }],
    [path.join(tree, 'web'), fs.readFileSync(path.join(tree, '.git'), 'utf8'), { 'docs/decisions/0001-x.md': accepted }],
  ]) {
    for (const [name, content] of Object.entries({ ...files, '.git': pointer })) {
      fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
      fs.writeFileSync(path.join(dir, name), content);
    }
    expectManifest(app, dir, 'redis', 2, dir);
  }
});

test('a manifest that only the list of the worktree names is judged by both as well', () => {
  const app = repository();
  const tree = beside(app);
  const file = path.join(app, '.claude', 'hooks', 'guard-config.json');
  fs.writeFileSync(file, JSON.stringify({ ...JSON.parse(fs.readFileSync(file, 'utf8')), manifestFiles: ['deploy/stack.json'] }));
  record(tree, '0005', { Allows: 'redis' });
  assert.equal(writeManifest(app, path.join(tree, 'deploy', 'stack.json'), 'redis').status, 2);
  assert.equal(writeManifest(app, path.join(tree, 'deploy', 'stack.json'), 'react').status, 0);
});

test('the files that lead git from a folder to its repository are not written by the file tools', () => {
  const app = repository();
  const tree = beside(app);
  const main = path.join(app, '.git');
  for (const file of [
    path.join(tree, '.git'), path.join(app, 'src', '.git'), path.join(main, 'commondir'),
    path.join(main, 'worktrees', 'task-1', 'commondir'), path.join(main, 'worktrees', 'task-1', 'gitdir'),
    path.join(app, 'hub.git', 'worktrees', 'task-1', 'commondir'),
  ]) {
    expectWrite(app, file, 2);
    assert.match(guardAt(app, 'Edit', { file_path: file, old_string: 'a', new_string: 'b' }).stderr, /which repository a folder belongs to/, file);
  }
  for (const dir of [app, tree]) {
    for (const file of ['.gitignore', '.gitattributes', '.gitmodules', 'src/.gitkeep', '.github/workflows/ci.yml', '.github/dependabot.yml', 'src/git/worktrees/list.ts', 'src/app.ts']) {
      expectWrite(app, path.join(dir, file), 0);
    }
  }
  expectWrite(app, path.join(main, 'COMMIT_EDITMSG'), 0);
});

test('the profile in a worktree can be filled in while no tier is set', () => {
  const app = repository({ tier: '?' });
  expectWrite(app, path.join(beside(app), PROFILE), 0);
});

test('a .git that leads to no git directory blocks the edits under its folder, and the message says so', () => {
  const app = repository();
  const tree = beside(app);
  const pointer = fs.readFileSync(path.join(tree, '.git'), 'utf8');
  const commondir = path.join(app, '.git', 'worktrees', 'task-1', 'commondir');
  const expectBlocked = (why) => {
    const { status, stderr } = guardAt(app, 'Write', { file_path: path.join(tree, 'src', 'app.ts'), content: 'x' });
    assert.equal(status, 2, `${why}\n${stderr}`);
    assert.ok(stderr.includes(`Edits under ${tree} are blocked`), `${why}\n${stderr}`);
    assert.doesNotMatch(stderr, /could not run|Nothing passes/, why);
  };
  for (const text of ['gitdir: ../../app/.git/worktrees/gone\n', 'not a pointer\n', '', `gitdir: ${path.join(app, 'docs')}\n`, `gitdir: ${path.join(app, CARD)}\n`]) {
    setGitFile(tree, text);
    expectBlocked(`.git: ${JSON.stringify(text)}`);
  }
  setGitFile(tree, pointer);
  for (const text of ['', '../../../nope\n', '../../../docs\n']) {
    fs.writeFileSync(commondir, text);
    expectBlocked(`commondir: ${JSON.stringify(text)}`);
  }
  fs.rmSync(commondir);
  expectBlocked('no commondir');
  fs.writeFileSync(commondir, '../..\n');
  expectWrite(app, path.join(tree, 'src', 'app.ts'), 0);
});

test('a broken .git of the session project blocks edits in other repositories only', () => {
  const app = repository();
  const tree = beside(app);
  setGitFile(tree, 'gitdir: ../../app/.git/worktrees/gone\n');
  expectWrite(tree, path.join(tree, 'src', 'app.ts'), 0);
  expectWrite(tree, path.join(tree, CARD), 2);
  expectWrite(tree, path.join(path.dirname(app), 'plain', 'app.ts'), 0);
  const { status, stderr } = guardAt(tree, 'Write', { file_path: path.join(app, 'src', 'app.ts'), content: 'x' });
  assert.equal(status, 2, stderr);
  assert.ok(stderr.includes(`Edits under ${app} are blocked`) && stderr.includes(path.join(tree, '.git')), stderr);
});

test('a .git folder that holds no repository is passed over, as git does', () => {
  const app = repository();
  const tree = beside(app);
  for (const [dir, child] of [[path.join(path.dirname(app), 'plain'), 'hooks'], [path.join(app, 'fixture'), ''], [path.join(tree, 'docs', 'guardrails'), ''], [path.join(tree, 'src'), 'hooks']]) {
    fs.mkdirSync(path.join(dir, '.git', child), { recursive: true });
    if (!dir.endsWith('guardrails')) expectWrite(app, path.join(dir, 'app.ts'), 0);
  }
  expectWrite(app, path.join(tree, CARD), 2);
  // One that has lost its objects is a damaged repository.
  const damaged = path.join(path.dirname(app), 'damaged');
  git(path.dirname(app), 'init', '-q', damaged);
  expectWrite(app, path.join(damaged, 'app.ts'), 0);
  fs.rmSync(path.join(damaged, '.git', 'objects'), { recursive: true });
  expectWrite(app, path.join(damaged, 'app.ts'), 2);
  fs.rmSync(path.join(app, '.git', 'HEAD'));
  expectWrite(app, path.join(tree, CARD), 2);
});

test('a very deep path is judged within the time the hook has', () => {
  const app = repository();
  const tree = beside(app);
  const deep = '/a'.repeat(12000);
  const timed = (file) =>
    spawnSync(process.execPath, [path.join(app, '.claude', 'hooks', 'guard.mjs')], {
      input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: file, content: 'x' }, cwd: app }),
      encoding: 'utf8',
      env: guardEnv(app),
      timeout: 10000,
    });
  for (const [file, status] of [[`${tree}/src${deep}/x.ts`, 0], [`${app}/src${deep}/x.ts`, 0], [`${tree}/.claude/hooks${deep}/x.mjs`, 2]]) {
    const result = timed(file);
    assert.equal(result.status, status, `${file.slice(0, 120)}: ${result.error?.code} ${result.stderr.slice(0, 200)}`);
    if (status === 2) assert.match(result.stderr, /is a guardrail file/);
  }
});

test('the view from the session project comes first', () => {
  const app = repository();
  const dir = path.join(app, '.claude', 'hooks', 'x');
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, '.git'), 'not a pointer');
  assert.match(guardAt(app, 'Write', { file_path: path.join(dir, 'y.mjs'), content: 'x' }).stderr, /is a guardrail file/);
});
