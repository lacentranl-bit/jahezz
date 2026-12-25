# Jahezz

Engineering guardrails and a way of working for building software with Claude Code, packaged so that every project in the organisation starts from the same standards and does not reinvent them.

AI writes code quickly. What it does not bring by itself is your organisation's decisions: how big this product really is, which shortcuts are never acceptable, who reviews what, and when a person has to say yes. Jahezz puts those decisions into a project in a form that Claude Code reads at the right moment and that is partly enforced by a machine, so that they hold when nobody is watching.

## The two packages

| | Guardrails | Way of working |
|---|---|---|
| **Answers** | What must be true of the product | How the work gets done |
| **In one sentence** | 166 engineering rules, of which a project gets only the ones that fit its size, what is at stake and what it actually runs, plus a decision guide built on published case studies | Nine personas, the stages a change passes through, and rules for managing agents, sessions and tokens |
| **Changes when** | Engineering standards change | Tools, models or the team change |
| **Works without the other** | Yes, also for a team that uses no AI | No, it calls the guardrails |

They are separate because they change for different reasons. The dependency runs one way: the way of working may call the guardrails, and the guardrails never mention a persona, a model or a workflow step.

Nothing in either package names a product, a technology stack or an operating system. What belongs to one project stays in that project: its profile, its decisions, its commands.

### Guardrails

**What it is.** A set of rules about architecture, security, data, reliability, performance, cost, accessibility, AI features and code quality, written so that both a person and an AI agent can apply them and a reviewer can check them.

**What it consists of.**

| Part | What it does |
|---|---|
| Thirteen rule cards | 166 rules in a fixed format: the rule, how it is checked, and why it exists |
| Decision guide | 111 decisions: the signs of a situation, what to try first, which option fits which case, and when not to. Each one cites published sources (case studies, incidents, laws, studies, standards, reference guidance), 191 in all, and says how strong the evidence is. Every rule is named by a decision, and one command shows which rules rest on sources, on course material only, or on the package's own proposal |
| Project profile | Filled in once per project, also when much is still unknown. Three switches decide which rules apply: size, assurance (standard or high), and the components the project actually runs, such as a cache, a broker or a gateway. Size has two dials that are kept apart: scale (S, M or L) for load, and application size (S, M or L) for how much there is to build. The numbers behind them sit on a separate sizing page with their basis and review date. Five flags (user interface, AI, multi-tenant, personal data, entitlements) refine that. It also holds the targets, the code size limits with an optional band, and the module map |
| The script | Lists the rules for one stage and one area, prints one decision from the guide with its sources, shows what a rule rests on, turns numbers into S, M or L and back, checks the project, reports guardrail health, and holds a count of findings that may only fall for existing code |
| The guard | A hook that runs before Claude Code edits a file or runs a command. It blocks secrets in files, force pushes, destructive commands, technology above the project's architecture ceiling, and changes to the guardrails themselves. It covers every git worktree of the project's repository, not only the folder the session runs in |
| Short rule files | Eight one-page summaries that load only when a matching kind of file is being edited |
| Decision records | The one way to make an exception, to add a component and to remove one again: written down, with a reason, accepted by a person. An exception has an expiry date. A record that supersedes an earlier one ends what the earlier one allowed; a record that amends one changes a part and leaves the rest in effect |
| Commands | `/project-setup` asks five questions and fills in the profile. `/decision` proposes a decision record. `/architecture-review` looks again at the sizes, the components and the open assumptions after something changed |

**How it helps.**

- A small internal tool carries 80 rules, a large product 164. Nobody argues about whether a rule is "for us".
- Load and the amount to build are separate. A large application with few users gets the rules about code structure and keeps one deployable; a small application with heavy traffic gets the capacity rules and keeps a simple structure.
- Scale is a default, not a limit. A small product that shows the signs for a message broker or a gateway takes one by decision, and the rules for that component then apply to it. It works both ways: a component stays only while its reason holds, and a decision that removes it blocks its technology again.
- A choice of pattern or component starts from evidence: what real systems hit, at what size, and what they changed. Every rule says what it rests on: 143 of the 166 on published sources, 4 on course material only, and 19 on this package's own proposal, each named so a team can keep, change or drop it (`node scripts/guardrails.mjs guide --coverage`).
- An agent reads about a thousand tokens of rules for the task in hand, not twenty-nine thousand for all of them.
- The rules that must never be broken are blocked by the guard, so they do not depend on the model remembering them.
- An exception is visible, dated and owned, not a quiet workaround.

