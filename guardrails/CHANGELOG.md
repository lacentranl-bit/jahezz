# Changelog: guardrails

## 0.16.0 (2026-12-25)

The guard protected the project's shared settings file, but not the other places where Claude Code reads its settings and plugins. An agent could change one of those with a file tool, or switch a plugin off from the shell, and the guardrails could stop running in a later session. This release guards those places too, as GOV-05 asks: "the hooks, the settings ... are changed by a person through review".

Newly blocked, for `Edit`, `Write` and `NotebookEdit`, unless a person started the session with `GUARDRAILS_UNLOCK=1`:

- The project's local settings file, `.claude/settings.local.json`, in the project and in every other git worktree of its repository, as `.claude/settings.json` already was.
- In the user's home folder: Claude Code's own settings files (`.claude/settings.json`, `.claude/settings.local.json`, `.claude.json`) and everything under `.claude/plugins/`, the installed plugins and their marketplaces. Other files in the home folder pass, Claude Code's memory and project folders included.

Newly blocked, in `Bash` and `PowerShell`:

- Switching off, uninstalling or pruning a plugin, and removing a marketplace, through Claude Code's command line (GOV-05). Listing, validating and updating plugins and marketplaces pass. The words of a commit message are not read as such a command.

Nothing passes now that was blocked before.

The configuration has a new key, `userPaths`: globs relative to the home folder. A project with a `guard-config.json` of its own adds `userPaths`, the `.claude/settings.local.json` line under `protectedPaths`, and the new `bashDeny` entry by hand.

Known limits, unchanged:

- A shell command that writes a protected file is not checked, as before; nor is a command assembled at run time or run from a script file.
- The path is judged as it is written, as before, in the home folder too.
- The home folder is the one the operating system reports. A Claude Code configuration folder moved elsewhere by an environment variable is not covered.
- The machine-level settings of Claude Code are not the guard's: only an administrator can change them, and they are the place to keep a plugin switched on whatever a user's settings say.

No rule added or removed; 166 rules. A project gets this only when it updates the package: as a plugin, update it; with a local install, run the installer with `--update`. After the update, a person who wants to change their own Claude Code settings with an agent's help starts that session with `GUARDRAILS_UNLOCK=1`, as for the project's settings, or edits the file themselves.

## 0.15.0 (2026-12-24)

The guard protects files in git worktrees as well. It judged every path from one folder, the session's project. So an edit of a guardrail card, the settings or the set profile, or an `Accepted` line in a decision record, was blocked in the main checkout and passed in a worktree of the same repository. One worktree per piece of work is a common way to work with agents, so this was an ordinary case.

Newly blocked:

- In another working tree of the project's repository: everything the guard blocks in the project, judged relative to that tree. That holds for a worktree beside the checkout or inside it, for the main checkout when the session runs in a worktree, for a relative path when the session's folder is in a worktree, and for a file that does not exist yet. A project in a subfolder of its repository is guarded in the same subfolder of the other trees.
- In another working tree: technology in a manifest that the session's project allows and that tree does not. Both must allow it, by tier or by an accepted record. When the profile of that tree has no tier yet, the tier of the session's project counts there, and the profile stays closed.
- With the file tools, in any folder: a file named `.git`, and in a git directory the file `commondir` and everything under `worktrees/`. They tell git, and the guard, which repository a folder belongs to, so an edit of them could take a worktree out of the guard's sight. Git changes them through its own commands. `.gitignore`, `.gitattributes`, `.gitmodules` and `.github/` are not affected.
- Every edit under a folder whose `.git` leads to no git directory, inside the session's project as well: a `.git` file without a `gitdir:` line, one that names a folder that is gone or that is no git directory, a `commondir` file that is empty, missing or wrong, or a repository without its objects. Git stops at these too. The guard cannot tell which project the files belong to, so it follows its convention for a check it cannot do, and blocks. The message names the folder and what is missing.
- When the `.git` of the session's own project is broken in one of these ways: edits in every other repository and worktree. Edits inside the project, and in folders outside any repository, are judged as before.

Nothing passes now that was blocked before. The view from the session's project is always checked, and first; the other working trees can only add to it.

