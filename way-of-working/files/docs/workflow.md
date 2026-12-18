# Way of working

How a change moves from an idea to accepted, merged code. The amount of process depends on the size and the risk of the change, so small work stays cheap and risky work gets a design.

Nothing here names a product, a technology or an operating system. Every command (test, lint, build, start, deploy) comes from the project's `CLAUDE.md`. The only tool assumed is git.

## Where each topic lives

One rule has one home. A persona file carries only the short form it needs while it works.

| Topic | Home |
|---|---|
| Stages, change classes, review classes, the fix ladder, test runs | This page |
| Personas, the Coordinator, dispatch, model per task, parallel work | `docs/agent-management.md` |
| Sessions, the handover, what needs the person, unattended runs | `docs/session-management.md` |
| Token rules and their thresholds | `docs/token-management.md` |
| Rules about the product: architecture, security, data, code quality | The guardrails (`docs/guardrails/`) |
| Decisions about this product | `docs/decisions/` and the project profile |

## Who does what

| Who | Kind | One job | Writes |
|---|---|---|---|
| The person | The product owner | Decides what is built, approves specs, designs and plans, merges into the main branch, accepts the result | Decisions |
| Coordinator | The main session | Classifies, dispatches, routes results, keeps the handover. Builds and reviews nothing beyond a trivial change | `HANDOVER.md` |
| Architect | Core persona | Designs before code, owns constraints and decision records | `docs/designs/`, `docs/decisions/` |
| Lead Developer | Core persona | Plans, analyses, reviews, writes fix plans, makes rulings | `docs/plans/`, review reports |
| Developer | Core persona | Builds test-first, one task at a time | Code and tests |
| QA | Core persona | Verifies once, at the end. Finds, fixes nothing | Verification report |
| Business Analyst | Optional persona | Shapes work into specs and stories | `docs/specs/`, the backlog |
| UX Designer | Optional persona, for a product with an interface | Journey, screens, states, copy, UX review | UX part of the design doc |
| Security Specialist | Optional persona, for sensitive products | Threat check, security review, probing | Section 7 of the design doc, findings |
| Release and operations | Optional persona | Environments, branches, pull requests, merges, deploys | Pull requests |
| Product owner's assistant | Optional persona | Plain questions, demo script, status | Questions, status report |

When an optional persona is not installed, its job does not disappear:

| Not installed | Who does the job |
|---|---|
| Business Analyst | The Coordinator writes the spec with the person |
| UX Designer | The Architect covers states and copy in the design; the person reviews the look |
| Security Specialist | The Architect writes section 7 of the design; the Lead Developer's review has a security section |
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
| Trivial | Text, styling, a configuration value, a dependency patch update, a fix inside one function with an existing test | Build, test, `/guardrail-check` |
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

## Step 2: the stages of a significant change

| Stage | Who | Output | Gate to pass |
|---|---|---|---|
| 1. Spec | Business Analyst with the person | `docs/specs/<feature>.md`: goal, users, acceptance criteria, out of scope | The person confirms the acceptance criteria |
| 2. Journey | UX Designer, only when a screen or a message changes | Journey, states and copy in the design doc | The person approves layouts, new states and behaviour |
| 3. Design | Architect | `docs/designs/<feature>.md` from the template | Every guardrail area answered: applied, not applicable, or exception |
| 4. Plan | Lead Developer | `docs/plans/<feature>.md`: tasks with files, tests, a Reuse line and a review class | Each hard rule in the design has a test in a task |
| 5. Analysis | One fresh analyst; the Security Specialist's threat check beside it when a task is S-High | One report, with every question for the person in one list | No open hard-rule finding. **The person approves the plan. No code before this** |
| 6. Build | Developer, a fresh one per block | Code and tests in small commits, with the failing run | The task's own tests pass, and `node scripts/guardrails.mjs check` |
| 7. Review | Lead Developer, plus the reviewers the task's class calls for | Findings and the fix plan | No blocking finding left open (the fix ladder below) |
| 8. Verify | QA, once per change | Verification report | Everything ran, and everything is green |
| 9. Merge | Release and operations opens the pull request; the person merges into the main branch | Merged change | The person's yes |
| 10. Accept | Product owner's assistant prepares the demo script; the person tries it. When screens changed, a person also goes through the main journeys with the keyboard alone and with a screen reader (ACC-01) | Accepted item, with the manual accessibility pass recorded | The person accepts against the acceptance criteria |

