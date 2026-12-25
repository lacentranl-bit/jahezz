# Agent register

One entry for each kind of agent that works on this project, with the same eight fields: owner, purpose, approved systems and tools, access boundaries, escalation, logging and audit, change review triggers, and retirement criteria. It answers three questions in one place: who answers for an agent, what it can reach, and what actually stops it.

This page sets no rule. Each rule keeps its home: `CLAUDE.md`, `docs/workflow.md`, `docs/agent-management.md`, `docs/session-management.md`, `docs/token-management.md`, the persona files and the guardrails. Where this page and a home disagree, the home wins, and the page is corrected.

The package fills every field it can know from its own files. A field only the project can know is a blank marked `(project)`. The page is the project's once installed: a sync never overwrites it. So a later change the package makes to a persona, the guard or this page does not reach the project's copy by itself; it reaches it only when someone carries it over.

## For the project to fill in

- **Owner of this page:** `____________` (project)
- **Last reviewed:** `____________` **Next review:** `____________` (project)
- **Checked against:** `way-of-working` `______`, `guardrails` `______`, Claude Code `______` (project)
- **Where the agents run:** which machine or environment, and under which operating-system account `____________` (project)

## Terms

- A **persona** is a written role: one file in `.claude/agents/`, or the same file from the plugin. It says what the role does, which tasks it may take on which model class, and which rules it follows. A persona is text. It does nothing by itself.
- An **agent** is one run of a model. It takes one persona for one task, starts with an empty context, works, reports and ends. Only the files it wrote stay.
- The **Coordinator** is the main session, the one the person talks to. It has no persona file (`docs/agent-management.md`).
- These are **development agents**: they build the product. An AI feature inside the product is governed by the guardrails' AI rules, not by this page.

Every boundary below has one of four marks:

- **Enforced:** a hook or a permission rule stops the action, within the limits named. **Enforced in part** means it stops some forms of the action, and the rest rests on instruction.
- **Signal only:** a check reports the problem where people see it, and stops nothing by itself.
- **Instruction only:** a page or a persona file says no, and nothing in the package stops the action.
- **No boundary in the package:** the package says nothing. The project decides and writes it down.

## Shared: systems and tools

What is the same for every entry. An entry repeats only what is special to it.

| System | What the package says | The project fills in |
|---|---|---|
| Claude Code | Runs every agent. The package is laid out for it | The version in use, and who updates it `______` |
| The model provider | `.claude/model-classes.json` names the model behind each class (judgement, build, routine). No page names a model; each persona file has a fallback `model:` line, which a local install writes from this file. A person edits the file; an agent does not (`docs/agent-management.md`) | The account or contract the models run under `______`. Whether the names in the file are pinned versions `______` |
| The shell and git | The package assumes git. Every other command comes from the project's `CLAUDE.md` | Which tools the shell may run `______` |
| The code host | Pushing a branch and opening a pull request are done without asking. A merge into the main branch is asked first (`docs/session-management.md`) | Which host, which account or token the agents use, and what that token can reach `______` |
| Documentation lookup | A builder confirms a library's behaviour in its documentation before relying on it (`docs/workflow.md`) | Which lookup tools or servers are approved `______` |
| The web | A builder attacks a guard with the first web answers for "disable warning X" (`docs/workflow.md`, "Building a guard"). Only the Developer and the Lead Developer keep the two web tools (`WebFetch`, `WebSearch`). The other persona files deny them, and the Architect's `tools` line leaves them out. That holds for those two tools only: a shell and any inherited connector are not covered (B19) | Whether agents may fetch pages or search, and where `______` |
| Skills | The project lists which skills each persona loads, and every brief repeats them (`docs/agent-management.md`, "Skills") | The list `______` |
| Connectors and plugins of the account | The package approves none. The persona files deny none of them, because the package cannot know which servers a project uses, so every persona but the Architect still inherits them. Switch off the unused ones in the project's settings (`docs/token-management.md`, rule 8) | Which are allowed in this project, and how the others are turned off `______` |

## Shared: access boundaries