How it works:

- The guard recognises the repository by the git directory its working trees share, which it reads from the `.git` and `commondir` files. It starts no git process.
- A record accepted on one branch only does not unlock its technology for a session that runs in another tree. Merge the record first, or run the session in that worktree. The message says so.
- The guard's own lists always come from the `guard-config.json` beside the guard that runs, never from the copy on a worktree's branch.
- A `.git` folder that holds no repository, such as an empty one, is passed over, as git does. Blocking there would stop ordinary work in every folder below a stray one.

Unchanged on purpose:

- Files of another repository and files outside any repository are judged as before: secret names, and manifests by the session's project.
- An install command is judged by the session's project, whatever folder it runs in. Its text does not say reliably which folder it changes.

Known limits:

- As in the checkout, a shell command that writes a guardrail file, a decision record or a secret file is not checked, and neither is one that changes or removes a `.git` file.
- A second clone counts as another repository. So does a submodule inside a worktree of its parent, because git gives it a git directory of its own there.
- The path is judged as it is written, as before. A Windows short (8.3) name of a folder inside the tree passes, and so do other Windows spellings of the same place, such as a path that starts with `\\?\`, and a path through a link, such as a junction, to a subfolder of the tree.
- `.claude/settings.local.json` is not on the protected list, as before.

No rule added or removed; 166 rules. A project gets this only when it updates the package: as a plugin, update it; with a local install, run the installer with `--update`. A project with a `guard-config.json` of its own adds the four new `protectedPaths` lines by hand. `docs/decisions/README.md` is project-owned, so a project carries the new sentence on worktrees over by hand as well.

## 0.14.0 (2026-12-23)

A review of the guard found that it covered less than its rules assume. This release closes those gaps. Nothing the guard or the permission rules blocked before passes now.

What the guard now covers:

- Both shells. The guard runs before `Bash`, `PowerShell`, `Edit`, `Write` and `NotebookEdit` calls, and applies the same command checks to both shells. The Claude Code hooks reference says a hook that matches only `Bash` never fires where Claude routes shell commands through PowerShell.
- Git with its own options. Every git check also matches when git's options come before the subcommand, such as `-C <folder>`, `-c name=value` and `--git-dir`. A plain `git -C <folder> status`, push without force, or commit still passes.
- Force push on every branch (DLV-04, whose check reads "blocks force pushes"): `--force-with-lease`, a refspec that starts with `+`, and `--mirror` are blocked on any branch, not only on the main branch. Deleting the main branch on the remote is blocked.
- Skipped checks (DLV-01): `git commit -n`, `--no-verify` on a rebase, and pointing git at other hooks through `core.hooksPath` are blocked, as `--no-verify` already was. The words of a commit message are not read as flags.
- A recursive delete of the root, home or current folder (DLV-09) in PowerShell's forms as well: `Remove-Item` and its aliases with `-Recurse`, and `rd /s`, on `.`, `..`, `*`, `~`, `$HOME`, `$env:USERPROFILE`, a drive root and the like, also with a trailing wildcard or braces. Only a delete at the start of a command counts, on one line, so `git rm -r --cached .` passes.
- Reading secrets (SEC-01) through the settings fragment's deny rules: `.env` and key files (`*.pem`, `*.key`, `*.pfx`, `id_rsa*`, `id_ed25519*`, `credentials.json`, `.aws/credentials`) anywhere on the machine, and `.env.*` at any depth under the folders a session works in. Example env files stay blocked, as before; a project that wants agents to read them adds the exception in its own settings. The guard does not check reads: deny rules are the documented way, cost nothing per call, and still hold when the guard is broken.
- Writing secrets: the guard also guards `id_ed25519*` and `.aws/credentials`.
- Accepting a decision record (GOV-05). The guard now looks at the result: it blocks a file edit after which a record is `Accepted` and before which it was not, whatever the size of the edit, for `Edit`, `Write` and `NotebookEdit`. It still blocks any edit whose text holds the `Accepted` status line, as before.
- An accepted record's header (GOV-05 and `docs/decisions/README.md`: "An accepted record is not edited afterwards"). An edit that changes any `- Key: value` line above the first `## ` heading of a record that is `Accepted` before the edit is blocked. An edit of the body passes.
- A failing guard blocks. When `guard.mjs` throws or cannot read its input or configuration, it exits with the blocking code and says so. The registration sets `"onFailure": "block"`, so that Claude Code also blocks the call when the script cannot start at all or times out, and `"timeout": 10`, so that a hung guard is stopped after ten seconds instead of the default ten minutes. `onFailure` needs Claude Code v2.1.295 or later; an older version ignores it, and there a guard that cannot start still lets the call through.

