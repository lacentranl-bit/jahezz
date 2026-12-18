# Changelog: way of working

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