The guard is `guard.mjs` from the `guardrails` package. It is registered for the `Bash`, `PowerShell`, `Edit`, `Write` and `NotebookEdit` tools and runs before each call to them. A call through any other tool is not checked by it; reads are left to the permission rules. It covers the session's project and every other git worktree of the same repository, whichever of them the session runs in. In any other folder, a second clone included, it checks a file edit only for secret names, for technology in a manifest and for the `.git` files named in B3. Edits under a folder whose `.git` leads to no git directory are blocked, because the guard cannot tell which project they belong to. When the guard fails or throws, it blocks the call. Its registration sets `onFailure: block`, so that Claude Code also blocks the call when the guard cannot start at all or times out (Claude Code v2.1.295 or later; an older version lets the call through when the script cannot start), and a `timeout` of ten seconds. The permission rules come from the guardrails' settings fragment, in `.claude/settings.json`.

| No. | Boundary | Status | By what | Known limit in the package |
|---|---|---|---|---|
| B1 | Reading `.env`, `.env.*`, the `secrets/` folder and key files (`*.pem`, `*.key`, `*.pfx`, `id_rsa*`, `id_ed25519*`, `credentials.json`, `.aws/credentials`) | **Enforced in part**, for the read tools | Permission rules `Read(...)` | `.env` and the key files are denied anywhere, `.env.*` at any depth under the folders a session works in, `secrets/` in the project folder only. Example env files are denied as well. The guard does not check reads. A shell command that reads a file is not checked |
| B2 | Writing a secret file | **Enforced** for `Edit`, `Write` and `NotebookEdit` | Guard, SEC-01, list `secretPaths` | A shell command that writes the file is not checked |
| B3 | Changing guardrail cards, guides, the baseline, `.claude/hooks/`, `.claude/settings.json`, `.claude/settings.local.json`, `scripts/guardrails.mjs`, the guardrails workflow file, the files that tell git which repository a folder belongs to (`.git`, `.git/commondir`, `.git/worktrees/`), the guardrails plugin's own folder, and in the user's home folder Claude Code's own settings files and installed plugins (guardrails 0.16.0) | **Enforced** for `Edit`, `Write` and `NotebookEdit` | Guard, GOV-05. Only `GUARDRAILS_UNLOCK=1`, set where Claude Code starts, opens it | A shell command that writes the file is not checked. The path is judged as it is written, so a Windows short (8.3) name of a folder, a path that starts with `\\?\`, or a link to a subfolder, passes. A Claude Code configuration folder moved out of the home folder is not covered. The persona files, `.claude/model-classes.json`, `CLAUDE.md`, the way-of-working pages and this page are not on the list: that a person changes them is instruction only |
| B4 | Setting a decision record to `Accepted`; changing the header of an accepted record; changing the profile once its tier is set | **Enforced in part** | Guard, GOV-05 | The guard stops a file edit after which a record is `Accepted` and before which it was not, however small the edit, and any file edit whose text holds the `Accepted` status line. In a record that is `Accepted`, it stops an edit of any `- Key: value` line above the first `## ` heading; the body may be edited. A shell command that writes the record is not checked, and that rests on instruction. Otherwise the same limit as B3 |
| B5 | Adding technology above the tier's ceiling | **Enforced in part**: for manifest files and for install commands in `Bash` and `PowerShell` | Guard, SCL-03 | The check needs the tier in the profile. Before the tier is set, it stops nothing. For a manifest file in another git worktree, the session's project and that worktree must both allow it. An install command is judged by the session's project. Anything the guard does not see rests on instruction |
| B6 | Force push on any branch, deleting the main branch, skipping the checks (`--no-verify`, `git commit -n`, other hooks through `core.hooksPath`), `git reset --hard`, `git clean -f`, a recursive delete of the root, home or current folder, dropping a database, schema or table, destroying infrastructure, switching off or removing a plugin or a marketplace through Claude Code's command line (guardrails 0.16.0) | **Enforced in part**, for the `Bash` and `PowerShell` tools | Guard, DLV-01, DLV-04, DLV-09, GOV-05 | The guard reads git's own options before the subcommand, and PowerShell's forms of a recursive delete. It reads the command text, so a command assembled at run time or run from a script file is not checked. Anything the guard does not see rests on instruction |
| B7 | `git push` | **Enforced in part** as a question to the person | Permission rule `ask`: `Bash(git push *)` | Written for a command in the `Bash` tool that starts with `git push`. It does not see every form of a push, nor a push through `PowerShell`. `docs/session-management.md` lists pushing a branch as done without asking. Which of the two holds on this project's machines: `______` (project) |
| B8 | A merge into the main branch | **Instruction only** | `docs/session-management.md`, "asked first". A project may widen that list in its own `CLAUDE.md` | Whether the code host protects the main branch, and which checks must pass before a merge: `______` (project) |
| B9 | A production deploy, deleting data, holding production credentials | **Instruction only**, plus B6 for some commands | `docs/session-management.md`, DLV-09, the release and operations persona | Where production credentials live and who holds them: `______` (project) |
| B10 | Staying in the folder the brief names | **Instruction only** | The brief's `Folder:` line | No persona file sets an isolation mode. A worktree is a folder, not a wall |
| B11 | Reading-only work: reviews, analyses, QA | **Instruction only** | The persona files. After each pass the Coordinator checks that `git status` shows no change | Every reviewing persona can write and run a shell. The check finds a change afterwards; it does not stop it |
| B12 | The operating-system account and any sandbox | **No boundary in the package** | | `______` (project) |
| B13 | The identity on the code host | **No boundary in the package** | | Whose account an agent's push, pull request or merge is recorded under: `______` (project) |
| B14 | The network, and what leaves the machine | **No boundary in the package**. Sending personal data to an outside service is asked first, which is instruction only | `docs/session-management.md` | What may leave the machine, and how long the model provider keeps it: `______` (project) |
| B15 | No secret printed, no personal data in logs, errors or prompts | **Instruction only** | The guardrails' block in `CLAUDE.md`, rule 2 | Nothing in the package scans what an agent sends to the model |
| B16 | The model per task | **Instruction only** | The Coordinator sets the class on each dispatch. A persona stops when its task or class differs from its table | Nothing in the package checks which model ran |
| B17 | Limits on steps, time and cost | **Instruction only** for a watched session | Thresholds in `docs/token-management.md`. Rule 10 asks an unattended run to set a turn and a spending limit on the command line | No persona file sets a turn limit |
| B18 | Checks on the code host | **Signal only** | The guardrails workflow file runs the guardrail check on each pull request and on the main branch | Whether a red check blocks a merge depends on the host's settings: `______` (project) |
| B19 | The tools named on a persona's deny line (`disallowedTools`), or left out of the Architect's `tools` line | **Enforced in part** | Claude Code removes those tools from the agent. Each persona entry below names them | It holds for the named tools only. A shell and any inherited connector are not covered, so past the named tools the limit rests on instruction. A tool Claude Code adds later is inherited until someone names it. It does not reach the Coordinator or an agent with no persona file |

