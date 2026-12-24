# Guardrails

Rules for designing and building software that stays secure, reliable and affordable as it grows. They are written for a team that builds with AI agents, so each rule is short, says when it applies, and names the check behind it.

## How it fits together

| Piece | What it is | Who reads it |
|---|---|---|
| `project-profile.md` | Scale tier and application size (S, M or L), assurance (standard or high), five yes/no flags, the targets and the module map | Set once by `/project-setup`, changed by a person |
| `sizing.md` | The numbers behind the two sizes, each with its basis and review date. `unknown` is allowed | Kept up to date by anyone; compared with the profile by `node scripts/guardrails.mjs size` |
| Cards `01` to `13` | All rules, with tiers, check and reasoning | People, and an agent only for the area it is working in |
| `guides/` | The decision guide: the signs of a situation, the options and when each fits, with published sources; and what each rule rests on | Whoever chooses a pattern, a component or a data store, one entry at a time |
| `active.md` | Generated index of the rules that apply to this project | Agents, at the start of design and review |
| `node scripts/guardrails.mjs list` | The active rules filtered by stage and area | Agents, for the task in hand |
| `worked-example.md` | One imaginary product reasoned through, as an illustration | Whoever designs, at design time only |
| `node scripts/guardrails.mjs report` | Guardrail health as numbers: rules active, checks in place, exceptions, baselines | People, at each release |

A rule is active when one of three switches turns it on: the project's size is in its `Tiers` line; or the rule is marked `Assurance: high` and the project's assurance is high; or the rule has a `Component` line and the project runs that component. If the rule has an `Applies-if` flag, that flag must also be `yes` in the profile.

There are two sizes. Most rules follow the scale tier, which is about load. The rules marked `Size-by: application` follow the application size, which is about how much there is to build: they concern the structure of the code and not the traffic. So a large application with little load gets those rules and keeps a simple deployment, and a small application with heavy load gets capacity rules and keeps a simple structure.

The scale tier is therefore a default and not a limit. A small project that needs a message broker takes one by decision record, and from that moment the rules written for a broker apply to it. What it needs first is a reason, and that is what the decision guide is for.

It works in the other direction too. A component stays only while its reason holds (GOV-10). When it is removed, a new decision record supersedes the one that added it, and from then on its rules no longer apply and its technology is blocked again.

## Deciding: the decision guide

`docs/guardrails/guides/` answers the question the rules do not: when is this the right thing to do? Each entry gives the signs of a situation, what to try first, the options with the case each one fits, when not to, the usual answer per scale, and the rules that then apply. Every entry rests on published case studies, incidents, sizing guides or reference guidance, listed with links in `guides/sources.md`, and says how strong that evidence is. `guides/00-application-size.md` holds the benchmark for what small, medium and large mean.

