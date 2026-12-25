# Way of working

How a change moves from an idea to accepted, merged code. The amount of process depends on the size and the risk of the change, so small work stays cheap and risky work gets a design.

Nothing here names a product, a technology or an operating system. Every command (test, lint, build, start, deploy) comes from the project's `CLAUDE.md`. The only tool assumed is git.

## Where each topic lives

One rule has one home. A persona file carries only the short form it needs while it works.

| Topic | Home |
|---|---|
| Stages, change classes, look-only changes, the security step, review classes, right first time, building a guard, keeping a review short, fewer findings at the first review, the review bar, the fix ladder and the cap on review rounds, test runs | This page |
| What each document handed from one agent to the next must contain: the handoff contracts, and the place of the three reviewer checklists | `docs/contracts.md` |
| Personas, the Coordinator, dispatch, model per task, parallel work | `docs/agent-management.md` |
| Each agent's owner, systems, boundaries and their status, records. A record, not a rule | `docs/agent-register.md` |
| Sessions, the handover, what needs the person, unattended runs | `docs/session-management.md` |
| Token rules and their thresholds | `docs/token-management.md` |
| Rules about the product: architecture, security, data, code quality | The guardrails (`docs/guardrails/`) |
| Decisions about this product | `docs/decisions/` and the project profile |

## Who does what

| Who | Kind | One job | Writes |
|---|---|---|---|
| The person | The product owner | Decides what is built, approves specs, designs and plans, merges into the main branch, accepts the result | Decisions |
| Coordinator | The main session | Classifies, dispatches, routes results, runs the full gate before a task's merge is pushed, keeps the handover. Builds and reviews nothing beyond a trivial change | `HANDOVER.md` |
| Architect | Core persona | Designs before code, owns constraints and decision records | `docs/designs/`, `docs/decisions/` |
| Lead Developer | Core persona | Plans, analyses, reviews, writes fix plans, makes rulings, builds the S-High tasks | `docs/plans/`, review reports, the code and tests of an S-High task |
| Developer | Core persona | Builds test-first, one task at a time | Code and tests |
| QA | Core persona | Writes the test list from the spec before the plan. Verifies once, at the end. Finds, fixes nothing | The test list, the verification report |
| Business Analyst | Optional persona | Shapes work into specs and stories | `docs/specs/`, the backlog |
| UX Designer | Optional persona, for a product with an interface | Journey, screens, states, copy, UX review | UX part of the design doc |
| Security Specialist | Optional persona, for sensitive products | A fixed step of every significant change: the security statement at the plan, the attack at the end ("The security step") | The security statement in the plan, the attack report, `docs/threat-checks.md` |
| Release and operations | Optional persona | Environments, branches, pull requests, merges, deploys | Pull requests |
| Product owner's assistant | Optional persona | Plain questions, demo script, status | Questions, status report |

When an optional persona is not installed, its job does not disappear:

| Not installed | Who does the job |
|---|---|
| Business Analyst | The Coordinator writes the spec with the person |
| UX Designer | The Architect covers states and copy in the design; the person reviews the look |
| Security Specialist | The Architect writes section 7 of the design and the security statement in the plan; the Lead Developer's reviews have a security section |
| Release and operations | The Coordinator, with the person's yes where the list in `docs/session-management.md` asks for it |
| Product owner's assistant | The Coordinator |

## Setup comes before the business detail

Project setup and the decisions that choose the technology settle only what the first piece of work cannot start without: the profile, the sizes, the stack, the hosting, sign-in, and the paid or outside services. How the product behaves for its users is settled later, in the spec, the journey and the design of the work it belongs to.