**Permission mode.** The package's settings set no permission mode. Which mode the sessions run in, and who chooses it: `______` (project).

## Shared: logging and audit

| Record | Where | In git | Kept | Who reads it |
|---|---|---|---|---|
| The agent's report, about 15 lines | The Coordinator's conversation | No | With the session transcript, see below | The Coordinator |
| The detail file of the report | `.work/<change>/<persona>-<task>.md` | No, ignored by git | Deleted when the change is done (`docs/agent-management.md`) | The Coordinator and the next agent |
| Specs, designs, decision records, plans | `docs/specs/`, `docs/designs/`, `docs/decisions/`, `docs/plans/` | Yes | With the repository | The person, at approval |
| Commits | The repository | Yes | With the repository | Anyone with access. The package asks for a body: what, why, the item, the tests. Which closing lines name the agent or the model: `______` (project) |
| Pull requests | The code host | On the host | `______` (project) | The person and the reviewer |
| The handover | `HANDOVER.md` | No, ignored by git | Overwritten at each handover | The next Coordinator session |
| The review ledger | Described in `docs/workflow.md`, "The review ledger" | The package names no file for it: `______` (project) | `______` (project) | The Coordinator |
| Tokens used per change | The Coordinator's report at the end of a change (`docs/token-management.md`, rule 12) | `______` (project) | `______` (project) | The person |
| Session transcripts | Kept by Claude Code on the machine that runs it | No | `______` (project) | Nobody by rule: `docs/token-management.md` rule 7 says nobody reads transcripts to find something out |

The package sets no period for keeping a record, no reader beyond those above, and no step after an incident. For this project: `______` (project).

## Shared: change review and retirement