The configuration has a new key, `patternParts`, for a shared piece of a pattern; a pattern names it as `{git}`. A pattern with `"ignoreMessages": true` is tested without the text of heredocs, here-strings and `-m` arguments. `bashDeny` keeps its name and now applies to both shells.

The installer, with `--update`, replaces the guard's entry in `.claude/settings.json` from an earlier version instead of adding a second one. Without `--update` it reports that the entry differs.

Unchanged on purpose:

- SCL-03 before the tier is set. The card says the profile sets the ceiling and is silent on a profile without a tier, so the guard still blocks no technology until the tier is set. Listed for the owner.
- The guard's own list of secret folders for writes (`secrets/` at any depth), as before.

Known limits:

- The guard reads command text. A command assembled at run time, run from a script file or through another command interpreter, or written with an escaped space in a path is not checked, and neither is a shell command that writes a decision record or a secret file. Unsetting the hooks path, an environment variable that switches off a hook tool, and the secrets files of particular tools are not covered. These rest on instruction and review.
- PowerShell forms left out because no card names them: removing a project subfolder, deleting through a pipeline from `Get-ChildItem`, .NET calls that delete folders, and formatting or clearing a disk.

No rule added or removed; 166 rules. A project gets the stricter guard only when it updates the package: as a plugin, update it; with a local install, run the installer with `--update`.

## 0.13.0 (2026-12-22)

Learnings from a project whose first guard tasks took up to five review rounds. Its checks could be switched off in ways the cards did not name, and a size limit one unit over sent work back for little harm. The project recorded its readings in decision records of its own. This release puts them in the cards, in general form.

A band for three code size limits (COD-01):

- "Hard and soft" in the guide has a third kind: a hard rule with a band. Between the target and the edge a value passes and is a soft indicator: counted, reported and followed over time, with a cap on its share of a module. Above the edge, or above the cap, it fails. Never banded: the security, data and AI rules, performance budgets (noise is handled in how the test measures), and what makes code unsafe to change (a check switched off, a crossed boundary, a dropped error, an exception without its reason, a missing test).
- Four optional profile keys: `fail-above-function-lines`, `fail-above-complexity`, `fail-above-file-lines` and `band-share-per-module`. Without them nothing changes. Nesting, parameters and injected services have no band.
- COD-01's check: the lint fails at the edge, a second run of the same tool at the target counts the band, the totals per module are committed so the trend shows, and a test fails above the cap. A limit moves to its edge only in the change that adds its count. "Existing code and trends" in the guide says how the count is read.
- The decision guide's `size-limits` entry has the band as an option, marked as this package's proposal.

Grey areas made explicit:

- COD-01: generated means made by a tool, decided by what the tool controls, never by a name, folder or mark a person can type.
- COD-02: every way to turn a rule off or lower its severity counts as a disable comment (a pragma, a lint or lint-configuration comment, a suppression attribute or file, a settings-file switch, a generated-code mark on hand-written code). An exception reaches a line, member or file, never more. The reason starts `framework shape:` or `long by nature:` in every language; a placeholder or the rule's title is not a reason. A sample that must break another rule on purpose lives in a fixture folder on one pinned list, switched off there by one setting. Its Check line no longer says `report` counts the exceptions, because it does not: the test prints them.
- COD-03: a handler that returns nothing, a null or a default without showing or logging the error drops it.
- DLV-01: a product limit never rises to get a pass, and a band a person sets in the profile is not such a rise; a test harness's own time limit may rise, with the measured run written beside it.
- DLV-06: findings are fixed, not suppressed. The only suppression allowed is COD-02's, for a size rule; any other exception is a decision record (GOV-03). It used to allow any suppression with a reason.
- DLV-10: a rule ID counts on a test's name or trait, or a step's name, and only where that test proves the rule. An ID in a configuration comment is not a check. The architecture-test guide and the short rule file for tests say the same, and their examples put the ID in the test and step names. The package's own pipeline file keeps the IDs in its step name only.
- GOV-05: guard configuration is any file, list or value that sets what a check checks. The project names it in one place, and loosening it for the real code, not only for a sample, fails a test.