- **Parked, not asked.** During setup, a question about a business rule, a workflow, a screen, document wording, a price or a process with a customer is written to the project's list of open questions, with the part of the product it belongs to, and the setup goes on. The list lives in the product description the project keeps, or in `docs/open-questions.md` when it keeps none.
- **Asked only when a setup choice turns on it.** The question is asked now when the choice would come out differently with the answer and a wrong choice would be expensive to reverse. Who may see whose data is such a question when sign-in or the separation of customers is chosen. The question names the choice that depends on it.
- **Not ruled out, and not built.** Where a choice touches a parked question, the choice does not rule an answer out. Nothing is added for it either (GOV-08).
- **Brought back at the spec.** Whoever writes the spec for a part of the product starts from the parked questions for that part. The person sees them once, in one list, then answers them one at a time.

## Step 1: classify the change

The Coordinator classifies before anything else. When in doubt, go one class up.

| Class | It is this when | Flow |
|---|---|---|
| Trivial | Text, styling, a configuration value, a dependency patch update, a fix inside one function with an existing test. A change to what a user interface shows follows "Look-only changes" below | Build, test, `/guardrail-check` |
| Standard | New behaviour inside an existing module, with none of the triggers below | Short spec, build test-first, one Lead Developer review, QA verification, `/guardrail-check` |
| Significant | Any trigger below | All the stages in step 2 |

Triggers that make a change significant:

- a new module, domain, service, deployable or background worker, or a new dependency between modules
- a new external dependency, third-party service or paid plan
- a new or changed public API contract
- a new table, a personal-data field, or a change to how tenants are separated
- a change to login, permissions, entitlements or anything involving money
- a new use of an AI model in the product
- anything that needs a new decision record
- a line of the project's security checklist (`docs/contracts.md`, "The three reviewer checklists"): a small change that touches one becomes a significant change. A look-only change follows its own rule below

The class is checked twice: at the start, and at the end against the files the change really touched. A change called trivial or standard that touched a file the project lists as a server file, or a line of the security checklist, goes back to be classified again.

### Look-only changes

A change that only changes the look of a user interface carries risks of its own: text a user typed can end up run as page code, and personal data can end up kept in the browser. A clean run of the normal tests does not show either. So:

1. **Style only: no security step.** A change of only colours, layout or sizes, made only in the style files, has no security step. Two conditions: only style files changed, the files that hold colours, sizes and layout and nothing else; and no style file names an address of another site. It asks of the build that styles live in their own files, apart from the page code. The project names its style files. A change of wording is not style only, and neither is a layout that hides something: that is for the UX Designer's review.
2. **Any other look-only change keeps the security step** until the project's look-only protections exist and are proven. The project names those protections, in its own page, for the dangers above. Until then the change gets the Security Specialist's look, and it does not become a significant change for that. Once they exist and are proven, the change skips the security step when all four conditions hold:
   1. only user-interface files changed;
   2. no server file changed;
   3. no change to what the server offers;
   4. no new package.

A change marked "style only" or "look only" that breaks one of its conditions is classified again.

## Step 2: the stages of a significant change

A significant change has two phases. Each document passes its gate only when it meets its contract (`docs/contracts.md`).

**Phase 1, planning. No branch exists.** Only documents are written, as plain files in the documents folders.

| Stage | Who | Output | Gate to pass |
|---|---|---|---|
| 1. Spec | Business Analyst with the person | `docs/specs/<feature>.md`: goal, users, acceptance criteria with fixed ids, out of scope | The person confirms the acceptance criteria, with a date |
| 2. Journey | UX Designer, only when a screen or a message changes | The journey section of the design doc: journey, states and copy | The person approves layouts, new states and behaviour, with a date, before the plan is approved |
| 3. Design | Architect | `docs/designs/<feature>.md` from the template | Every criterion mentioned; every guardrail area answered: applied, not applicable, or exception |
| 4. Test list | QA, from the spec and nothing else | `docs/specs/<feature>-tests.md`: at least one test per criterion | Every criterion has a test; saved before the first code |
| 5. Plan | Lead Developer, with the Security Specialist's statement | `docs/plans/<feature>.md`: tasks with files, tests, a Reuse line, a review class, the answers of the three reviewer checklists, the Hard rules, Checklist and Known-bad cases lines, and the Breakage list of a task with a hard rule ("Right first time") | Every criterion, every test of the list and every technical failure of the design sits in a task; each hard rule in the design has a test in a task; the security statement is in the plan |
| 6. Analysis | One fresh analyst | One report, with every question for the person in one list | No open hard-rule finding. **The person approves the plan, with a date. No branch and no code before this** |

