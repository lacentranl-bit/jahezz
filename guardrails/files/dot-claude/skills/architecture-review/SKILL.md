---
name: architecture-review
description: Look again at the sizes, the components and the open assumptions of a project that is already set up, after something changed. Proposes what to keep, what to change and what to remove, as decision records for a person. Changes nothing itself.
argument-hint: <what changed, in a few words>
disable-model-invocation: true
---

Review this project's architecture in the light of: $ARGUMENTS

A review looks at what the change touches, not at everything. It ends in proposals. It never edits the profile, and it never rebuilds because a number crossed a line.

## 1. Read the current state

1. `docs/guardrails/project-profile.md`: tier, application size, assurance, flags, components, targets, growth trigger, module map.
2. `node scripts/guardrails.mjs size`: what the numbers in `docs/guardrails/sizing.md` point to, and where that differs from the profile.
3. `node scripts/guardrails.mjs report`: the components in use, the decisions in effect, exceptions about to expire, numbers past their review date.
4. If a number in `sizing.md` is out of date and the person has a newer one, write it there with its basis and a review date. That page may be updated; the profile may not.

## 2. Find what the change touches

Take the row that fits what changed. Look at the right-hand side only.

| What changed | Look again at |
|---|---|
| A new business area or module | Application size, the module map, who owns the new data (BND-02, BND-10) |
| A new outside system | Application size, timeouts and fallback for the call (the guide: `outbound-gateway`) |
| A second customer organisation, or the first one | The `multi-tenant` flag, how one customer's data is separated and removed |
| Users or request rate crossed a range, up or down | The scale tier, the growth trigger, the targets. Then the components that were sized for the old number |
| A critical path misses its budget more than once | The measurement first (SCL-01), then the one guide entry for the resource that is short |
| Data grows faster than expected | `node scripts/guardrails.mjs guide --area SCL`, the entries on indexes and partitioning |
| A new component is proposed | The architecture ceiling (SCL-03) and its guide entry: the signs, and what to try first (GOV-08) |
| A feature or a module was removed | The components and dependencies that served it (GOV-10) |
| Usage stays well below the forecast | Every component that was added for that forecast (GOV-10) |
| A number passed its review date, or an unknown became known | The decisions that were taken on that estimate |
| An exception is about to expire | Remove the deviation, or a new record with a new date |
| Cost passed its ceiling | `node scripts/guardrails.mjs guide architecture-cost`, then `cost-ownership` |

For a component, read its guide entry with `node scripts/guardrails.mjs guide <name>`, and the entry `simplify` when the question is whether it should stay.

## 3. Answer one question per finding

Does what exists still do the job?

- **Yes**: keep it. If the finding was significant, say in one sentence why it still holds.
- **No, something is missing**: propose the simplest thing that meets the need, from the guide entry's "Try first" before its options.
- **No, something is no longer needed**: propose to keep it with today's reason, to make it simpler, or to remove it. Removal accounts for the data, the contracts and whatever depends on it. A drop in traffic alone is not a reason.

A size that the numbers no longer support is a finding like any other: say what the numbers point to, what would change for the project (which rules switch on or off, which ceiling applies), and whether that is worth it now.

## 4. Propose, and stop

- For each change, create a decision record with `/decision`. A changed tier, application size or assurance is one record. A removed component is a record that supersedes the one that added it.
- Show the person a short list: what stays and why, what you propose to change, what you propose to remove, and what is still unknown.
- Do not edit the profile, do not accept a record, and do not start building. The person decides. After they accept a record and edit the profile, they run `node scripts/guardrails.mjs build`.
