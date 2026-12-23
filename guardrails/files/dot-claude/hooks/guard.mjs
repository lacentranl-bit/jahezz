#!/usr/bin/env node
// Pre-tool guard for Claude Code. Runs before shell commands (Bash, PowerShell) and file edits
// (Edit, Write, NotebookEdit). Reads of secrets are stopped by the deny rules in the settings, not here.
// Exit 2 blocks the call and shows the reason to the agent. Exit 0 lets it through.
// When the guard itself fails it blocks as well: a guard that cannot check lets nothing through.
// What it blocks is configured in guard-config.json, next to this file.
// Rules enforced: SEC-01, GOV-05, SCL-03, DLV-01, DLV-04, DLV-09.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve, relative, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.CLAUDE_PROJECT_DIR
  ? resolve(process.env.CLAUDE_PROJECT_DIR)
  : resolve(HERE, '..', '..');

// When the guard runs from a plugin, its own files live outside the project. They are protected as well.
const PLUGIN_ROOT = process.env.CLAUDE_PLUGIN_ROOT ? resolve(process.env.CLAUDE_PLUGIN_ROOT) : null;
function insidePlugin(filePath, cwd) {
  if (!PLUGIN_ROOT) return false;
  const rel = relative(PLUGIN_ROOT, isAbsolute(filePath) ? resolve(filePath) : resolve(cwd || ROOT, filePath));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function block(rule, message) {
  process.stderr.write(`BLOCKED by guardrail ${rule}: ${message}\n`);
  process.exit(2);
}

// Minimal glob: ** crosses folders, * stays inside one, ? is one character.
function globToRegex(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`, 'i');
}
const matchesAny = (path, globs) => (globs || []).some((g) => globToRegex(g).test(path));

function toRelative(filePath, cwd) {
  const abs = isAbsolute(filePath) ? filePath : resolve(cwd || ROOT, filePath);
  return relative(ROOT, abs).split('\\').join('/');
}

function profileTier() {
  const file = join(ROOT, 'docs', 'guardrails', 'project-profile.md');
  if (!existsSync(file)) return null;
  const m = readFileSync(file, 'utf8').match(/^- tier:\s*([SML])\s*$/m);
  return m ? m[1] : null;
}

// Terms allowed by a decision record in effect: a line "- Allows: kafka, helm".
// A record is in effect when a person accepted it and no accepted record names it on a "- Supersedes:" line.
// So technology that a later decision removed is blocked again, without anyone editing the old record.
// A record named on an "- Amends:" line is changed in part only and stays in effect.
function allowedTerms() {
  const dir = join(ROOT, 'docs', 'decisions');
  const allowed = new Set();
  if (!existsSync(dir)) return allowed;
  const accepted = [];
  for (const name of readdirSync(dir)) {
    if (!/^\d{4}-.+\.md$/.test(name) || name.startsWith('0000-')) continue;
    const text = readFileSync(join(dir, name), 'utf8');
    if (/^- Status:\s*Accepted\b/im.test(text)) accepted.push({ number: name.slice(0, 4), text });
  }
  const replaced = new Set();
  for (const record of accepted) {
    const line = record.text.match(/^- Supersedes:\s*(.+)$/im);
    for (const m of (line ? line[1] : '').matchAll(/\b\d{4}\b/g)) replaced.add(m[0]);
  }
  for (const record of accepted) {
    if (replaced.has(record.number)) continue;
    const m = record.text.match(/^- Allows:\s*(.+)$/im);
    if (!m) continue;
    for (const t of m[1].split(',')) {
      const term = t.trim().toLowerCase();
      if (term && term !== 'none') allowed.add(term);
    }
  }
  return allowed;
}

function restrictedTermsIn(text, config) {
  const tier = profileTier();
  if (!tier || !text) return [];
  const allowed = allowedTerms();
  const lower = text.toLowerCase();
  return (config.needsDecision?.[tier] || []).filter((term) => {
    if (allowed.has(term)) return false;
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Whole-name match, so "helm" does not catch "helmet". List package-name variants in the config.
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(lower);
  });
}

function checkTier(text, config, where) {
  const found = restrictedTermsIn(text, config);
  if (found.length === 0) return;
  block(
    'SCL-03',
    `${where} introduces ${found.join(', ')}, which is above the architecture ceiling for tier ${profileTier()}. ` +
      `Use what the tier allows, or create a decision record with /decision that has "- Status: Accepted" ` +
      `and "- Allows: ${found.join(', ')}", approved by a person.`
  );
}

const STATUS_ACCEPTED = /^- Status:\s*Accepted\b/im;
const lf = (text) => String(text ?? '').replace(/\r\n/g, '\n');

// The decision record as it would be after the call. An edit whose old text is not in the file is
// counted as adding its new text, so the check never depends on the edit failing later.
function afterWrite(tool, ti, before) {
  if (tool === 'Write') return lf(ti.content);
  const edits = tool === 'MultiEdit' && Array.isArray(ti.edits) ? ti.edits : [ti];
  let text = before;
  for (const e of edits) {
    const from = lf(e.old_string);
    const to = lf(e.new_string);
    if (from && text.includes(from)) text = e.replace_all ? text.split(from).join(to) : text.replace(from, () => to);
    else text = `${text}\n${to}`;
  }
  return text;
}

// The header of a decision record: its "- Key: value" lines above the first "## " heading.
function header(text) {
  const top = text.split(/^## /m)[0];
  return top
    .split('\n')
    .filter((line) => /^- [A-Za-z][\w -]*:/.test(line))
    .map((line) => line.trim())
    .join('\n');
}

function checkFileWrite(input, config) {
  const ti = input.tool_input || {};
  const filePath = ti.file_path || ti.notebook_path;
  if (!filePath) return;
  const rel = toRelative(filePath, input.cwd);

  if (matchesAny(rel, config.secretPaths) && !matchesAny(rel, config.secretPathsAllow)) {
    block('SEC-01', `${rel} is a secret location. Secrets are set by a person in the environment or the secret store.`);
  }

  const unlocked = process.env.GUARDRAILS_UNLOCK === '1';
  if (!unlocked && insidePlugin(filePath, input.cwd)) {
    block('GOV-05', 'This file belongs to the installed guardrails plugin. It changes through a release of the package, reviewed by a person.');
  }
  if (!unlocked) {
    if (matchesAny(rel, config.protectedPaths)) {
      block(
        'GOV-05',
        `${rel} is a guardrail file and is changed by a person through review. ` +
          `If a rule is wrong for this project, propose an exception with /decision and stop. ` +
          `(active.md is regenerated with: node scripts/guardrails.mjs build)`
      );
    }
    if (rel === 'docs/guardrails/project-profile.md' && profileTier()) {
      block('GOV-05', 'The project profile is already set. Changing the tier or a target is a decision for a person.');
    }
  }

  // Only a person accepts a decision record, so an agent cannot unlock its own exception.
  const written = [ti.content, ti.new_string, ti.new_source, ...(Array.isArray(ti.edits) ? ti.edits.map((e) => e.new_string) : [])]
    .filter(Boolean)
    .join('\n');
  if (!unlocked && /^docs\/decisions\/\d{4}-.+\.md$/i.test(rel)) {
    // Blocked when the text written holds an Accepted line, or when the record after the call is
    // Accepted and before it was not, however small the edit.
    const abs = isAbsolute(filePath) ? filePath : resolve(input.cwd || ROOT, filePath);
    const before = existsSync(abs) ? lf(readFileSync(abs, 'utf8')) : '';
    const after = afterWrite(input.tool_name, ti, before);
    if (STATUS_ACCEPTED.test(written) || (STATUS_ACCEPTED.test(after) && !STATUS_ACCEPTED.test(before))) {
      block('GOV-05', 'Only a person accepts a decision record. Leave "- Status: Proposed" and ask the person to review it.');
    }
    // An accepted record is not edited afterwards (docs/decisions/README.md). Its body may be, its header not.
    if (STATUS_ACCEPTED.test(before) && header(before) !== header(after)) {
      block('GOV-05', 'This record is accepted, and its header is changed only by a person. Propose a new record that supersedes or amends it.');
    }
  }

  if (matchesAny(rel, config.manifestFiles)) {
    checkTier(written, config, rel);
  }
}

// A pattern may name a shared part as {name}, defined under "patternParts" in the configuration.
function expand(pattern, parts) {
  return pattern.replace(/\{([a-zA-Z]+)\}/g, (whole, name) => (parts && name in parts ? parts[name] : whole));
}

// The command without the text of its messages: heredoc and here-string bodies, and the quoted
// argument of -m or --message. Used by a pattern that sets "ignoreMessages", so that words in a
// message are not read as flags.
function withoutMessages(command) {
  return command
    .replace(/(<<-?[ \t]*(['"]?)([A-Za-z_][\w-]*)\2[^\n]*\n)[\s\S]*?^[ \t]*\3[ \t]*$/gm, (all, start, q, word) => `${start}${word}`)
    .replace(/@(['"])\r?\n[\s\S]*?\r?\n\1@/g, "@''@")
    .replace(/(\s(?:-[a-zA-Z]*m|--message)(?:=|\s*))("(?:[^"\\]|\\.)*"|'[^']*')/g, '$1""');
}

// The same checks for every shell. "bashDeny" keeps its name for existing configurations.
function checkCommand(input, config) {
  const command = input.tool_input?.command || '';
  if (!command) return;
  for (const entry of config.bashDeny || []) {
    const text = entry.ignoreMessages ? withoutMessages(command) : command;
    if (new RegExp(expand(entry.pattern, config.patternParts), 'i').test(text)) block(entry.rule, entry.message);
  }
  if (config.installCommand && new RegExp(config.installCommand, 'i').test(command)) {
    checkTier(command, config, 'This command');
  }
}

try {
  const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
  const config = JSON.parse(readFileSync(join(HERE, 'guard-config.json'), 'utf8'));
  if (['Bash', 'PowerShell'].includes(input.tool_name)) checkCommand(input, config);
  else if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(input.tool_name)) checkFileWrite(input, config);
  process.exit(0);
} catch (error) {
  // A guard that cannot check blocks the call. A person repairs the guard; the agent does not work round it.
  process.stderr.write(
    `BLOCKED: guard.mjs could not run (${error.message}). Nothing passes until a person repairs the guard or its configuration.\n`
  );
  process.exit(2);
}
