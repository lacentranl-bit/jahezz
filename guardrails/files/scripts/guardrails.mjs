#!/usr/bin/env node
// Guardrail tool. No dependencies, Node 18 or later.
//
//   node scripts/guardrails.mjs build            write docs/guardrails/active.md for this project's tier
//   node scripts/guardrails.mjs check [--strict] verify cards, profile, active.md, exceptions and traceability
//   node scripts/guardrails.mjs list [--stage design|code|review|release] [--area BND,SEC] [--type hard|soft] [--checks]
//   node scripts/guardrails.mjs guide [<decision> ...] [--area SCL] [--search word]   the decision guide: when to use what, with sources
//   node scripts/guardrails.mjs guide --rule SCL-07 | --coverage                    what a rule rests on: sources, course material or our own proposal
//   node scripts/guardrails.mjs report [--json]   guardrail health as numbers, for each release
//   node scripts/guardrails.mjs ratchet <RULE-ID> <count> [--update]   hold a count of findings that may only fall
//
// "list" and "guide" are what agents use: they print only what a task needs, which keeps context small.

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'docs', 'guardrails');
const PROFILE = join(DIR, 'project-profile.md');
const ACTIVE = join(DIR, 'active.md');
const DECISIONS = join(ROOT, 'docs', 'decisions');
const BASELINE = join(DIR, 'baseline.json');
const GUIDES = join(DIR, 'guides');

const REQUIRED_FIELDS = ['Tiers', 'Stage', 'Type', 'Rule', 'Check'];
const FLAGS = ['ui', 'ai', 'multi-tenant', 'personal-data', 'entitlements'];
const ASSURANCE = ['standard', 'high'];
const STAGES = ['design', 'code', 'review', 'release'];
const SKIP_DIRS = new Set(['.git', 'node_modules', 'docs', '.claude', 'dist', 'build', 'out', 'target', 'bin', 'obj', '.venv', 'venv', 'coverage', '.next']);

const read = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

function readProfile() {
  const values = {};
  if (!existsSync(PROFILE)) return values;
  for (const line of read(PROFILE).split('\n')) {
    const m = line.match(/^- ([a-z0-9-]+):\s*(.*)$/);
    if (m) values[m[1]] = m[2].trim();
  }
  return values;
}