More: [`guardrails/README.md`](guardrails/README.md), and the full guide a project receives, [`guardrails/files/docs/guardrails/README.md`](guardrails/files/docs/guardrails/README.md).

### Way of working

**What it is.** A description of who does what when a change is built with AI agents, in which order, on which class of model, and how the work survives from one session to the next.

**What it consists of.**

| Part | What it does |
|---|---|
| Nine personas | Architect, lead developer, developer and QA are the core. Business analyst, UX designer, security specialist, release and operations, and product owner's assistant are optional. Each has one job, a task table and a short reading list |
| `docs/workflow.md` | Three sizes of change, eleven stages from spec to acceptance in two phases (planning with no branch, then one branch), a security step in every significant change, review classes that decide who reviews what, the steps that get a task right the first time, how to build a check that cannot be got round, what a task's review covers and who runs which checks, a breakage list written before the build and who builds the riskiest tasks, a written bar for what blocks a review, and the three-attempt fix ladder with a cap on review rounds |
| `docs/contracts.md` | A handoff is a contract: what each document passed from one agent to the next must contain, and what fails it |
| `docs/agent-management.md` | The coordinating session, the brief every agent receives, when an agent is replaced by a fresh one, work in parallel lanes, and how a project's learning goes back to the packages |
| `docs/session-management.md` | When a session ends, the handover file, what may be done without asking, and what needs a person |
| `docs/token-management.md` | Twelve rules and one table of thresholds that keep the cost of a piece of work down |
| Model classes | Tasks name a class (judgement, build, routine). One file per project says which model stands behind each class |
| Commands | `/start-session`, `/design`, `/design-review`, `/guardrail-check`, `/handover` |
| Templates | Spec, design, test list, plan, handover |

**How it helps.**

- A change is designed and planned before any code, and a person approves the plan.
- Whoever finds a problem does not fix it, and nobody reviews what they wrote.
- The plan, the brief and the builder ask the reviewer's questions first, and a review has a written scope, a written bar and a cap on its rounds, so a task does not go round and round.
- A new session starts from a sixty-line handover, not from rediscovering the project.
- The expensive model is used for judgement and the cheap one for routine, by rule and not by habit.

More: [`way-of-working/README.md`](way-of-working/README.md).

## Two ways to use it

Each package folder is both an installable set of files and a Claude Code plugin, and this repository is the plugins' marketplace. Choose one way per project.

| | Clone and install | Plugin |
|---|---|---|
| **How it arrives** | You run the installer, which copies everything into the project | Claude Code fetches the plugin from this repository |
| **Personas, commands, the guard** | Copies in the project's `.claude` folder | Provided by the plugin, not copied |
| **Rule cards, script, documents, `CLAUDE.md` section** | Copied into the project | Copied into the project by the plugin's `sync` command |
| **Update** | Pull this repository, run the installer with `--update` | Update the plugin, run `sync` again |
| **Choose it when** | You want everything visible in the project, or the project is used without Claude Code plugins | Several projects and people should stay on the same version with little effort |

In both ways the rule cards, the decision guide, the script and the documents live in the project. That is deliberate: the build pipeline runs the script, reviewers read the cards, and a colleague without the plugin sees the same rules. It also means that a new version of a rule reaches a plugin project only when two things happen: the plugin is updated, and `sync` is run, which copies the new cards and guide into the project. Until then the project keeps the rules it has, which is what you want while a team reviews the change.

### Way 1: clone and install

Needs Node 18 or later, and git.

```
git clone https://github.com/lacentranl-bit/jahezz
node jahezz/install.mjs <project folder>
```

