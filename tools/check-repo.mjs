#!/usr/bin/env node
// Checks that this repository is consistent before a release. Run: node tools/check-repo.mjs
// It does not replace `claude plugin validate .`, which checks the plugin and marketplace files themselves.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const list = (rel) => (exists(rel) ? fs.readdirSync(path.join(ROOT, rel)) : []);
const problems = [];
const check = (ok, message) => { if (!ok) problems.push(message); };

const market = JSON.parse(read('.claude-plugin/marketplace.json'));
const packages = market.plugins.map((entry) => entry.source.replace(/^\.\//, ''));

// 1. Every package has the same installer.
const engines = packages.map((pkg) => read(`${pkg}/tools/install.mjs`));
check(engines.every((text) => text === engines[0]), 'tools/install.mjs differs between packages. Copy one over the other.');

const ruleIds = new Set();
for (const card of list('guardrails/files/docs/guardrails').filter((name) => /^\d\d-/.test(name))) {
  for (const m of read(`guardrails/files/docs/guardrails/${card}`).matchAll(/^### ([A-Z]{3}-\d{2}) /gm)) ruleIds.add(m[1]);
}

for (const entry of market.plugins) {
  const pkg = entry.source.replace(/^\.\//, '');
  const manifest = JSON.parse(read(`${pkg}/.claude-plugin/plugin.json`));
  const meta = manifest.metadata || {};
  check(manifest.name === entry.name, `${pkg}: plugin.json name "${manifest.name}" is not the marketplace entry name "${entry.name}".`);
  check(Boolean(manifest.version), `${pkg}: plugin.json has no version.`);
  check(!entry.version, `${pkg}: the version belongs in plugin.json only, not in the marketplace entry.`);
  check(meta.marketplace === market.name, `${pkg}: metadata.marketplace "${meta.marketplace}" is not the marketplace name "${market.name}".`);
  check(read(`${pkg}/CHANGELOG.md`).includes(`## ${manifest.version} `), `${pkg}: CHANGELOG.md has no entry for ${manifest.version}.`);

  // 2. Personas: the manifest lists exactly the files that exist, each with a class and the default model of that class.
  const agentFiles = list(`${pkg}/files/dot-claude/agents`).filter((name) => name.endsWith('.md')).sort();
  const listed = (manifest.agents || []).map((p) => path.basename(p)).sort();
  check(JSON.stringify(agentFiles) === JSON.stringify(listed), `${pkg}: "agents" in plugin.json does not match the files in files/dot-claude/agents.`);
  if (agentFiles.length) {
    const mapping = JSON.parse(read(`${pkg}/files/dot-claude/model-classes.json`));
    const source = mapping.sources[mapping.active];
    for (const file of agentFiles) {
      const persona = file.replace(/\.md$/, '');
      const cls = meta.modelClass?.[persona];
      check(Boolean(cls), `${pkg}: ${persona} has no entry in metadata.modelClass.`);
      const model = read(`${pkg}/files/dot-claude/agents/${file}`).match(/^model: (.*)$/m)?.[1];
      check(!cls || model === source[cls], `${pkg}: ${persona} has model "${model}", but its class ${cls} maps to "${source[cls]}".`);
    }
  }
  for (const files of Object.values(meta.optional || {})) {
    for (const rel of files) check(exists(`${pkg}/files/${rel.replace(/^\.claude\//, 'dot-claude/')}`), `${pkg}: optional file ${rel} does not exist.`);
  }
  for (const rel of meta.projectOwned || []) {
    const inPackage = `${pkg}/files/${rel.replace(/^\.claude\//, 'dot-claude/').replace(/^\.github\//, 'dot-github/')}`;
    check(exists(inPackage) || /active\.md$|baseline\.json$/.test(rel), `${pkg}: project-owned file ${rel} is not in the package.`);
  }

  // 3. Every skill folder has a SKILL.md whose name is the folder name.
  for (const dir of [`${pkg}/skills`, `${pkg}/files/dot-claude/skills`]) {
    for (const name of list(dir)) {
      const file = `${dir}/${name}/SKILL.md`;
      check(exists(file), `${file} is missing.`);
      if (exists(file)) check(new RegExp(`^name: ${name}$`, 'm').test(read(file)), `${file}: the name in the header is not "${name}".`);
    }
  }

  // 4. A plugin hook points at a file that exists.
  if (exists(`${pkg}/hooks/hooks.json`)) {
    for (const m of read(`${pkg}/hooks/hooks.json`).matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([^"]+)/g)) check(exists(`${pkg}/${m[1]}`), `${pkg}: the hook points at ${m[1]}, which does not exist.`);
  }
}

// 5. Every rule ID mentioned anywhere is defined in a card.
function walk(rel) {
  return list(rel).flatMap((name) => {
    const child = `${rel}/${name}`;
    return fs.statSync(path.join(ROOT, child)).isDirectory() ? walk(child) : [child];
  });
}
const texts = packages.flatMap((pkg) => walk(pkg)).filter((file) => /\.(md|json|mjs|yml)$/.test(file));
for (const file of texts) {
  for (const m of read(file).matchAll(/\b(BND|SCL|PRF|REL|SEC|DAT|OBS|DLV|CST|GOV|ACC|AIG|COD)-\d{2}\b/g)) check(ruleIds.has(m[0]), `${file} mentions ${m[0]}, which no card defines.`);
}

// 6. The dependency runs one way: the guardrails never name the way of working.
const wowWords = /lead-developer|coordinator|HANDOVER|agent-management|session-management|token-management|workflow\.md|po-assistant|release-ops|ux-designer|business-analyst/i;
for (const file of texts.filter((name) => name.startsWith('guardrails/') && !name.endsWith('CHANGELOG.md') && !name.endsWith('tools/install.mjs'))) {
  check(!wowWords.test(read(file)), `${file} refers to the way of working. The guardrails must not.`);
}

// 7. The watch list: every source has its five lines, and the last review is not too old.
const notes = [];
if (exists('upstream/sources.md')) {
  const fields = ['Kind', 'Where', 'Read', 'Bears on', 'Last reviewed'];
  const sources = read('upstream/sources.md').split(/^### /m).slice(1);
  check(sources.length > 0, 'upstream/sources.md lists no source.');
  let newest = '';
  let never = 0;
  for (const block of sources) {
    const key = block.split(/\r?\n/)[0].trim();
    for (const field of fields) check(new RegExp(`^- ${field}: \\S`, 'm').test(block), `upstream/sources.md: source "${key}" has no "${field}" line.`);
    const reviewed = block.match(/^- Last reviewed: (.*)$/m)?.[1].trim() || '';
    const date = reviewed.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    check(reviewed === 'never' || Boolean(date), `upstream/sources.md: source "${key}" needs "Last reviewed: never" or a date such as 2027-01-20 followed by the version or commit.`);
    if (date) {
      check(exists(`upstream/reviews/${date}.md`), `upstream/sources.md: source "${key}" was reviewed on ${date}, but upstream/reviews/${date}.md does not exist.`);
      if (date > newest) newest = date;
    } else never += 1;
  }
  const days = newest ? Math.floor((Date.now() - Date.parse(newest)) / 86400000) : null;
  if (never) notes.push(`${never} of ${sources.length} upstream sources have never been reviewed. Run /upstream-review in this repository.`);
  else if (days > 45) notes.push(`The last upstream review was ${days} days ago. Run /upstream-review in this repository.`);
}
check(exists('.claude/skills/upstream-review/SKILL.md') === exists('upstream/sources.md'), 'The upstream-review skill and upstream/sources.md belong together: one of them is missing.');

if (problems.length) {
  for (const problem of problems) console.log(`FAIL  ${problem}`);
  process.exit(1);
}
console.log(`OK    ${packages.length} packages, ${ruleIds.size} rules, marketplace "${market.name}"`);
for (const note of notes) console.log(`NOTE  ${note}`);
