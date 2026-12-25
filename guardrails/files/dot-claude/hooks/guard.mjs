#!/usr/bin/env node
// Pre-tool guard for Claude Code. Runs before shell commands (Bash, PowerShell) and file edits
// (Edit, Write, NotebookEdit). Reads of secrets are stopped by the deny rules in the settings, not here.
// Exit 2 blocks the call and shows the reason to the agent. Exit 0 lets it through.
// When the guard itself fails it blocks as well: a guard that cannot check lets nothing through.
// What it blocks is configured in guard-config.json, next to this file.
// A file in another git worktree of this project's repository is guarded as in this checkout.
// Claude Code's own settings and installed plugins in the user's home folder are guarded too.
// Rules enforced: SEC-01, GOV-05, SCL-03, DLV-01, DLV-04, DLV-09.

import { readFileSync, existsSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, relative, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.CLAUDE_PROJECT_DIR
  ? resolve(process.env.CLAUDE_PROJECT_DIR)
  : resolve(HERE, '..', '..');

// When the guard runs from a plugin, its own files live outside the project. They are protected as well.
const PLUGIN_ROOT = process.env.CLAUDE_PLUGIN_ROOT ? resolve(process.env.CLAUDE_PLUGIN_ROOT) : null;
function insidePlugin(abs) {
  if (!PLUGIN_ROOT) return false;
  const rel = relative(PLUGIN_ROOT, abs);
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

const toAbsolute = (filePath, cwd) => resolve(isAbsolute(filePath) ? filePath : resolve(cwd || ROOT, filePath));
const toRelative = (base, abs) => relative(base, abs).split('\\').join('/');

// A folder and every folder above it.
function* upFrom(dir) {
  for (let last; dir !== last; dir = dirname(dir)) {
    yield dir;
    last = dir;
  }
}

// Whether a repository or a working tree starts here. Git passes over a .git folder that holds no
// repository, an empty one for example, so the guard does too. A .git file always counts: git stops at a
// broken one, and so does the guard.
function holdsGit(dir) {
  const git = join(dir, '.git');
  return existsSync(git) && (!statSync(git).isDirectory() || ['HEAD', 'objects'].some((part) => existsSync(join(git, part))));
}

// The git directory that every working tree of one repository shares. In a worktree, .git is a file that
// names the worktree's own git directory, and the file "commondir" in there names the shared one.
// Read from the files, because the guard runs before every call: it starts no git process.
// When .git leads to no git directory, the guard cannot tell whose files these are, and blocks the edit.
function sharedGitDir(tree, edited) {
  try {
    let gitDir = join(tree, '.git');
    if (!statSync(gitDir).isDirectory()) {
      const pointer = readFileSync(gitDir, 'utf8').match(/^gitdir: (.+)/);
      if (!pointer) throw new Error('no "gitdir:" line');
      gitDir = resolve(tree, pointer[1]);
    }
    const common = join(gitDir, 'commondir');
    if (existsSync(common)) gitDir = resolve(gitDir, readFileSync(common, 'utf8').trim());
    for (const part of ['objects', 'refs']) if (!existsSync(join(gitDir, part))) throw new Error(`no ${part} in ${gitDir}`);
    // The real path, so that letter case and links do not make one folder look like two.
    return realpathSync.native(gitDir);
  } catch (error) {
    return block(
      'GOV-05',
      `Edits under ${edited} are blocked. ${join(tree, '.git')} leads to no git directory (${error.message}), ` +
        'so the guard cannot tell which project they belong to. A person repairs it (git worktree repair) or removes the folder.'
    );
  }
}

// Where this project lies in each other working tree of its repository that holds the file.
// Every .git entry above the file counts, so one further down hides nothing. A project in a subfolder of its
// repository lies in the same subfolder of the other trees. For a file of this checkout only the folders
// between this checkout and the file are looked at.
function projectInOtherTrees(abs) {
  const found = [];
  const above = [...upFrom(dirname(abs))];
  const here = above.findIndex((dir) => dir.length === ROOT.length && relative(dir, ROOT) === '');
  for (const dir of above.slice(0, here < 0 ? above.length : here).reverse()) {
    // From the outside in, and no further than the folders that exist, so a very deep new path costs nothing.
    if (!existsSync(dir)) break;
    if (!holdsGit(dir)) continue;
    const own = [...upFrom(ROOT)].find(holdsGit);
    if (own && sharedGitDir(dir, dir) === sharedGitDir(own, dir)) found.push(join(dir, relative(own, ROOT)));
  }
  return found;
}

// The tier in the profile of a working tree. A branch from before the tier was set has none, and then the
// tier of this checkout counts.
function profileTier(base) {
  for (const dir of [base, ROOT]) {
    const file = join(dir, 'docs', 'guardrails', 'project-profile.md');
    const m = existsSync(file) && readFileSync(file, 'utf8').match(/^- tier:\s*([SML])\s*$/m);
    if (m) return m[1];
  }
  return null;
}

// Terms allowed by a decision record in effect: a line "- Allows: kafka, helm".
// A record is in effect when a person accepted it and no accepted record names it on a "- Supersedes:" line.
// So technology that a later decision removed is blocked again, without anyone editing the old record.
// A record named on an "- Amends:" line is changed in part only and stays in effect.
function allowedTerms(base) {
  const dir = join(base, 'docs', 'decisions');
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

function restrictedTermsIn(text, config, base) {
  const tier = profileTier(base);
  if (!tier || !text) return [];
  const allowed = allowedTerms(base);
  const lower = text.toLowerCase();
  return (config.needsDecision?.[tier] || []).filter((term) => {
    if (allowed.has(term)) return false;
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Whole-name match, so "helm" does not catch "helmet". List package-name variants in the config.
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(lower);
  });
}

function checkTier(text, config, where, base, note = '') {
  const found = restrictedTermsIn(text, config, base);
  if (found.length === 0) return;
  block(
    'SCL-03',
    `${where} introduces ${found.join(', ')}, which is above the architecture ceiling for tier ${profileTier(base)}. ` +
      `Use what the tier allows, or create a decision record with /decision that has "- Status: Accepted" ` +
      `and "- Allows: ${found.join(', ')}", approved by a person.${note}`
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
  const abs = toAbsolute(filePath, input.cwd);
  const written = [ti.content, ti.new_string, ti.new_source, ...(Array.isArray(ti.edits) ? ti.edits.map((e) => e.new_string) : [])]
    .filter(Boolean)
    .join('\n');
  if (process.env.GUARDRAILS_UNLOCK !== '1') checkUserPath(abs, config);
  // Seen from this checkout first, and then from every other working tree that holds the file.
  // One view that blocks is enough, so nothing in another folder can allow what this project does not.
  checkPath(ROOT, abs, written, input, config);
  const others = projectInOtherTrees(abs);
  for (const base of others) checkPath(base, abs, written, input, config);

  const views = [ROOT, ...others];
  if (!views.some((base) => matchesAny(toRelative(base, abs), config.manifestFiles))) return;
  const note = others.length
    ? ' For a file in another git worktree, the session\'s project and that worktree must both allow it: ' +
      'merge a record that is accepted on one branch only, or run the session in that worktree.'
    : '';
  for (const base of views) checkTier(written, config, toRelative(base, abs), base, note);
}

// Claude Code's own settings and its installed plugins live in the user's home folder, outside every project.
// They decide which hooks and plugins run, so they are guarded as the project's settings are.
function checkUserPath(abs, config) {
  const rel = toRelative(resolve(homedir()), abs);
  if (rel.startsWith('..') || isAbsolute(rel)) return;
  if (matchesAny(rel, config.userPaths)) {
    block('GOV-05', `${rel} in the home folder is a setting of Claude Code or a file of an installed plugin. It decides which checks run, so a person changes it.`);
  }
}

function checkPath(base, abs, written, input, config) {
  const rel = toRelative(base, abs);

  if (matchesAny(rel, config.secretPaths) && !matchesAny(rel, config.secretPathsAllow)) {
    block('SEC-01', `${rel} is a secret location. Secrets are set by a person in the environment or the secret store.`);
  }

  const unlocked = process.env.GUARDRAILS_UNLOCK === '1';
  if (!unlocked && insidePlugin(abs)) {
    block('GOV-05', 'This file belongs to the installed guardrails plugin. It changes through a release of the package, reviewed by a person.');
  }
  if (!unlocked) {
    if (matchesAny(rel, config.protectedPaths)) {
      if (/(^|\/)(\.git|commondir)(\/|$)/i.test(rel)) {
        block('GOV-05', `${rel} tells git, and this guard, which repository a folder belongs to. Only git's own commands change it.`);
      }
      block(
        'GOV-05',
        `${rel} is a guardrail file and is changed by a person through review. ` +
          `If a rule is wrong for this project, propose an exception with /decision and stop. ` +
          `(active.md is regenerated with: node scripts/guardrails.mjs build)`
      );
    }
    if (rel === 'docs/guardrails/project-profile.md' && profileTier(base)) {
      block('GOV-05', 'The project profile is already set. Changing the tier or a target is a decision for a person.');
    }
  }

  // Only a person accepts a decision record, so an agent cannot unlock its own exception.
  if (!unlocked && /^docs\/decisions\/\d{4}-.+\.md$/i.test(rel)) {
    // Blocked when the text written holds an Accepted line, or when the record after the call is
    // Accepted and before it was not, however small the edit.
    const before = existsSync(abs) ? lf(readFileSync(abs, 'utf8')) : '';
    const after = afterWrite(input.tool_name, input.tool_input, before);
    if (STATUS_ACCEPTED.test(written) || (STATUS_ACCEPTED.test(after) && !STATUS_ACCEPTED.test(before))) {
      block('GOV-05', 'Only a person accepts a decision record. Leave "- Status: Proposed" and ask the person to review it.');
    }
    // An accepted record is not edited afterwards (docs/decisions/README.md). Its body may be, its header not.
    if (STATUS_ACCEPTED.test(before) && header(before) !== header(after)) {
      block('GOV-05', 'This record is accepted, and its header is changed only by a person. Propose a new record that supersedes or amends it.');
    }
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
    // A command names no file, so it is judged by this checkout, whatever folder it runs in.
    checkTier(command, config, 'This command', ROOT);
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