**Phase 2, development. One local branch for the change.**

| Stage | Who | Output | Gate to pass |
|---|---|---|---|
| 7. Build | Developer, a fresh one per block. A Lead Developer for an S-High task ("Fewer findings at the first review") | The branch is created after the plan is approved, and the approved documents are its first content. Each task is built in its builder's own copy (a worktree), never in the main checkout: code and tests in small commits, with the failing run and the Self-check | The task's own tests pass, and `node scripts/guardrails.mjs check` |
| 8. Review | Lead Developer, plus the reviewers the task's class and its checklists call for, inside the task's scope ("Keeping a review short") | Findings and the fix plan | No blocking finding left open (the fix ladder and the cap on review rounds below). Then the task joins the change's branch, and the full gate is green on the merged result before it is pushed ("Test runs"). Release and operations publishes the branch each time a reviewed task joins it, as a safety copy |
| 9. Whole change | Lead Developer (the whole-change review), Security Specialist (the attack), QA (the verification), once per change | Their three reports | No blocking finding open; everything ran, and everything is green |
| 10. Merge | Release and operations opens the pull request, only now; the person merges into the main branch, or the Coordinator where the project's `CLAUDE.md` allows it | Merged change | The pull request meets its contract, and the person's yes or the project's written permission |
| 11. Accept | Product owner's assistant prepares the demo script; the person tries it. When screens changed, a person also goes through the main journeys with the keyboard alone and with a screen reader (ACC-01) | Accepted item, with the manual accessibility pass recorded | The person accepts against the acceptance criteria |

**No builder before an approved plan.** No builder is started for a change whose plan the person has not approved.

**Stage 4, the test list.** QA writes it from the spec alone, so the tests come from what was asked and not from the code that answers it. The Coordinator's brief names the spec and nothing else. Technical failure tests come later, from the design, named by the Lead Developer in the plan.

**Stage 6, one analysis.** A fresh agent that wrote neither the design nor the plan checks the spec, the design and the plan against each other, against the guardrails, and against the real code. It looks for a decision with no task, scope nobody asked for, steps that cannot work against the code, and terms named differently in different files. The analyst is the Architect when the plan's header says `Crosses modules: yes`, otherwise the Lead Developer. The findings and the person's answers are then applied in one pass. There is no second analysis round.

**Nobody fills a gap with a default.** A question nobody has answered stays open until the person answers it. The person sees every open question once in one list, then answers them one at a time.

**The builder never changes the design silently.** When the plan and the code disagree, the builder stops and the Lead Developer writes a ruling, with its cost if wrong. A Lead Developer who builds a task writes no ruling for it. The person sees every ruling at the end.

### The security step

The Security Specialist is a fixed step of every significant change, not only of one with a sensitive task.

1. It runs at the plan, before the person approves it, and at the end, to attack what was built. Its two documents have contracts (`docs/contracts.md`, "The security statement" and "The attack report").
2. The plan's security checklist tells the specialist where to look. The specialist decides how deep it goes.
3. The specialist, not the Lead Developer, says "nothing new here".
4. A trivial or standard change that touches a line of the security checklist becomes a significant change ("Step 1"). A look-only change follows "Look-only changes".

## Right first time

Most rework is a review finding something the plan, the brief or the builder could have asked first. A check that can be got round is found again in every round, and a fix that closes only the ways it was told about leaves the next one open. So the reviewer's questions move forward. A standard change has no plan, so its brief carries the three lines.