- **How a persona changes.** Through a release of the package: a pull request with a new version and a changelog entry, checked by a fresh reviewer and approved by the package's owner (`docs/agent-management.md`, "Changes to the shared packages"). It reaches the project with the plugin update, or, with a local install, with the installer's update run. The installer shows a project's own edit to a package file as "differs".
- **How a model changes.** A person edits `.claude/model-classes.json` (`docs/agent-management.md`). That an agent does not edit it is instruction only (B3).
- **What the package has that comes close to retirement.** The review ledger narrows the trigger of a reviewer type with no unique High or Medium over several changes (`docs/workflow.md`). For each optional persona, `docs/workflow.md` says who does its job when it is not installed.
- **What the package does not set.** A list of events that force a new review of an agent, and criteria for retiring a persona or a model. Each entry has a blank for both.

## Entries

The model classes and tools below are read from the persona files of the package. The model behind each class is the one in the project's `.claude/model-classes.json`.

### 1. Architect (`architect`, core)

- **Owner:** `____________` (project)
- **Purpose:** designs a significant change before any code, owns the constraints and the decision records, analyses a plan that crosses modules, reviews A-High work, and writes the deploy checklist and rollback plan. It produces design documents and decision records, not code.
- **Approved systems and tools:**
  - **Model:** judgement class for every task.
  - **Tools:** `Read, Grep, Glob, Write, Edit, Bash`. It is the only persona with a `tools` line, a list of what it may use. The line names no web tool, no `Skill` tool, no `Agent` tool, no `NotebookEdit` and no tool from a server. What it leaves out is boundary B19.
  - **Skills and other systems:** `______` (project)
- **Access boundaries:**
  - **May write:** `docs/designs/`, `docs/decisions/` with status `Proposed`, backlog items from debt triage, and the plan's "Security statement" section when the Security Specialist is not installed.
  - **Never sets `Accepted`, never edits cards, the profile, hooks or settings:** **Enforced in part**, for `Edit` and `Write` (B3, B4).
  - **Never starts implementation; a review is reading only:** **instruction only** (B11). Its tools include `Write`, `Edit` and `Bash`.
  - B1 to B19 apply.
- **Escalation:** stops and reports when its task is not in its table or the class differs. A choice that belongs to the person goes into the design as an open question, or into a decision record with status `Proposed`.
- **Logging and audit:** the design and the decision record in git; the review or analysis in `.work/<change>/`; the report.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project)

### 2. Lead Developer (`lead-developer`, core)

- **Owner:** `____________` (project)
- **Purpose:** writes the build plan inside the design, analyses plans, reviews every task and the whole change, writes fix plans, makes rulings, builds the S-High tasks, and takes the second and third attempts of the fix ladder.
- **Approved systems and tools:**
  - **Model:** judgement class for every task.
  - **Tools:** `disallowedTools: Agent, NotebookEdit`. Every other tool of the session is still inherited, the shell, `Skill`, the web tools and the account's connectors among them. It keeps the web tools because the pages tell it to look things up and to attack a guard with the first web answers (`docs/workflow.md`, "Look it up" and "Building a guard"). The denied tools are boundary B19.
  - **Skills and other systems:** `______` (project)
- **Access boundaries:**
  - **May write:** `docs/plans/`, review reports and fix plans in `.work/<change>/`, the code and tests of an S-High task, and fix code on the ladder's later attempts.
  - **A review is reading only** ("change no file, and leave the worktree as you found it"): **instruction only** (B11). A breakage test edits tracked files and puts them back.
  - **Never reviews a task it built or a fix it wrote:** **instruction only**. The Coordinator sends a fresh agent.
  - B1 to B19 apply.
- **Escalation:** a constraint change goes to the Architect. A weakened test, check, hook or guardrail file is always a blocking finding. A new realistic High or Critical at a task's second re-review goes to the person (`docs/workflow.md`, "The cap on review rounds").
- **Logging and audit:** the plan in git; each review with its findings table and fix plan in `.work/<change>/`; commits for code it builds; the report.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project). The review ledger can narrow when it is called.

### 3. Developer (`developer`, core)

- **Owner:** `____________` (project)
- **Purpose:** builds one task, or one block of tasks, of an approved plan test-first, writes the tests, and builds the fixes from a fix plan.
- **Approved systems and tools:**
  - **Model:** build class for every task.
  - **Tools:** `disallowedTools: Agent, NotebookEdit`. Every other tool of the session is still inherited, the shell, `Skill`, the web tools and the account's connectors among them. It keeps the web tools because the pages tell it to look things up and to attack a guard with the first web answers (`docs/workflow.md`, "Look it up" and "Building a guard"). The denied tools are boundary B19.
  - **Skills and other systems:** `______` (project)
