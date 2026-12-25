# Plan: <feature>

- Design: `docs/designs/<feature>.md`
- Test list: `docs/specs/<feature>-tests.md`
- Crosses modules: yes / no, because ...
- Status: Draft (then Analysed, then Approved by a person)
- Approved by the person: <date>, "<their words>"

Contract: `docs/contracts.md`, "The plan". The plan is not Approved without the security statement below and the person's approval line above.

## Constraints

Copied from the spec and the design: the ones a builder must not break.

## Review focus

The inputs and failures most likely to hurt a real person, each pinned to a test.

| Risk | Test |
|---|---|
| | |

## Coverage

Every acceptance criterion, every test of QA's list and every technical failure of the design, with the task it sits in.

| Criterion, test or technical failure | Task |
|---|---|
| | |

## Security statement

Written by the Security Specialist before the person approves the plan (`docs/contracts.md`, "The security statement"): "nothing new here", naming the existing protections and their tests; or the dangers. At least one danger for each checklist line a task marks as a new protection.

| Rule | Danger | Test, and the task it sits in | The change that must make the test fail |
|---|---|---|---|
| SR-1 | | | |

## Tasks

Small enough to review one at a time. Grouped into blocks of at most about an hour and a half of build work. An S-High task is in no Developer's block: a Lead Developer builds it alone.

### Task 1: <name>

- Files:
- Interfaces:
- Tests (with the rule ID for a hard-rule test, the criterion's id for an acceptance test, the security rule's id for a security test):
- Reuse: the existing pieces to use, with their paths
- Review class: none / S-High / S-Med / A-High / A-Med / UX, because ... (a Lead Developer builds an S-High task)
- Reviewer checklists: every line of the project's three lists answered yes or no. Security: each yes says "new protection" or "existing protection" with its test. Architect: a yes calls the Architect. UX: a yes calls the UX Designer
- Depends on:
- Hard rules: the IDs that `node scripts/guardrails.mjs list --stage code --area <areas>` gives for these files, each with the test that proves it
- Checklist: "When a check fails" (`CLAUDE.md`); "Building a guard" (`docs/workflow.md`) when the task builds or changes a check, with its three kinds of test named for each guard
- Known-bad cases: what the first review will try, written before any code, and every open finding an earlier review routed to this task, by its ID
- Breakage list: for a task with a hard rule, written before any code: for each rule, at least one change to the code or to the guard, and the named test that must then fail

## Tasks that can run at the same time

Only tasks that share no files and no interfaces.

| Task | Files it touches | Can run beside |
|---|---|---|
| | | |

## Rulings

Where the plan and the code disagreed, what was decided, and the cost if wrong. The person sees these at the end.