No rule added or removed; 166 rules. The script does not change (known limits below).

For a project that updates: before you sync, move every line of your own that sits between the package markers in `CLAUDE.md`: compare the section with the package's `claude-md.fragment.md`, move each line that is not in it to directly below the section's end marker, and commit that move. `--update` replaces the whole section, and `--dry-run` shows only that it differs. The `sync` commands and the README now say so. Then sync, and run `node scripts/guardrails.mjs build`. Move rule IDs from configuration comments and from comments above tests into test names, traits or pipeline step names (DLV-10), or review will report them. The profile is project-owned and is not overwritten: to use a band, take the paragraphs on "A band" under "Code size limits" from the package's copy, and a person types the keys. They have no default values. A project that wrote these readings or a band as its own decision records can supersede them once it has synced.

Known limits:

- `check` still counts a rule ID in any non-Markdown file outside `scripts/` as a check (DLV-10). The card now says only names and traits count, and review checks it until the script does.
- `report` counts neither disable comments nor items in a band. The project's own tests print them.
- The script does not read the band keys. The project's own checks do.

## 0.12.0 (2026-12-21)

A decision record can change a part of an earlier record. In a real project, five records each replaced a few lines of two earlier ones. `Supersedes:` was the only line for that, the script read it as replacing the whole record, and `report` showed as no longer in effect the two records that still held the tenancy model, the roles and the module rules.

- New header line `- Amends: 0001`. The amended record stays in effect, with its `Allows:`, `Component:` and `Exception-to:` lines. The amending record quotes the passages it replaces.
- `check` fails when a record amends a record that does not exist, a later record, a record it also supersedes, or a record that was already superseded when the amendment was written.
- `report` lists, for each record in effect, the records in effect that amend it, and its JSON has `decisionsAmended` and `amendments`.
- `docs/decisions/README.md` says when to supersede and when to amend, and that a record amended three times is restated by one record that supersedes it. `/decision` has a step for an amendment. GOV-02 names both ways. The decision guide's entry on decision records has the option, marked as this package's proposal: Nygard's article has superseding only.

A project that already used `Supersedes:` for a partial change is not repaired by this, because accepted records are not edited. It writes one record that supersedes the affected records and restates what holds, and uses `Amends:` from then on.

No rule added or removed; 166 rules.

## 0.11.1 (2026-12-18)

`/decision` keeps a record to the choice in its title. A question the choice raises about a part of the product nobody has specified yet (a business rule, a workflow, a screen, wording, a price) goes to the project's list of open questions and is named under Consequences as left open. It is asked during the decision only when the choice would come out differently with the answer and a wrong choice would be expensive to reverse. A choice that touches such a question neither rules an answer out nor adds anything for it (GOV-08). `/project-setup` says the same for setup, apart from its own questions. No rule changes; 166 rules.

## 0.11.0 (2026-12-16)

Two proposals were checked against the package: one on giving a size as S, M or L or as numbers, and one on keeping decisions alive after setup. Most of their direction was already here: scale as a default, numerical limits on every size, the smallest thing that meets the need. What was missing is added below. What has no source, or was left out on purpose, is under known limits.

One new rule, 166 in all:

- **GOV-10** A component stays only while its reason holds (every scale).

Two sizes instead of one. The scale tier stays what it was: load, the architecture ceiling, capacity and the targets. A new profile value, `application-size` (S, M or L), says how much there is to build, and decides only the rules about the structure of the code. A rule follows it when its card says `Size-by: application`. Eight rules do: COD-04, COD-05, COD-06, COD-08, COD-09, COD-10, COD-11 and GOV-06. So a product with many modules and little load gets these rules and keeps one deployable, and a small product under heavy load gets the capacity rules and no extra structure. A profile without the value uses its scale tier for both, so an existing project changes only when a person adds the line.

