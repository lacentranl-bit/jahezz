# Changelog: way of working

## 0.10.0 (2026-12-25)

A handoff is a contract. A project's owner reviewed how its agents hand work to each other and decided, point by point, what each document must contain before the next agent starts. This release puts those decisions in general form. Most points existed somewhere already, as a line in a persona file or a template; what is new is one fixed list per document, each point with what fails it, checked at the gate the document already passes.

- **New page `docs/contracts.md`.** Thirteen contracts: the spec, the journey, the design, the test list, the plan, the security statement, the attack report, the build report, the task review, the verification report, the pull request, the product owner's assistant's documents, and the Coordinator's brief and handover. Each point says what fails it, so the gate's reader checks the same thing, and a script can check the form later. One invented example runs through the page.
- **The spec.** Each criterion has a fixed id (AC-1 …), is binary (one given, one when, one then), measurable, free of hedge words and of a short list of vague words. Five business failure kinds each get a criterion or "does not apply, because …". The person's confirmation goes in with its date. The spec template has the place for each.
- **The journey.** The design template gains section 1a, "Journey, states and copy": five states per screen with their copy in every language the product offers, the criterion each serves, exact values, the hand-check journeys, and the person's approval with a date. `docs/workflow.md` already put the journey "in the design doc"; now it has a place there.
- **A new stage, the test list.** After the design and before the plan, QA writes at least one test per criterion from the spec alone: the starting situation, the action and the exact expected result. The brief names the spec and nothing else. New template `docs/templates/test-list.md`, new task in `qa.md`. The plan takes every test of the list into a task.
- **The plan.** Every criterion, every test of the list and every technical failure of the design sits in a task (a Coverage table). Each task answers three reviewer checklists, one each for the Security Specialist, the Architect and the UX Designer, in place of a free judgement of risk. The security checklist is a map; the other two are triggers, and a yes calls that reviewer. The lines of the three lists are the project's: a project keeps them in a page of its own. The plan cannot be Approved without the Security Specialist's statement and the person's approval line with a date. A-High and UX tasks are now the ones whose checklist says yes.
- **The security step.** The Security Specialist becomes a fixed step of every significant change, not only of one with an S-High task: a security statement at the plan, before the person approves it, and an attack on the built change at its end. The specialist, not the Lead Developer, says "nothing new here". A trivial or standard change that touches a line of the security checklist becomes significant. The statement lives in a new section of the plan; section 7 of the design stays the Architect's.
- **Look-only changes.** A change of only colours, layout or sizes, made only in style files with no outside address in them, has no security step. Any other change that only changes the look of an interface keeps the security step until the project's own protections against the two dangers of the interface exist and are proven, and then skips it under four conditions. The project names its style files, its protections and its server files.
- **Two phases.** A significant change is planned with no branch, as plain documents. Its branch is created after the person approves the plan; each task is built in its builder's own worktree, reviewed, and then joins the branch, which is published as a safety copy each time. The pull request opens only at the end. No builder is started for a change whose plan is not approved. The stages are now eleven: 1 spec, 2 journey, 3 design, 4 test list, 5 plan, 6 analysis, 7 build, 8 review, 9 whole change (the whole-change review, the attack, QA), 10 merge, 11 accept.
- **Breaking attempts at every review.** The deciding project's owner chose that the task review's contract wins over the earlier light review. Every task with a hard rule gets the reviewer's own breaking attempts, at least one for each rule on its `Hard rules:` line, whatever its review class, a task with no class included. The light review keeps its other limits: it reads the change, checks that each rule has a test, runs the task's own tests, makes those attempts, and goes no further. `docs/contracts.md`, `docs/workflow.md` ("Depth by risk", "The light review") and `lead-developer.md` say the same.
- **How a level changes.** `docs/session-management.md` says how an action moves between "done without asking" and "asked first": only by the person's own words that name it, a one-time yes for one action, a standing change as a dated line in `CLAUDE.md` that quotes the person, and an exception record where the item is also a guardrail rule.
- The persona files carry the short form of their contract and point to the page. The class is checked twice, at the start and against the files really touched. `/design` and `/design-review` follow the new stages. The register's entries for QA, the Security Specialist, the Architect and the UX Designer follow their files, and boundaries B3 and B6 say what the guard of guardrails 0.16.0 adds: the local settings file, Claude Code's own settings and installed plugins in the home folder, and switching a plugin off from the shell.