- **Access boundaries:**
  - **May write:** code and tests in the folder the brief names: **instruction only** (B10).
  - **Never weakens, skips or deletes a test; never changes a check to get past it; never tries another command around a guard block:** **instruction only**. The guard itself is **enforced** for what it covers (B2 to B6).
  - **An S-High task is not its own:** **instruction only**. It stops and reports.
  - B1 to B19 apply.
- **Escalation:** when the plan and the code disagree, it raises a question and stops. When a rule does not fit, it proposes `/decision` and stops. When a check fails, it follows "When a check fails" in `CLAUDE.md`. At its threshold in `docs/token-management.md` it finishes the step, commits, pushes, stops and reports.
- **Logging and audit:** commits with a body; the failing run of each new test and the Self-check in its report; the detail file in `.work/<change>/`; what it could not verify.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project)

### 4. QA (`qa`, core)

- **Owner:** `____________` (project)
- **Purpose:** writes the test list from the spec before the plan, and verifies a finished change once: the full run of every check, proof that each acceptance criterion and each hard rule has a test, and flaky-test checks. It finds and reports. It fixes nothing.
- **Approved systems and tools:**
  - **Model:** routine class for the runs, build class for checking the tests against the spec and the testing rules.
  - **Tools:** `disallowedTools: Agent, WebFetch, WebSearch, NotebookEdit`. Every other tool of the session is still inherited, the shell, `Skill` and the account's connectors among them. No page tells it to start agents, use the web or edit notebooks. The denied tools are boundary B19.
  - **Skills and other systems:** `______` (project)
- **Access boundaries:**
  - **May write:** the test list, `docs/specs/<feature>-tests.md`, and its reports in `.work/<change>/`.
  - **Reads only the spec for the test list; fixes nothing, changes no other file:** **instruction only** (B11).
  - **Every command comes from the project's `CLAUDE.md`; stays in the brief's folder:** **instruction only** (B10).
  - B1 to B19 apply.
- **Escalation:** a failed check goes to the Coordinator, who routes it to the Lead Developer's fix plan. After two failed or poor routine runs the task goes one class up ("routine fallback").
- **Logging and audit:** the verification report in `.work/<change>/`, with the number of test files that ran against the number asked for, and the escapes it names; the report.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project)

### 5. Business Analyst (`business-analyst`, optional)

- **Owner:** `____________` (project)
- **Purpose:** places work on the roadmap, shapes it into features and stories, writes the spec with the person, and checks that an item is ready to build.
- **Approved systems and tools:**
  - **Model:** judgement class for roadmap, stories and spec; build class for applying a spec to the backlog; routine class for the readiness check and document links.
  - **Tools:** `disallowedTools: Agent, WebFetch, WebSearch, NotebookEdit`. Every other tool of the session is still inherited, the shell, `Skill` and the account's connectors among them. No page tells it to start agents, use the web or edit notebooks. The denied tools are boundary B19.
  - **Skills and other systems:** `______` (project)
- **Access boundaries:**
  - **May write:** `docs/specs/`, the backlog.
  - **No design, no code:** **instruction only**.
  - B1 to B19 apply.
- **Escalation:** an open question stays open for the person; it never fills a gap with a default. It stops and reports when its task or class does not match its table.
- **Logging and audit:** the spec and the backlog in git; the report.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project). When it is not installed, the Coordinator writes the spec with the person (`docs/workflow.md`).

### 6. UX Designer (`ux-designer`, optional, for a product with an interface)

- **Owner:** `____________` (project)
- **Purpose:** maps the user journey, designs screens and states, writes the copy, owns the look of the design system, and reviews changes that build a new screen or message state.
- **Approved systems and tools:**
  - **Model:** judgement class for journey, screens, copy, the design system and reviews; build class for the write-up; routine class for the design index.
  - **Tools:** `disallowedTools: Agent, WebFetch, WebSearch, NotebookEdit`. Every other tool of the session is still inherited, the shell, `Skill` and the account's connectors among them. No page tells it to start agents, use the web or edit notebooks. The denied tools are boundary B19.
  - **Skills and other systems:** `______` (project)
