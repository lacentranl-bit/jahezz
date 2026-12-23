# Token management

Every step an agent takes re-reads its whole conversation. So the cost of a piece of work is roughly **its number of steps times the size of its conversation**. These rules keep both small. Instructions shape token use; only the limits in rule 10 cap it.

## Thresholds

The numbers every other file refers to. A project may change them here, and then in the one line of each persona file that carries a copy.

| Threshold | Default | Used by |
|---|---|---|
| A builder hands over | about 150k tokens in its conversation | Developer |
| The Coordinator hands over; a long-running judgement agent is replaced | about 300k tokens | Coordinator, Lead Developer, Architect, Security Specialist |
| An agent's report to the Coordinator | about 15 lines | Every persona |
| The handover file | under 60 lines | Coordinator |
| Rounds in one session | about 3 | Coordinator |
| A block of build work | at most about an hour and a half | Lead Developer when planning |
| A command run in the foreground | up to about 10 minutes | Every persona |
| Routine fallback | after 2 failed or poor runs | Coordinator |
| The cap on review rounds (`docs/workflow.md`) | after 2 re-reviews of one task | Coordinator, Lead Developer |
| A kind of problem comes back into the scope of a task's review (`docs/workflow.md`, "The review ledger") | after 2 escapes of that kind | Coordinator, Lead Developer, QA |

These defaults suit a model with a very large context window. With a smaller window, scale the two token thresholds down in proportion, so that an agent hands over well before its window fills.

## The rules

1. **No polling.** An agent runs a long command in the foreground, or in the background and waits for its one completion notice. No loop that sleeps and looks again. One wait is allowed: the wait for free memory before a build, with its fixed interval and its limit (`docs/agent-management.md`, "Parallel work").
2. **Read the summary, not the output.** A long run (the full test suite, a build) goes through one script that writes a short summary: what ran, the counts, what failed. The agent reads only the summary.
3. **A fresh builder for every block,** and a fresh one when a builder passes its threshold (`docs/agent-management.md`, "Fresh agents").
4. **A lean Coordinator.**
   - Briefs point to sections of the plan; the Coordinator does not read or copy them.
   - Agent reports are short, with the detail in a file.
   - It does not answer an agent's interim notices, and keeps its own replies short.
   - It runs on the build class while it coordinates building.
   - It hands over at its threshold or after about three rounds, whichever comes first.
5. **A cheap survey before expensive planning.** A build-class agent first writes a survey file: sizes, line counts, where things are, what could be reused. The judgement-class planner works from that file and reads source by line range only.
6. **Reviewers start from the diff** and open only what they need, by line range. They read the brief, not the whole plan. A task's review covers only what the plan names for the task (`docs/workflow.md`, "Keeping a review short"). The reviews themselves stay on the judgement class.
7. **Point, do not paste.** A brief names the file and the heading. Nobody reads session transcripts or saved tool output to find something out.
8. **A lean start for every agent.**
   - `CLAUDE.md` holds only what every session needs, and points to the rest.
   - Ask the guardrail script for the rules of the stage and area in hand (`node scripts/guardrails.mjs list --stage <stage> --area <PREFIX>`). Open a card only for its reasoning.
   - A persona file leaves out the tools that persona never uses. The project's settings switch off the skills, plugins and connectors the team does not use in this project.
   - Check against the current documentation what the tool can and cannot switch off before spending time on it, and write down what it cannot, so nobody tries again.
9. **The smallest model class that does the task well** (`docs/agent-management.md`, "Model per task"). For building an S-High task that is the judgement class (`docs/workflow.md`, "Fewer findings at the first review").
10. **Hard limits for automated runs.** A run that nobody watches sets a turn limit and a spending limit on the command line. Confirm the current flags with the tool's own help. These are the only real caps.
11. **Fewer, larger checks.** Each task runs only its own tests. A reviewer does not repeat the full gate, and a breakage test runs only the suite or test project it concerns. Breakage tests that hit different tests share one run. The full gate runs once on each merged result, and QA's full run once per change (`docs/workflow.md`, "Test runs").
12. **Measure it.** At the end of a change, the Coordinator reports the tokens used beside what the reviews found: findings, unique ones, escapes. A step that costs much and finds little is narrowed (`docs/workflow.md`, "The review ledger").

## Signs that something is wrong

| Sign | Likely cause | Rule |
|---|---|---|
| The Coordinator's conversation grows fast | It reads plan sections or long reports itself | 4 |
| A builder reaches its threshold in one block | The block is too large, or it reads whole files | 3, 7 |
| Many short steps that only wait | Polling | 1 |
| A review costs more than the build | The reviewer reads the plan and the code base, not the diff, hunts outside the task, or repeats the full gate | 6, 11 |
| Planning costs more than building | No survey first | 5 |
| A routine task fails twice | It needs judgement; move it up a class and change the table | 9 |