For a project that updates: the persona files, the skills, `docs/workflow.md`, `docs/agent-management.md`, `docs/session-management.md`, `docs/contracts.md` and the templates change with the update. `docs/agent-register.md` is project-owned, so carry the four changed entries and boundaries B3 and B6 over by hand. Before the first plan under this version, the project writes its three reviewer checklists, its style files, its look-only protections and its server files in a page of its own and names it in `CLAUDE.md`. Plans approved before the update keep their form.

For the owner, decided here and not settled by the project's decisions:

- The contracts live in one new page and not in the persona files, so each rule has one home; a persona file carries the short form.
- The checklists' lines are left to the project, as the deciding project placed them. The package says what a line is for and where the answer goes.
- A yes on the security checklist does not change the S-High and S-Med rows yet; the rows keep their text.
- The test list is a build-class task, and lives beside the spec as `docs/specs/<feature>-tests.md`.
- When the Security Specialist is not installed, the Architect writes the security statement.
- The pull request's contract replaces the reference to a pull request template, which never existed. No template is added.
- Not resolved, for the owner: the builders' rules still say a builder commits and pushes its work at its threshold. The two-phase text says only that release and operations publishes the change's branch; it says nothing new about a builder's own branch.

## 0.9.2 (2026-12-24)

Follows guardrails 0.15.0, whose guard also covers git worktrees.

- `docs/agent-management.md`, "Parallel work": the guard protects the guardrail files in a lane's worktree as in the checkout, and a record that allows new technology is merged before the lane uses it.
- `docs/agent-register.md`: the page says which folders the guard covers, boundary B3 names the `.git` files and three older limits, and boundary B5 says whose tier and records count. The page is project-owned, so a project that installed it already compares its copy with the package's by hand.

## 0.9.1 (2026-12-23)

Follows guardrails 0.14.0, which widens the guard.

- `docs/agent-register.md`: the access boundaries B1 to B7 say what the guard and the permission rules now cover: both shells, `NotebookEdit`, git with its own options, the header of an accepted decision record, a failing or hung guard that blocks, and reads of secrets through deny rules on any path. B7 is marked enforced in part, as its rule does not see every form of a push. Boundary B19 is unchanged. The page is project-owned, so a project that installed it already compares its copy with the package's by hand.
- The shared installer, with `--update`, replaces the guard's entry in `.claude/settings.json` from an earlier version instead of adding a second one. The same file is in both packages.

## 0.9.0 (2026-12-23)

A tool limit for each persona. Until now only the Architect had a `tools` line. The other eight inherited every tool of the session: the web tools, the tool that starts further agents, notebook editing, and every connector and plugin of the user's account. An agent should have only the tools its job needs (OWASP LLM06:2025, "Minimize extensions"), and `docs/token-management.md`, rule 8, already says a persona file leaves out the tools that persona never uses.

- Eight persona files gain a `disallowedTools` line, a denylist. A tool is denied only when no page of the package tells that persona to use it. Every other tool of the session is still inherited.
- All eight deny `Agent` and `NotebookEdit`. Only the Coordinator starts agents, and no page mentions notebooks.
- The Business Analyst, the UX Designer, QA, the Security Specialist, release and operations, and the product owner's assistant also deny `WebFetch` and `WebSearch`. The Developer and the Lead Developer keep them: `docs/workflow.md` tells a builder to look things up ("Look it up") and to attack a guard with the first web answers ("Building a guard", line 6).
- No persona denies a shell, `Skill`, the file tools or the tool an agent reports with.
- The Architect's `tools` line is unchanged.
- The limit holds for the named tools only. A shell and any inherited connector are not covered, so past the named tools the limit rests on instruction.
- Every persona file gains one rule: when a task needs a tool the agent does not have, it stops and reports that to the Coordinator, and does not look for another way. A command that the project's `CLAUDE.md`, the plan or a checklist names for the task is not another way. `docs/agent-management.md` has a short section, "Tools per persona", that says the same.
- `docs/agent-register.md`: a new boundary, B19, the tools named on a persona's deny line or left out of the Architect's `tools` line, marked **Enforced in part**, with its known limit. Each persona's tools field says what is denied, that the rest is still inherited, and points to B19. The rows for the web and for connectors say what the package now does.

For a project that updates: the persona files change with the update, also as a plugin. `docs/agent-register.md` is project-owned, so a sync does not overwrite it: carry the new tools fields and boundary B19 over by hand. A project that needs a denied tool for a persona, for example a skill that starts agents of its own, or notebooks in the product, copies that persona file into `.claude/agents/` and changes the line there.

