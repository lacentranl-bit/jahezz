---
name: project-setup
description: Set up a new project from this starter pack. Asks a few questions, chooses the scale tier, the application size and the assurance level, writes the project profile and activates the matching guardrails. Works when much is still unknown. Run once per project.
disable-model-invocation: true
---

Set this project up. The goal is a filled-in `docs/guardrails/project-profile.md`, the numbers in `docs/guardrails/sizing.md` as far as anyone knows them, and a generated `docs/guardrails/active.md`, in one short conversation. The person may know little yet. That is no reason to stop, and no reason to invent.

## 1. Check the starting point

Read `docs/guardrails/project-profile.md`.

- If the file does not exist, the guardrails' project files are not in this project yet. When the guardrails are enabled here as a plugin, tell the person to run its `sync` command first. Otherwise tell them to run the installer from the packages repository. Then stop.
- If `tier` is already S, M or L, the project is set up. Show the current values and stop. Changing them is a person's decision: `/architecture-review` prepares it, they edit the profile themselves and record the reason with `/decision`.
- If Node is not available (`node --version` fails), say that the hook and the guardrail script need Node 18 or later, and stop.

## 2. Ask five questions first

Ask only what you cannot see in the repository. Every answer may be S, M or L, a number, or "I don't know". Explain a term in one sentence when the person hesitates.

1. **What are we building?** What does the product do, in one sentence, and who uses it?
2. **How much is there to build?** Which main functions or business areas does it have, and which outside systems does it talk to? Propose a module map from the answer and let the person correct it. This gives the application size.
3. **How many people will use it?** About how many people or customer organisations in the next twelve months, and how many at the same time? This gives the scale tier. Count the people who use it in a busy period, not the accounts.
4. **What is at stake?** Does it handle money, personal data, decisions people rely on, or anything that cannot be recreated? What happens when it is down, loses data or gives a wrong result? This gives assurance.
5. **What is already fixed?** A technology, a hosting requirement, an integration, a budget, a region where data must stay?

Turn numbers into sizes with the script, not by hand, so that every session classifies the same way: `node scripts/guardrails.mjs size --users <n> --rps <n> --modules <n> --integrations <n>`, with only the options the person could answer. Show what a size stands for with `size --ranges`, and the published benchmarks behind it with `node scripts/guardrails.mjs guide size`.

When a size cannot be worked out: take the person's S, M or L. When they have none either, propose S for the scale tier with a growth trigger, and count the modules you proposed for the application size. When what is at stake is not known, propose assurance `high`, and say why: consequences that nobody has assessed are not low.

## 3. Ask further only what is expensive to get wrong

These decide something that is costly to change later, so they are asked and not assumed:

- More than one customer organisation, now or in the plan? If it is foreseeable, `multi-tenant` is yes.
- Does it store anything about identifiable people (`personal-data`)? Do people rely on an AI model's output in the product (`ai`)? Are features switched on per customer or per plan (`entitlements`)? Is there a user interface (`ui`)? Set a flag yourself when the first five answers already settle it.
- How much work may users lose if something breaks: minutes, an hour, a day? Ask this apart from how long the product may be down.
- In which regions may data be stored?
- Is this a new code base or an existing one? For an existing one, the hard rules that cannot pass yet start from a recorded baseline that may only fall (GOV-09).

## 4. Propose the rest as defaults

Do not ask a question only because the profile has a line for it. Propose the following from the tier defaults and from what you heard, and let the person correct them in one pass:

- The targets from "Defaults by scale tier": availability, the wait for an ordinary action, recovery time, load-test multiple, restore drill. Replace a default where the person said otherwise.
- The monthly cost ceiling, for production and for the other environments. If the person does not know, work out a rough figure from hosting plus usage-priced services.
- Architecture style: the default for the tier (a modular monolith on S and M) with the trade-off in two sentences. Layers and tiers: the three defaults from "Choosing layers and tiers", naming the condition that would change each.
- What the product already runs beyond one application and one database. These become the `components` line, from the list in "Choosing the components".
- Sign-in: the framework's own session, a maintained library, or an identity provider (SEC-23); who counts as a privileged account (SEC-20); the timeouts and the failed-attempt limit from the table under "Choosing assurance".
- Stack: language, framework, datastore, data access tool, hosting. Propose from what is in the repository, or the simplest mainstream choice for the tier if it is empty.
- The three to five user journeys that must always work.
- The growth trigger: the events that mean the sizes or the architecture are reviewed (a second customer organisation, a concurrency number, a second team, the module map passing a stated number of modules).