function readCards() {
  const cards = [];
  for (const name of readdirSync(DIR).filter((n) => /^\d{2}-.+\.md$/.test(n)).sort()) {
    const lines = read(join(DIR, name)).split('\n');
    const title = (lines[0] || '').replace(/^#\s*/, '').trim();
    const prefix = (title.match(/\(([A-Z]{3})\)/) || [])[1] || '';
    const rules = [];
    let current = null;
    for (const line of lines) {
      const head = line.match(/^### ([A-Z]{3}-\d{2}) (.+)$/);
      if (head) {
        current = { id: head[1], title: head[2].trim(), fields: {}, file: name };
        rules.push(current);
        continue;
      }
      const field = line.match(/^- ([A-Za-z-]+):\s*(.+)$/);
      if (current && field) current.fields[field[1]] = field[2].trim();
    }
    cards.push({ file: name, title, prefix, rules });
  }
  return cards;
}

function profileProblems(profile) {
  const problems = [];
  if (!['S', 'M', 'L'].includes(profile.tier)) problems.push('tier is not set to S, M or L');
  if (!ASSURANCE.includes(profile.assurance)) problems.push('assurance is not set to standard or high');
  for (const flag of FLAGS) {
    if (!['yes', 'no'].includes(profile[flag])) problems.push(`${flag} is not set to yes or no`);
  }
  return problems;
}

const listOf = (text) => (text || '').split(',').map((part) => part.trim().toLowerCase()).filter((part) => part && part !== 'none' && part !== '?');

// The components this project runs: the profile's "components" line, plus every accepted decision record's "Component" line.
function componentsInUse(profile) {
  const inUse = new Set(listOf(profile.components));
  for (const record of decisionRecords()) {
    if (/^accepted/i.test(record.status)) for (const name of listOf(record.component)) inUse.add(name);
  }
  return inUse;
}
const knownComponents = (cards) => new Set(cards.flatMap((c) => c.rules).flatMap((r) => listOf(r.fields.Component)));

function isActive(rule, profile) {
  // Three switches. Scale (the tier) switches rules on by size.
  // Assurance switches the rules marked "Assurance: high" on by what is at stake, whatever the size.
  // A component in use switches on the rules marked with that component, whatever the size.
  const byScale = (rule.fields.Tiers || '').split(/\s+/).includes(profile.tier);
  const byAssurance = rule.fields.Assurance === 'high' && profile.assurance === 'high';
  profile.inUse ??= componentsInUse(profile);
  const byComponent = listOf(rule.fields.Component).some((name) => profile.inUse.has(name));
  if (!byScale && !byAssurance && !byComponent) return false;
  const condition = rule.fields['Applies-if'];
  return !condition || profile[condition] === 'yes';
}

const kind = (rule) => (rule.fields.Type || '').split(' ')[0];
const cell = (text) => String(text || '').replace(/\|/g, '/');

function render(profile, cards) {
  const all = cards.flatMap((c) => c.rules);
  const active = all.filter((r) => isActive(r, profile));
  const hard = active.filter((r) => kind(r) === 'hard').length;
  const out = [
    '# Active guardrails',
    '',
    'Generated by `node scripts/guardrails.mjs build` from the project profile and the cards. Do not edit by hand.',
    '',
    `Profile: scale ${profile.tier} · assurance ${profile.assurance} · ${FLAGS.map((f) => `${f}: ${profile[f]}`).join(' · ')}`,
    `Components in use: ${[...componentsInUse(profile)].sort().join(', ') || 'none'}`,
    `Active rules: ${active.length} of ${all.length} (hard: ${hard}, soft: ${active.length - hard})`,
    '',
    'This is the index. For the check behind a rule, run `node scripts/guardrails.mjs list --checks --area <PREFIX>`. For the reasoning, open the card.',
    '',
  ];
  for (const card of cards) {
    const rows = card.rules.filter((r) => isActive(r, profile));
    if (rows.length === 0) continue;
    out.push(`## ${card.title}`, '', '| ID | Rule | Type | Stage |', '|---|---|---|---|');
    for (const r of rows) out.push(`| ${r.id} | ${cell(r.title)} | ${cell(r.fields.Type)} | ${cell(r.fields.Stage)} |`);
    out.push('');
  }
  return out.join('\n');
}

function decisionRecords() {
  if (!existsSync(DECISIONS)) return [];
  return readdirSync(DECISIONS)
    .filter((n) => /^\d{4}-.+\.md$/.test(n) && !n.startsWith('0000-'))
    .map((name) => {
      const text = read(join(DECISIONS, name));
      const get = (key) => ((text.match(new RegExp(`^- ${key}:\\s*(.+)$`, 'im')) || [])[1] || '').trim();
      return { name, status: get('Status'), exceptionTo: get('Exception-to'), expires: get('Expires'), component: get('Component') };
    });
}

function findReferences(ids) {
  const found = new Set();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (SKIP_DIRS.has(name)) continue;
      const full = join(dir, name);
      let stat;
      try { stat = statSync(full); } catch { continue; }
      if (stat.isDirectory()) { walk(full); continue; }
      // Documentation and this script do not count as enforcement.
      if (stat.size > 512 * 1024 || name.endsWith('.md') || relative(ROOT, full).startsWith('scripts')) continue;
      let text;
      try { text = readFileSync(full, 'utf8'); } catch { continue; }
      for (const id of ids) if (!found.has(id) && text.includes(id)) found.add(id);
    }
  };
  walk(ROOT);
  return found;
}

