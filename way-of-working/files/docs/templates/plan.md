# Plan: <feature>

- Design: `docs/designs/<feature>.md`
- Crosses modules: yes / no, because ...
- Status: Draft (then Analysed, then Approved by a person)

## Constraints

Copied from the spec and the design: the ones a builder must not break.

## Review focus

The inputs and failures most likely to hurt a real person, each pinned to a test.

| Risk | Test |
|---|---|
| | |

## Tasks

Small enough to review one at a time. Grouped into blocks of at most about an hour and a half of build work. An S-High task is in no Developer's block: a Lead Developer builds it alone.

### Task 1: <name>

- Files:
- Interfaces:
- Tests (with the rule ID for a hard-rule test):
- Reuse: the existing pieces to use, with their paths
- Review class: none / S-High / S-Med / A-High / A-Med / UX, because ... (a Lead Developer builds an S-High task)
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
