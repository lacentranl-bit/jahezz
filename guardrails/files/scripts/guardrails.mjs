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
//   node scripts/guardrails.mjs size [--users N] [--rps N] [--modules N] [--integrations N] [--ranges] [--json]
//                                                 numbers to S, M or L and back, from docs/guardrails/sizing.md or from the options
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
const SIZING = join(DIR, 'sizing.md');

const SIZES = ['S', 'M', 'L'];
// The upper end of S and of M for each measure. Users and requests per second come from the published
// sizing guides in guides/00-application-size.md. Modules and integrations are this package's own proposal.
const RANGES = {
  users: { S: 2000, M: 10000, unit: 'people using the product in a busy period', basis: 'sizing guides' },
  rps: { S: 40, M: 200, unit: 'requests per second at peak', basis: 'sizing guides' },
  modules: { S: 5, M: 15, counted: true, unit: 'modules in the module map', basis: 'own proposal' },
  integrations: { S: 2, M: 8, counted: true, unit: 'outside systems the product talks to', basis: 'own proposal' },
};
// GitLab's guide gives 20 requests per second for every 1,000 users, for when the rate cannot be determined.
const RPS_PER_1000_USERS = 20;
const BASES = ['confirmed', 'measured', 'estimated', 'default'];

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
  if (!SIZES.includes(profile.tier)) problems.push('tier is not set to S, M or L');
  if (!ASSURANCE.includes(profile.assurance)) problems.push('assurance is not set to standard or high');
  for (const flag of FLAGS) {
    if (!['yes', 'no'].includes(profile[flag])) problems.push(`${flag} is not set to yes or no`);
  }
  const app = profile['application-size'];
  if (app !== undefined && app !== '?' && !SIZES.includes(app)) problems.push('application-size is not S, M or L');
  return problems;
}

// The application size: how much there is to build, as opposed to how much load it carries.
// A profile written before this value existed has none, and then the scale tier stands in for it.
const applicationSize = (profile) => (SIZES.includes(profile['application-size']) ? profile['application-size'] : profile.tier);

const listOf = (text) => (text || '').split(',').map((part) => part.trim().toLowerCase()).filter((part) => part && part !== 'none' && part !== '?');

// The components this project runs: the profile's "components" line, plus the "Component" line of every decision record in effect.
function componentsInUse(profile) {
  const inUse = new Set(listOf(profile.components));
  for (const record of recordsInEffect()) for (const name of listOf(record.component)) inUse.add(name);
  return inUse;
}
const knownComponents = (cards) => new Set(cards.flatMap((c) => c.rules).flatMap((r) => listOf(r.fields.Component)));

function isActive(rule, profile) {
  // Four switches. Scale (the tier) switches rules on by load. Application size does the same for the rules
  // marked "Size-by: application", which are about the structure of the code and not about traffic.
  // Assurance switches the rules marked "Assurance: high" on by what is at stake, whatever the size.
  // A component in use switches on the rules marked with that component, whatever the size.
  const dial = rule.fields['Size-by'] === 'application' ? applicationSize(profile) : profile.tier;
  const byScale = (rule.fields.Tiers || '').split(/\s+/).includes(dial);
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
    `Profile: scale ${profile.tier} · application size ${applicationSize(profile)} · assurance ${profile.assurance} · ${FLAGS.map((f) => `${f}: ${profile[f]}`).join(' · ')}`,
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
      return { name, number: name.slice(0, 4), status: get('Status'), exceptionTo: get('Exception-to'), expires: get('Expires'), component: get('Component'), supersedes: get('Supersedes'), amends: get('Amends') };
    });
}

// The numbers of the records an accepted record replaces: a line "- Supersedes: 0004, 0007".
const recordNumbers = (line) => [...(line || '').matchAll(/\b\d{4}\b/g)].map((m) => m[0]);
const supersededBy = (record) => recordNumbers(record.supersedes);