1. **The plan** (Lead Developer). Each task has three lines, and a fourth when it has a hard rule:
   - `Hard rules:` the IDs that `node scripts/guardrails.mjs list --stage code --area <areas>` gives for the task's files, each with the test that proves it. A rule ID goes in a test's name or trait, or a pipeline step's name, only where that test proves it (DLV-10).
   - `Checklist:` "When a check fails" (`CLAUDE.md`) for every task. "Building a guard" below as well when the task builds or changes a check, with its three kinds of test named for each guard.
   - `Known-bad cases:` what the first review will try, written before any code. For a guard: line 6 of "Building a guard", made concrete for that tool. For product code: the plan's Review focus cases. And every open finding an earlier review routed to this task, by its ID. A routed finding that is not written down gets lost, and comes back as a later task's blocking finding.
   - `Breakage list:` for a task whose `Hard rules:` line names a rule, written before any code. For each rule: at least one change to the code or to the guard, and the named test that must then fail ("Fewer findings at the first review").
2. **The brief** (Coordinator). The Read line names the task's three lines and its breakage list, "When a check fails", and "Building a guard" when it applies. The brief says: "Before the first test, run `node scripts/guardrails.mjs list --stage code --area <areas>` and read each rule's Check line."
3. **The self-check** (the builder). Before hand-off, the report has a `Self-check` section:
   - each known-bad case run, with its result;
   - each entry of the breakage list run, each making its named test fail;
   - for a guard, the attacks of line 6 of "Building a guard" on the real code, each failing a test;
   - the diff searched for the forms in line 3 of "When a check fails": none, apart from size-rule exceptions with their COD-02 reason and samples in a listed fixture folder;
   - each rule ID in the diff backed by a test that proves it;
   - what is still not caught, written in the guard's known limits.
4. **The fix plan** (Lead Developer). "Building a guard" binds it too. A fix for a guard never adds one more forbidden spelling; it asks what the tool really sees.
5. **The review** (Lead Developer). The reviewer re-runs a sample of the self-check and of the breakage list, then probes beyond them, inside the task's scope ("Keeping a review short") and up to the realistic bar ("Review classes"). A task with no class gets the light review instead, unless it builds or changes a guard ("Review classes").

### Building a guard

A guard is any test, lint rule, analyser setting, scan or list that checks other code. Follow these lines whenever you build or change one.