- **Access boundaries:**
  - **May write:** the journey section of the design document, the design index.
  - **A review is reading only; finders fix nothing:** **instruction only** (B11).
  - B1 to B19 apply.
- **Escalation:** gives the person options to choose from. Layouts, new states and behaviour need the person's approval; a wording-only change does not. Review findings go to the Coordinator.
- **Logging and audit:** the design document in git; the review in `.work/<change>/`; the report.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project). When it is not installed, the Architect covers states and copy and the person reviews the look (`docs/workflow.md`).

### 7. Security Specialist (`security-specialist`, optional, for a sensitive product)

- **Owner:** `____________` (project)
- **Purpose:** a fixed step of every significant change: the security statement at the plan and the attack on the built change at its end. Also a security review of a surface no security rule covers, the look at a look-only change, the review of the deploy checklist, and a dependency audit with a scan for committed secrets. It finds and reports. It fixes nothing.
- **Approved systems and tools:**
  - **Model:** judgement class, except routine class for the audit and the scan.
  - **Tools:** `disallowedTools: Agent, WebFetch, WebSearch, NotebookEdit`. Every other tool of the session is still inherited, the shell, `Skill` and the account's connectors among them. No page tells it to start agents, use the web or edit notebooks. The denied tools are boundary B19.
  - **Skills and other systems:** `______` (project)
- **Access boundaries:**
  - **May write:** the plan's "Security statement" section, `docs/threat-checks.md`, the attack report and findings in `.work/<change>/`.
  - **A review is reading only; finders fix nothing:** **instruction only** (B11).
  - **"Never print, copy or commit a secret you find. Report its file and line":** **instruction only**. The scan for secrets reads files that B1 blocks only in part.
  - B1 to B19 apply.
- **Escalation:** findings go to the Coordinator, then to the Lead Developer's fix plan. After a fix it confirms its own High or Critical finding is closed.
- **Logging and audit:** the security statement in the plan, in git; the attack report with the exact input of what got through in `.work/<change>/`; the report.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project). When it is not installed, the Architect writes section 7 and the security statement, and the Lead Developer's reviews have a security section (`docs/workflow.md`).

### 8. Release and operations (`release-ops`, optional)

- **Owner:** `____________` (project)
- **Purpose:** runs the local environment, branches and worktrees, cleans up test resources, pushes and opens pull requests, merges a reviewed change that has a conflict, and later runs the deploys from the Architect's checklist.
- **Approved systems and tools:**
  - **Model:** routine class for the environment, branches and clean-up; build class for push, pull request, a merge with a conflict and deploys.
  - **Tools:** `disallowedTools: Agent, WebFetch, WebSearch, NotebookEdit`. Every other tool of the session is still inherited, the shell, `Skill` and the account's connectors among them. No page tells it to start agents, use the web or edit notebooks. The denied tools are boundary B19.
  - **Skills and other systems:** `______` (project). Of all the personas it uses the code host most.
- **Access boundaries:**
  - **"Never without the person's explicit yes: a command that deletes data or volumes, a force-push, a merge into the main branch, a production deploy":** **Enforced in part**, for what B6 covers, otherwise **instruction only** (B8, B9).
  - **"Never look for another command that does the same":** **instruction only**.
  - **"No production credentials in your environment" (DLV-09):** **instruction only**.
  - B1 to B19 apply. B12 and B13 matter most here.
- **Escalation:** the person's yes each time for the actions above. After two failed or poor routine runs the task goes one class up.
- **Logging and audit:** the pull request on the code host; commits; the report with links to what it opened.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project). When it is not installed, the Coordinator does the job, with the person's yes where `docs/session-management.md` asks for it (`docs/workflow.md`).

### 9. Product owner's assistant (`po-assistant`, optional)

- **Owner:** `____________` (project)
- **Purpose:** turns open decisions into plain questions with options and a recommendation, records the answers, writes the demo script, logs hand-check findings, and keeps the backlog statuses, the status report and the deferred-findings list current.
- **Approved systems and tools:**
  - **Model:** judgement class for questions, the demo script and hand-check findings; build class for recording answers and the status report; routine class for statuses and the deferred list.
  - **Tools:** `disallowedTools: Agent, WebFetch, WebSearch, NotebookEdit`. Every other tool of the session is still inherited, the shell, `Skill` and the account's connectors among them. No page tells it to start agents, use the web or edit notebooks. The denied tools are boundary B19.
  - **Skills and other systems:** `______` (project)
