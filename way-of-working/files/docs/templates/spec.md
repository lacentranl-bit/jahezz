# Spec: <feature>

- Requested by:
- Class: trivial / standard / significant (see `docs/workflow.md`)
- Status: Draft (then Confirmed)
- Confirmed by the person: <date>, "<their words>"

Contract: `docs/contracts.md`, "The spec".

## Goal

One or two sentences: who needs what, and why.

## Users and situations

Who uses this, and in which situation.

## Acceptance criteria

Each one binary and testable: one given, one when, one then, with a number and a unit beside any quality word. No hedge word ("should", "where possible", "and/or", "etc.") and no vague word (fast, easy, secure, user-friendly, appropriate, or an equivalent in another language). An id is never renumbered or reused.

- **AC-1:** Given ..., when ..., then ...

## Failure paths

Each of the five business failure kinds has a criterion, or "does not apply, because …". Technical failures belong to the design.

| Failure kind | Criterion, or "does not apply, because …" |
|---|---|
| Wrong or missing input | |
| A person without the right | |
| A person from another tenant | |
| The same action done twice | |
| The action in the wrong state or too late | |

## Out of scope

What this change deliberately does not do.

## Notes for design

Known constraints, data involved (any personal data?), deadlines, links.
