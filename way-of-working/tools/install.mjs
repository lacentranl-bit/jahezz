#!/usr/bin/env node
// Installs or refreshes ONE package in a project: the package this file sits in.
// Every package keeps an identical copy of this file, so that a package can install itself, also when it
// reached the machine as a Claude Code plugin. tools/check-repo.mjs verifies that the copies are the same.
// No dependencies, Node 18 or later.
//
//   node <package>/tools/install.mjs <project folder> [--plugin] [--repo <owner/repo>] [--with a,b|all] [--update] [--dry-run]
//
//   --plugin   The package is used in this project as a Claude Code plugin. The plugin then provides the
//              personas, the commands and the guard, so only the project's own files are copied: documents,
//              the script, the short rule files, the CLAUDE.md section and the settings permissions.
//   --repo     With --plugin: also write the marketplace and the enabled plugin into .claude/settings.json,
//              so that everyone who opens the project is offered the plugin.
//   --with     Add optional parts of the package (optional personas). "all" takes every one.
//   --update   Also overwrite package files that changed. Project-owned files are never overwritten.
//   --dry-run  Show what would happen and write nothing.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(file, 'utf8');
const manifest = JSON.parse(read(path.join(PKG_DIR, '.claude-plugin', 'plugin.json')));
const meta = manifest.metadata || {};
const pkg = manifest.name;
const projectOwned = meta.projectOwned || [];

const flags = { update: false, dryRun: false, plugin: false, repo: null, with: null, sameRun: [] };
let target = null;
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--update') flags.update = true;
  else if (argv[i] === '--dry-run') flags.dryRun = true;
  else if (argv[i] === '--plugin') flags.plugin = true;
  else if (argv[i] === '--repo') flags.repo = argv[++i];
  else if (argv[i] === '--with') flags.with = (argv[++i] || '').split(',').map((name) => name.trim()).filter(Boolean);
  else if (argv[i] === '--same-run') flags.sameRun = (argv[++i] || '').split(',');
  else if (!target) target = argv[i];
}
if (!target) {
  console.log(`Usage: node ${pkg}/tools/install.mjs <project folder> [--plugin] [--repo <owner/repo>] [--with <optional part>,...|all] [--update] [--dry-run]`);
  process.exit(1);
}
target = path.resolve(target);
if (!fs.existsSync(target)) {
  console.error(`The project folder does not exist: ${target}`);
  process.exit(1);
}

const write = (file, text) => {
  if (flags.dryRun) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};
const toProjectPath = (rel) => rel.replace(/^dot-claude(\/|$)/, '.claude$1').replace(/^dot-github(\/|$)/, '.github$1');
const sameText = (a, b) => a.replace(/\r\n/g, '\n') === b.replace(/\r\n/g, '\n');
// What a plugin provides by itself. In plugin mode these are not copied into the project.
const PROVIDED_BY_PLUGIN = /^\.claude\/(agents|skills|hooks)\//;

const versionsFile = path.join(target, '.claude', 'engineering-packages.json');
const versions = fs.existsSync(versionsFile) ? JSON.parse(read(versionsFile)) : {};
const log = { added: [], updated: [], kept: [], differs: [], merged: [], manual: [], models: [], same: 0 };

function walk(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return fs.statSync(full).isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });
}

// Optional parts of a package: installed only when chosen with --with, now or in an earlier run.
function chooseOptional() {
  const optional = meta.optional || {};
  const names = Object.keys(optional);
  if (!names.length || flags.plugin) return new Set();
  const earlier = versions.options?.[pkg] || [];
  let chosen = earlier;
  if (flags.with) {
    const asked = flags.with.includes('all') ? names : flags.with.filter((name) => names.includes(name));
    chosen = [...new Set([...earlier, ...asked])];
  }
  const skipped = names.filter((name) => !chosen.includes(name));
  log.optional = { chosen, skipped };
  return new Set(skipped.flatMap((name) => optional[name]));
}

// Model classes: the project's .claude/model-classes.json maps judgement, build and routine to model names.
// The manifest says which class each persona file falls back to. Returns persona name -> model name.
const MODEL_FILE = '.claude/model-classes.json';
const CLASSES = ['judgement', 'build', 'routine'];
function personaModels() {
  if (!meta.modelClass || flags.plugin) return {};
  const inProject = path.join(target, MODEL_FILE);
  const inPackage = path.join(PKG_DIR, 'files', 'dot-claude', 'model-classes.json');
  let mapping;
  try {
    mapping = JSON.parse(read(fs.existsSync(inProject) ? inProject : inPackage));
  } catch {
    log.manual.push(`${MODEL_FILE} is not valid JSON. The persona files keep the model they have.`);
    return {};
  }
  const source = mapping.sources?.[mapping.active];
  const missing = CLASSES.filter((name) => typeof source?.[name] !== 'string' || !source[name].trim());
  if (missing.length) {
    log.manual.push(`${MODEL_FILE}: source "${mapping.active}" has no model for ${missing.join(', ')}. The persona files keep the model they have.`);
    return {};
  }
  log.modelSource = `${mapping.active}: ${CLASSES.map((name) => `${name} = ${source[name]}`).join(', ')}`;
  return Object.fromEntries(Object.entries(meta.modelClass).map(([persona, cls]) => [persona, source[cls].trim()]));
}
// The model line is looked for only in the block between the first two --- lines of a persona file.
const FRONT = /^---\r?\n[\s\S]*?\r?\n---/;
const MODEL_LINE = /^model:.*$/m;
const withModel = (text, model) => text.replace(FRONT, (front) => front.replace(MODEL_LINE, () => `model: ${model}`));
const personaOf = (projectRel) => projectRel.match(/^\.claude\/agents\/([^/]+)\.md$/)?.[1];

