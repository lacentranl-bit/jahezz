# Agent management

How the personas are run: who dispatches them, on which model, with what brief, and how several work at once without getting in each other's way. The stages they work in are in `docs/workflow.md`.

## The Coordinator

The Coordinator is the main session, the one the person talks to. It has no agent file. It:

- classifies the change and picks the next work when a lane is free;
- dispatches a persona for each task, with the task and the model class on the first lines of the brief;
- waits for each agent to finish, and checks the result against its contract (`docs/contracts.md`) before accepting it;
- starts no builder for a change whose plan the person has not approved;
- runs the full gate once on each merged result before it is pushed, and pushes nothing red (`docs/workflow.md`, "Test runs");
- routes results: review, UX, security and failed-check findings to the Lead Developer's fix plan; decisions to the person;
- keeps the progress ledger in `.work/<change>/` and writes `HANDOVER.md`.

It builds and reviews nothing itself beyond a trivial change. It does not read the plan sections it points an agent to.

## Model per task, not per persona

A persona does tasks of different difficulty, so the model is chosen per task. Three classes are used everywhere in this package. No page and no persona names a model.

| Model class | For |
|---|---|
| judgement | Design, plans, analysis, reviews, root causes, building an S-High task, questions for the person |
| build | Building from a plan, writing up, a merge with a conflict, a survey |
| routine | Mechanical runs with a fixed checklist: the full pipeline run, status moves, audits |

**The model behind each class is set in one file, `.claude/model-classes.json`.** It lists one or more sources, each with a model for the three classes, and says which source is active:

```
{ "active": "claude",
  "sources": { "claude": { "judgement": "...", "build": "...", "routine": "..." } } }
```

- To change the model of a class, or to switch to another source, a person edits that file and runs the installer again (`node install.mjs <project folder>`). The installer writes the `model:` line at the top of every persona file: the model of the class that persona uses most, as its fallback. Nothing else in the project changes.
- A second source is added as another entry under `sources`, with all three classes. Only the active one is used. The names must be ones the tool that runs the agents accepts.
- The Coordinator reads this file when a session starts, and sets the model of the task's class on every dispatch. It never relies on the fallback.
- An agent does not change this file. Which model does which class of work is a cost decision, and a person makes it.

- Each persona file has a **task table** with the class for every task it may do.
- A persona that finds its task missing from its table, or the class different, **stops and reports** without doing the task.
- **An S-High task is built on the judgement class.** The Coordinator dispatches a Lead Developer to build it, and a fresh Lead Developer who did not build it to review it. Every other task is built by a Developer on the build class (`docs/workflow.md`, "Fewer findings at the first review").
- **Routine fallback.** After two failed or poor routine runs, the same task goes to the same persona one class up, with the words "routine fallback" in the brief.
- The Coordinator checks every routine result before accepting it.
- The Coordinator itself runs on the build class while it coordinates building, and on the judgement class for refinement, plan questions and analysis. It checks its own model when a round starts and says so when it does not fit.

## The brief

Every dispatch has the same shape, so an agent can start without a conversation.

```
Task: <the row from the persona's task table>
Model class: <judgement | build | routine>
Item: <the story or change>
Folder: <the folder to work in. Run every command there>
Read: <file and heading for each thing it needs, never "the whole plan">
Skills: <the skills to load, if the project names any for this persona>
Report: about 15 lines, detail in .work/<change>/<persona>-<task>.md, status line last
```

An agent starts with an empty context. Everything it needs is in the files the brief points to.

The brief has the seven lines above, and its Read line matches the persona's contract (`docs/contracts.md`, "The brief and the handover"). The brief for QA's test list names the spec and nothing else: not the design, not the plan, not a code file. The Coordinator calls the Architect and the UX Designer for a task when the plan's checklist for them says yes, and the Security Specialist for every significant change (`docs/workflow.md`, "The security step").

A build brief's Read line also names the task's `Hard rules:`, `Checklist:` and `Known-bad cases:` lines, its `Breakage list:` line when it has one, "When a check fails", and "Building a guard" when the task builds or changes a check. It says: "Before the first test, run `node scripts/guardrails.mjs list --stage code --area <areas>` and read each rule's Check line." (`docs/workflow.md`, "Right first time".)

A review brief's Read line names the same lines of the task and its review class. They are the review's scope (`docs/workflow.md`, "Keeping a review short"). It also names each kind of problem the review ledger lists as brought back into the scope. A kind is carried into the next change's review briefs, and ends when a whole change finishes with no escape of that kind (`docs/workflow.md`, "The review ledger").

A brief for work that builds names the free-memory line, the waiting interval and the waiting limit ("Parallel work").

## The report

- About 15 lines to the Coordinator. The detail goes in a file under `.work/<change>/`, which is scratch: ignored by git and deleted when the change is done.
- It lists the skills it loaded, and says plainly what it could not verify.
- The last line is `Status: <item>, <state now>; <what happens next>`. The Coordinator applies it to the backlog at once. Status lives in one place, the backlog.

## Fresh agents

A long conversation is expensive and loses the thread. An agent is replaced before that happens.

| Rule | Why |
|---|---|
| A fresh Developer for every block of a plan, and a fresh Lead Developer for each S-High task, which is never part of a Developer's block. Only a fix round goes back to the block's own builder | Each step re-reads the whole conversation |
| A builder that passes its threshold finishes its step, commits, pushes, stops and reports where it stopped. A fresh one takes the rest | The same |
| A fresh reviewer for every task or small group of tasks. No reviewer is resumed across many | A reviewer judges only what is in the files |
| Nobody reviews what they wrote: not a design, not a plan, not a task, not a fix | Independence |
| A long-running judgement agent takes one area at a time and is replaced when it passes its threshold | Every brief stands on its own |
| An agent that has reported is stopped when it still has runs of its own in the background | Leftover runs hold memory |