- **Access boundaries:**
  - **May write:** questions, answers as numbered decisions in the spec, the status report, backlog statuses, the deferred-findings list.
  - **"You prepare decisions. You never make one for the person, and you never accept work on their behalf":** **instruction only**.
  - B1 to B19 apply.
- **Escalation:** every decision goes to the person as a question. It stops and reports when its task or class does not match its table.
- **Logging and audit:** the recorded answers and the backlog in git; the status report; the report.
- **Change review triggers:** `______` (project)
- **Retirement criteria:** `______` (project). When it is not installed, the Coordinator does the job (`docs/workflow.md`).

### 10. Agents with no persona file

Four kinds of agent run with no persona file. They have no task table, so nothing makes them stop when a task does not fit.

| Agent | Started by | What the package says about it |
|---|---|---|
| The Coordinator | The person, as the main session | `docs/agent-management.md`, "The Coordinator" |
| The author of a package change | The Coordinator, as a fresh agent on the judgement class | `docs/agent-management.md`, "Changes to the shared packages" |
| The fresh reviewer of a package change | The Coordinator, before the package's owner approves the merge | The same section |
| An agent that a skill starts by itself | The skill, inside a session | `docs/agent-management.md`, "Skills": such a skill is used once per change at most, and the project says where |

- **Owner:** `____________` (project), for each of the four.
- **Purpose:**
  - The Coordinator classifies each change, picks the next work, dispatches a persona for each task with a written brief, checks each result, runs the full gate on each merged result before it is pushed, routes findings to the Lead Developer's fix plan and decisions to the person, keeps the progress ledger and writes the handover. It builds and reviews nothing beyond a trivial change.
  - The author of a package change writes one learning in general form, in a fresh clone outside the project, and opens a pull request. It never merges it.
  - The fresh reviewer checks that pull request.
  - A skill's own agents do what the skill says. Which skills may start agents: `______` (project).
- **Approved systems and tools:**
  - **Model:** the Coordinator runs on the build class while it coordinates building, and on the judgement class for refinement, plan questions and analysis. It checks its own model when a round starts. The author of a package change runs on the judgement class. For the reviewer and a skill's agents the package names no class: `______` (project).
  - **Tools:** every tool of the session. With no persona file there is no `tools` line.
  - **Skills and other systems:** the shared table. The Coordinator uses the code host for pushes and pull requests, and the package repository for a package change. `______` (project)
- **Access boundaries:**
  - **The Coordinator may write:** `HANDOVER.md`, the progress ledger in `.work/<change>/`, the backlog statuses, and a trivial change. Everything on the "asked first" list in `docs/session-management.md` waits for the person, unless the project widened that list in its own `CLAUDE.md`: **Enforced in part** (B3, B4, B6), otherwise **instruction only**. Pushing a branch is on the "done without asking" list; B7 says how the permission rule bears on it.
  - **The Coordinator builds and reviews nothing itself:** **instruction only**.
  - **The author of a package change works outside the project, writes no product, client or personal detail, and never merges:** **instruction only**.
  - B1 to B18 apply to all four where the guard runs. The guard runs only where it is registered: in the project's settings, or through the guardrails plugin when the plugin is enabled for the session. Whether it runs in a clone outside the project: `______` (project).
- **Escalation:** the Coordinator stops and asks the person for everything on the "asked first" list, for a finding still open after the fix ladder's third attempt, and before an unattended run. When a guardrail blocks, it proposes an exception with `/decision` and stops. The author and the reviewer of a package change report to the Coordinator; the package's owner approves the merge.
- **Logging and audit:** the handover, the backlog statuses, the progress ledger in `.work/<change>/`, the tokens used per change (`docs/token-management.md`, rule 12), and the Coordinator's commits and merges. A package change leaves its pull request, its review and the changelog entry in the package repository.
- **Change review triggers:** `______` (project). The Coordinator's rules change with a package update or with a dated line of the person in `CLAUDE.md`.
- **Retirement criteria:** `______` (project). A Coordinator session ends at an exit point (`docs/session-management.md`); that ends one session, not the role.
