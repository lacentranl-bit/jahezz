#!/usr/bin/env node
// Installs or updates the shared packages in a project, by running each package's own installer.
// No dependencies, Node 18 or later.
//
//   node install.mjs <project folder>                      install both packages (local copies of everything)
//   node install.mjs <project folder> --only guardrails    install one package
//   node install.mjs <project folder> --with ux-designer,security-specialist
//                                                          add optional personas; "all" takes every one
//   node install.mjs <project folder> --update             also overwrite package files that changed
//   node install.mjs <project folder> --dry-run            show what would happen, write nothing
//   node install.mjs <project folder> --plugin [--repo <owner/repo>]
//                                                          the project uses the packages as Claude Code plugins:
//                                                          copy only the project's own files (see README)
//
// Each package folder is also a Claude Code plugin, and this repository is their marketplace. See README.md.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACKAGES = ['guardrails', 'way-of-working'];
const argv = process.argv.slice(2);
let target = null;
let only = null;
let asked = null;
const pass = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--only') only = argv[++i];
  else if (argv[i] === '--with') { asked = argv[++i] || ''; pass.push('--with', asked); }
  else if (argv[i] === '--repo') pass.push('--repo', argv[++i] || '');
  else if (argv[i].startsWith('--')) pass.push(argv[i]);
  else if (!target) target = argv[i];
}
if (!target || (only && !PACKAGES.includes(only))) {
  console.log('Usage: node install.mjs <project folder> [--only guardrails|way-of-working] [--with <optional part>,...|all] [--plugin [--repo <owner/repo>]] [--update] [--dry-run]');
  process.exit(1);
}
target = path.resolve(target);
if (!fs.existsSync(target)) {
  console.error(`The project folder does not exist: ${target}`);
  process.exit(1);
}
const selected = only ? [only] : PACKAGES;
if (asked !== null && !asked.split(',').includes('all')) {
  const known = selected.flatMap((pkg) => Object.keys(JSON.parse(fs.readFileSync(path.join(HERE, pkg, '.claude-plugin', 'plugin.json'), 'utf8')).metadata?.optional || {}));
  const unknown = asked.split(',').map((name) => name.trim()).filter((name) => name && !known.includes(name));
  if (unknown.length) {
    console.error(`Unknown optional part: ${unknown.join(', ')}. Available: ${known.join(', ') || 'none'}.`);
    process.exit(1);
  }
}
for (const pkg of selected) {
  const run = spawnSync(process.execPath, [path.join(HERE, pkg, 'tools', 'install.mjs'), target, ...pass, '--same-run', selected.join(',')], { stdio: 'inherit' });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
console.log(`\nNext: open Claude Code in ${target}${fs.existsSync(path.join(target, 'docs', 'guardrails', 'active.md')) ? '' : ' and run /project-setup'}.`);