The thresholds are in `docs/token-management.md`.

## Reading-only work

Reviews, analyses and QA change no file. A reviewer may run tests and breakage tests, and leaves the worktree as it found it. After every reading-only pass the Coordinator checks that `git status` shows no change.

## Parallel work

One lane is the default: one change at a time. A change's branch exists only from the approval of its plan, and a builder works in its own worktree of that branch, never in the main checkout (`docs/workflow.md`, "Step 2"). A second lane is worth it when two changes touch different files and the machine has the capacity.

- Each lane has its own git worktree, kept for the whole change, so a builder does not wait for a fresh install. The guard protects the guardrail files in it as in the checkout. New technology must be allowed by a record on the lane's branch and in the session's checkout, so such a record is merged before the lane uses it.
- One builder per lane at a time. A fix round counts as the lane's builder. Two builders never share a worktree.
- Several builders inside one lane only on the person's word, and only for tasks that share no files or interfaces.
- Every agent runs every command inside its own lane folder. The brief names it.
- Two reviewers in one worktree take turns on breakage tests, because a breakage test edits tracked files.
- Breakage tests and attacks on a guard build the project again and again, and two such reviewers at once can run the machine out of memory. So one reviewer heavy on breakage tests runs at a time on the machine, whatever the lanes. Its builds run one at a time, in the foreground, with the build tool's long-lived worker processes off (reused nodes, daemons, build servers), and leftover ones are stopped between batches once no build runs. The project names the flags and commands in its `CLAUDE.md`.
- A resource both lanes use (a test database, containers, a port, a heavy suite) is taken through one lock. The project provides the lock and names it in `CLAUDE.md`.
- Before starting an agent or a lane, the Coordinator checks the machine has the free capacity the project's `CLAUDE.md` asks for. When it does not, the piece is queued.
- **Builds take turns** on a small machine, between lanes as well. There is one way to wait, for every agent. Before a build, the agent checks the machine's free memory. When it is under the line the brief names, the agent waits a fixed interval and checks again. After the limit the brief names, it runs the build anyway, one build at a time. This is the one wait the "No polling" rule allows (`docs/token-management.md`, rule 1). The brief names the line, the interval and the limit, from the project's `CLAUDE.md`.
- A lane has at most one task waiting for review. The review a lane waits for is that lane's first dispatch of the next round.
- Shared documents (the backlog, ledgers, coverage tables) are changed in one separate change after a merge, not inside each task's change, so parallel changes do not conflict.

## Skills

A skill gives generic advice. The project decides.

- The project lists in its `CLAUDE.md` which skills each persona loads, and for which task. Every brief repeats them, so they are loaded and not assumed.
- The project's `CLAUDE.md`, guardrails, decision records and approved designs win over a skill's generic advice.
- When a skill starts extra agents of its own, it is used once per change at most, and the project says where.

## Tools per persona

Each persona file limits the tools of its agent. The Architect's `tools` line lists what it may use. The other eight have a `disallowedTools` line, a denylist: it removes the tools no page tells that persona to use, and every other tool of the session is still inherited. All eight deny the tool that starts further agents (`Agent`), which is the Coordinator's job, and the notebook tool (`NotebookEdit`). All but the Developer and the Lead Developer also deny the two web tools (`WebFetch`, `WebSearch`). The limit holds for those named tools only. A shell and any inherited connector are not covered, so past the named tools the limit rests on instruction. When a task needs a tool its persona does not have, the agent stops and reports that to the Coordinator. It does not look for another way to do the same. A command that the project's `CLAUDE.md`, the plan or a checklist names for the task is not another way. `docs/agent-register.md` lists what each persona is denied, as boundary B19.

## Names when the packages are plugins

A project can hold local copies of the personas and commands, or get them from Claude Code plugins. The files are the same. Only the names carry the package name in front:

| Local copy | As a plugin |
|---|---|
| The `architect` persona | `way-of-working:architect` |
| `/design`, `/handover`, `/start-session` | `/way-of-working:design`, `/way-of-working:handover`, `/way-of-working:start-session` |
| `/project-setup`, `/decision` | `/guardrails:project-setup`, `/guardrails:decision` |

Wherever a page or a persona names a command or a persona, use the form that exists in this project. As a plugin, the persona files keep the package's default model for each class and are not rewritten per project, so the model the Coordinator sets on each dispatch is what counts.

## Changes to the shared packages

A project sometimes learns something a package should say: a grey area in a card, a check that can be got round, a step that saves a round. Its agents may not change the package's files in the project (GOV-05), and a sync would overwrite them anyway.

- The project writes the learning down first in its own files: a decision record, or a page outside the package markers.
- No persona owns a change to a package, so none takes it. The Coordinator dispatches a fresh agent with no persona file, on the judgement class. The brief names the learning, the project files it comes from, and the package repository.
- That agent works in a fresh clone outside the project, on a new branch. It writes the learning in general form: no product, client or personal detail. It follows the package repository's release steps and runs its checks, then opens a pull request and never merges it.
- A fresh reviewer checks the pull request before it is merged. The package's owner approves the merge, unless the owner has said otherwise in writing.
- Once the release arrives and the project has synced, the project's own record or page is superseded or removed where the package now says the same.

## Adding or changing a persona

A persona file has: one job in a sentence, a task table with a model class per task, a short reading list in order, one output, and the rules it needs while working. A rule that belongs to every persona is written here or in `docs/workflow.md` first, then carried into the file in one line.

Who owns each agent, what it can reach, and which of its limits are enforced is recorded per agent in `docs/agent-register.md`.
