---
name: design-review
description: The one analysis of a design and its plan before any code, by a fresh agent that wrote neither, against the spec, the project tier, the guardrails and the real code.
argument-hint: <path to a design doc>
disable-model-invocation: true
---

Analyse this design: $ARGUMENTS

1. If no path was given, list the files in `docs/designs/` whose status is not Approved and ask which one.
2. Find its plan in `docs/plans/`. Read only the plan's header.
3. Choose the analyst: the `architect` when the header says `Crosses modules: yes`, otherwise the `lead-developer`. Dispatch a fresh one with the task "The one analysis", the judgement class, and the paths of the spec, the design and the plan. Give it nothing from this conversation.
4. Dispatch the `security-specialist`'s security statement at the same time, for every significant change, with the paths of the plan and the design. When it is not installed, the `architect` writes the statement (`docs/workflow.md`, "Who does what"). The plan is not Approved without it.
5. Write the returned findings table and verdict into the design doc's "Review verdict" section, with today's date.
6. Show the person every question in one list, each with its options and a recommendation, then ask them one at a time.
7. After the answers, dispatch the `lead-developer` to apply the findings and the answers to the plan, the design and the spec in one pass. There is no second analysis round.
8. Tell the person the verdict and what is still blocking. The plan's status changes to Approved only when they say so, and their approval goes into the plan with its date.