For the owner, decided here and not settled by the sources:

- A denylist and not an allowlist. The package cannot name a project's servers or skills, and an allowlist would take them away. A denylist lets a new tool through until someone lists it.
- The Security Specialist and release and operations lose the web tools, because no page tells them to use them. A dependency audit or a health check that needs a web page would need the tools back.
- Account connectors are not listed. They are better switched off in the project's settings.
- B19 is marked enforced in part, not enforced: a persona that keeps a shell or a connector can still reach what a denied tool would reach. That part rests on instruction.

## 0.8.0 (2026-12-23)

An agent register. A real project wrote one page that lists, for each agent, eight fields: named owner, purpose, approved systems and tools, access boundaries, escalation, logging and audit, change review triggers, and retirement criteria. This release ships that page in general form, so every project starts with it.

- New page `docs/agent-register.md`. One entry for each of the nine personas, and one for the agents with no persona file: the Coordinator, the author and the fresh reviewer of a package change, and an agent that a skill starts by itself. Shared sections hold what is the same for all: the systems, eighteen access boundaries, the records an agent leaves, and how a persona or a model changes.
- Every field the package can know is filled from its own files: the persona files' task tables and `tools` lines, `.claude/model-classes.json`, `docs/session-management.md` for what is asked first, and the guardrails' guard and settings for what is enforced. Each boundary is marked enforced (or enforced in part), signal only, instruction only, or no boundary in the package. Where the guard covers only part of an action, the page says what it covers, and that the rest rests on instruction.
- What only a project can know is a marked blank: the owner's name, the review dates, the versions checked, the project's systems and accounts, where records are kept and for how long, the change review triggers and the retirement criteria. The package sets no triggers and no retirement criteria. The page says so.
- The page sets no rule. Each rule keeps its home, and the page names it.
- The page is project-owned once installed (`metadata.projectOwned`), so a sync never overwrites the filled blanks.
- Links: a row in the `CLAUDE.md` block's reading table, a row in "Where each topic lives" in `docs/workflow.md`, one line in `docs/agent-management.md`, and the file lists in both READMEs.

For a project that updates: the `CLAUDE.md` block gains one row. Before you sync with `--update`, move every line of your own that sits between the package markers to directly below the section's end marker, as the 0.6.0 entry says. The new page is added, not overwritten. A project that already keeps a register of its own can keep it in place of the package's page, or carry its filled fields over and remove its copy.

For the owner, decided here and not settled by the sources:

- The version is 0.8.0, a minor step, because the release adds a page and a row in the `CLAUDE.md` block. The README names no rule for minor or patch.
- The page is project-owned, so the project's filled fields survive a sync. The cost: a later package change to the page reaches a project only by hand.
- The project's own register had a "Not covered today" note with a measure for several fields. The package page has a blank instead and proposes no measure.
- One tension is recorded, not resolved: the settings fragment asks before every `git push`, and `docs/session-management.md` lists pushing a branch as done without asking. Boundary B7 leaves the answer to the project.
- The page marks B4, B5 and B6 as enforced in part, from reading the guard's code, not from a test. It says what the guard covers and names no form that passes. The guardrails package is unchanged. Whether to close those limits is for its owner.

## 0.7.1 (2026-12-23)

Follow-up to 0.7.0, from an independent review of that release. The review judged it sound and listed points where two pages pulled against each other, or where one thing was said in several ways. This release says each once and brings the pages in line. Three lines are new wording and are marked.