One rule switched on for every size and sharpened: the plain way (COD-07). The size limits (COD-01) were already hard on every size, while the rule against meeting them with pass-through functions was off on a small project with standard assurance. It now also says that a limit is met by a better design and not by a new shape.

Numbers, also when they are not known:

- `docs/guardrails/sizing.md`, a new project-owned page, holds the numbers behind the sizes: modules, integrations, users and peak request rate now and in twelve months, and the tested peak. Each has a basis (confirmed, measured, estimated, default) and an estimate has a review date. `unknown` is a valid value. The page is not protected, because it switches nothing: anyone may keep it up to date.
- `node scripts/guardrails.mjs size` turns numbers into S, M or L and compares them with the profile; `size --users N --rps N --modules N --integrations N` does it for numbers given in a conversation; `size --ranges` shows what each size stands for. A known request rate decides over the user count, as the profile already said. Where only users are known, the rate is estimated at 20 requests per second for every 1,000 users, the figure in GitLab's guide. The script never changes the profile.
- `check` warns when an estimate is past its review date, and fails on a line in the sizing page it cannot read. `report` shows the components in use, how many numbers are known, unknown, estimated and overdue, and how many decisions are in effect or superseded.
- The profile's targets may be `unknown`. The lines that switch rules on (tier, application size, assurance, flags) may not.

Decisions in both directions:

- `Supersedes:` is now read. A record is in effect while it is accepted and no accepted record supersedes it. Once it is superseded, its `Allows:`, `Component:` and `Exception-to:` lines lapse: the hook blocks the technology again and the component's rules no longer apply. Until now the line was documented and nothing acted on it, so a component could be added by decision and never removed.
- The decision template has a "Reconsider when" section, and `/decision` fills it in and knows how to supersede.

Setup and review:

- `/project-setup` starts with five questions, each of which may be answered with S, M or L, a number, or "I don't know". It then asks only what is expensive to get wrong (more than one customer organisation, personal data, how much work may be lost, where data may be stored, new or existing code) and proposes the rest as defaults for the person to correct. Unknown assurance is proposed as high.
- `/architecture-review <what changed>` is new. It reads the sizes, the components and the overdue numbers, looks only at what the change touches, and proposes what to keep, change or remove as decision records. It edits nothing.

Decision guide: two new entries, 111 in all (`application-size`, `simplify`), and four extended (`size`, `monolith-or-services`, `duplication`, `separation`). An entry may carry a "Reconsider when" line where its sources support one; `monolith-or-services` has the first. No new source, 191 in all. By basis: 143 rules on published sources, 4 on course material only, 19 on this package's own proposal.

Tests: `tools/test-guardrails.mjs` in the repository runs the real script and the real guard against fresh installs, 17 tests. There were none before.

For a project that updates: `sync` or the installer adds `sizing.md`. Run `node scripts/guardrails.mjs build`, because the first line of `active.md` now shows the application size. A small project with standard assurance gains COD-07 and GOV-10. To use the second size, a person adds `- application-size: S` (or M, L) under `- tier:` in the profile. The profile and `docs/decisions/README.md` belong to the project and are never overwritten, so an existing project keeps its old text there: take the section "Choosing the application size" and the `Supersedes:` paragraph over from the package's copy by hand.

Known limits:

- The ranges for application size (modules and integrations) have no published source. Shopify's account of its modular monolith, read again for this release, names no number of components and no size at which to start. The ranges are this package's proposal and are marked so in the guide, the profile and the script.
- The number of users is not a third dial. The benchmark behind the tiers uses it only as a stand-in for a request rate nobody has measured, and no rule would follow it. It is recorded on the sizing page.
- A formula that estimates the request rate from concurrent users, actions per minute and requests per action was proposed and not adopted: no source was found for it, and its inputs are no easier to know than the rate itself.
- A change is not detected. A person starts `/architecture-review`; the script only warns about overdue numbers and reports.
- `Reconsider when` is on one guide entry. The others get it when a source for removing that component has been read, not before.
- That every component is reviewed when its reason changes (GOV-10) is this package's proposal. The two cases behind it, Segment and Prime Video, acted when cost forced them.
- The profile is still one page that holds both the values and the explanation of how to choose them, about 3,500 tokens. Splitting it was considered and left for a later release.
- BND-03 and BND-07 (contracts and versioning) stay on the scale tier. Whether they follow application size is open.

