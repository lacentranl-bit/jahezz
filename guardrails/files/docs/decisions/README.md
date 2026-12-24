# Decision records

One short file per decision that is expensive to reverse, and one per exception to a guardrail.

## When to write one

- Choosing an architecture style, datastore, external provider, authentication or tenancy model (GOV-02)
- Using technology outside the approved list, or above the tier's ceiling (GOV-01, SCL-03)
- Adding a paid service or a larger resource class (CST-06)
- Deviating from any guardrail (GOV-03)
- Changing the project's tier, application size or a target in the profile
- Removing a component, or ending an earlier decision: a new record that supersedes the old one (GOV-10)

## How

1. Run `/decision <title>`. It copies `0000-template.md` to the next number.
2. The agent fills in context, options and a proposal, with status `Proposed`.
3. A person reads it and changes the status to `Accepted` or `Rejected`. Only a person accepts.
4. An accepted record is not edited afterwards. A change of mind is a new record: with `Supersedes:` when it replaces the whole earlier record, with `Amends:` when it changes a part of it.

## Lines the tools read

Keep these exactly in this form, as list items near the top of the record.

- `- Status: Proposed` (or `Accepted`, `Rejected`, `Superseded`)
- `- Exception-to: SCL-03, REL-08` (rule IDs, or `none`)
- `- Expires: 2026-06-30` (required for an exception; the check fails after this date)
- `- Allows: kafka` (technology names from the needs-decision list that this record unlocks, or `none`)

- `- Component: cache` (components this decision adds to the project, from the list in the profile, or `none`)
- `- Supersedes: 0004` (the numbers of the earlier records this one replaces as a whole, or `none`)
- `- Amends: 0001` (the numbers of the earlier records this one changes in part, or `none`)

The hook only honours `Allows:` in a record whose status is `Accepted`. For a dependency manifest in another git worktree, the session's project and that worktree must both allow the technology: merge a record that is accepted on one branch only, or run the session in that worktree. In the same way, a `Component:` line counts only once the record is accepted. From then on the rules written for that component apply to the project, whatever its scale tier. Run `node scripts/guardrails.mjs build` after accepting such a record.

A record is in effect while it is accepted and no accepted record supersedes it. Once a superseding record is accepted, the `Allows:`, `Component:` and `Exception-to:` lines of the records it names lapse: the technology is blocked again and the component's rules no longer apply. The new record restates whatever should remain. The old record is not edited. A component that was written in the profile at setup has no record to supersede; the person who accepts its removal also takes its name off the profile's `components` line.

## Replacing a whole record, or a part of one

- **The whole record no longer holds:** `Supersedes:`. The earlier record stops counting, so the new one restates everything that should remain.
- **One part changes and the rest holds:** `Amends:`. The earlier record stays in effect, with its `Allows:`, `Component:` and `Exception-to:` lines. The new record quotes each passage it replaces, under a heading "Replaces in NNNN", and says that the rest of that record stands. Where the two disagree, the later record wins.
- **To end something a line of the earlier record allows** (a component, a technology, an exception), supersede it. An amendment cannot take a tool-read line away; it can only add its own.
- **A record that has been amended three times, or by records that also amend each other, is hard to read.** Write one record that supersedes it and its amendments and restates what holds, deciding nothing new.

Superseding a record does not end the records that amended it. They are decisions of their own: name them on the `Supersedes:` line too if they should end. A record cannot amend a record that was already superseded when it was written; it amends the successor.

`node scripts/guardrails.mjs report` lists, for each record in effect, the records that amend it.

A decision that adds a component cites the decision guide: which signs the project shows, what was tried first, and which option was chosen (`node scripts/guardrails.mjs guide <name>`).