function copyFiles(leaveOut, models) {
  const from = path.join(PKG_DIR, 'files');
  const leftFromLocal = [];
  for (const rel of walk(from)) {
    const projectRel = toProjectPath(rel);
    if (leaveOut.has(projectRel)) continue;
    const dest = path.join(target, projectRel);
    if (flags.plugin && PROVIDED_BY_PLUGIN.test(projectRel)) {
      if (fs.existsSync(dest)) leftFromLocal.push(projectRel);
      continue;
    }
    // The model comes from the mapping file. When that file cannot be used, a persona file keeps the model it has.
    const persona = personaOf(projectRel);
    const has = persona && meta.modelClass?.[persona] && fs.existsSync(dest) ? read(dest).match(FRONT)?.[0].match(MODEL_LINE)?.[0].slice(6).trim() : null;
    const model = models[persona] || has;
    const setModel = (text) => (model ? withModel(text, model) : text);
    const source = setModel(read(path.join(from, rel)));
    if (!fs.existsSync(dest)) {
      write(dest, source);
      log.added.push(projectRel);
      continue;
    }
    // A persona file whose only difference is its model line: the mapping file decides, no --update needed.
    const current = read(dest);
    if (!sameText(current, setModel(current))) {
      write(dest, setModel(current));
      log.models.push(`${projectRel} -> ${model}`);
    }
    if (sameText(setModel(current), source)) log.same += 1;
    else if (projectOwned.includes(projectRel)) log.kept.push(projectRel);
    else if (flags.update) {
      write(dest, source);
      log.updated.push(projectRel);
    } else log.differs.push(projectRel);
  }
  if (leftFromLocal.length) {
    log.manual.push(
      `${leftFromLocal.length} file(s) from an earlier local install are still in the project (${leftFromLocal.slice(0, 3).join(', ')}${leftFromLocal.length > 3 ? ', ...' : ''}). ` +
        'The plugin provides these now. Remove them, and the guard entry under "hooks" in .claude/settings.json, so that nothing runs twice.'
    );
  }
}

function mergeSettings() {
  const fragmentFile = path.join(PKG_DIR, 'settings.fragment.json');
  const fragment = fs.existsSync(fragmentFile) ? JSON.parse(read(fragmentFile)) : {};
  const marketplace = meta.marketplace;
  const pluginId = `${pkg}@${marketplace}`;
  const file = path.join(target, '.claude', 'settings.json');
  let settings = { $schema: 'https://json.schemastore.org/claude-code-settings.json' };
  if (fs.existsSync(file)) {
    try {
      settings = JSON.parse(read(file));
    } catch {
      log.manual.push(`.claude/settings.json is not valid JSON. Add the content of ${pkg}/settings.fragment.json by hand.`);
      return;
    }
  }
  const before = JSON.stringify(settings);
  for (const list of ['deny', 'ask', 'allow']) {
    const wanted = fragment.permissions?.[list] || [];
    if (!wanted.length) continue;
    settings.permissions ??= {};
    settings.permissions[list] = [...new Set([...(settings.permissions[list] || []), ...wanted])];
  }
  if (!flags.plugin) {
    // Local install: the guard is registered in the project's settings. As a plugin, the plugin registers it.
    for (const [event, groups] of Object.entries(fragment.hooks || {})) {
      settings.hooks ??= {};
      settings.hooks[event] ??= [];
      for (const group of groups) {
        const signature = JSON.stringify(group.hooks);
        if (settings.hooks[event].some((g) => g.matcher === group.matcher && JSON.stringify(g.hooks) === signature)) continue;
        // An entry that runs the same script is the package's own, from an earlier version: --update replaces it.
        const runs = (g) => JSON.stringify((g.hooks || []).map((h) => [h.command, h.args]));
        const earlier = settings.hooks[event].findIndex((g) => runs(g) === runs(group));
        if (earlier === -1) settings.hooks[event].push(group);
        else if (flags.update) settings.hooks[event][earlier] = group;
        else log.differs.push(`.claude/settings.json (the ${event} entry for ${group.hooks.map((h) => (h.args || []).join(' ')).join(', ')})`);
      }
    }
    if (settings.enabledPlugins?.[pluginId]) {
      log.manual.push(`This project enables ${pluginId} as a plugin, and now also has a local copy. Use one way: run again with --plugin, or switch the plugin off.`);
    }
  } else if (flags.repo) {
    const isUrl = /:\/\/|^git@/.test(flags.repo);
    settings.extraKnownMarketplaces ??= {};
    settings.extraKnownMarketplaces[marketplace] ??= { source: isUrl ? { source: 'git', url: flags.repo } : { source: 'github', repo: flags.repo } };
    settings.enabledPlugins ??= {};
    settings.enabledPlugins[pluginId] ??= true;
  }
  if (JSON.stringify(settings) !== before) {
    write(file, JSON.stringify(settings, null, 2) + '\n');
    log.merged.push('.claude/settings.json');
  }
}

