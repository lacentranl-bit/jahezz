# Guardrails package

What must be true of the product, whoever writes the code. 166 rules in thirteen areas, a profile that decides which apply, a decision guide that says when each option fits and what each rule rests on, a script that lists and checks them, and a hook that blocks the violations that must never happen.

The full guide is `files/docs/guardrails/README.md`, which is installed into every project.

As a Claude Code plugin: `/plugin marketplace add lacentranl-bit/jahezz` and `/plugin install guardrails@jahezz`, then `/guardrails:sync` and `/guardrails:project-setup` in the project. After a plugin update, run `/guardrails:sync` again and then `node scripts/guardrails.mjs build`: the cards and the guide live in the project and only change when you sync. As local copies: `node install.mjs <project folder> --only guardrails` from the repository root. Both ways are described in the repository's README.

## Contents

| Path under `files/` | What |
|---|---|
| `docs/guardrails/01` to `13` | The rule cards |
| `docs/guardrails/project-profile.md` | Scale, application size, assurance, flags, targets, size limits, module map. Project-owned once installed |
| `docs/guardrails/sizing.md` | The numbers behind the two sizes, with basis and review date. Project-owned, and not protected: anyone may keep it up to date |
| `docs/guardrails/guides/` | The decision guide: when to use what, with sources, the benchmark for small, medium and large, and what each rule rests on |
| `docs/guardrails/worked-example.md` | One imaginary product reasoned through |
| `docs/decisions/` | Decision record template and rules for exceptions |
| `scripts/guardrails.mjs` | `build`, `check`, `list`, `guide` (with `--rule` and `--coverage`), `report`, `ratchet`, `size` |
| `dot-claude/hooks/` | The guard and its configuration |
| `dot-claude/rules/` | Eight path-scoped summaries of the rules |
| `dot-claude/skills/` | `/project-setup`, `/decision`, `/architecture-review` |
| `tests/architecture/README.md` | Which checks to write first, with a lint example |
| `dot-github/workflows/guardrails.yml` | Runs the check in the pipeline |

Outside `files/`, for use as a Claude Code plugin and for installing:

| Path | What |
|---|---|
| `.claude-plugin/plugin.json` | The package's name and version, and what the installer needs to know (under `metadata`) |
| `hooks/hooks.json` | Registers the guard when the package runs as a plugin |
| `skills/sync/` | Plugin-only command that copies the project files into a project |
| `tools/install.mjs` | Installs this package into a project. The same file is in every package |
| `settings.fragment.json`, `claude-md.fragment.md`, `gitignore.fragment` | What is merged into the project's settings, `CLAUDE.md` and `.gitignore` |

## Rules for changing this package

- Every rule is named by at least one entry in the decision guide, on its `Rules` line, and on its `Own proposal` line when no source supports it. `check` fails otherwise.
- A claim in the guide carries a source key from `guides/sources.md`. Course material gives options, never proof of what a company did.

- It names no persona, no model and no step of a workflow. Those belong to the way-of-working package.
- A rule enters only if it makes sense for at least two quite different products. Otherwise it is a decision of one project.
- One rule, one home: a rule is written once, in its card. The rule files and `CLAUDE.md` carry one-line summaries with the rule ID, and `check` fails on an ID no card defines.
- A card keeps the fixed format described in the guide, because the script reads it.
- A rule follows the scale tier unless it is about the structure of the code and not about load; then it carries `Size-by: application`.
- A change to the script or the guard comes with a test in the repository's `tools/test-guardrails.mjs`.
- The version is in `.claude-plugin/plugin.json` and nowhere else. Raise it with every release, or plugin users stay on their cached copy.
- Nothing in `files/` may contain `${CLAUDE_PLUGIN_ROOT}`. Those files are also copied into projects, where that variable means nothing. Plugin-only commands go in `skills/`.

## Measured

Active rules out of 166, with assurance and flags as shown and no extra components. Where one size is given, scale and application size are the same:

| Profile | Active |
|---|---|
| S, standard, no flags | 80 |
| S, standard, all flags | 107 |
| S, high, all flags | 134 |
| Scale S, application size L, standard, all flags | 115 |
| Scale L, application size S, standard, all flags | 156 |
| M, standard, all flags | 159 |
| L, all flags | 164 |

A component in use adds its own rules on any scale: a small project that takes on a broker, events, a cache and both gateways goes from 80 to 87.

The decision guide is about 40,300 tokens in total, so nobody loads it whole. Its list of 111 decisions is about 4,900 tokens, `guide --area <PREFIX>` narrows that to one area, and one entry with its sources is 500 to 1,700.

All thirteen cards together are about 28,900 tokens (characters divided by four). An agent reads a filtered list of about 600 to 1,400 tokens for its task instead.
