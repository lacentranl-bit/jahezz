---
name: start-session
description: Start a session from the handover. Reads CLAUDE.md and HANDOVER.md, says where the work stands, and either proposes the next steps or runs the round the handover already plans.
argument-hint: [build | unattended | <today's task>]
disable-model-invocation: true
---

Start this session: $ARGUMENTS

The rules are in `docs/session-management.md`.

1. Read `CLAUDE.md` and `HANDOVER.md`. If there is no handover, say so and ask what today's task is.
2. Read `.claude/model-classes.json` for the model behind each class. Check that this session's model class fits the work (`docs/agent-management.md`): the build class to coordinate building, the judgement class for refinement, plan questions and analysis. If it does not fit, say so in your first reply.
3. Check `git status` in every worktree the handover names. Report anything unexpected before doing anything else.
4. Then, by the argument:
   - **`build`**: run the next round as section 4 of the handover plans it. Ask the person only what is on the "asked first" list. Go on to the next round yourself, up to about three rounds, then run `/handover`.
   - **`unattended`**: do the go or no-go check and report it. After the person's go, run until the session is full, park what needs them, and end with the morning report.
   - **anything else, or nothing**: say in three lines where the work stands, list the next steps you propose, and wait for the person's confirmation before changing anything.