// The decision guide: docs/guardrails/guides/NN-*.md holds entries "### key: Title" with "- Field:" lines,
// and sources.md holds one "- [key]: ..." line per source.
function readGuide() {
  const entries = [];
  const sources = new Map();
  const kinds = new Map();
  if (!existsSync(GUIDES)) return { entries, sources, kinds };
  for (const line of existsSync(join(GUIDES, 'sources.md')) ? read(join(GUIDES, 'sources.md')).split('\n') : []) {
    const m = line.match(/^- \[([a-z0-9-]+)\]:\s*(.+)$/);
    if (m) sources.set(m[1], m[2].trim());
    if (m) kinds.set(m[1], m[2].trim().split('.')[0].toLowerCase());
  }
  for (const name of readdirSync(GUIDES).filter((n) => /^\d{2}-.+\.md$/.test(n)).sort()) {
    let current = null;
    for (const line of read(join(GUIDES, name)).split('\n')) {
      const head = line.match(/^### ([a-z0-9-]+): (.+)$/);
      if (head) {
        current = { key: head[1], title: head[2].trim(), fields: {}, lines: [], file: name };
        entries.push(current);
        continue;
      }
      if (!current) continue;
      if (/^#{1,2} /.test(line)) { current = null; continue; }
      current.lines.push(line);
      const field = line.match(/^- ([A-Za-z ]+):\s*(.*)$/);
      if (field) current.fields[field[1]] = field[2].trim();
    }
  }
  for (const entry of entries) {
    entry.text = entry.lines.join('\n').trim();
    entry.cites = [...new Set([...entry.text.matchAll(/\[([a-z0-9-]+)\]/g)].map((m) => m[1]))];
    entry.rules = [...(entry.fields.Rules || '').matchAll(/[A-Z]{3}-\d{2}/g)].map((m) => m[0]);
    entry.own = [...(entry.fields['Own proposal'] || '').matchAll(/[A-Z]{3}-\d{2}/g)].map((m) => m[0]);
    // An entry whose every source is teaching material rests on course material only.
    const cited = entry.cites.filter((key) => kinds.has(key));
    entry.courseOnly = cited.length > 0 && cited.every((key) => kinds.get(key) === 'course');
  }
  return { entries, sources, kinds };
}

// What a rule rests on: 'own' when an entry marks it as this package's proposal, 'course' when every entry
// that leads to it cites teaching material only, 'sourced' otherwise, 'none' when no entry names it.
function basisOf(id, entries) {
  const mine = entries.filter((e) => e.rules.includes(id));
  if (!mine.length) return 'none';
  if (mine.some((e) => e.own.includes(id))) return 'own';
  return mine.every((e) => e.courseOnly) ? 'course' : 'sourced';
}
const BASIS = {
  sourced: 'published sources (case study, incident, law, study, standard or reference guidance)',
  course: 'course material only',
  own: "this package's own proposal",
  none: 'no decision entry',
};

function guide(args) {
  const { entries, sources } = readGuide();
  if (!entries.length) {
    console.log('No decision guide found in docs/guardrails/guides.');
    process.exit(1);
  }
  const option = (name) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const area = option('area') ? option('area').toUpperCase().split(',') : null;
  const word = option('search') ? option('search').toLowerCase() : null;
  const keys = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--area', '--search', '--rule'].includes(args[i - 1])));
  if (option('rule')) {
    const id = option('rule').toUpperCase();
    const mine = entries.filter((e) => e.rules.includes(id));
    console.log(`${id} rests on: ${BASIS[basisOf(id, entries)]}`);
    for (const e of mine) console.log(`  ${e.key}: ${e.title}\n      strength: ${e.fields.Strength || ''}`);
    console.log(mine.length ? '(For an entry in full: node scripts/guardrails.mjs guide <name>)' : '(No decision entry names this rule.)');
    return;
  }
  if (args.includes('--coverage')) {
    const ids = readCards().flatMap((c) => c.rules).map((r) => r.id);
    const groups = { sourced: [], course: [], own: [], none: [] };
    for (const id of ids) groups[basisOf(id, entries)].push(id);
    console.log(`${ids.length} rules, ${entries.length} decisions, ${sources.size} sources.`);
    for (const name of ['sourced', 'course', 'own', 'none']) {
      if (name === 'none' && !groups.none.length) continue;
      console.log(`\n${groups[name].length} rules rest on ${BASIS[name]}:\n  ${groups[name].join(' ') || '-'}`);
    }
    console.log('\nAn entry often mixes the three: its Strength line says which part rests on what. For one rule: node scripts/guardrails.mjs guide --rule <ID>');
    return;
  }
  const full = (entry) => {
    console.log(`### ${entry.key}: ${entry.title}\n${entry.text}`);
    const cited = entry.cites.filter((key) => sources.has(key));
    if (cited.length) console.log(`\nSources:\n${cited.map((key) => `- [${key}] ${sources.get(key)}`).join('\n')}`);
    console.log('');
  };
  if (keys.length) {
    for (const key of keys) {
      const entry = entries.find((e) => e.key === key);
      if (entry) full(entry);
      else console.log(`No decision named "${key}". Run: node scripts/guardrails.mjs guide`);
    }
    return;
  }
  let shown = entries;
  if (area) shown = shown.filter((e) => e.rules.some((id) => area.includes(id.slice(0, 3))));
  if (word) shown = shown.filter((e) => `${e.key} ${e.title} ${e.text}`.toLowerCase().includes(word));
  for (const entry of shown) console.log(`${entry.key}: ${entry.title}\n    signs: ${entry.fields.Signs || ''}`);
  console.log(`(${shown.length} decisions. For one in full, with its sources: node scripts/guardrails.mjs guide <name>)`);
}

const readBaseline = () => (existsSync(BASELINE) ? JSON.parse(read(BASELINE)) : {});

// Rule IDs mentioned in the project's Markdown that no card defines (a renamed or removed rule).
function unknownIds(cards) {
  const ids = new Set(cards.flatMap((c) => c.rules).map((r) => r.id));
  const prefixes = new Set(cards.map((c) => c.prefix));
  const unknown = new Map();
  const scan = (file) => {
    for (const id of read(file).match(/\b[A-Z]{3}-\d{2}\b/g) || []) {
      if (prefixes.has(id.slice(0, 3)) && !ids.has(id)) unknown.set(id, relative(ROOT, file).split('\\').join('/'));
    }
  };
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules' || name === '.git') continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.md')) scan(full);
    }
  };
  for (const start of ['.claude', 'docs', 'tests']) if (existsSync(join(ROOT, start))) walk(join(ROOT, start));
  if (existsSync(join(ROOT, 'CLAUDE.md'))) scan(join(ROOT, 'CLAUDE.md'));
  return unknown;
}