**Stage 5, one analysis.** A fresh agent that wrote neither the design nor the plan checks the spec, the design and the plan against each other, against the guardrails, and against the real code. It looks for a decision with no task, scope nobody asked for, steps that cannot work against the code, and terms named differently in different files. The analyst is the Architect when the plan's header says `Crosses modules: yes`, otherwise the Lead Developer. The findings and the person's answers are then applied in one pass. There is no second analysis round.

**Nobody fills a gap with a default.** A question nobody has answered stays open until the person answers it. The person sees every open question once in one list, then answers them one at a time.

**The Developer never changes the design silently.** When the plan and the code disagree, the Developer stops and the Lead Developer writes a ruling, with its cost if wrong. The person sees every ruling at the end.

## Review classes

The plan marks each task. The marks decide who reviews it, so that an expensive reviewer is used only where it finds something.

| Class | When | Review |
|---|---|---|
| **S-High** | Sign-in and sessions, access rights, tenant isolation, a migration run with elevated rights, deleting stored data, links sent in messages, data shown to another party, a new entry point | Lead Developer, checking each security rule's test and mutation. Security Specialist only for what the threat check did not foresee |
| **S-Med** | A sensitive area changed behind guards that already exist | Lead Developer, with the threat check's list |
| **A-High** | A new or changed decision record, a new library or piece of infrastructure, a change to the tenancy pattern, a shared helper, a contract other modules depend on | Architect beside the Lead Developer: once after the task's first piece, a light confirmation at its end |
| **A-Med** | An additive contract change, files another change also touches | Lead Developer checks the architecture rules |
| UX | A task that builds a new layout, a new state or new copy | UX Designer, reading only. Smaller screen and copy changes wait for the whole-change review |
| None | Everything else | Lead Developer only. A small task gets a light review, and two small tasks share one |

A class is added only with evidence: the file, the rule or the contract that makes it so.

**What blocks, and what waits.** Critical and High findings block the task, and so does a Medium that later tasks build on. A finding against a hard guardrail is at least High. Other Mediums and the Lows go on the deferred list, are fixed in one batch before the whole-change review, and are reported to the person.

**The review ledger.** Each finding is logged with its reviewer, its severity, and whether it was unique or also found by another reviewer. A problem found later is an **escape**, logged against the review that missed it. A reviewer type with no unique High or Medium over several changes gets a narrower trigger; a unique High or an escape widens it. This is how the cost of reviewing stays tied to what reviewing finds.

## The fix ladder

**Finders fix nothing.** Whoever finds a problem reports it and changes no file. Every fix, however small, follows the same loop, and climbs at most three attempts.

| Attempt | Who | What |
|---|---|---|
| Fix plan | Lead Developer, inside the review report | The cause, the files, the change, the test that must fail first |
| First | The task's Developer | Fixes every blocking finding in one round, test first. A fresh Lead Developer re-reviews; another finder confirms only its own High or Critical finding |
| Second | A Lead Developer builds the fix | When the same finding is still open, or the fix broke something. A fresh Lead Developer, who did not write it, reviews it |
| Third | A fresh Lead Developer writes the root cause first | Why two fixes missed it. The Architect gives input when the cause lies in the design. A fix is then built from it and reviewed fresh |
| After the third | The Coordinator asks the person | The task stops there |

A new finding that a re-review discovers is not a repeat: it gets its own first attempt.

## Test runs

- Each task runs only its own tests and the tests its change affects. The full suites run once per change, by QA, and once more before the merge only if code changed after that run.
- A green run means every file ran. Whoever runs a suite compares the number of files that ran with the number asked for.
- Every new test is seen failing before it passes, and the failing run is in the builder's report.
- In a fix round: write all the failing tests, see them fail once, make all the fixes, run once.
- Which kinds of test the project uses, and which journeys are critical, are the project's decisions: the profile and the delivery rules (`node scripts/guardrails.mjs list --area DLV`).

## When a guardrail blocks the work

1. Read the message. It names the rule and what to do instead.
2. Prefer the alternative the tier allows.
3. If the rule really does not fit this project, run `/decision` to propose an exception, then stop and let the person decide.
4. Never work around a block with a different command or a different file.