Then open Claude Code in the project and run `/project-setup`. Run `/hooks` once to confirm that the guard is registered, and `/memory` while a source file is open to confirm that the short rule files load.

| Option | Effect |
|---|---|
| `--only guardrails` or `--only way-of-working` | Install one package |
| `--with <name>,...` or `--with all` | Add optional personas: `business-analyst`, `ux-designer`, `security-specialist`, `release-ops`, `po-assistant`. A later run remembers the choice |
| `--update` | Take the package's newer version of files that changed |
| `--dry-run` | Show what would happen and write nothing |

The installer never overwrites a file that belongs to the project, merges into an existing `.claude/settings.json`, and keeps the filled-in profile when it updates `CLAUDE.md`. It is safe to run again, with one exception: with `--update` it replaces each package's section of `CLAUDE.md` between its markers, keeping only the filled-in profile and commands, so a line of your own inside the markers is lost, and `--dry-run` shows only that the section differs. Move such lines to directly below the section's end marker first (the `sync` command says how).

### Way 2: plugin

Needs Claude Code, Node 18 or later, and read access to this repository with git credentials already stored on the machine (for GitHub: `gh auth login`, then `gh auth setup-git`).

In a Claude Code session, once per person:

```
/plugin marketplace add lacentranl-bit/jahezz
/plugin install way-of-working@jahezz
```

Installing the way of working also installs the guardrails, because it depends on them. For the guardrails alone: `/plugin install guardrails@jahezz`. On a recent Claude Code the two steps can be one: `/plugin install way-of-working --marketplace lacentranl-bit/jahezz`.

Then, once per project:

```
/guardrails:sync
/way-of-working:sync
/guardrails:project-setup
```

`sync` copies the project files from the installed plugin. Add `--repo lacentranl-bit/jahezz` to it once and it also writes the marketplace and the two plugins into the project's `.claude/settings.json`. Commit that file, and everyone who opens the project and trusts the folder is offered the plugins.

As a plugin, the commands and personas carry the package name: `/way-of-working:design`, `/guardrails:decision`, the `way-of-working:architect` persona.

### Updating

| | What the maintainer does | What each project does |
|---|---|---|
| Clone and install | Raises the version, pushes | `git pull` in the clone, then `node jahezz/install.mjs <project folder> --update`, and review the difference before committing |
| Plugin | Raises the version, pushes | `/plugin marketplace update jahezz`, then both `sync` commands. Automatic update is off by default and each person can turn it on for this marketplace under `/plugin` |

A plugin user only receives a change when the version in the package's `plugin.json` has changed. After `sync`, run `node scripts/guardrails.mjs build` to regenerate the active rule list, and review the difference in the cards before committing it.

### Changing the models

Edit `.claude/model-classes.json` in the project. With a local install, run the installer again and it rewrites the model line of every persona file. As a plugin, the coordinating session reads the file and sets the model on each dispatch.

## What a project ends up with

```
CLAUDE.md                     One section per package, about 1,400 tokens together.
docs/guardrails/              Profile, sizing page, thirteen cards, worked example, generated active list.
docs/guardrails/guides/       The decision guide and its sources.
docs/decisions/               Decision records and exceptions.
docs/workflow.md              Change classes, stages, right first time, review classes, the fix ladder.
docs/contracts.md             What each document handed between agents must contain.
docs/agent-management.md      The coordinating session, model classes, briefs, parallel work.
docs/session-management.md    Exit points, the handover, what needs a person.
docs/token-management.md      Thresholds and token rules.
docs/agent-register.md        Owner, systems and boundaries of each agent. The project fills the blanks.
docs/templates/               Spec, design, test list, plan, handover.
scripts/guardrails.mjs        build, check, list, guide (also --rule and --coverage), report, ratchet, size.
.claude/rules/                Eight short rule files, loaded only for matching files.
.claude/model-classes.json    The model behind each class.
.claude/settings.json         Permissions; with a local install also the guard's registration.
.github/workflows/            Runs the guardrail check in the pipeline.

Only with a local install (a plugin provides these itself):
.claude/agents/               The personas.
.claude/skills/               The commands.
.claude/hooks/                The guard and its configuration.
```