// Keep what the project filled in between <!-- name:start --> and <!-- name:end -->.
function carryOver(oldText, newText, name) {
  const block = new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`);
  const kept = oldText.match(block);
  return kept && block.test(newText) ? newText.replace(block, () => kept[0]) : newText;
}

function mergeClaudeMd() {
  const fragmentFile = path.join(PKG_DIR, 'claude-md.fragment.md');
  if (!fs.existsSync(fragmentFile)) return;
  const start = `<!-- package:${pkg}:start -->`;
  const end = `<!-- package:${pkg}:end -->`;
  const file = path.join(target, 'CLAUDE.md');
  const fresh = `${start}\n${read(fragmentFile).trim()}\n${end}`;
  if (!fs.existsSync(file)) {
    write(file, `# Project\n\n${fresh}\n`);
    log.added.push('CLAUDE.md');
    return;
  }
  const current = read(file);
  const section = new RegExp(`${start}[\\s\\S]*?${end}`);
  const existing = current.match(section);
  if (!existing) {
    write(file, `${current.trimEnd()}\n\n${fresh}\n`);
    log.merged.push(`CLAUDE.md (${pkg} section added at the end)`);
    return;
  }
  let block = fresh;
  for (const name of ['profile', 'commands']) block = carryOver(existing[0], block, name);
  if (block !== existing[0]) {
    if (flags.update) {
      write(file, current.replace(section, () => block));
      log.updated.push(`CLAUDE.md (${pkg} section)`);
    } else log.differs.push(`CLAUDE.md (${pkg} section)`);
  }
}

function mergeGitignore() {
  const fragmentFile = path.join(PKG_DIR, 'gitignore.fragment');
  if (!fs.existsSync(fragmentFile)) return;
  const file = path.join(target, '.gitignore');
  const current = fs.existsSync(file) ? read(file) : '';
  const have = new Set(current.split(/\r?\n/).map((line) => line.trim()));
  const missing = read(fragmentFile).split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#') && !have.has(line.trim()));
  if (missing.length) {
    write(file, `${current.trimEnd()}${current.trim() ? '\n\n' : ''}# Added by the ${pkg} package\n${missing.join('\n')}\n`);
    log.merged.push('.gitignore');
  }
}

for (const entry of manifest.dependencies || []) {
  const needed = typeof entry === 'string' ? entry.split('@')[0] : entry.name;
  if (!flags.sameRun.includes(needed) && !versions[needed]) log.manual.push(`${pkg} needs the ${needed} package, which is not installed in this project.`);
}
copyFiles(chooseOptional(), personaModels());
mergeSettings();
mergeClaudeMd();
mergeGitignore();

// Re-read, so that a package installed just before this one in the same run is not lost.
const record = fs.existsSync(versionsFile) ? JSON.parse(read(versionsFile)) : {};
record[pkg] = manifest.version;
record.mode = { ...(record.mode || {}), [pkg]: flags.plugin ? 'plugin' : 'local' };
if (log.optional) record.options = { ...(record.options || {}), [pkg]: log.optional.chosen };
write(versionsFile, JSON.stringify(record, null, 2) + '\n');

console.log(`\n${pkg} ${manifest.version}${flags.plugin ? ', project files for plugin use' : ''}${flags.dryRun ? ' (dry run, nothing written)' : ''}`);
console.log(`  added ${log.added.length}, updated ${log.updated.length}, unchanged ${log.same}, merged ${log.merged.length}`);
for (const item of log.merged) console.log(`  merged   ${item}`);
for (const item of log.updated) console.log(`  updated  ${item}`);
if (log.modelSource) console.log(`  models   ${log.modelSource}`);
for (const item of log.models) console.log(`  model    ${item}`);
for (const item of log.kept) console.log(`  kept     ${item} (project-owned)`);
for (const item of log.differs) console.log(`  differs  ${item} (run with --update to take the package version)`);
for (const item of log.manual) console.log(`  NOTE     ${item}`);
if (log.optional) {
  console.log(`  optional installed: ${log.optional.chosen.join(', ') || 'none'}`);
  if (log.optional.skipped.length) console.log(`  optional left out:  ${log.optional.skipped.join(', ')} (add with --with <name>,... or --with all)`);
}
if (flags.plugin && meta.modelClass) console.log('  personas come from the plugin, all of them, with the default model per class; the Coordinator sets the model on each dispatch from .claude/model-classes.json');
