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
