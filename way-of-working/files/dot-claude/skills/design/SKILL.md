---
name: design
description: Take a feature from request to an analysed plan. Classifies the change, gets the spec written, has the Architect design it and the Lead Developer plan it, then runs the one analysis.
argument-hint: <feature name or path to a spec>
disable-model-invocation: true
---

Design this feature: $ARGUMENTS

Dispatch every persona with the brief from `docs/agent-management.md`: the task and the model class on the first lines, and file paths, not this conversation. When an optional persona is not installed, follow the table in `docs/workflow.md`, "Who does what".

1. Check that `docs/guardrails/project-profile.md` has a tier. If not, stop and ask the person to run `/project-setup`.
2. Classify the change with the table and triggers in `docs/workflow.md`. Tell the person the class and the trigger that decided it.
   - Trivial or standard: say that no design is needed, get a short spec written for a standard change, and stop.
   - Significant: continue.
3. Spec: if there is none, have the `business-analyst` write `docs/specs/<feature>.md` from the template with the person. Do not continue until the person has confirmed the acceptance criteria and the confirmation is in the spec with its date. No branch is made during planning: every document is a plain file.
4. Journey: when the change adds or changes a screen or a message, have the `ux-designer` write the journey, the states and the copy in the design doc's journey section. The person approves layouts, new states and behaviour.
5. Design: dispatch the `architect` with the path of the spec. It writes `docs/designs/<feature>.md`.
6. Test list: dispatch `qa` with the task "Write the test list" and the path of the spec only, nothing else. It writes `docs/specs/<feature>-tests.md`.
7. Plan: dispatch the `lead-developer` with the paths of the design and the test list. It writes `docs/plans/<feature>.md`, with the three reviewer checklists answered for every task.
8. Analysis: run `/design-review docs/designs/<feature>.md`. It also gets the Security Specialist's statement into the plan.
9. Report to the person in a few lines: the shape of the design, the decisions waiting for them, every open question in one list, the blocking findings if any, and what happens next. The change's branch is made, and building starts, only after the person approves the plan.
