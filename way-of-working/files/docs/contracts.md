# Handoff contracts

A handoff is a contract. Each document that passes from one agent to the next has a fixed list of what it must contain. The list is checked at the gate the document already passes (`docs/workflow.md`, "Step 2"), before the next agent starts. Today the next agent, the reviewer or the person checks it by reading. "Fails when" says what fails the check, so every reader checks the same thing, and a script can check the same later.

A contract checks the form and the links between documents. Whether the content is right stays with the person's confirmation and the reviews.

One invented example runs through this page. The feature: "a manager gets an email with a secure link when both parties have submitted". Criterion AC-1: given both parties have submitted, when the second one submits, then the manager gets one email with one secure link. Criterion AC-2: given a manager of another tenant, when they open that link, then they see "not found". Security rule SR-1: a link that was used once no longer works.

## 1. The spec (Business Analyst)

`docs/specs/<feature>.md` from `docs/templates/spec.md`. The person confirms its acceptance criteria.

1. Each criterion is binary and testable: AC-1 is one email, one link. *Fails when:* a part of "given, when, then" is missing, there is more than one "then", or a hedge word stands in the criterion ("should", "where possible", "and/or", "etc.").
2. Each criterion is measurable. *Fails when:* a quality word has no number and unit beside it.
3. No vague words. *Fails when:* a word of the list stands in a criterion: fast, easy, secure, user-friendly, appropriate, and their equivalents in every language the project writes specs in.
4. Failure paths are included. *Fails when:* one of these five business failure kinds names no criterion and no "does not apply, because …":
   1. wrong or missing input;
   2. a person without the right;
   3. a person from another tenant (AC-2);
   4. the same action done twice;
   5. the action in the wrong state or too late.
5. Technical failures, such as an outside service that does not answer or a page that is too large, are not in the spec. The design names them, and the plan gives them tests.
6. Each criterion has a fixed id (AC-1, AC-2 …), never renumbered or reused, and the spec carries the person's confirmation with a date.

## 2. The journey, states and copy (UX Designer)

The journey section of the design doc (`docs/templates/design-doc.md`, section 1a), when a screen or a message changes.

1. Every screen lists its five states: empty, loading, error, success, no permission. Each has its copy or "does not apply, because …". *Fails when:* a state has neither copy nor "does not apply, because …".
2. Each screen and state names the criterion it serves, and each failure criterion has an error or no-permission state (AC-2 gets a "not found" state). *Fails when:* a criterion a user sees appears on no screen, or a failure criterion has no error or no-permission state.
3. Every piece of copy exists in every language the product offers. *Fails when:* a state has copy in fewer languages than the product offers.
4. Tokens, sizes and copy are exact values. An approved design has no "to be decided". *Fails when:* "to be decided" is left in an approved design.
5. The journeys for the hand check with the keyboard and a screen reader are listed (ACC-01). *Fails when:* the list is missing or empty.
6. The person's approval with a date, for layouts, new states and behaviour, before the plan is approved. Wording alone needs no approval. *Fails when:* the approval line is missing when the plan is approved.

## 3. The design (Architect)

`docs/designs/<feature>.md` from `docs/templates/design-doc.md`.

1. Every criterion of the spec is mentioned in the design. *Fails when:* a criterion id of the spec appears nowhere in the design.
2. For each outside dependency: how long we wait, how often we try again, what the user sees meanwhile (section 6). *Fails when:* one of these three answers is empty.
3. Each guardrail area has one of three answers: applied; not applicable, because …; exception, with its decision record (section 8). *Fails when:* an area has no answer, or "not applicable" has no reason.
4. Each hard rule has a test named (section 9). *Fails when:* such a rule has no test name beside it.
5. No new part without the problem it solves today (section 3). *Fails when:* the reason for a new part is empty.
6. Each new piece of data has one owning module (sections 3 and 5). *Fails when:* new data has no owner, or the owner is not one of the project's modules.
7. No open question is left when the design is Approved (section 11). *Fails when:* the design is marked Approved while a question has no answer from the person.

## 4. The test list (QA, before the plan)

`docs/specs/<feature>-tests.md` from `docs/templates/test-list.md`. QA reads the spec and nothing else: not the design, not the plan, not the code.

1. At least one test per criterion, with the criterion's id in its name (AC-1, AC-2). *Fails when:* a criterion has no test in the list.
2. Per test: the starting situation, the action, the exact expected result. *Fails when:* the starting situation, the action or the expected result of a test is empty.
3. No test names a criterion the spec does not have. *Fails when:* a test names a criterion the spec does not have.
4. The list is saved before the first code of the change. *Fails when:* the list was saved after the first code of the change.