1. Test the outcome, not the spelling. Never add a list of forbidden forms; if forms must be listed, list the few allowed ones and refuse the rest.
2. Known-bad first: a sample for each rule and each branch of it, and a known-bad control for the guard's own detection, so a guard that reports nothing fails.
3. Reach the real code: run the same rule on the real target, with the set taken from the tool (the solution or project files, the build tool's evaluated settings, the registrations, the database catalog), never a folder list kept by hand. Add a positive control that names one real member.
4. Make widening visible: check every severity, threshold, skip, exemption and allowed list by its effect on the real target, or by the value the tool really uses; otherwise pin it by exact equality. Each named exception must name something that exists.
5. Decide skips by what the tool makes (a compiler-made name, a migration tool's exact output files), never by a name, folder pattern, comment or attribute a person can type.
6. Attack it before hand-off: the editor's suppress quick fixes, the first web answers for "disable warning X", a settings file in a sub-folder, an imported or linked file, a generated-code mark, and a loosening of your own rule. Each must fail a test; list the results in your report.
7. Write what is still not caught in the guard's known limits, one file the plan names, in plain words, with the layer that catches it instead (review, pipeline, hook).
8. If the plan's acceptance asks only for tests on a sample, say so and add the test on the real target anyway.

Lines 2, 3 and 4 are the three kinds of test every guard needs: the rule works on its known-bad samples, it reaches the real target, and its reach cannot be widened unseen (GOV-05).

### Keeping a review short

A slow review is mostly builds, not reading. When the builder, the reviewer and the Coordinator each run the full gate, a task pays for it three times. A reviewer who hunts through the whole change repeats what the end of the change does once. So a task's review has a scope, and each run has one owner.

**What a task's review covers.**
- **The task's rules.** The guardrail rules on the task's `Hard rules:` line. Each is checked against its test and one breakage test, also called a mutation: a change that must make that test fail. The plan lists the breakage tests, the builder runs them all, and the review runs them again as deep as the task's class asks ("Fewer findings at the first review").
- **The task's acceptance,** and its `Known-bad cases:` line.
- **The task's review class.** What its row under "Review classes" adds, and no more.
- **The bar.** Inside this scope the realistic bar applies as before.
- **Nothing else is hunted.** The reviewer does not probe rules of other areas, other tasks' code or the change as a whole. The whole-change review and QA do that, once.
- **Seen in passing.** Something outside the scope gets one line on the deferred list, with no probe and no new round.
- **One exception.** A breach, in the change itself, of a rule that always holds (the list in `CLAUDE.md`) is reported and blocks, whichever rules the task names: a secret or personal data in a log, for example, or a check switched off.

The plan's lines are the scope, so they must be complete. A rule the `Hard rules:` line leaves out is first checked at the whole-change review.

**Who runs what.**
- **The builder** runs the task's own tests and the tests the change affects ("Test runs").
- **The reviewer** does not repeat the full gate. A breakage test runs against only the suite or test project it concerns. The report names each command and quotes its result.
- **The Coordinator** runs the full gate once on the merged result, before it is pushed. A red gate is not pushed ("Test runs").
- **Slow guard suites** run in the full gate, the pipeline and QA's full run, not in the everyday test run ("Test runs").
- **Builds take turns** on a small machine: each lane checks the free memory before a build, and waits the one way `docs/agent-management.md` names ("Parallel work").

### Fewer findings at the first review

The steps above do not empty the first review. Most of what it still finds is of one kind: a loosening of the code or of a guard that no test notices. A reviewer finds it by making the change and seeing every test stay green. So that work moves forward as well, and the riskiest tasks are built on the judgement class.

- **The breakage list comes first.** Before a task with a hard rule is built, the Lead Developer writes its `Breakage list:` line in the plan. Each entry is one change to the code or to the guard, and the named test that must then fail. Each rule has at least one entry. The builder runs every entry before hand-off and quotes each result in the Self-check. An entry whose test stays green is a gap: the builder closes it before hand-off. The review runs the list again as deep as the task's class asks ("Depth by risk" below), and may add probes of its own inside its scope ("Keeping a review short").
- **Who builds.** An S-High task is built on the judgement class, by a Lead Developer, as the fix ladder's second attempt already is. A fresh Lead Developer who did not build it reviews it. Every other task stays with the Developer, on the build class.
- **Depth by risk.** Every task with a hard rule gets at least one breaking attempt by the reviewer for each rule on its `Hard rules:` line, whatever its review class, a task with no class included (`docs/contracts.md`, "The task review", point 3). Beyond that, how deep a task's review goes follows its review class ("Review classes"). A task with a class also gets the reviewer's sample of the self-check and of the breakage list, and probes up to the realistic bar. A task with no class gets the light review, which stops at those breaking attempts. A task that builds or changes a guard keeps a sample of its breakage tests, whatever its class.
- **Measuring what a review misses.** A narrow review is right only while it misses little. A problem found later in a task's own change is an escape of that task's review, inside the review's scope or not. Two escapes of one kind widen the scope for that kind again ("The review ledger").
- **Look it up.** A builder confirms how a library or a tool behaves in its documentation before relying on it. With no lookup tool, the report says "own knowledge" and a test confirms the behaviour.

## Review classes

The plan marks each task. The marks decide who reviews it and, for an S-High task, who builds it, so that an expensive reviewer or builder is used only where the risk asks for it.

| Class | When | Review |
|---|---|---|
| **S-High** | Sign-in and sessions, access rights, tenant isolation, a migration run with elevated rights, deleting stored data, links sent in messages, data shown to another party, a new entry point | A Lead Developer builds the task. A fresh Lead Developer who did not build it reviews it, checking each security rule's test and breakage test. The Security Specialist's own review of the task only for what its statement did not foresee; its statement and its attack come as for every significant change ("The security step") |
| **S-Med** | A sensitive area changed behind guards that already exist | Lead Developer, with the security statement's rules |
| **A-High** | A yes on a line of the Architect's checklist (`docs/contracts.md`, "The three reviewer checklists") | Architect beside the Lead Developer: once after the task's first piece, a light confirmation at its end |
| **A-Med** | An additive contract change, files another change also touches | Lead Developer checks the architecture rules |
| UX | A yes on a line of the UX Designer's checklist | UX Designer, reading only. Smaller screen and copy changes wait for the whole-change review |
| None | Everything else | Lead Developer only, with the light review below. Two small tasks share one |

A class is added only with evidence: the file, the rule or the contract that makes it so. For A-High and UX the evidence is the task's answer on the checklist.

**The light review.** A task with no class gets it. The reviewer reads the change, checks that each rule on the task's `Hard rules:` line has a test, runs the task's own tests, and makes at least one breaking attempt of its own for each rule on that line, named with the test that failed (`docs/contracts.md`, "The task review", point 3). It goes no further: no sample of the self-check and no probes beyond those attempts. Where the task has a breakage list, the builder ran every entry. One exception: a task that builds or changes a guard keeps a sample of its breakage tests at the review, whatever its class ("Building a guard").

**What blocks, and what waits.** Critical and High findings block the task, and so does a Medium that later tasks build on, until the cap on review rounds applies. A finding against a hard guardrail is at least High. Other Mediums and the Lows go on the deferred list, are fixed in one batch before the whole-change review, and are reported to the person. A value inside a band the profile sets (COD-01) is not a finding: the reviewer reads its count and may comment, and a comment alone never makes a round. What a task's reviewer sees outside the task's scope is not a finding of that review either. It gets one line on the deferred list, with no probe, unless it is a breach of a rule that always holds in the change itself ("Keeping a review short").

**The realistic bar.** A miss, or a way round a check, of one of these kinds is realistic. It blocks at the severity above:
- what an editor writes on a quick fix, such as "Suppress" or "Configure severity", or a placeholder or the rule's title as the reason;
- the first web answers to "disable warning X";
- options documented on the rule's own page;
- common accidents: a nested settings file, pasted generated code, a linked shared file, a copied project file;
- any loosening of the guard's own code that no test notices.

Outside the bar, and with no new round: forms that no editor writes and no common answer gives (an odd spacing of a directive, an alias of a suppression attribute), and switches outside the repository (the command line, an environment variable, a file above the repository). Each gets one line in the guard's known limits, naming the layer that catches it instead: the pipeline, review or a hook. A settings-file switch inside the repository is always inside the bar, also one that only one build configuration reads, such as a release-only setting: COD-02 keeps settings-file forms out of production code.

The bar decides only which attacks a guard must survive. A switch-off that is in the change under review always blocks, whatever its form (the Lead Developer's check 6).

**The review ledger.** Each finding is logged with its reviewer, its severity, and whether it was unique or also found by another reviewer. A problem found later is an **escape**, logged against the review that missed it. A reviewer type with no unique High or Medium over several changes gets a narrower trigger; a unique High or an escape widens it. This is how the cost of reviewing stays tied to what reviewing finds.

The scope of a task's review is measured the same way. A problem found later in a task's own change is an escape of that task's review, whether it lay inside the review's scope or not. It is logged against that review, with its kind. The whole-change review and QA name the task and the kind in their reports, and need no knowledge of the task's lines for that. After two escapes of one kind (`docs/token-management.md`), a task's review covers that kind again. The kinds brought back are kept in the review ledger. The Coordinator names each in every review brief, and tells the person. A kind is carried into the next change's review briefs, and ends when a whole change finishes with no escape of that kind.

## The fix ladder

**Finders fix nothing.** Whoever finds a problem reports it and changes no file. Every fix, however small, follows the same loop, and climbs at most three attempts.

| Attempt | Who | What |
|---|---|---|
| Fix plan | Lead Developer, inside the review report | The cause, the files, the change, the test that must fail first |
| First | The task's builder | Fixes every blocking finding in one round, test first. A fresh Lead Developer re-reviews; another finder confirms only its own High or Critical finding |
| Second | A Lead Developer builds the fix. When a Lead Developer built the task, another one, who did not build it | When the same finding is still open, or the fix broke something. A fresh Lead Developer, who did not write it, reviews it |
| Third | A fresh Lead Developer writes the root cause first | Why two fixes missed it. The Architect gives input when the cause lies in the design. A fix is then built from it and reviewed fresh |
| After the third | The Coordinator asks the person | The task stops there |

A new finding that a re-review discovers is not a repeat: it gets its own first attempt.

**The cap on review rounds.** The ladder limits the attempts on one finding. The cap limits the rounds of one task, which new findings would otherwise keep open.
- A re-review checks the fixes, re-runs the earlier probes, and hunts only in code the fix changed.
- After two re-reviews (`docs/token-management.md`), when only Medium-or-lower findings remain, or variants of a closed class that fall outside the realistic bar, the task is approved. The findings go to the deferred list, and the variants outside the bar to the guard's known limits. A Medium that later work builds on no longer blocks then: it names the task that must close it first, and goes on that task's `Known-bad cases:` line.
- A new realistic High or Critical found in the second re-review or later does not start another round by itself. It goes to the person, through the Coordinator, who decides: one more round, or, for a finding against a guardrail, an exception record (GOV-03) with its compensating measure and expiry date. A known limit with a date serves only a finding against no guardrail, because nothing checks its expiry.
- Before that point a new finding gets its first attempt as the ladder says. The ladder still holds throughout: a blocking finding that stays open climbs to its third attempt, then goes to the person.

## Test runs

- Each task runs only its own tests and the tests its change affects. What a reviewer runs is in "Keeping a review short".
- **The full gate** is every check the project's pipeline runs: the build, lint, types, every test suite with the slow ones, and `node scripts/guardrails.mjs check`. The Coordinator runs it once on the merged result, the feature branch with the reviewed task in it, before that branch is pushed, and reads only its summary (`docs/token-management.md`, rule 2). A red gate is not pushed: the failure goes to the Lead Developer's fix plan as a finding.
- QA runs the full suites once per change, and once more before the merge only if code changed after that run.
- **Slow guard suites.** A suite that builds a copy of the code to prove a guard is slow. It runs in the full gate, in the pipeline and in QA's full run, not in the everyday test run. That moves it and skips nothing (DLV-01): a test pins the pipeline's command that runs it, so it cannot drop out unseen ("Building a guard", line 4).
- A green run means every file ran. Whoever runs a suite compares the number of files that ran with the number asked for.
- Every new test is seen failing before it passes, and the failing run is in the builder's report.
- In a fix round: write all the failing tests, see them fail once, make all the fixes, run once.
- Which kinds of test the project uses, and which journeys are critical, are the project's decisions: the profile and the delivery rules (`node scripts/guardrails.mjs list --area DLV`).

## When a guardrail blocks the work

1. Read the message. It names the rule and what to do instead.
2. Prefer the alternative the tier allows.
3. If the rule really does not fit this project, run `/decision` to propose an exception, then stop and let the person decide.
4. Never work around a block with a different command or a different file.
5. A failing check is not a block to work around either: "When a check fails" in `CLAUDE.md` says what to do.
