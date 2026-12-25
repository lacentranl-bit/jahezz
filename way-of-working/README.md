# Way-of-working package

How the work gets done: who does what, in which order, on which model, and how agents, sessions and tokens are managed. It depends on the guardrails package and calls it through one small contact point, the guardrail script (`list`, `check`, and `guide` for the decision guide), and by rule ID.

As a Claude Code plugin: `/plugin marketplace add lacentranl-bit/jahezz` and `/plugin install way-of-working@jahezz`, which brings the guardrails plugin with it, then the two `sync` commands in the project. Run both `sync` commands again after each plugin update. As local copies: `node install.mjs <project folder>` from the repository root. Both ways are described in the repository's README.

It names no product, no technology and no operating system. Every command comes from the project's `CLAUDE.md`. It assumes git, and it is laid out for Claude Code (`.claude/agents`, `.claude/skills`). Tasks name a model class (judgement, build, routine); the model behind each class is set in one file, `.claude/model-classes.json`, which the installer applies to the persona files.

## Contents

| Path under `files/` | What |
|---|---|
| `docs/workflow.md` | Change classes, look-only changes, the eleven stages in two phases (planning with no branch, then one branch), the security step, right first time (the plan's lines per task, the brief, the self-check, building a guard, keeping a review short, fewer findings at the first review), review classes and the realistic bar, the fix ladder and the cap on review rounds, test runs |
| `docs/contracts.md` | The handoff contracts: what each document passed from one agent to the next must contain, each point with what fails it, and the place of the three reviewer checklists |
| `docs/agent-management.md` | The Coordinator, model per task, the brief, the report, fresh agents, parallel work, skills, changes to the shared packages |
| `docs/session-management.md` | Exit points, the handover, starting a session, what needs the person, unattended runs |
| `docs/token-management.md` | The thresholds in one table, twelve token rules, signs that something is wrong |
| `docs/agent-register.md` | One entry per agent with eight fields: owner, purpose, systems and tools, access boundaries, escalation, logging, change review, retirement. Each boundary is marked enforced (or enforced in part), signal only, instruction only, or no boundary in the package. Blanks for what only the project knows. Project-owned once installed |
| `dot-claude/agents/` | Four core personas and five optional ones (below) |
| `dot-claude/model-classes.json` | The model for each class, per source. Project-owned once installed |
| `dot-claude/skills/` | `/start-session`, `/design`, `/design-review`, `/guardrail-check`, `/handover` |
| `docs/templates/` | Spec, design doc, test list, plan, handover |

Outside `files/`, for use as a Claude Code plugin and for installing: `.claude-plugin/plugin.json` (name, version, the list of persona files, and under `metadata` what the installer needs: project-owned files, optional personas, the model class per persona), `skills/sync/` (plugin-only command that copies the project files into a project), `tools/install.mjs` (the same file as in every package), and the `CLAUDE.md` and `.gitignore` fragments.

## Personas

| Persona | Kind | One job |
|---|---|---|
| `architect` | Core | Designs before code, owns constraints and decision records. Reads the decision guide entry before choosing a pattern or component, and says when it relies on course material or an own proposal |
| `lead-developer` | Core | Plans, analyses, reviews, writes fix plans, makes rulings, builds the S-High tasks |
| `developer` | Core | Builds test-first, one task at a time |
| `qa` | Core | Writes the test list from the spec before the plan; verifies once at the end; finds, fixes nothing |
| `business-analyst` | Optional | Shapes work into specs and stories |
| `ux-designer` | Optional, for a product with an interface | Journey, screens, states, copy, UX review |
| `security-specialist` | Optional, for a sensitive product | A fixed step of every significant change: the security statement at the plan, the attack at the end |
| `release-ops` | Optional | Environments, branches, pull requests, merges, deploys |
| `po-assistant` | Optional | Plain questions, demo script, status |

With a local install the core four are always installed, and an optional persona is added with `node install.mjs <project> --with ux-designer,security-specialist`, or `--with all`. A later run remembers the choice. As a plugin, all nine are available and the Coordinator uses the ones the project needs. When one is not installed, `docs/workflow.md` says who does its job. The Coordinator is the main session and has no file.

## Rules for changing this package

- It may refer to the guardrails (a rule ID, the script). The guardrails never refer to it.
- Nothing about one product, one technology or one operating system. Names, commands, targets and decisions live in the project.
- One rule, one home: the table at the top of `docs/workflow.md` says which page owns which topic. A persona file carries only the short form that persona needs while it works.
- A number (a threshold, a limit) lives in the table in `docs/token-management.md`.
- The version is in `.claude-plugin/plugin.json` and nowhere else. A new persona file is added to the `agents` list there, and to `metadata.modelClass`.
- Nothing in `files/` may contain `${CLAUDE_PLUGIN_ROOT}`. Plugin-only commands go in `skills/`.
- A model name lives in `model-classes.json`. The `model:` line of a persona file here holds the default source's model for that persona's class (`metadata.modelClass` in `plugin.json`); a local install rewrites it from the project's file. No document names a model.

## Planned, not yet in the package

1. A lighter track for work that changes nothing a user sees (refactoring, tooling): grouped reviews, several small blocks per builder.
2. Definitions of ready and done as checklists, and a backlog file with one place for status.
3. A lock script and a summary script for heavy test suites, as templates a project fills in for its own stack.
4. A usage report that reads token use per round from the session logs.
5. Tool limits per persona that enforce reading-only work, once checked against the current Claude Code documentation. Today it is instructed, and the Coordinator checks `git status` after each reading-only pass.