Technical failure tests are not written here. They come from the design, and the Lead Developer names them in the plan. The list is fixed once the build starts. It changes only when the person changes a criterion.

## 5. The plan (Lead Developer)

`docs/plans/<feature>.md` from `docs/templates/plan.md`.

1. Every criterion, every test of QA's list and every technical failure of the design sits in a task. *Fails when:* a criterion, a test of QA's list or a technical failure of the design appears in no task.
2. Each task names files and tests. *Fails when:* a task has no files or no tests.
3. Each hard rule has its test and a breakage list. *Fails when:* a task names such a rule without a test or without a breakage list.
4. Each task names what to reuse, with paths. *Fails when:* the reuse line is empty or a path in it does not exist.
5. Each task carries the answers of the three reviewer checklists (below), not a free judgement of risk. *Fails when:* a checklist line has no answer, or a task answers "no" where its files show otherwise, or the plan is marked Approved with no statement of the Security Specialist. A plan cannot be Approved without that statement.
6. Each task says what it depends on. *Fails when:* a task depends on a task that does not exist.
7. The person's approval with a date, before any code. *Fails when:* the plan is marked Approved without the person's approval line.

### The three reviewer checklists

The plan carries one checklist for each of three reviewers: the Security Specialist, the Architect and the UX Designer. Each task answers every line yes or no. A yes tells that reviewer where to look.

- **The security checklist is a map.** It tells the Security Specialist which task touches which line, and whether the protection is new or exists already. It does not decide whether the specialist comes: the specialist comes to every significant change (`docs/workflow.md`, "The security step").
- **The Architect's and the UX Designer's checklists are triggers.** A yes calls that reviewer for that task. A yes costs one review by that reviewer.

The lines of the three checklists are the project's. It keeps them in one page of its own and names that page in its `CLAUDE.md`. The plan template has the place for the answers.

## 6. The security statement (Security Specialist, at the plan)

In the plan's "Security statement" section, before the person approves the plan.

1. A statement for every significant change: a list of dangers, or "nothing new here" naming the existing protections and their tests. *Fails when:* a plan is marked Approved with no statement.
2. At least one danger for every checklist line the plan marks as a new protection. *Fails when:* a checklist line marked as a new protection has no danger listed.
3. Each danger is a numbered security rule with a test, placed in a task. Example: SR-1, a link that was used once no longer works. *Fails when:* a rule has no test, or its test sits in no task.
4. Each rule says which change must make its test fail. *Fails when:* a rule has no line saying which change must make its test fail.

## 7. The attack report (Security Specialist, at the end)

In `.work/<change>/`, after the tasks are built and reviewed.

1. Every security rule was attacked, with the result. *Fails when:* a rule has no result of the attack.
2. Every rule has a test that ran and passed and names it. *Fails when:* a rule has no passing test that names it.
3. What got through is reported with the exact input. The specialist fixes nothing. *Fails when:* a finding has no exact input written with it.
4. What it learned goes on the standing list of known dangers, `docs/threat-checks.md`. *Fails when:* the report has a serious finding and the standing list has no new line.

## 8. The build report (Developer, or the Lead Developer who builds an S-High task)

**The code.** Points 1 to 5 are the checks of the project's pipeline. Point 6 is judged by the reviewer.

1. It builds without warnings. *Fails when:* the build shows one warning.
2. Format and lint are clean. *Fails when:* the formatter or the style check would change or flag a line.
3. Functions and files are small. *Fails when:* a function or a file is over the limit and has no written reason of the allowed kind (COD-02).
4. Each piece is in its layer and module. *Fails when:* a piece reaches into a layer or a module it may not use.
5. No secret, no personal data in a log, no dropped error. *Fails when:* a key or password in the code, personal data in a log line, or a caught and ignored error is found.
6. One job per function, logic apart from display, one rule in one place, the plain way, nothing before it is needed. No script: the reviewer judges.

**The tests.**

1. Test first. The failing and the passing run are in the report. *Fails when:* the report shows no failing run for a test the task names.
2. Every named test exists, passes and carries its id (AC-n, SR-n, or the rule ID of a hard rule). *Fails when:* a named test is missing or has no id.
3. Every line of the breakage list is tried, with the result quoted. *Fails when:* a breakage line has no result in the report.
4. No test is removed or skipped. *Fails when:* a test that passed before is now missing or skipped without a line the person approved.

**The report.**

1. Only the files the task names, or a reason. *Fails when:* a file was changed that the task does not name and the report gives no reason.
2. The reuse check. *Fails when:* the reuse part is missing.
3. What it could not verify. The builder stops when the plan is wrong. *Fails when:* the "could not verify" line is missing.

