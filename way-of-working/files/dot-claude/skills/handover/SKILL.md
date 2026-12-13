---
name: handover
description: End a session cleanly. Waits for running agents, checks everything is committed, and overwrites HANDOVER.md so the next session can pick up exactly where this one stopped.
disable-model-invocation: true
---

End this session. The rules are in `docs/session-management.md`.

1. Wait for every running agent to finish. Their results only reach this session.
2. For each branch or lane, check that the work is committed and pushed. List anything that is not, and commit it or say why not.
3. Overwrite `HANDOVER.md` in the project root from `docs/templates/handover.md`: all six sections, under 60 lines. Section 4 names the next task for each lane with its branch and last commit, or why a lane is idle and what unblocks it.
4. Move anything that must last (a decision, a rule, a design choice) into its own document. The handover is not its home.
5. Tell the person in three lines what was done and what waits for them, then whether to clear the context now or compact first.
