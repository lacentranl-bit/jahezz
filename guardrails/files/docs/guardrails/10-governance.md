# 10 Governance (GOV)

Read when: choosing a technology, deviating from a guardrail, or changing how the team works.

### GOV-01 Approved technology list
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: The profile lists the approved languages, frameworks, datastores and services. Anything outside the list needs an accepted decision record before it is used. Prefer what the team already runs.
- Check: Reviewer compares new dependencies with the approved list. Technology the team wants blocked outright goes on the needs-decision list enforced by SCL-03.
- Why: Every additional technology is something to patch, monitor, secure and hire for.

### GOV-02 Significant decisions are recorded
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: A decision that is expensive to reverse (architecture style, datastore, external provider, authentication model, tenancy model) gets a decision record: context, options considered, decision, consequences. Accepted records are not edited. A change of mind is a new record that supersedes the old one, or amends it when only a part changes.
- Check: Reviewer checks that a significant design links its decision records.
- Why: Six months later nobody remembers why, and the reasoning matters more than the choice.

### GOV-03 Exceptions are written, scoped and dated
- Tiers: S M L
- Stage: design, review
- Type: hard (pipeline)
- Rule: Breaking a guardrail is allowed only with an accepted decision record that names the rule ID in `Exception-to:`, gives the reason and the compensating measure, and carries an `Expires:` date.
- Check: `node scripts/guardrails.mjs check` fails on an exception with an unknown rule ID, no expiry, or an expiry in the past.
- Why: Exceptions are sometimes right. Unrecorded, permanent exceptions are how standards disappear.

### GOV-04 Dependency licences are on the allowlist
- Tiers: M L
- Assurance: high
- Stage: release
- Type: hard (pipeline)
- Rule: Every dependency has a licence on the allowlist in the profile. Copyleft and unknown licences need a decision before use in a product delivered to a client.
- Check: Licence scan stage in the pipeline.
- Why: A licence problem found after delivery is a legal problem, not an engineering one.

### GOV-05 The agent does not change its own guardrails
- Tiers: S M L
- Stage: code
- Type: hard (hook)
- Rule: Guardrail cards, the set profile, the hooks, the settings and the guardrail script are changed by a person through review. An agent that finds a rule wrong for the project proposes an exception record and stops. An agent never sets a decision record to Accepted. Lint limits, ratchet baselines and other guard configuration count as guardrail files: any file, list or value that sets what a check checks (its limits, exemptions, skips and allowed sets). The project names its guard configuration in one place, and each piece has tests of its own, so that loosening it for the real code, not only for a sample, fails a check.
- Check: The pre-tool hook blocks edits to protected paths and blocks writing an Accepted status, in the project and in every other git worktree of its repository; blocks edits to Claude Code's own settings and installed plugins in the user's home folder; and blocks switching a plugin off from the shell; unless a person started the session with `GUARDRAILS_UNLOCK=1`. A project's own guard configuration is protected by its tests and by review.
- Why: An agent under pressure to finish will otherwise loosen the rule instead of fixing the work.

### GOV-06 Every module has a named owner
- Tiers: M L
- Size-by: application
- Stage: design
- Type: soft (review)
- Rule: Each module, service, datastore and pipeline has one named owner who decides on changes and answers for incidents.
- Check: Reviewer finds an owner for anything new in the design.
- Why: Shared ownership in practice means no ownership.

### GOV-07 Documentation changes with the behaviour
- Tiers: S M L
- Stage: code, review
- Type: soft (review)
- Rule: The design doc, the API contract, the runbook and the progress file are updated in the same change as the behaviour they describe.
- Check: Reviewer checks that a behaviour change touches its documentation.
- Why: For an agent, stale documentation is worse than none. It will follow it.

### GOV-08 A pattern needs a named, present problem
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: An architecture pattern or infrastructure component (gateway, cache, broker, separate service, event sourcing, read model, and so on) is adopted only when the design names the problem it solves and shows the project has that problem now. When it does not, the design uses the simplest thing that meets the need and records the trigger that would justify the pattern later. The same holds for deployment: layers are a logical grouping inside one application by default, and a physical tier beyond client, application and database needs a named reason (it must scale separately, sit in a different security zone, or be released by a different team).
- Check: Reviewer finds, for each pattern or component in the design, the problem it solves here and the evidence for it.
- Why: Reference architectures are written for very large systems. Copied into a small product they add cost and failure modes and solve nothing.

### GOV-09 Existing code starts from a baseline that may only fall
- Tiers: S M L
- Stage: code, release
- Type: hard (pipeline)
- Rule: On a code base that existed before the guardrails, a hard rule may start from its current number of findings instead of zero. That number is recorded as the baseline, it may only go down, and the baseline is lowered in the same change that removes findings. New code is held to the rule from the first day. Clean areas are switched from warning to error one at a time.
- Check: Pipeline stage runs `node scripts/guardrails.mjs ratchet <RULE-ID> <count>` for each rule on a baseline. It fails when the count is above the baseline, and when it is below and the baseline was not updated.
- Why: A rule that fails a thousand times on day one gets switched off. A count that can only fall gets to zero.

### GOV-10 A component stays only while its reason holds
- Tiers: S M L
- Stage: design, review
- Type: soft (review)
- Rule: Every component in use (the profile's list and the decision records in effect) has a reason that is true today: the problem it solves here and the evidence for it. When that reason changes (the feature it served is removed, the measurement that justified it no longer shows the need, usage stays well below the forecast it was built for, or the assumption behind it proved wrong), the component is reviewed and the outcome is recorded: kept, made simpler, replaced or removed. A drop in traffic alone is not a reason to remove. Removal is a decision record of its own that supersedes the record that added the component, and it says what happens to the data, the contracts and whatever depends on it. Nothing is removed automatically.
- Check: Reviewer finds, for each component in use, a reason that still holds. `node scripts/guardrails.mjs report` lists the components in use and the decision records in effect.
- Why: Segment merged 140 services back into one when three engineers could no longer keep them alive, and Prime Video cut its cost by 90% by merging a distributed design into one process. An agent adds parts easily and does not remove them by itself (guide: simplify).
