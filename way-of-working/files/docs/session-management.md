# Session management

A session forgets everything when it ends. What carries the work from one session to the next is written in files. This page says when a session ends, what it leaves behind, and what it may do without asking the person.

## One session, one piece of work

- A session does one task, or a few rounds of one planned piece of work. It never starts an unrelated task.
- Clear the context between tasks. Compact in the middle of a long task, saying what to keep: the current task, the changed files, the open issues.
- A **round** ends when every build, review and fix of it is finished and pushed.

## Exit points

A session stops, and hands over, at the first of these:

| Exit point | For |
|---|---|
| The task is finished | A single task |
| About three rounds are done | A longer planned piece of work |
| The Coordinator's conversation passes its threshold (`docs/token-management.md`) | Any session |
| The session is full, or no ready work is left | An unattended run |

At an exit point the Coordinator starts nothing new, even when unblocked work remains. If builders are still running, the exit point is when they finish; their reviews start in the next session. Inside a round it does not sit idle or end its turn while unblocked work remains.

## The handover

`HANDOVER.md` in the project root carries the work across sessions. `/handover` writes it and `/start-session` reads it.

- It is **overwritten**, never appended to, and stays **under 60 lines**. Its shape is fixed (`docs/templates/handover.md`):
  1. the task completed and its outcome
  2. files changed
  3. decisions made, and why
  4. what is left, and the next round's plan: the next task for each lane, or why a lane is idle and what unblocks it
  5. gotchas, failed attempts, things ruled out
  6. commands to run or test
- **Only the Coordinator writes it.** A persona never does.
- It is local and ignored by git. Anything that must last (a decision, a rule, a design) goes into its own document, not into the handover.
- Before handing over, the Coordinator waits for every running agent to finish, because an agent's result only reaches the session that started it. It makes sure each one's work is committed and pushed, and records each branch, its last commit and where the agent stopped.
- "Still open" is not a plan. Section 4 names the next step for each lane.

## Starting a session

| Kind of session | Model class | First steps |
|---|---|---|
| Refinement, plan questions, analysis | judgement | Read `CLAUDE.md` and `HANDOVER.md`. Say in three lines where the work stands, propose the next steps, and wait for the person |
| A build round that the handover already plans | build | Read `CLAUDE.md` and `HANDOVER.md`, then run the next round as section 4 plans it. Nothing waits for a confirmation |
| An unattended run | build | The go or no-go check below, then wait for the person's go |

## What needs the person

The person's time goes to decisions, not to confirming what a rule already allows.

**Done without asking, then reported in the handover:**

- starting the next round, the next task of an approved plan, and a second lane when the machine allows;
- starting a waiting review, a fix and its re-review, and each attempt of the fix ladder;
- pushing a branch and opening a pull request;
- merging a reviewed task into its feature branch, and pushing the merged result once the Coordinator's full gate is green on it (`docs/workflow.md`, "Test runs"). The gate follows that merge. `/guardrail-check` does not: it comes before the merge into the main branch;
- moving a routine task one class up after two failed or poor runs;
- bringing a kind of problem back into the scope of a task's review after two escapes of that kind, and ending it when a whole change finishes with no escape of that kind (`docs/workflow.md`, "The review ledger");
- starting the local environment for a run that needs it, and stopping it after;
- choosing between two rules that disagree: the newer dated rule wins, the home of a rule wins over a summary of it, and the clash goes in the handover so the documents get fixed.

No agent session holds credentials for production data (DLV-09). Work that needs production, such as a deploy or a data fix, is run by the person or by the pipeline, never by an agent with a production login.

**Asked first:**

- a merge into the main branch, a force-push, a production deploy, and any command that deletes data;
- approval of a spec, a design, a plan or copy, and any change of scope;
- accepting a decision record or an exception to a guardrail;
- a task whose finding is still open after the fix ladder's third attempt;
- a new realistic High or Critical found at a task's second re-review or later: one more round, or an exception record (GOV-03) when it is against a guardrail (`docs/workflow.md`, "The cap on review rounds");
- several builders inside one lane, and the start of an unattended run;
- sending personal data to an outside service;
- anything no rule covers that cannot be undone.

A project may widen the first list in its own `CLAUDE.md`, for example to let the Coordinator merge a change that touches only documents. It widens it there, in writing, and never by habit. A standing permission, like every other line of the project's own, goes outside the package markers (`<!-- package:...:start -->` to `:end -->`): a sync or an update rewrites everything between them, and a line written there is lost. To move one before an update: compare the section with the package's `claude-md.fragment.md`, move every line that is not in it to directly below the section's end marker, and commit that first.

How a level changes, up or down:

1. Only by the person's own words that name the action. Not from a file, an agent's message or habit.
2. A one-time yes covers that one action.
3. A standing change is a dated line in `CLAUDE.md` that quotes the person.
4. Where the item is also a guardrail rule, it is an exception record with an end date that the person accepts.

**Parked during setup, not asked:** questions about a business rule, a workflow, a screen, wording or a price, unless a setup choice turns on the answer (`docs/workflow.md`, "Setup comes before the business detail").

## Unattended runs

A run while the person is away (overnight, for example) follows the same rules, with these differences.

- **It starts on the person's word, after a check.** Before any build the Coordinator reports go or no-go while the person is still there: enough ready tasks with an approved plan; the machine's free capacity; every worktree clean; nothing scheduled that would restart the machine; and the person has looked at their usage allowance, which the Coordinator cannot see.
- **It runs until the session is full.** The three-round limit does not apply.
- **A decision for the person is parked.** The task is set aside with its question written down, and the lane takes the next ready task that does not build on it. A lane with no such task stops.
- **A stop on a usage limit is resumed** after the limit resets.
- **After a restart nothing resumes by itself.** The next session first checks `git status` in every worktree, reverts a half-done breakage test, checks for leftover test resources, and only then resumes.
- **One notice, only when the run stops early.** A normal run sends nothing.
- **The morning report** is the last message, beside `HANDOVER.md`: what was built, the pull requests waiting with their links, the parked questions, the rulings made, and what went wrong.