## 9. The task review (Lead Developer)

1. A verdict: `Verdict: Approved` or `Verdict: Changes needed`. *Fails when:* the review ends without a verdict.
2. A written answer to each of the six checks of the persona file ("Check, in this order"). *Fails when:* one of the six has no answer.
3. The reviewer's own breaking attempts, at least one for each rule on the task's `Hard rules:` line, named with the tests that failed, whatever the task's review class, a task with no class included. *Fails when:* a rule on a task's `Hard rules:` line has no breaking attempt by the reviewer.
4. Each finding is complete: severity, rule, file and line. A blocking one has a fix plan that names the test that must fail first. *Fails when:* a blocking finding has no fix plan, or the fix plan names no test.
5. "Approved" cannot stand with a blocking finding open. *Fails when:* the verdict is "Approved" while a blocking finding is open.
6. The reviewer changed no file and did not build the task. *Fails when:* files were changed during the review, or the reviewer built the task.
7. What it could not verify. *Fails when:* the "could not verify" line is missing.

## 10. The verification report (QA, at the end)

1. Every check of the pipeline ran, with counts. *Fails when:* fewer test files ran than were asked for.
2. Every test on the list ran and passed. *Fails when:* a criterion has no test that ran and passed.
3. Each hard rule has a passing test that names it, the technical failure tests from the design among them. *Fails when:* a hard rule has no passing test that names it.
4. No test that passed before is missing or skipped without a line the person approved. *Fails when:* a test that passed last time is missing or skipped without a line the person approved.
5. The report says what it could not check. *Fails when:* the "could not check" line is missing.

## 11. The pull request (Release and operations)

1. What, why, which item, which tests. *Fails when:* what, why, the item or the tests is empty.
2. The proof by name: the Lead Developer's verdict per task, the whole-change review, the Security Specialist's attack report, QA's report. *Fails when:* one of the named proofs is missing.
3. Every report names the version of the code it checked, and that is the version being merged. *Fails when:* a report checked an older version of the code than the one in the pull request.
4. Every check is green on that version. *Fails when:* a step is red or did not run.
5. Up to date with the main branch, no conflict mark left, resolved files listed and their tests run again. *Fails when:* the branch is behind the main branch or a conflict mark is left in a file.
6. No rewritten history after the reviews, no deleted data, no deploy. *Fails when:* the branch's history was rewritten after the reviews.

Limit: nothing on this page stops the merge itself. That needs a check the agents do not run themselves.

## 12. The demo script, the questions and the status report (Product owner's assistant)

**The demo script.**

1. A step for every acceptance criterion, with its id. *Fails when:* a criterion has no step.
2. The failure criteria too, with test accounts prepared. *Fails when:* a failure criterion has no step.
3. The exact expected result per step, taken from the criterion's "then". *Fails when:* a step has no expected result.
4. How to start: the address and the test accounts, invented data only. *Fails when:* the "how to start" part is empty.
5. The person's result is recorded per step. A finding is sorted as a bug, a new request or already planned, and never goes straight to a build. *Fails when:* the change is marked Accepted while a step has no result from the person.

**Questions to the person:** a concrete example, the options, a recommendation, plain words, no bare codes. The answer is recorded as a quote with its date. *Fails when:* a recorded answer has no date or no quote.

**The status report:** merged, waiting on a review, waiting on the person, each with its evidence. *Fails when:* an item is called "merged" and no merge exists for it.

## 13. The brief and the handover (Coordinator)

1. Every task goes out as a brief with the seven fixed lines (`docs/agent-management.md`, "The brief"). *Fails when:* a line of the seven is missing from a brief.
2. The Read line matches the persona's contract. For QA's test list it is the spec and nothing else. *Fails when:* the brief for QA's test list names the design or a code file.
3. The reviewer is fresh and never the builder. The Architect and the UX Designer are called when their checklist says yes. The Security Specialist is called at every significant change. *Fails when:* the plan says yes for a reviewer and no review by that persona exists.
4. A merged task has a builder and a separate reviewer on record. *Fails when:* a merged task has no builder and no separate reviewer on record.
5. Every choice taken on a persona's recommendation, every deviation and every failed or skipped step is told to the person. *Fails when:* the handover misses the section for decisions or the one for what is left.
6. A handover at every stop. *Fails when:* a session ended with changes and no new handover.

Limit: the Coordinator runs its own checks. Its real check is one it does not run alone: a check outside the machine, a protected main branch, a record it does not write by itself.
