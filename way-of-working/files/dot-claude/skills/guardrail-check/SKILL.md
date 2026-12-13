---
name: guardrail-check
description: Check the current change against the active guardrails before a merge. Runs the mechanical check, then a review by a fresh Lead Developer.
disable-model-invocation: true
---

Check the current change before it is merged.

1. Run `node scripts/guardrails.mjs check`. If it fails, show the failures and stop. They are fixed first.
2. Run the project's test and lint commands from `CLAUDE.md`. If they fail, show the failures and stop.
3. Dispatch a fresh `lead-developer` with the task "Review the whole change", the judgement class, and the path of the plan, design or spec this change implements. Give it nothing from this conversation.
4. Check that `git status` shows no change from the review.
5. Show the person the findings table and verdict as returned. Do not soften or drop findings.
6. If there are blocking findings, list what has to change; they go through the fix ladder in `docs/workflow.md`. If the reviewer could not verify something, say so plainly.

Do not merge. The person decides.