## 0.10.0 (2026-12-15)

Two architecture documents for a real product were reviewed against the guardrails. Most of what they asked for was already a rule. What they had and the rules lacked was added where a published source supports it and where it makes sense for more than that one product; the rest stays a decision of that project (procedure releases, document generation, kinds of workspace, a court integration, electronic signatures).

Five new rules, 165 in all:

- **DAT-21** No real personal data outside production (every scale with personal data).
- **DAT-22** A stale edit never overwrites a newer one (every scale).
- **DAT-23** Money is exact, and a date is not a moment (every scale).
- **DAT-24** An outcome can be traced to the rules that produced it (every scale where outcomes depend on rules, rates or parameters that can change).
- **SEC-24** An action with legal or financial weight needs a second person, or a reason why not (M and L, or assurance high).

Nine rules sharpened: the row-level security setting is per transaction, the application's role does not own the tables, and the tenant is in unique constraints and foreign keys (SEC-03); the runtime, framework, database and base image run supported versions (SEC-05); the operator's own staff have no standing access to customers' data (SEC-06); the design lists the actions that count as sensitive (SEC-20); an account from an identity provider is recognised by issuer and subject, never by e-mail address (SEC-23); no personal data in a URL (DAT-08); the keys needed to read a restore are kept recoverable and apart from the backup (REL-12); a cache in an instance's own memory has a maximum size, an expiry and the tenant or user in its key (SCL-07); what a user types into an AI feature is treated as possibly personal (AIG-05).

Size benchmark: "users" means the people who use the product in a busy period, not the accounts that exist, and a known peak request rate decides over the user count. GitLab's guide sizes by request rate first.

Decision guide: six new entries, 109 in all (`test-data`, `concurrent-edits`, `money-and-dates`, `reproducible-outcomes`, `second-approval`, `staff-access`), and seven extended (`size`, `tenant-isolation`, `sign-in`, `dependency-updates`, `logs-and-personal-data`, `backups`, `data-to-model`). Eighteen new sources, 191 in all. By basis: 143 rules on published sources, 4 on course material only, 18 on this package's own proposal.

Profile: the `cache` component now also means a cache in each instance's own memory, so a project that adds one gets SCL-07 on any scale. Short rule files, the architecture test guide and the worked example follow the cards.

Known limits: the new sources were read through search extracts and page summaries. The requirement behind SEC-24 was read in a vendor's summary, because the standard's own file could not be opened, and the standard asks for it only at its highest level, so the rule asks for a list and a reason and not for approval everywhere. The court ruling behind DAT-24 concerns automated decisions about people; keeping the same record for prices and other outcomes is this package's extension. Setting the tenant per transaction, the lock and the merge for concurrent edits, the rounding step, and what a small team needs for staff access are this package's own conclusions and are marked as such in the guide. No incident was researched for test data, concurrent edits, money and dates, or staff access.

## 0.9.0 (2026-12-14)

Three outside case studies were checked against the guardrails: a search and pricing design in the style of Airbnb (System Designer), a video on designing an authentication system, and an article on authentication and authorization techniques. Where a case contradicted a standard, the standard was followed: the video's advice to keep a token in the browser's local storage and its description of signing as encryption are recorded with the source and not used.

Seven new rules, 160 in all:

- **DAT-19** An estimate never becomes a commitment (every scale).
- **DAT-20** A derived copy can be rebuilt and is checked against its source (M and L, or component `derived-copy`).
- **SEC-19** A session is unguessable, renewed, limited in time and ended on the server (every scale).
- **SEC-20** Privileged accounts sign in with a second factor; every user at high assurance (every scale).
- **SEC-21** A self-contained token is verified strictly and trusted briefly (L, or component `token`).
- **SEC-22** Sign-in gives nothing away and resists guessing (every scale).
- **SEC-23** Sign-in is not home-made (every scale).