## For maintainers

```
.claude-plugin/marketplace.json   Lists the two plugins. The marketplace is named "jahezz".
install.mjs                       Runs each package's installer.
tools/check-repo.mjs              Consistency check before a release.
tools/test-guardrails.mjs         Tests for the guardrail script and the guard.
upstream/sources.md               What Jahezz is built on and learns from, and where the last review stopped.
upstream/reviews/                 One file per review, with the person's decision on each finding.
.claude/skills/upstream-review/   The /upstream-review command. For this repository only; no project receives it.
guardrails/                       One package, one plugin.
  .claude-plugin/plugin.json      Name, version, and what the installer needs (under "metadata").
  files/                          What is copied into a project. dot-claude becomes .claude, dot-github becomes .github.
  hooks/hooks.json                Registers the guard when the package runs as a plugin.
  skills/sync/                    Plugin-only command.
  tools/install.mjs               Installs this package. The same file is in every package.
way-of-working/                   The same layout, plus the model mapping and the personas.
```

Releasing a change:

1. Change the files under the package's `files/` folder.
2. Raise `version` in the package's `.claude-plugin/plugin.json` and add an entry to its `CHANGELOG.md`.
3. Run `node tools/check-repo.mjs`, `node tools/test-guardrails.mjs` and `claude plugin validate .`. All three must pass.
4. Merge through a pull request. One person owns each package and approves changes to it.
5. Tag the release, for example `guardrails--v0.11.0`.

A new rule enters the guardrails only if it makes sense for at least two quite different products. Otherwise it is a decision of one project and belongs in that project's decision records.

### Keeping up with what Jahezz is built on

Jahezz runs on Claude Code's hooks, plugins, skills and subagents, and those change often. Other teams publish their own ways of working, and some of their ideas are worth taking. [`upstream/sources.md`](upstream/sources.md) lists what to read and which parts of Jahezz each source bears on.

About once a month, and before a release that touches a hook, a plugin file or a skill header, open Claude Code in this repository and run `/upstream-review`. It reads what is new since the last review, compares it with both packages and writes one file in `upstream/reviews/` with findings and proposals. It changes nothing in a package. A person writes the decision next to each finding, and an accepted finding becomes an ordinary change with its own version and changelog entry.

Two things do not change. Another way of working is read for ideas and never installed beside Jahezz, so a project keeps one process. And an idea is taken into the stage or persona that already owns that job, in our own words.

`node tools/check-repo.mjs` prints a note when a source was never reviewed or the last review is more than 45 days old. The note does not fail the check.

To try a change before pushing, add your working copy as a marketplace: `/plugin marketplace add <path to this folder>`. Plugins from a folder are read in place, so an edit shows after `/reload-plugins`.

## Status

- The installer, the script, the guard and the repository check are tested, and `claude plugin validate` passes for the marketplace and both plugins. Both plugins install from a folder with the Claude Code command line.
- The packages have not yet been used in a live Claude Code session on a real project. The first project that adopts them should confirm that the guard blocks, that the short rule files load, and that a persona stops when its task does not match.
- Rules marked hard (test) or hard (pipeline) count only once a project has written the check. `node scripts/guardrails.mjs report` lists the ones still missing.
- The decision guide has 111 entries and 191 sources. Three outside case studies were checked against it (a search and pricing design, and two pieces on sign-in); where teaching material contradicted a standard, the standard was followed and the contradiction is recorded with the source. Two architecture documents for a real product were then reviewed against the rules, and what they had that the rules lacked was added only where a published source supports it and where it holds for more than that one product. A rule named by a sourced entry shows that the situation is real, not that its exact wording and thresholds are the only right ones. Laws are quoted, not interpreted. The sources were read through extracted summaries; open a link before relying on a figure.
- The tier defaults, the load-test multiples, the ranges for application size and the token thresholds are starting proposals. The application-size ranges have no published source and are to be corrected from real projects.
