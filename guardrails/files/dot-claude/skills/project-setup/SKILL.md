---
name: project-setup
description: Set up a new project from this starter pack. Asks a few questions, chooses the scale tier and the assurance level, writes the project profile and activates the matching guardrails. Run once per project.
disable-model-invocation: true
---

Set this project up. The goal is a filled-in `docs/guardrails/project-profile.md` and a generated `docs/guardrails/active.md`, in one short conversation.

## 1. Check the starting point

Read `docs/guardrails/project-profile.md`.

- If the file does not exist, the guardrails' project files are not in this project yet. When the guardrails are enabled here as a plugin, tell the person to run its `sync` command first. Otherwise tell them to run the installer from the packages repository. Then stop.
- If `tier` is already S, M or L, the project is set up. Show the current values and stop. Changing them is a person's decision: they edit the profile themselves and record the reason with `/decision`.
- If Node is not available (`node --version` fails), say that the hook and the guardrail script need Node 18 or later, and stop.

## 2. Ask, in at most four rounds

Ask only what you cannot see in the repository. Offer choices where you can. Explain a term in one sentence when the person hesitates.

Round 1, the product and its load:
- What is the product, in one sentence, and who uses it?
- How many users will it have in the next twelve months, and how many requests per second at peak? If the person only knows users, work out a rough peak with them. Compare the answers with the table in "Choosing the scale tier" in the profile, and show the person the published benchmarks behind it (`node scripts/guardrails.mjs guide size`).
- What events would mean the product has outgrown this setup (a second customer organisation, a concurrency number, a second team)? This becomes the growth trigger.

Round 2, what is at stake and what kind of product it is:
- The three assurance questions from "Choosing assurance" in the profile: who relies on it, what data it holds, whether people rely on AI output.
- The five flags from "Choosing the flags": user interface, AI in the product, multi-tenant, personal data, entitlements. For multi-tenant ask about now and about the plan. If more than one organisation is foreseeable, the answer is yes.

Round 3, the targets. Ask these as separate questions, because the answers often differ:
- How long may the product be down before it really hurts?
- How much work may users lose if something breaks? Minutes, an hour, a day?
- What is an acceptable wait for an ordinary action, at peak load?
- What is the monthly cost ceiling, for production and for the other environments? If the person does not know, work out a rough figure from hosting plus usage-priced services, write it as provisional, and set a date to revisit it.
- In which regions may data be stored? Which languages, and is any of them right-to-left?

Round 4, the structure and the technology:
- Which domains or modules does the product have, which of them are optional, and which depends on which? This becomes the module map. Propose one from what you have heard and let the person correct it.
- Architecture style. Propose the default for the tier (a modular monolith on S and M) with the trade-off in two sentences, and let the person choose. Their choice is recorded as a decision.
- Layers and tiers. Walk through the three questions in "Choosing layers and tiers" in the profile: logical or physical, strict or relaxed, and which layers. Propose the defaults and name the condition that would change each.
- What does the product already run beyond one application and one database: a cache (shared, or in each instance's memory), a message broker, a delivery network, an API gateway, stored files, more than one instance, self-contained tokens such as JWT, a search index or another copy of the data? These become the `components` line, from the list in "Choosing the components".
- Is this a new code base or an existing one? For an existing one, the hard rules that cannot pass yet start from a recorded baseline that may only fall (GOV-09).
- Sign-in: the framework's own session, a maintained library, or an identity provider (SEC-23)? Who counts as a privileged account and needs a second factor (SEC-20)? Propose the session timeouts and the failed-attempt limit from the table under "Choosing assurance". The choice of sign-in is recorded as a decision.
- Stack: language, framework, datastore, data access tool, hosting. Propose a default from what is in the repository, or the simplest mainstream choice for the tier if the repository is empty.
- The three to five user journeys that must always work.

## 3. Propose the profile

Propose the scale tier from load alone, and assurance from what is at stake. Keep them separate: little load with a lot at stake is S with assurance high. Give one sentence of reasoning for each. Show the targets you will write, starting from the tier defaults and replacing any the person answered differently. Wait for the person to confirm or adjust.

## 4. Write the result

After confirmation:

1. Fill in every `?` in `docs/guardrails/project-profile.md`. Keep the `- key: value` form. Flags are `yes` or `no`, assurance is `standard` or `high`, codebase is `new` or `existing`, components is `none` or a comma-separated list. Confirm the code size limits, and change one only with the person's reason. Write the growth trigger, the critical paths and the module map. List provisional targets with their revisit date.
2. Replace the block between `<!-- profile:start -->` and `<!-- profile:end -->` in `CLAUDE.md` with three lines: the product sentence, the scale tier and assurance with the flags, and the architecture ceiling for that tier. Keep the markers.
3. Replace the block between `<!-- commands:start -->` and `<!-- commands:end -->` in `CLAUDE.md` with the real build, test and lint commands for the stack, keeping the guardrail check line.
4. Adjust the `paths` in `.claude/rules/*.md` to the folder layout and file types of this stack. Delete a rules file that cannot apply (`ui.md` when there is no user interface, `ai.md` when the product uses no AI model).
5. Run `node scripts/guardrails.mjs build`, then `node scripts/guardrails.mjs check`.
6. Create decision record 0001 from the template with status `Proposed`: the scale tier, the assurance level, the architecture style, the layering style and the stack, each with its reasoning. If a technology of the chosen stack is on the tier's needs-decision list in `.claude/hooks/guard-config.json`, name it in the `Allows:` line so the person unlocks it by accepting the record.
7. For an existing code base: for each hard rule the project cannot meet yet, count its current findings and record them with `node scripts/guardrails.mjs ratchet <RULE-ID> <count>`. Say which rules are on a baseline.

## 5. Report

Tell the person, briefly:

- the scale tier, the assurance level, and how many rules are active, hard and soft;
- which hard rules already work through the hook, and how many still need a test or pipeline step (run `node scripts/guardrails.mjs report`);
- the three things to do next: accept decision 0001, run `/memory` once while editing a source file to confirm the path-scoped rules load, and add the guardrail check to the pipeline.
