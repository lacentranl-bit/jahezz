---
name: sync
description: Copy or refresh the way of working's project files in this project - the workflow, agent, session and token documents, the templates, the model mapping and the CLAUDE.md section. Run it once after the way-of-working plugin is enabled in a project, and again after the plugin has been updated.
disable-model-invocation: true
---

The plugin gives this project the personas and the commands. The documents they refer to, the templates and the `CLAUDE.md` section have to be in the project itself, so that every session and every person reads the same way of working. This command puts them there, from the version of the plugin that is installed. The guardrails' project files come first: run the guardrails sync command before this one.

1. From the project root, show what would change. This writes nothing:

   `node "${CLAUDE_PLUGIN_ROOT}/tools/install.mjs" . --plugin --dry-run`

2. Show the person the result. A file marked "differs" was changed in the project, or is newer in the plugin. A file marked "kept" belongs to the project and is never overwritten.
3. When the person agrees, run it for real. Add `--update` only when the person wants the plugin's version of the files that differ:

   `node "${CLAUDE_PLUGIN_ROOT}/tools/install.mjs" . --plugin`

4. If the person wants everyone who opens this project to be offered the plugin, add `--repo <owner/repository>` once.
5. Report in a few lines: what was added or updated, the version now recorded in `.claude/engineering-packages.json`, and every line marked NOTE.

As a plugin, all nine personas are available, each with the default model of its class. The model actually used is the one the Coordinator sets on each dispatch, from `.claude/model-classes.json` in the project.
