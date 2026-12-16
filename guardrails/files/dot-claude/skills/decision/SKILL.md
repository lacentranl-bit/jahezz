---
name: decision
description: Create a decision record for an architecture choice, a technology outside the approved list or above the tier ceiling, a paid service, or an exception to a guardrail.
argument-hint: <short title of the decision>
disable-model-invocation: true
---

Create a decision record: $ARGUMENTS

1. Read `docs/decisions/README.md` for the format. Find the highest number in `docs/decisions/` and use the next one, four digits.
2. Copy `docs/decisions/0000-template.md` to `docs/decisions/<number>-<short-title-in-lower-case-with-dashes>.md`.
3. Fill it in:
   - Context: the situation and the measurement or requirement that forces the decision. If there is no measurement for a capacity or performance decision, say so in the record.
   - Options: at least two real options plus "do nothing", each with cost and risk.
   - Decision: your proposal.
   - Consequences: what the team now has to run, pay for and maintain. Monthly cost at current and target usage where a paid service is involved.
   - Reconsider when: the sign or the number that would reopen the decision. For a component, what would make it unnecessary (GOV-10).
4. If this is an exception to a guardrail: put the rule IDs in `Exception-to:`, an `Expires:` date no more than six months ahead, and complete the "For an exception only" section, including the compensating measure.
5. If it unlocks technology blocked for this tier: put the exact names from the block message in `Allows:`.
6. If it removes a component or replaces an earlier decision: put that record's number in `Supersedes:`, restate in `Allows:` and `Component:` whatever should remain, and say under Consequences what happens to the data, the contracts and whatever depends on what is removed (GOV-10). Do not edit the earlier record.
7. Leave `- Status: Proposed`. Never write `Accepted`. Only a person accepts a decision, by editing the status line themselves.
8. Show the person the record and say what accepting it would allow, and what it would end. Then stop and wait.