function build() {
  const profile = readProfile();
  const problems = profileProblems(profile);
  if (problems.length) {
    console.error(`Profile is not complete: ${problems.join('; ')}. Run /project-setup first.`);
    process.exit(1);
  }
  writeFileSync(ACTIVE, render(profile, readCards()) + '\n');
  console.log(`Wrote ${relative(ROOT, ACTIVE)}`);
}

function check(strict) {
  const errors = [];
  const warnings = [];
  const cards = readCards();
  const all = cards.flatMap((c) => c.rules);
  const ids = new Set();

  for (const rule of all) {
    if (ids.has(rule.id)) errors.push(`${rule.id} is defined twice`);
    ids.add(rule.id);
    for (const field of REQUIRED_FIELDS) {
      if (!rule.fields[field]) errors.push(`${rule.id} in ${rule.file} has no "${field}" line`);
    }
    if (rule.fields.Tiers && !/^[SML]( [SML])*$/.test(rule.fields.Tiers)) errors.push(`${rule.id} has an invalid Tiers line`);
    if (rule.fields.Type && !/^(hard|soft) \((hook|test|pipeline|review)\)$/.test(rule.fields.Type)) errors.push(`${rule.id} has an invalid Type line`);
    if (rule.fields.Assurance && rule.fields.Assurance !== 'high') errors.push(`${rule.id} has an invalid Assurance line (only "high" is allowed)`);
    if (rule.fields['Applies-if'] && !FLAGS.includes(rule.fields['Applies-if'])) errors.push(`${rule.id} has an unknown Applies-if flag`);
    if (rule.fields.Component !== undefined && !/^[a-z-]+(, [a-z-]+)*$/.test(rule.fields.Component)) errors.push(`${rule.id} has an invalid Component line`);
    for (const stage of (rule.fields.Stage || '').split(',').map((s) => s.trim()).filter(Boolean)) {
      if (!STAGES.includes(stage)) errors.push(`${rule.id} has an unknown stage "${stage}"`);
    }
  }

  const profile = readProfile();
  const problems = profileProblems(profile);
  if (problems.length) {
    errors.push(`profile is not complete (${problems.join('; ')}). Run /project-setup`);
  } else {
    const expected = render(profile, cards) + '\n';
    if (!existsSync(ACTIVE) || read(ACTIVE) !== expected) errors.push('active.md is missing or out of date. Run: node scripts/guardrails.mjs build');

    const today = new Date().toISOString().slice(0, 10);
    for (const record of decisionRecords()) {
      if (!record.exceptionTo || /^none$/i.test(record.exceptionTo)) continue;
      if (!/^accepted/i.test(record.status)) continue;
      for (const id of record.exceptionTo.split(',').map((s) => s.trim())) {
        if (!ids.has(id)) errors.push(`${record.name} is an exception to unknown rule "${id}"`);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(record.expires)) errors.push(`${record.name} is an exception without an Expires date (YYYY-MM-DD)`);
      else if (record.expires < today) errors.push(`${record.name} expired on ${record.expires}. Renew it with a new record or remove the deviation`);
    }

    const needRef = all.filter((r) => isActive(r, profile) && /^hard \((test|pipeline)\)$/.test(r.fields.Type || ''));
    const found = findReferences(needRef.map((r) => r.id));
    const missing = needRef.filter((r) => !found.has(r.id));
    if (missing.length) {
      const text = `${missing.length} of ${needRef.length} active hard rules have no test or pipeline step that mentions their ID yet (DLV-10): ${missing.map((r) => r.id).join(', ')}`;
      (strict ? errors : warnings).push(text);
    }
  }

  for (const [id, file] of unknownIds(cards)) errors.push(`${file} mentions ${id}, which no card defines`);

  const components = knownComponents(cards);
  for (const name of listOf(profile.components)) {
    if (!components.has(name)) errors.push(`the profile lists component "${name}", which no rule knows. Known: ${[...components].sort().join(', ')}`);
  }
  for (const record of decisionRecords()) {
    for (const name of listOf(record.component)) {
      if (!components.has(name)) errors.push(`${record.name} names component "${name}", which no rule knows. Known: ${[...components].sort().join(', ')}`);
    }
  }
  const guideData = readGuide();
  const seen = new Set();
  for (const entry of guideData.entries) {
    if (seen.has(entry.key)) errors.push(`the decision guide defines "${entry.key}" twice`);
    seen.add(entry.key);
    for (const field of ['Signs', 'Evidence', 'Strength', 'Rules']) {
      if (!entry.fields[field]) errors.push(`decision "${entry.key}" in guides/${entry.file} has no "${field}" line`);
    }
    for (const key of entry.cites) {
      if (!guideData.sources.has(key)) errors.push(`decision "${entry.key}" cites [${key}], which guides/sources.md does not list`);
    }
    for (const id of entry.rules) if (!ids.has(id)) errors.push(`decision "${entry.key}" names rule ${id}, which no card defines`);
    for (const id of entry.own) if (!entry.rules.includes(id)) errors.push(`decision "${entry.key}" marks ${id} as its own proposal but does not list it under Rules`);
    for (const name of listOf(entry.fields.Component)) {
      if (!components.has(name)) errors.push(`decision "${entry.key}" names component "${name}", which no rule knows`);
    }
  }
  // Once a guide exists, every rule must be reachable from a decision, so that its basis can be shown.
  if (guideData.entries.length) {
    const named = new Set(guideData.entries.flatMap((e) => e.rules));
    const orphans = [...ids].filter((id) => !named.has(id));
    if (orphans.length) errors.push(`no decision in the guide names: ${orphans.join(', ')}. Add each to the Rules line of an entry, and to its "Own proposal" line when no source supports it`);
  }

  for (const w of warnings) console.log(`WARN  ${w}`);
  for (const e of errors) console.log(`FAIL  ${e}`);
  if (errors.length === 0) console.log(`OK    ${all.length} rules in ${cards.length} cards, ${guideData.entries.length} decisions in the guide${warnings.length ? `, ${warnings.length} warning(s)` : ''}`);
  process.exit(errors.length ? 1 : 0);
}

