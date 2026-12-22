---
name: sync
description: Copy or refresh the guardrails' project files in this project - rule cards, the script, the short rule files, the CLAUDE.md section and the settings permissions. Run it once after the guardrails plugin is enabled in a project, and again after the plugin has been updated.
disable-model-invocation: true
---

The plugin gives this project the commands and the guard. The rule cards, the script, the short rule files and the `CLAUDE.md` section have to be in the project itself, so that the pipeline, reviewers and people who work without the plugin all use the same rules. This command puts them there, from the version of the plugin that is installed.

1. From the project root, show what would change. This writes nothing:

   `node "${CLAUDE_PLUGIN_ROOT}/tools/install.mjs" . --plugin --dry-run`

2. Show the person the result. A file marked "differs" was changed in the project, or is newer in the plugin. A file marked "kept" belongs to the project and is never overwritten.

   **The `CLAUDE.md` section needs care.** With `--update` the whole guardrails section, from `<!-- package:guardrails:start -->` to `<!-- package:guardrails:end -->`, is replaced by the plugin's version; only the filled-in profile and the commands are kept. A line of the project's own inside it is lost, and the dry run shows only "differs". So when that section differs, compare it with `${CLAUDE_PLUGIN_ROOT}/claude-md.fragment.md`, move every line outside the profile and commands blocks that is not in the fragment to directly below the section's end marker, and commit that move before updating.

3. When the person agrees, run it for real. Add `--update` only when the person wants the plugin's version of the files that differ:

   `node "${CLAUDE_PLUGIN_ROOT}/tools/install.mjs" . --plugin`

4. If the person wants everyone who opens this project to be offered the plugin, add `--repo <owner/repository>` once. It writes the marketplace and the plugin into `.claude/settings.json`.
5. If `docs/guardrails/project-profile.md` has a tier, run `node scripts/guardrails.mjs build` and `node scripts/guardrails.mjs check`. If it has none, tell the person to run the project setup command next.
6. Report in a few lines: what was added or updated, the version now recorded in `.claude/engineering-packages.json`, and every line marked NOTE.

Do not edit the copied files by hand afterwards. They change through a release of the package.
