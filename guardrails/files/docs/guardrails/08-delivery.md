# 08 Delivery (DLV)

Read when: writing tests, changing the pipeline, preparing a release, or about to run a command that changes history or deletes things.

### DLV-01 Checks are never skipped to get green
- Tiers: S M L
- Stage: code
- Type: hard (hook)
- Rule: Tests and checks pass before a change is merged. Nobody bypasses them: no `--no-verify`, no disabled test, no weakened assertion, no deleted check to make a failure go away. A product limit (a timeout, a page size, a rate limit, a size limit) never rises to make a check pass, and a band a person sets in the profile is not such a rise (COD-01); a test harness's own time limit may, with the measured run that needed it written beside the value.
- Check: The pre-tool hook blocks commands that bypass verification. The pipeline blocks the merge on a failing check. Where tests are moved or split, a test-name inventory taken before and after shows that none was lost.
- Why: A check that can be skipped under pressure protects nothing.

### DLV-02 One concern per change
- Tiers: S M L
- Stage: code, review
- Type: soft (review)
- Rule: A change does one thing and can be reviewed in one sitting. Refactoring and behaviour change go in separate changes.
- Check: Reviewer sends back a change that mixes concerns.
- Why: Small changes are reviewed properly and can be rolled back alone.

### DLV-03 New behaviour ships with a test
- Tiers: S M L
- Stage: code, review
- Type: soft (review)
- Rule: Every new behaviour has a test at the lowest level that can prove it. A bug fix starts with a test that fails for the bug. Tests assert outcomes, not implementation details.
- Check: Reviewer finds a test that would fail without the change.
- Why: The test is the only durable statement of what the code is supposed to do.

### DLV-04 The main branch is always releasable
- Tiers: S M L
- Stage: code
- Type: hard (hook)
- Rule: Work happens on short-lived branches and reaches main through a reviewed, checked merge. History on main is never rewritten.
- Check: The pre-tool hook blocks force pushes. Branch protection on the repository is the backstop.
- Why: A main branch that cannot be released turns every urgent fix into a larger problem.

### DLV-05 Incomplete work hides behind a flag
- Tiers: S M L
- Stage: design, code
- Type: soft (review)
- Rule: Work that is merged before it is finished is behind a feature flag that is off by default. Every flag has an owner and a removal date.
- Check: Reviewer checks new flags for owner and removal date.
- Why: Flags let small changes merge early. Flags without an end date become permanent hidden branches.

### DLV-06 Static analysis and formatting run in the pipeline
- Tiers: S M L
- Stage: code
- Type: hard (pipeline)
- Rule: Formatter, linter and type checker run on every change with the project's shared configuration. Findings are fixed, not suppressed. The only suppression allowed is COD-02's, for a size rule; any other exception is a decision record (GOV-03).
- Check: Lint and type-check stage in the pipeline.
- Why: Machines are better than reviewers at this, and it leaves review time for design.

### DLV-07 Infrastructure and configuration are code
- Tiers: M L
- Stage: design, code
- Type: soft (review)
- Rule: Environments are created from code in the repository. Nothing is configured by hand in a console. Environments differ only in declared parameters.
- Check: Reviewer checks that an infrastructure change arrives as code.
- Why: A hand-built environment cannot be rebuilt, compared or reviewed.

### DLV-08 Critical journeys have an end-to-end test
- Tiers: M L
- Assurance: high
- Stage: release
- Type: hard (pipeline)
- Rule: Each critical user journey named in the design has one automated end-to-end test that runs before release. Keep these few and stable.
- Check: End-to-end stage in the pipeline covering the journeys listed in the design docs.
- Why: Unit tests prove the parts. Only a journey test proves the product works for a user.

### DLV-09 Destructive commands need a person
- Tiers: S M L
- Stage: code
- Type: hard (hook)
- Rule: The agent does not run commands that destroy data or history: recursive delete of the project, home or root, hard reset, dropping a database or table, destroying infrastructure. It stops and asks a person to run them. The environment the agent works in holds no credentials for production data, so an instruction is never the only barrier between the agent and production.
- Check: The pre-tool hook blocks the listed command patterns. Review confirms that the agent's environment and configuration contain no production credentials.
- Why: These cannot be undone, and an agent can be confidently wrong. A coding agent deleted a live production database during a declared freeze and against explicit instructions (guide: destructive-actions).

### DLV-10 Every hard guardrail has a traceable check
- Tiers: S M L
- Stage: release
- Type: hard (pipeline)
- Rule: The test or pipeline step that enforces a hard guardrail names its rule ID in the test's name or trait, or in the step's name. A rule ID anywhere else (a configuration comment, a sample, a note) does not make a check, so outside the documentation an ID is written only where a test or step proves that rule.
- Check: `node scripts/guardrails.mjs check` lists active hard rules that have no reference in the code base, and fails on them with `--strict`. It counts any mention outside the documentation and the script, so review checks that each ID it counts sits on a test or step that proves the rule.
- Why: A hard rule with no check behind it is a soft rule that nobody knows is soft.