- **The light review** is said once, in `docs/workflow.md`, "Review classes": the reviewer reads the change, checks that each rule on the task's `Hard rules:` line has a test, and runs the task's own tests. It runs no breakage tests. A task with no class gets it, except a task that builds or changes a guard, which keeps a sample of its breakage tests whatever its class. The class table, "Depth by risk" and the Lead Developer agree.
- **An escape** is a problem found later in a task's own change, inside the task review's scope or not. It is logged against that task's review. QA needs no knowledge of the task's plan lines to name one.
- **`/guardrail-check` runs before the merge into the main branch**, not before every merge. A task's merge into the change's branch does not use the skill: the Coordinator's full gate follows that merge, before the push. The skill still runs test and lint as before, once per change. The `CLAUDE.md` block changes in this one phrase.
- **One way to wait for free memory**, in `docs/agent-management.md`, "Parallel work": check before the build; under the brief's line, wait a fixed interval and check again; after the brief's limit, run anyway, one build at a time. It is the one wait the "No polling" rule allows, and token rule 1 says so. The Developer, the Lead Developer and QA point to it.
- **One word, "breakage test".** It is "also called a mutation" once, in "Keeping a review short". Every other page now says breakage test.
- **The breakage list**: each rule has at least one entry, and an entry whose test stays green is a gap the builder closes before hand-off. That line is now in its home and in the Lead Developer's builder section, not only in the Developer.
- **Brought in line**: the review-class marks decide who reviews and, for S-High, who builds. An S-High task is in no Developer's block (the plan template, "Fresh agents", the Lead Developer). The push of a task's merge follows the gate: the merge comes first, and the gate runs on the merged result (the Coordinator's row, "Done without asking", release and operations). QA's full runs always take every suite and the slow guard suites; only its other checks run just the suites the change affects. The Security Specialist's breakage tests run only the suite they concern, with no full gate.
- **New wording, for the package's owner to confirm.** The fix ladder's second attempt on a task a Lead Developer built goes to another Lead Developer, one who did not build it. The wait for free memory ends at the brief's limit, and the build then runs anyway. A kind of problem that two escapes brought back is kept in the review ledger, is carried into the next change's review briefs, and ends when a whole change finishes with no escape of that kind.

Correction to the 0.7.0 entry below: it names token rules 6 and 11. Rule 9 changed in 0.7.0 as well.

For a project that updates: the `CLAUDE.md` block changes in one phrase. Before you sync with `--update`, move every line of your own that sits between the package markers to directly below the section's end marker, as the 0.6.0 entry says. Say in the project's own `CLAUDE.md` the free-memory line, the waiting interval and the waiting limit for a build, so that a brief can name them.

## 0.7.0 (2026-12-23)

Keeping a review short, and fewer findings at the first review. Two learnings from a real project that works with the right-first-time steps of 0.6.0.

The reviews of single tasks were slow, and most of that time was builds, not reading: the full gate ran three times for each task, by the builder, the reviewer and the Coordinator, and each review round also hunted outside its task. And most tasks still had several blocking findings at their first review, most of one kind: a loosening of a guard that no test notices. This release gives a task's review a scope, gives each run one owner, and moves the breakage tests in front of the build.

Keeping a review short:

- `docs/workflow.md`, "Keeping a review short", under "Right first time". A task's review covers the rules on the task's `Hard rules:` line, each with its test and one breakage test; the task's acceptance and its `Known-bad cases:` line; and what its review class adds. Nothing else is hunted: the whole-change review and QA do that once. Something seen in passing gets one line on the deferred list, with no probe and no new round. A breach of a rule that always holds, in the change itself, still blocks. That changes what a task's review finds: a rule the plan leaves off the line is first checked at the whole-change review, so the plan's lines must be complete.
- "Test runs": the full gate is every check the project's pipeline runs. The Coordinator runs it once on the merged result, before it is pushed, and a red gate is not pushed. A reviewer does not repeat it, and runs a mutation against only the suite or test project it concerns. Before, the page named only QA's full run, once per change; that run stays.
- Slow guard suites, the ones that build a copy of the code to prove a guard, run in the full gate, the pipeline and QA's full run, not in the everyday test run. A test pins the pipeline's command that runs them, so they cannot drop out unseen.
- `docs/agent-management.md`: the Coordinator's list has the full gate; a review brief names the task's lines and its review class; builds take turns on a small machine, each lane checking the free memory before a build.
- `docs/token-management.md`: rules 6 and 11, and the sign "a review costs more than the build", follow.

Fewer findings at the first review:

- `docs/workflow.md`, "Fewer findings at the first review", under "Right first time". The breakage list comes first: before a task with a hard rule is built, the Lead Developer writes a `Breakage list:` line in the plan, each entry one change to the code or to the guard and the named test that must then fail. The builder runs every entry before hand-off and quotes the results in the Self-check. The review runs a sample again and may add probes inside its scope. The plan template has the line.
- Who builds: an S-High task is built on the judgement class, by a Lead Developer, and a fresh Lead Developer who did not build it reviews it. Every other task stays with the Developer. That changes who does what: the Lead Developer has a task row and a section for it, the Developer stops when a brief gives it an S-High task, and the fix ladder's first attempt names "the task's builder". Nothing else in the ladder changes. A Lead Developer who builds a task writes no ruling for it.
- Depth by risk: an S-High or an A-High task keeps a breakage test for each of its rules at the review; for the other classes the reviewer's sample is enough, and a task with no class gets the light review.
- Measuring what a review misses: the whole-change review and QA log each problem a task's review should have caught as an escape against that review, in the review ledger. After two escapes of one kind, a task's review covers that kind again: the Coordinator names it in the review briefs and tells the person. The number is in the threshold table of `docs/token-management.md`, and the step is under "Done without asking" in `docs/session-management.md`.
- Look it up: a builder confirms how a library or a tool behaves in its documentation before relying on it. With no lookup tool, the report says "own knowledge" and a test confirms the behaviour.

The Lead Developer, the Developer and QA carry both in their short form. The Lead Developer's review now separates a task's review, with its scope, from the review of the whole change, which keeps every active rule in the areas the change touches.

The `CLAUDE.md` block does not change.

For a project that updates: say in the project's own `CLAUDE.md` which command is the full gate, how much free memory a build needs, and which lookup tools a builder has. A project that keeps slow guard suites out of its everyday test command adds the test that pins the pipeline's command. A plan that is already approved gets its `Breakage list:` lines for the tasks not yet built. A project that already wrote a page of its own for these steps removes its copy after the sync, or keeps only what is its own decision.

## 0.6.0 (2026-12-22)

Right first time. In a real project, four tasks that built checks needed nine fix rounds between them, five of them in one task. No product code had switched a check off: the guards could be got round, each review found another way, and each fix closed only the ways it was told about. The cause sat in how the guards were specified and planned, not in how they were built. This release moves the reviewers' questions forward, to the plan, the brief and the builder, and limits the rounds.

- The `CLAUDE.md` block has "When a check fails": fix the code; the one exception COD-02 allows; every disguised form of switching a check off; and stop and report, also when you believe the check is wrong. The reading table has a row for "Right first time".
- `docs/workflow.md`, "Right first time": each task in the plan has `Hard rules:`, `Checklist:` and `Known-bad cases:` lines; the brief names them and has the builder read each rule's Check line before the first test; the builder's report has a Self-check; a fix plan for a guard never adds one more forbidden spelling; the reviewer re-runs a sample of the self-check.
- "Building a guard": eight lines for any test, lint rule, scan or list that checks other code, with the three kinds of test every guard needs: it works on its known-bad samples, it reaches the real target, and its reach cannot be widened unseen.
- "The realistic bar": which attacks a guard must survive (editor quick fixes, the first web answers, the rule's documented options, common accidents, every settings-file switch inside the repository, an unnoticed loosening of the guard), and which become a written known limit instead, with the layer that catches it. A switch-off that is in the change under review always blocks, whatever its form.
- "The cap on review rounds", beside the fix ladder: after two re-reviews the remaining Mediums and Lows are deferred, including a Medium that later work builds on, which goes on that task's `Known-bad cases:` line. That changes what blocks. A new realistic High or Critical goes to the person, who decides between one more round and, for a finding against a guardrail, an exception record (GOV-03). The ladder itself is unchanged. The number is in the threshold table of `docs/token-management.md`, and the case is under "Asked first". A value in a band the profile sets (guardrails COD-01) is not a review finding.
- The plan template, the Lead Developer and the Developer carry these in their short form.
- `docs/agent-management.md`: one mutation-heavy reviewer at a time on the machine, its builds one at a time with the build tool's long-lived worker processes off; two such runs at once stopped a session for low memory. A new section, "Changes to the shared packages": no persona owns them, so a fresh agent with no persona file proposes the learning as a pull request in general form, and a fresh reviewer checks it before it is merged.
- `docs/session-management.md` and the `CLAUDE.md` block: a project's standing permissions go outside the package markers, because a sync rewrites what lies between them.

These pages refer to the band and to the readings of COD-02 and DLV-10 in guardrails 0.13.0. Update both packages together.

For a project that updates: the `CLAUDE.md` block changes for the first time since 0.4.0. Before you sync, move every line of your own that sits between the package markers in `CLAUDE.md`: compare the section with the package's `claude-md.fragment.md`, move each line that is not in it to directly below the section's end marker, and commit that move. `--update` replaces the whole section, and `--dry-run` shows only that it differs. The `sync` commands and the README now say so. A project that already wrote "When a check fails" or a page of its own for these steps removes its copy after the sync, or keeps only what is its own decision.

## 0.5.4 (2026-12-18)

Setup comes before the business detail. In a real project, the sessions that chose the technology kept asking the person about document workflows, templates and what an approval means, while the person wanted only the essentials settled. `docs/workflow.md` gains a section: setup and technology decisions settle what the first piece of work cannot start without; a question about a business rule, a workflow, a screen, wording or a price is parked in the project's list of open questions (the product description the project keeps, or `docs/open-questions.md`); it is asked only when a setup choice turns on the answer and a wrong choice would be expensive to reverse; a choice that touches a parked question neither rules an answer out nor builds for it (GOV-08); and whoever writes the spec for that part starts from the parked questions. The Business Analyst reads that list before writing a spec. `docs/session-management.md` lists these questions as parked during setup.

Known limit: the exception is a judgement. In the same project a question that looked like business detail (whether partners may see each other's answers) changed the sign-in decision, which is why the exception names who may see whose data.

## 0.5.3 (2026-12-15)

The design template asks for the version check on records that several people or jobs can change (DAT-22), amounts with their type, currency and rounding step (DAT-23), where the version and inputs behind a calculated outcome are recorded (DAT-24), what the other environments use for data (DAT-21), the list of sensitive actions and the value an external account is recognised by (SEC-20, SEC-23), the actions that need a second person (SEC-24), how staff reach a customer's data (SEC-06), and what users are told about text they type into an AI feature (AIG-05).

## 0.5.2 (2026-12-14)

The design template asks for the work per request and the busiest share in the load estimate (SCL-16), the owner and confirmation point of each value shown from a copy (DAT-19), the comparison and rebuild of each derived copy (DAT-20), the order of degradation (REL-03), and the sign-in choices in the threat model (SEC-10, SEC-19, SEC-20, SEC-23).

## 0.5.1 (2026-12-13)

The workflow's accept stage includes a person's keyboard and screen-reader pass when screens changed (ACC-01). The session rules, the release and operations persona and the UX designer reflect that agents hold no production credentials (DLV-09) and that a clean automated accessibility scan is not proof. The README describes the plugin commands and the decision guide.

## 0.5.0 (2026-12-13)

- The Architect consults the guardrails' decision guide before choosing a pattern, a component or a data store, and may take an option on any tier when the project shows the signs for it.
- The design template records, per added component, the signs the project shows, what was tried first, the option chosen and the source keys.

## 0.4.0 (2026-12-13)

- The package is now also a Claude Code plugin: `.claude-plugin/plugin.json` replaces `manifest.json`, lists the nine persona files and depends on the guardrails plugin. The plugin-only `sync` command copies the project files into a project.
- `tools/install.mjs` installs this one package and is the same file in every package.
- `docs/agent-management.md` says how personas and commands are named when they come from a plugin.

## 0.3.1 (2026-12-13)

- The design doc template's section 2 has a line for the load estimate that guardrail SCL-16 asks for.

## 0.3.0 (2026-12-13)

- The model behind each class (judgement, build, routine) now lives in one project-owned file, `.claude/model-classes.json`, with one entry per source and an active source. The installer writes the `model:` line of every persona file from it, without `--update`.
- `docs/agent-management.md` no longer names a model. The Coordinator reads the file at the start of a session.

## 0.2.0 (2026-12-12)

- Nine personas, written product-neutral: architect, lead-developer, developer and qa as the core; business-analyst, ux-designer, security-specialist, release-ops and po-assistant as optional parts chosen at install time (`--with`).
- `reviewer` is replaced by `lead-developer`, which plans, analyses and reviews. Each review still runs in a fresh agent that did not write what it reviews.
- `qa` now verifies and reports and writes no tests; the Developer writes every test, test-first. "Finders fix nothing" applies to every reviewing persona.
- New: `docs/agent-management.md` (the Coordinator, model per task in three classes, the brief, fresh agents, parallel lanes), `docs/session-management.md` (exit points, the handover, what needs the person, unattended runs) and `docs/token-management.md` (thresholds and twelve rules).
- `docs/workflow.md` rewritten: ten stages with a plan and one analysis, review classes (S-High, S-Med, A-High, A-Med, UX), the review ledger, the three-attempt fix ladder, test runs.
- The handover is now `HANDOVER.md` in the project root: overwritten, under 60 lines, written only by the Coordinator, ignored by git. `docs/progress.md` is no longer part of the package. Agent reports go to `.work/<change>/`.
- New commands `/start-session` and `/handover`. `/design` now ends with the plan and its analysis.
- New templates: plan, handover. The design doc's section 10 is now an outline the plan is written from.

## 0.1.0 (2026-12-12)

- Separated from the guardrails package. Contains the four personas, the workflow, three commands, the templates and the progress file as they were.
- Took over the rule on capping automated agent runs and choosing the smallest adequate model.