Ask for one entry at a time: `node scripts/guardrails.mjs guide` lists them, and `guide <name>` prints one with its sources. `guide --rule <ID>` shows what a rule rests on (published sources, course material only, or this package's own proposal), and `guide --coverage` shows that for every rule.

Scale and assurance are separate on purpose. A product with little load and a lot at stake keeps a simple architecture and still gets the strict security, privacy, AI and testing rules.

## Hard and soft

- **hard (hook)**: blocked before it happens by `.claude/hooks/guard.mjs`. Works from day one, and in every git worktree of the project's repository.
- **hard (test)** and **hard (pipeline)**: enforced by a test or a pipeline step that the project has to write. Until that check exists the rule is not yet enforced. `node scripts/guardrails.mjs check` lists the ones still missing.
- **hard, with a band**: a hard rule about a number that a tool counts on a smooth scale, where one unit over does little harm. The profile sets a target and an edge. A value above the target and up to the edge passes, and it is a soft indicator: counted, reported and followed over time, with a cap on its share of a module. Above the edge, or above the cap, the check fails like any hard rule. The package offers a band for three code size limits only (COD-01).
- **soft (review)**: a question the reviewer answers in writing. Used where judgment is needed.

Anything that would really hurt if ignored should be hard. Promote a soft rule to hard as soon as a machine can check it.

A band is not a quiet widening. The target stays the aim, and every value above it shows in the count. A project that wants a band for another rule writes an exception (GOV-03) that shows both conditions: little harm per unit, and a size a tool counts. Never banded:

- the security, data and AI rules;
- performance budgets: a measurement's noise is handled in how the test measures, such as a percentile over several runs, not by a band;
- what makes code unsafe to change: a check switched off in any form (COD-02, DLV-01), a crossed module or layer boundary, a dropped error (COD-03), an exception without its reason, a missing test.

## The areas

| File | Prefix | Read when |
|---|---|---|
| `01-boundaries-apis.md` | BND | Designing a module, an endpoint or a call between components |
| `02-scalability.md` | SCL | Adding a cache, replica, queue, datastore or any capacity component |
| `03-performance.md` | PRF | Designing a user-facing path or adding a remote call |
| `04-reliability.md` | REL | Depending on another service, a database, a third party or a deploy step |
| `05-security.md` | SEC | Touching login, permissions, input, secrets, tenants, uploads, dependencies |
| `06-data-privacy.md` | DAT | Adding or changing a table, field, transaction, migration or personal data |
| `07-observability.md` | OBS | Adding a critical path, a job, an integration or an auditable action |
| `08-delivery.md` | DLV | Writing tests, changing the pipeline, releasing, running risky commands |
| `09-cost.md` | CST | Adding a paid service, an environment, a larger resource or an agent run |
| `10-governance.md` | GOV | Choosing technology, deviating from a rule, changing the way of working |
| `11-accessibility.md` | ACC | Anything a person sees or interacts with |
| `12-ai-governance.md` | AIG | The product uses an AI model, or deciding how AI-written code is checked |
| `13-code-quality.md` | COD | Writing, splitting or reviewing any code |

## Keeping the cost down

An agent does not read all thirteen cards. The loading order is:

1. `CLAUDE.md`: a handful of non-negotiables, always in context.
2. `.claude/rules/*.md`: a few lines per kind of file, loaded only when a matching file is touched.
3. `node scripts/guardrails.mjs list --stage <stage> --area <PREFIX,...>`: the rules for this task.
4. One card, only when a rule's reasoning or check needs to be understood.

The hook costs no tokens at all. It runs outside the model.

## Existing code and trends

- **Ratchet (GOV-09).** A project that already has code records the current number of findings for a hard rule it cannot meet yet: `node scripts/guardrails.mjs ratchet <RULE-ID> <count>`. The pipeline runs the same command on every change. It fails when the count rises, and when it falls without the baseline being lowered in the same change (`--update`).
- **Bands (COD-01).** The count of what lies in a band is the trend of a soft overshoot. The test that counts it prints each item and the totals per module, and the totals are kept in a committed file, so each change shows what it adds and the file's history is the trend. An item in the band is not a review finding. A total that rises from release to release is a reason to look at the items, and at the band itself.
- **Sizes.** `node scripts/guardrails.mjs size` turns the numbers in `sizing.md` into S, M or L and compares them with the profile; `size --users 1500 --rps 25 --modules 8` does the same for numbers given in a conversation, and `size --ranges` shows what each size stands for. The script does the arithmetic so that every session classifies the same way. It never changes the profile.
- **Report.** `node scripts/guardrails.mjs report` prints the numbers worth watching over time: rules active, the components in use, how many sizing numbers are known, estimated or past their review date, hard rules with and without a check, open and expiring exceptions, decisions in effect, superseded and waiting for a person, and the baselines. A guardrail is pass or fail. The report shows whether the guardrails are holding or being worked around. It does not yet count disable comments (COD-02) or items in a band: the project's own tests print those.

## What this package is, and is not

This package says what must be true of the product, and it applies the same way whether a person or an AI writes the code. It names no persona and no model. How the work is organised (who designs, who reviews, on which model, how sessions hand over) belongs to the way-of-working package, which may call this one. This one never depends on it.

## Rule format

The script reads the cards, so keep this exact shape.

```
### ABC-01 Short imperative title
- Tiers: S M L              (sizes where the rule is active)
- Size-by: application      (optional: read Tiers against the application size and not the scale tier)
- Assurance: high           (optional: also active on any tier when assurance is high)
- Component: cache          (optional: also active on any tier when the project runs this component)
- Applies-if: ui            (optional: ui, ai, multi-tenant, personal-data, entitlements)
- Stage: design, code       (design, code, review, release)
- Type: hard (test)         (hard or soft, then hook, test, pipeline or review)
- Rule: What must be true, in one to three sentences.
- Check: How a machine or a reviewer verifies it.
- Why: The failure this prevents.
```

## Changing the guardrails

- A rule is wrong for one project: record an exception with `/decision` (rule GOV-03). It needs a reason, a compensating measure and an expiry date.
- A rule is wrong in general: a person changes the card through review, then runs `node scripts/guardrails.mjs build`. Agents cannot edit the cards (rule GOV-05).
- A project changes tier, application size or assurance, or its growth trigger fires: a person edits the profile and records the reason as a decision. Crossing a range is a reason to review, not to rebuild. `/architecture-review` prepares that review.
- A component is no longer needed: a new decision record supersedes the one that added it (GOV-10).
- Adding a rule to the shared pack: it must make sense for at least two quite different products. If it only fits one product, it is a decision of that project and belongs in its decision records.

## Where the rules come from

Area 13 and several sharper checks (scoped tenant handle, negative access test, ratchet, breaking-change gate) come from Lacentra's own service-desk project. The first version of areas 01 to 04, 06, 07 and 09 drew on the System Designer fundamentals lessons linked at the top of each card (https://www.systemdesigner.net/fundamentals).

Since version 0.8.0 every rule is named by an entry in the decision guide, and each entry cites its sources in `guides/sources.md`: company case studies, published incidents, laws and rulings, studies, standards and tool defaults, reference guidance, and course lessons for the list of options. `node scripts/guardrails.mjs guide --coverage` shows which rules rest on published sources, which on course material only, and which are this package's own proposal. Where a card's Why line names an incident, it points to the guide entry that tells the story.

The tiers, thresholds and checks remain choices and are meant to be adjusted. A rule named by a sourced entry shows that the situation is real, not that its exact wording is the only right one.