Nine rules sharpened: a freshness signal where a path reads a copy or consumes events (OBS-02); work per request, peak factor and the busiest share in the numbers (SCL-16); an order of degradation and a switch without a deploy (REL-03); predictive models in the AI records, evaluation and signals (AIG-03, AIG-06, AIG-14); a partial or changed state on screens (ACC-07); no token in the browser's storage (SEC-10).

Decision guide: ten new entries, 103 in all (`session-lifecycle`, `multi-factor`, `token-verification`, `login-hardening`, `access-model`, `estimate-or-authority`, `derived-copies`, `staged-search`, `degradation-order`, `predictive-models`), and `sign-in` now rests on OWASP guidance and RFC 8725 instead of course material. Eleven new sources, 173 in all. By basis: 138 rules on published sources, 4 on course material only, 18 on this package's own proposal.

Profile: two new components (`token`, `derived-copy`) and three sign-in targets (`session-idle-timeout`, `session-absolute-timeout`, `failed-sign-in-limit`) with defaults per assurance. Short rule files, the architecture test guide and the worked example follow the cards.

Known limits: the version applied, the reconciliation and the freshness signal for derived copies rest on course material. The limit of failed sign-in attempts is this package's proposal. Fairness checks per group for predictive models were not researched and are not in the rules.

## 0.8.2 (2026-12-13)

The short rule files carry the sharpened rules: the manual accessibility pass (ACC-01, `ui.md`), validation of generated configuration (REL-09, `code.md`), private repositories and no production credentials for the agent (SEC-01 and DLV-09, `infra.md`). The architecture test guide has the checks for REL-09 and SEC-09. The READMEs describe the decision guide, the update path and where the rules come from.

## 0.8.1 (2026-12-13)

Eight rules sharpened by the evidence gathered for the decision guide: manual keyboard and screen-reader checks before a release (ACC-01), generated configuration validated like user input (REL-09), no production credentials in the agent's environment (DLV-09), Argon2id and the OWASP minimum settings for passwords (SEC-09), RFC 9457 as the default error envelope (BND-04), an export job for whole sets (BND-06), the load-test multiples marked as this package's proposal (SCL-04), and private repositories named as no exception for secrets (SEC-01). Each card's Why line now points to its guide entry.

## 0.8.0 (2026-12-13)

The guardrails now help to decide, and rules follow the situation as well as the scale.

- **Decision guide** in `docs/guardrails/guides/`: 93 entries across all thirteen areas. Each gives the signs of a situation, what to try first, the options and the case each fits, when not to, the usual answer per scale, and the rules that then apply. Every entry cites published sources (162 in `guides/sources.md`: case studies, incidents, laws and rulings, studies, sizing guides, project standards and tool defaults, reference guidance) and states how strong the evidence is. `node scripts/guardrails.mjs guide` reads it.
- **Course options**: 22 entries also carry the options and trade-offs from the System Designer lessons, marked as course material. A figure from a lesson is marked as its illustration.
- **Every rule is named by a decision.** `guide --rule <ID>` shows what one rule rests on, and `guide --coverage` groups all rules: 131 on published sources, 4 on course material only, 18 on this package's own proposal (named on an entry's `Own proposal` line). `check` fails when a rule has no decision.
- **A benchmark for small, medium and large**, derived from published sizing guides and case studies, replaces the earlier thresholds, which were this package's own proposals. Assurance is tied to the OWASP verification levels.
- **Components**: a rule can carry a `Component` line. A project that runs that component, by its profile or by an accepted decision record, gets the rule on any scale. Sixteen existing rules carry one.
- Two new rules: an inbound gateway carries shared concerns only (BND-16), and calls to an outside service go through one place (BND-17).
- The always-loaded rule about the architecture ceiling now says that the ceiling is a default and what a decision record must name.
- Known limits: a rule named by a sourced entry is not proven by it, and the thresholds remain a choice. Laws are quoted, not interpreted. The sources were read through extracted summaries of each page. The complexity limit of 10 is cited through a vendor's page; the original publication was not read.