// The numbers of the records a record changes in part: a line "- Amends: 0001". The amended record stays in effect,
// with its Allows, Component and Exception-to lines. The amending record says in its text which passages it replaces.
const amendedBy = (record) => recordNumbers(record.amends);

// A record is in effect when a person accepted it and no accepted record supersedes it. An accepted record is
// never edited, so a change of mind (a component removed, an exception ended early) is a new record that names
// the old one, and from then on the old one no longer counts. A record that only amends another ends nothing.
function recordsInEffect() {
  const accepted = decisionRecords().filter((r) => /^accepted/i.test(r.status));
  const replaced = new Set(accepted.flatMap(supersededBy));
  return accepted.filter((r) => !replaced.has(r.number));
}

// docs/guardrails/sizing.md holds the numbers behind the sizes, one per line:
//   - active-users-now: 500 (estimated, review 2027-06-01)
// The value is a number or "unknown". The basis says where it comes from. An estimate carries the date it is looked at again.
function readSizing() {
  const numbers = {};
  const problems = [];
  if (!existsSync(SIZING)) return { numbers, problems };
  // Only the lines under "## Numbers" count, so the explanation above them can show an example.
  const section = read(SIZING).split(/^## /m).find((part) => part.startsWith('Numbers')) || '';
  for (const line of section.split('\n')) {
    const m = line.match(/^- ([a-z0-9-]+):\s*(.*)$/);
    if (!m) continue;
    const [, key, rest] = m;
    const text = rest.trim();
    if (text === '?' || text === '') continue;
    const parsed = text.match(/^(unknown|[\d][\d.,]*)\s*(?:\(([a-z]+)(?:,\s*review (\d{4}-\d{2}-\d{2}))?\))?$/);
    if (!parsed) {
      problems.push(`sizing.md: "${key}" is not in the form "number (basis, review YYYY-MM-DD)" or "unknown"`);
      continue;
    }
    const [, raw, basis, review] = parsed;
    if (basis && !BASES.includes(basis)) problems.push(`sizing.md: "${key}" has the basis "${basis}". Use one of: ${BASES.join(', ')}`);
    numbers[key] = { value: raw === 'unknown' ? null : Number(raw.replace(/,/g, '')), basis: basis || null, review: review || null };
  }
  return { numbers, problems };
}

const overdueReviews = (numbers, today) => Object.entries(numbers).filter(([, n]) => n.review && n.review < today).map(([key, n]) => `${key} (review was due ${n.review})`);

// The modules a project has: the rows of the module map in the profile.
function modulesInMap() {
  if (!existsSync(PROFILE)) return null;
  const section = read(PROFILE).split(/^## /m).find((part) => part.startsWith('Module map'));
  if (!section) return null;
  const rows = section.split('\n').filter((line) => /^\|/.test(line)).slice(2).map((line) => line.split('|')[1].trim());
  const named = rows.filter((name) => name && name !== '?');
  return named.length || null;
}

const sizeOf = (measure, value) => (value == null ? null : value <= RANGES[measure].S ? 'S' : value <= RANGES[measure].M ? 'M' : 'L');
const larger = (a, b) => (!a ? b : !b ? a : SIZES.indexOf(a) >= SIZES.indexOf(b) ? a : b);

// Numbers to sizes. For load, a known peak rate decides and the user count does not: the user count only
// stands in for a rate nobody has measured. For application size, the highest of the rows counts.
function classify({ users, rps, modules, integrations }) {
  const estimatedRps = rps == null && users != null ? Math.round((users * RPS_PER_1000_USERS) / 1000) : null;
  return {
    load: rps != null ? sizeOf('rps', rps) : sizeOf('users', users),
    loadFrom: rps != null ? 'requests per second' : users != null ? 'users' : null,
    estimatedRps,
    application: larger(sizeOf('modules', modules), sizeOf('integrations', integrations)),
  };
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
    if (rule.fields['Size-by'] !== undefined && rule.fields['Size-by'] !== 'application') errors.push(`${rule.id} has an invalid Size-by line (only "application" is allowed; without the line a rule follows the scale tier)`);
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
    const numbers = new Set(decisionRecords().map((r) => r.number));
    for (const record of decisionRecords()) {
      for (const number of supersededBy(record)) {
        if (!numbers.has(number)) errors.push(`${record.name} supersedes ${number}, and there is no decision record with that number`);
        if (number >= record.number) errors.push(`${record.name} supersedes ${number}, which is not an earlier record`);
      }
      for (const number of amendedBy(record)) {
        if (!numbers.has(number)) errors.push(`${record.name} amends ${number}, and there is no decision record with that number`);
        if (number >= record.number) errors.push(`${record.name} amends ${number}, which is not an earlier record`);
        if (supersededBy(record).includes(number)) errors.push(`${record.name} names ${number} on both the Supersedes and the Amends line. Supersedes replaces the whole record, Amends a part of it: keep one`);
        // An amendment written after the record was replaced changes a record that no longer counts.
        const replacedBy = decisionRecords().find((r) => /^accepted/i.test(r.status) && r.number < record.number && supersededBy(r).includes(number));
        if (replacedBy) errors.push(`${record.name} amends ${number}, which ${replacedBy.name} already superseded. Amend ${replacedBy.number} instead`);
      }
    }
    const sizing = readSizing();
    for (const problem of sizing.problems) errors.push(problem);
    const overdue = overdueReviews(sizing.numbers, today);
    if (overdue.length) warnings.push(`${overdue.length} number(s) in sizing.md are past their review date: ${overdue.join(', ')}. Confirm or correct them, then run: node scripts/guardrails.mjs size`);
    for (const record of recordsInEffect()) {
      if (!record.exceptionTo || /^none$/i.test(record.exceptionTo)) continue;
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
  const inEffect = recordsInEffect();
  const exceptions = inEffect.filter((r) => r.exceptionTo && !/^none$/i.test(r.exceptionTo));
  // For each record in effect, the records in effect that amend it: where to read on to know what holds today.
  const amendments = {};
  for (const record of inEffect) {
    for (const number of amendedBy(record)) {
      if (inEffect.some((r) => r.number === number)) (amendments[number] ||= []).push(record.number);
    }
  }
  const sizing = readSizing();
  const data = {
    profile: { scale: profile.tier, applicationSize: applicationSize(profile), assurance: profile.assurance, codebase: profile.codebase || 'not set' },
    components: [...componentsInUse(profile)].sort(),
    sizing: {
      numbersKnown: Object.values(sizing.numbers).filter((n) => n.value != null).length,
      unknown: Object.entries(sizing.numbers).filter(([, n]) => n.value == null).map(([key]) => key),
      estimates: Object.entries(sizing.numbers).filter(([, n]) => n.basis === 'estimated').map(([key]) => key),
      pastReviewDate: overdueReviews(sizing.numbers, day(0)),
    },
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
    decisionsInEffect: inEffect.length,
    decisionsSuperseded: records.filter((r) => /^accepted/i.test(r.status)).length - inEffect.length,
    decisionsAmended: Object.keys(amendments).length,
    amendments,
    baselines: readBaseline(),
  };
  if (asJson) return console.log(JSON.stringify(data, null, 2));
  const e = data.enforcement;
  const s = data.sizing;
  console.log(`Guardrail report ${day(0)}`);
  console.log(`Profile      scale ${data.profile.scale}, application size ${data.profile.applicationSize}, assurance ${data.profile.assurance}, codebase ${data.profile.codebase}`);
  console.log(`Components   ${data.components.join(', ') || 'none'}`);
  console.log(`Sizing       ${s.numbersKnown} numbers known, ${s.unknown.length} unknown, ${s.estimates.length} estimated, ${s.pastReviewDate.length} past their review date`);
  if (s.pastReviewDate.length) console.log(`             review: ${s.pastReviewDate.join(', ')}`);
  console.log(`Rules        ${data.rules.active} active of ${data.rules.total}`);
  for (const [type, count] of Object.entries(byType).sort()) console.log(`             ${String(count).padStart(3)}  ${type}`);
  console.log(`Enforcement  ${e.withACheck} of ${e.hardRulesNeedingACheck} test and pipeline rules have a check`);
  if (e.withoutACheck.length) console.log(`             missing: ${e.withoutACheck.join(', ')}`);
  console.log(`Exceptions   ${data.exceptions.open} open, ${data.exceptions.expiringWithin30Days.length} expiring within 30 days, ${data.exceptions.expired.length} expired`);
  console.log(`Decisions    ${data.decisionsInEffect} in effect, ${data.decisionsSuperseded} superseded, ${data.decisionsWaitingForAPerson} waiting for a person`);
  for (const [number, by] of Object.entries(data.amendments).sort()) console.log(`             ${number} is amended by ${by.join(', ')}`);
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

// Numbers to sizes and sizes to numbers. The script does the arithmetic, so that every session classifies the same way.
// It compares; it never changes the profile. A different size is a decision for a person (GOV-05).
function size(args) {
  const option = (name) => {
    const i = args.indexOf(`--${name}`);
    if (i < 0) return undefined;
    const value = Number(String(args[i + 1] ?? '').replace(/,/g, ''));
    if (!Number.isFinite(value) || value < 0) {
      console.error(`--${name} needs a number.`);
      process.exit(1);
    }
    return value;
  };
  const asJson = args.includes('--json');
  const band = (measure, letter) => {
    const r = RANGES[measure];
    // Things that are counted one by one (modules, integrations) start the next size at the next whole number.
    const from = r.counted ? r.S + 1 : r.S;
    return letter === 'S' ? `up to about ${r.S.toLocaleString('en')}` : letter === 'M' ? `about ${from.toLocaleString('en')} to ${r.M.toLocaleString('en')}` : `more than about ${r.M.toLocaleString('en')}`;
  };
  if (args.includes('--ranges')) {
    if (asJson) return console.log(JSON.stringify(RANGES, null, 2));
    console.log('What S, M and L stand for. An order of magnitude, not a line (guide: size, application-size).');
    for (const [measure, r] of Object.entries(RANGES)) {
      console.log(`${measure.padEnd(13)}S ${band(measure, 'S')} · M ${band(measure, 'M')} · L ${band(measure, 'L')}   (${r.unit}; ${r.basis})`);
    }
    console.log(`Scale (load) follows requests per second when that is known, and users otherwise, at ${RPS_PER_1000_USERS} requests per second for every 1,000 users.`);
    console.log('Application size follows modules and integrations, the higher of the two.');
    return;
  }

  const given = { users: option('users'), rps: option('rps'), modules: option('modules'), integrations: option('integrations') };
  const adHoc = Object.values(given).some((v) => v !== undefined);
  const profile = readProfile();
  const sizing = readSizing();
  const from = (key) => sizing.numbers[key]?.value ?? null;
  const pick = (name, ...keys) => (given[name] !== undefined ? given[name] : keys.map(from).find((v) => v != null) ?? null);
  const mapped = modulesInMap();
  const input = adHoc
    ? { users: given.users ?? null, rps: given.rps ?? null, modules: given.modules ?? null, integrations: given.integrations ?? null }
    : {
        // The profile asks for the load expected in the next twelve months, so the target comes first.
        users: pick('users', 'active-users-target', 'active-users-now'),
        rps: pick('rps', 'peak-rps-target', 'peak-rps-now'),
        modules: pick('modules', 'modules') ?? mapped,
        integrations: pick('integrations', 'integrations'),
      };
  const result = classify(input);
  const declared = adHoc ? {} : { load: SIZES.includes(profile.tier) ? profile.tier : null, application: SIZES.includes(profile['application-size']) ? profile['application-size'] : null };
  const today = new Date().toISOString().slice(0, 10);
  const tested = adHoc ? null : from('tested-peak-rps');
  const target = input.rps ?? result.estimatedRps;
  const notes = [];
  if (result.load && declared.load && result.load !== declared.load) notes.push(`The numbers point to scale ${result.load}; the profile says ${declared.load}. Crossing a range is a reason to review, not to rebuild: a person decides, with /decision.`);
  if (result.application && declared.application && result.application !== declared.application) notes.push(`The numbers point to application size ${result.application}; the profile says ${declared.application}. A person decides, with /decision.`);
  if (!adHoc && result.application && !declared.application && SIZES.includes(profile.tier) && result.application !== profile.tier) notes.push(`The profile has no application-size, so the scale tier ${profile.tier} stands in for it. The numbers point to ${result.application}.`);
  if (!result.load) notes.push('Scale: no user count and no request rate is known. S, M or L from the person is enough to start; write the number down when it is known.');
  if (!result.application) notes.push('Application size: no module or integration count is known.');
  if (tested != null && target != null) notes.push(`Tested capacity: ${tested} requests per second, ${(tested / Math.max(target, 1)).toFixed(1)} times the expected peak of ${target}${input.rps == null ? ' (estimated from users)' : ''}.`);
  else if (!adHoc) notes.push('Tested capacity: not recorded (tested-peak-rps in sizing.md, from the load test).');
  const overdue = adHoc ? [] : overdueReviews(sizing.numbers, today);
  if (overdue.length) notes.push(`Past their review date: ${overdue.join(', ')}.`);
  const unknown = adHoc ? [] : Object.entries(sizing.numbers).filter(([, n]) => n.value == null).map(([key]) => key);
  if (unknown.length) notes.push(`Unknown, and allowed to be: ${unknown.join(', ')}.`);

  const data = { input, sizes: { scale: result.load, application: result.application }, scaleFrom: result.loadFrom, estimatedPeakRps: result.estimatedRps, profile: declared, problems: sizing.problems, notes };
  if (asJson) return console.log(JSON.stringify(data, null, 2));
  const show = (v) => (v == null ? 'unknown' : v.toLocaleString('en'));
  for (const problem of adHoc ? [] : sizing.problems) console.log(`FAIL  ${problem}`);
  console.log(`Scale (load)      ${result.load || 'unknown'}${result.loadFrom ? `   from ${result.loadFrom}` : ''}${declared.load ? `   profile: ${declared.load}` : ''}`);
  console.log(`                  users ${show(input.users)} · requests per second at peak ${show(input.rps)}${result.estimatedRps != null ? ` (about ${result.estimatedRps} estimated from users)` : ''}`);
  console.log(`Application size  ${result.application || 'unknown'}${declared.application ? `   profile: ${declared.application}` : ''}`);
  console.log(`                  modules ${show(input.modules)}${!adHoc && given.modules === undefined && from('modules') == null && mapped ? ' (counted in the module map)' : ''} · integrations ${show(input.integrations)}`);
  for (const note of notes) console.log(`- ${note}`);
  if (result.load) console.log(`(${result.load} for scale means: ${band(result.loadFrom === 'users' ? 'users' : 'rps', result.load)} ${RANGES[result.loadFrom === 'users' ? 'users' : 'rps'].unit}. All ranges: size --ranges)`);
  if (!adHoc && sizing.problems.length) process.exit(1);
}

const [command, ...rest] = process.argv.slice(2);
if (command === 'build') build();
else if (command === 'check') check(rest.includes('--strict'));
else if (command === 'list') list(rest);
else if (command === 'guide') guide(rest);
else if (command === 'report') report(rest.includes('--json'));
else if (command === 'ratchet') ratchet(rest);
else if (command === 'size') size(rest);
else {
  console.log('Usage: node scripts/guardrails.mjs build | check [--strict] | list [--stage S] [--area A,B] [--type hard|soft] [--checks] | guide [<decision>] [--area A] [--search word] [--rule ID] [--coverage] | report [--json] | ratchet <RULE-ID> <count> [--update] | size [--users N] [--rps N] [--modules N] [--integrations N] [--ranges] [--json]');
  process.exit(command ? 1 : 0);
}