function list(args) {
  const option = (name) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const profile = readProfile();
  const hasProfile = profileProblems(profile).length === 0;
  const stage = option('stage');
  const areas = option('area') ? option('area').toUpperCase().split(',') : null;
  const type = option('type');
  const withChecks = args.includes('--checks');

  if (!hasProfile) console.log('(profile not set: showing all rules, unfiltered)');
  let count = 0;
  for (const rule of readCards().flatMap((c) => c.rules)) {
    if (hasProfile && !isActive(rule, profile)) continue;
    if (areas && !areas.includes(rule.id.slice(0, 3))) continue;
    if (type && kind(rule) !== type) continue;
    if (stage && !(rule.fields.Stage || '').split(',').map((s) => s.trim()).includes(stage)) continue;
    console.log(`${rule.id} [${rule.fields.Type}] ${rule.fields.Rule}`);
    if (withChecks) console.log(`    check: ${rule.fields.Check}`);
    count++;
  }
  console.log(`(${count} rules)`);
}

function report(asJson) {
  const profile = readProfile();
  const problems = profileProblems(profile);
  if (problems.length) {
    console.error(`Profile is not complete: ${problems.join('; ')}. Run /project-setup first.`);
    process.exit(1);
  }
  const all = readCards().flatMap((c) => c.rules);
  const active = all.filter((r) => isActive(r, profile));
  const byType = {};
  for (const r of active) byType[r.fields.Type] = (byType[r.fields.Type] || 0) + 1;
  const needCheck = active.filter((r) => /^hard \((test|pipeline)\)$/.test(r.fields.Type || ''));
  const found = findReferences(needCheck.map((r) => r.id));
  const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const records = decisionRecords();
  const exceptions = records.filter((r) => /^accepted/i.test(r.status) && r.exceptionTo && !/^none$/i.test(r.exceptionTo));
  const data = {
    profile: { scale: profile.tier, assurance: profile.assurance, codebase: profile.codebase || 'not set' },
    rules: { total: all.length, active: active.length, byType },
    enforcement: {
      hardRulesNeedingACheck: needCheck.length,
      withACheck: found.size,
      withoutACheck: needCheck.filter((r) => !found.has(r.id)).map((r) => r.id),
    },
    exceptions: {
      open: exceptions.length,
      expiringWithin30Days: exceptions.filter((r) => r.expires >= day(0) && r.expires <= day(30)).map((r) => r.name),
      expired: exceptions.filter((r) => r.expires < day(0)).map((r) => r.name),
    },
    decisionsWaitingForAPerson: records.filter((r) => /^proposed/i.test(r.status)).length,
    baselines: readBaseline(),
  };
  if (asJson) return console.log(JSON.stringify(data, null, 2));
  const e = data.enforcement;
  console.log(`Guardrail report ${day(0)}`);
  console.log(`Profile      scale ${data.profile.scale}, assurance ${data.profile.assurance}, codebase ${data.profile.codebase}`);
  console.log(`Rules        ${data.rules.active} active of ${data.rules.total}`);
  for (const [type, count] of Object.entries(byType).sort()) console.log(`             ${String(count).padStart(3)}  ${type}`);
  console.log(`Enforcement  ${e.withACheck} of ${e.hardRulesNeedingACheck} test and pipeline rules have a check`);
  if (e.withoutACheck.length) console.log(`             missing: ${e.withoutACheck.join(', ')}`);
  console.log(`Exceptions   ${data.exceptions.open} open, ${data.exceptions.expiringWithin30Days.length} expiring within 30 days, ${data.exceptions.expired.length} expired`);
  console.log(`Decisions    ${data.decisionsWaitingForAPerson} waiting for a person`);
  const baselines = Object.entries(data.baselines);
  console.log(`Baselines    ${baselines.length ? baselines.map(([id, n]) => `${id}: ${n}`).join(', ') : 'none (all hard rules hold from zero)'}`);
}