## 0.7.0 (2026-12-13)

- The package is now also a Claude Code plugin: `.claude-plugin/plugin.json` replaces `manifest.json` and holds the version, `hooks/hooks.json` registers the guard, and the plugin-only `sync` command copies the project files into a project.
- `tools/install.mjs` installs this one package and is the same file in every package. `--plugin` copies only the project's own files, and `--repo` writes the marketplace and the plugin into the project's settings.
- The guard also protects the plugin's own files when it runs from a plugin.
- `/project-setup` says what to do when the project files are not there yet.

## 0.6.0 (2026-12-13)

Five rules and three sharpened ones, from a coverage check against a sixteen-part system design course.

- Every tier: a backup survives whatever destroys the original (REL-12): separate location, locked against deletion, encrypted, stored files included.
- Tier M and L: a scheduled job runs once across instances (SCL-15), a design states its numbers (SCL-16), automatic scaling has a floor, a ceiling and a real signal (SCL-17). An operation across several systems says how it ends (DAT-18) also applies with assurance high.
- Sharpened: an index is added for a query that exists (SCL-06), a cache is never the only copy (SCL-07), a job is marked done only after its work is committed (BND-09).
- Left out on purpose: product internals, consensus algorithms, storage hardware, big-data tools.

## 0.5.0 (2026-12-13)

Seventeen rules from a coverage check against database scaling, proxies, content delivery, file storage, message brokers and event-driven design. Each is set to the tiers where it earns its place.

- Every tier: a shared cache never holds a private response (SCL-12), a failing job is parked where someone sees it (REL-10), one entry point and no trust in forged caller headers (SEC-15), a destination check before the server fetches a supplied address (SEC-16), private file storage and server-side upload checks (SEC-18).
- Tier M and L: stale reads from a copy are listed (SCL-08), partitioning on a measurement (SCL-09), versioned and purgeable edge content (SCL-13), code at the edge is a deployable (SCL-14), rehearsed failover (REL-11), events as contracts (BND-14), the messaging shape before the product (BND-15), event sourcing by decision (DAT-17). A record that owns every stored file (DAT-16) also applies with assurance high.
- Tier L: sharding as a last step (SCL-10), one writer unless conflicts are designed (SCL-11). One controlled exit for outbound traffic (SEC-17) also applies with assurance high.
- The profile's tier table has rows for scaling the database, content delivery and outbound calls. The worked example has five more questions. The short rule files carry the new code-stage rules. The hook asks for a decision before sharding middleware on tier S and M.

## 0.4.1 (2026-12-12)

- `/project-setup` no longer writes to a progress file. That file belonged to the way of working, which this package never refers to.

## 0.4.0 (2026-12-12)

- Split from the way of working. This package no longer contains personas, workflow or model rules. The rule on capping agent runs moved to the way-of-working package.
- New area 13, code quality (COD-01 to COD-11): size limits as hard lint with numbers in the profile, exceptions with a written reason, no silent catch, and the review principles (one job, one rule in one place, the plain way, nothing before it is needed, search before you write).
- Existing code bases: a ratchet (GOV-09, `ratchet` command) holds a count of findings that may only fall.
- `report` command: rules active, checks in place, exceptions, decisions waiting, baselines.
- `check` now fails on a rule ID that no card defines.
- Sharpened from Lacentra's service-desk project: scoped tenant handle and two barriers (SEC-03), access declared in the contract and a negative access test (SEC-02), one permission list for API and interface (SEC-14), breaking-change gate in the pipeline (BND-07, now hard), test inventory (DLV-01), tests on guard configuration (GOV-05), gateways for outside systems (DAT-15).

## 0.3.0 (2026-12-12)

- Layers and tiers (BND-12, BND-13, DAT-15), retrieval and agent rules (AIG-10 to AIG-14), corrected AIG-04.

## 0.2.0 (2026-12-12)

- Two dials (scale and assurance), fifth flag (entitlements), ten rules from the first gap check, worked example.

## 0.1.0 (2026-12-12)

- First version: twelve areas, one tier, hook, script.
