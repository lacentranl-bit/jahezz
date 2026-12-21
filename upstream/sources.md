# What Jahezz watches

Jahezz is built on Claude Code: its hooks, plugins, skills and subagents. When those change, a part of Jahezz can stop working, or a part can become unnecessary because Claude Code now does it itself. Other teams also publish their own ways of working, and some of their ideas are better than ours.

This page lists the sources to read, and for each one which parts of Jahezz it bears on. The `/upstream-review` command reads them and proposes changes. It changes nothing in the packages. A person decides.

## The three kinds of source

| Kind | What it is | What a finding can be |
|---|---|---|
| Foundation | Something Jahezz runs on | A part of Jahezz breaks, is deprecated, or can be replaced by something built in |
| Craft | How the people who make the foundation build with it | Our files no longer follow the current way of writing a plugin, a skill or a hook |
| Ideas | Another team's way of working | A technique worth taking into the stage or persona that already owns that job |

An ideas source is read, never installed. Jahezz stays the one process in a project. An idea that is taken is rewritten in our own words, in the file that owns the job, with the source named in the changelog entry. Text is copied only when the source's licence allows it, and then the licence notice comes with it.

## Sources

Each source has the same five lines. `Last reviewed` holds the date of the last review and the version or commit that was read, or `never`.

### claude-code

- Kind: foundation
- Where: https://github.com/anthropics/claude-code, the file `CHANGELOG.md`
- Read: every entry after the version in `Last reviewed`. Look for hooks, plugins, marketplaces, skills, subagents, settings, permissions, rules files, memory files and models.
- Bears on: `guardrails/hooks/hooks.json` and the guard in `guardrails/files/dot-claude/hooks/`; both `plugin.json` files and `.claude-plugin/marketplace.json`; the headers of every `SKILL.md`; the persona files and `model-classes.json`; `settings.fragment.json`; the short rule files in `guardrails/files/dot-claude/rules/`; both `claude-md.fragment.md` files; `tools/install.mjs` and the two `sync` skills; the install and update steps in `README.md`.
- Last reviewed: never

### claude-code-docs

- Kind: foundation
- Where: https://docs.claude.com/en/docs/claude-code/plugins and the pages it links to on hooks, skills, subagents and settings
- Read: the pages for each feature a changelog entry touched. The changelog says that something changed; the documentation says how it works now.
- Bears on: the same files as `claude-code`.
- Last reviewed: never

### claude-plugins-official

- Kind: craft, and ideas
- Where: https://github.com/anthropics/claude-plugins-official, the folder `plugins/`
- Read: for craft, `plugin-dev`, `skill-creator`, `hookify` and `claude-md-management`. For ideas, `code-review`, `pr-review-toolkit`, `feature-dev` and `security-guidance`. Note any plugin that is new since the last review.
- Bears on: for craft, the layout of both packages and how skills and hooks are written. For ideas, the review classes and stages in `way-of-working/files/docs/workflow.md`, and the personas that review.
- Last reviewed: never

### anthropic-skills

- Kind: craft
- Where: https://github.com/anthropics/skills, the folders `template` and `skills/skill-creator`
- Read: what a skill's header may hold, how a description is written so that the skill is found, and how a long skill is split into files that load only when needed.
- Bears on: every `SKILL.md` in both packages, and the token rules in `way-of-working/files/docs/token-management.md`.
- Last reviewed: never

### superpowers

- Kind: ideas
- Where: https://github.com/obra/superpowers, the folder `skills/` (MIT licence)
- Read: the skills that describe a technique, such as debugging, proving that work is finished, and answering a review. Its planning, plan-running, worktree and branch skills describe a process; read them for single ideas only.
- Bears on: the personas in `way-of-working/files/dot-claude/agents/`, the fix ladder and the review classes in `workflow.md`, and `agent-management.md`.
- Last reviewed: never

## Adding or removing a source

Add a source when it is something Jahezz runs on, or a way of working that at least one finding has already come from. Remove a source after three reviews in a row without a finding that was accepted. A list of skills for one technology stack is not a source: nothing in Jahezz names a stack, and the choice of such skills belongs to the project.