function ratchet(args) {
  const [id, raw] = args;
  const count = Number(raw);
  const known = new Set(readCards().flatMap((c) => c.rules).map((r) => r.id));
  if (!known.has(id) || !Number.isInteger(count) || count < 0) {
    console.error('Usage: node scripts/guardrails.mjs ratchet <RULE-ID> <count> [--update]');
    process.exit(1);
  }
  const baseline = readBaseline();
  const save = () => writeFileSync(BASELINE, JSON.stringify(baseline, null, 2) + '\n');
  if (!(id in baseline)) {
    baseline[id] = count;
    save();
    return console.log(`OK    ${id}: baseline recorded at ${count}. Commit ${relative(ROOT, BASELINE)}.`);
  }
  const limit = baseline[id];
  if (count > limit) {
    console.log(`FAIL  ${id}: ${count} findings, the baseline is ${limit}. The count may only fall.`);
    process.exit(1);
  }
  if (count < limit) {
    if (!args.includes('--update')) {
      console.log(`FAIL  ${id}: ${count} findings, the baseline is still ${limit}. Lower it in this change: run again with --update and commit the file.`);
      process.exit(1);
    }
    baseline[id] = count;
    if (count === 0) delete baseline[id];
    save();
    return console.log(`OK    ${id}: baseline lowered from ${limit} to ${count}${count === 0 ? ' and removed. The rule now holds from zero' : ''}.`);
  }
  console.log(`OK    ${id}: ${count} findings, at the baseline.`);
}

const [command, ...rest] = process.argv.slice(2);
if (command === 'build') build();
else if (command === 'check') check(rest.includes('--strict'));
else if (command === 'list') list(rest);
else if (command === 'guide') guide(rest);
else if (command === 'report') report(rest.includes('--json'));
else if (command === 'ratchet') ratchet(rest);
else {
  console.log('Usage: node scripts/guardrails.mjs build | check [--strict] | list [--stage S] [--area A,B] [--type hard|soft] [--checks] | guide [<decision>] [--area A] [--search word] [--rule ID] [--coverage] | report [--json] | ratchet <RULE-ID> <count> [--update]');
  process.exit(command ? 1 : 0);
}