What is still not known after this is written as `unknown`. An unknown holds the setup back only when going ahead would be expensive to reverse: a business rule that the first feature depends on, how much data may be lost when the storage is chosen now, a legal obligation nobody has looked at. Name those to the person as open, and do not decide them.

Setup settles what the profile needs and no more. Apart from the questions in sections 2 and 3, a question about how the product behaves for its users (a business rule, a workflow, a screen, wording, a price) is not asked here: write it to the project's list of open questions and go on. The one exception is the paragraph above: an unknown that would be expensive to reverse.

## 5. Propose the profile

Propose the scale tier from load alone, the application size from how much there is to build, and assurance from what is at stake. Keep the three apart: little load with a lot at stake is S with assurance high; many modules with little load is tier S with application size M or L. Give one sentence of reasoning for each, and say which values are the person's, which are estimates and which are defaults. Wait for the person to confirm or adjust.

## 6. Write the result

After confirmation:

1. Fill in every `?` in `docs/guardrails/project-profile.md` with a value, a default, or `unknown`. `tier` and `application-size` are S, M or L; assurance is `standard` or `high`; flags are `yes` or `no`; codebase is `new` or `existing`; components is `none` or a comma-separated list. These lines switch rules on, so they are never `unknown`. Keep the `- key: value` form. Confirm the code size limits, and change one only with the person's reason. Write the growth trigger, the critical paths and the module map. List every target that is a default or an estimate under `provisional` with its revisit date.
2. Write the numbers you were given into `docs/guardrails/sizing.md`, each with its basis (`confirmed`, `measured`, `estimated` or `default`) and, for an estimate, a review date. Write `unknown` where nobody knows. Never invent a number. Run `node scripts/guardrails.mjs size` and show the result.
3. Replace the block between `<!-- profile:start -->` and `<!-- profile:end -->` in `CLAUDE.md` with three lines: the product sentence, the scale tier, application size and assurance with the flags, and the architecture ceiling for that tier. Keep the markers.
4. Replace the block between `<!-- commands:start -->` and `<!-- commands:end -->` in `CLAUDE.md` with the real build, test and lint commands for the stack, keeping the guardrail lines.
5. Adjust the `paths` in `.claude/rules/*.md` to the folder layout and file types of this stack. Delete a rules file that cannot apply (`ui.md` when there is no user interface, `ai.md` when the product uses no AI model).
6. Run `node scripts/guardrails.mjs build`, then `node scripts/guardrails.mjs check`.
7. Create decision record 0001 from the template with status `Proposed`: the scale tier, the application size, the assurance level, the architecture style, the layering style and the stack, each with its reasoning and with what would reopen it. If a technology of the chosen stack is on the tier's needs-decision list in `.claude/hooks/guard-config.json`, name it in the `Allows:` line so the person unlocks it by accepting the record.
8. For an existing code base: for each hard rule the project cannot meet yet, count its current findings and record them with `node scripts/guardrails.mjs ratchet <RULE-ID> <count>`. Say which rules are on a baseline.

## 7. Report

Tell the person, briefly:

- the scale tier, the application size, the assurance level, and how many rules are active, hard and soft;
- what is still unknown or estimated, and which of it holds a decision back;
- which hard rules already work through the hook, and how many still need a test or pipeline step (run `node scripts/guardrails.mjs report`);
- the three things to do next: accept decision 0001, run `/memory` once while editing a source file to confirm the path-scoped rules load, and add the guardrail check to the pipeline.
