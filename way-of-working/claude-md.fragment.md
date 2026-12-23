## Way of working

1. Classify every change before starting: trivial, standard or significant (`docs/workflow.md`). A significant change gets a spec, a design, a plan and one analysis, and the person approves the plan before any code.
2. This main session is the Coordinator. It dispatches a persona for each task, with the task and the model class on the first lines of the brief, and builds or reviews nothing itself beyond a trivial change. Changes to the shared packages are the one task with no persona (`docs/agent-management.md`).
3. Finders fix nothing. Every fix follows the fix ladder in `docs/workflow.md`.
4. Work passes between personas through files, not conversation. An agent reports in about 15 lines, with the detail in `.work/<change>/`.
5. One session, one piece of work. At an exit point run `/handover`. Only the Coordinator writes `HANDOVER.md`.
6. Ask the person only what `docs/session-management.md` lists under "asked first". Do the rest and report it. A project widens that list outside the package markers in this file, because a sync rewrites what lies between them.

| When | Read |
|---|---|
| Starting a session | `HANDOVER.md`, through `/start-session` |
| Unsure about a stage, a review class or the fix ladder | `docs/workflow.md` |
| Writing a plan, a brief, a fix plan or a review; building or reviewing a check | `docs/workflow.md`, "Right first time" |
| Dispatching a persona, or running work in parallel | `docs/agent-management.md` |
| Who owns an agent, what it can reach, what is enforced | `docs/agent-register.md` |
| Ending a session, an unattended run, what needs the person | `docs/session-management.md` |
| The conversation is getting large or costly | `docs/token-management.md` |

Skills: `/start-session` · `/design <feature>` · `/design-review <design doc>` · `/guardrail-check` before the merge into the main branch · `/handover`. When they come from the plugin, the names start with `way-of-working:`.

### When a check fails

1. Fix the code. Never change a check, its settings or its lists to turn a red run green.
2. The allowed exceptions are COD-02's: for a size rule only, a disable comment on its line, member or file whose reason starts `framework shape:` or `long by nature:` and says what; and a test sample that breaks a rule on purpose, in a fixture folder on the project's pinned list. A rule's title, a placeholder or "hard to split" is not a reason. A value inside a band the profile sets needs no comment (COD-01).
3. Anything else that makes a check see less is switching it off, however harmless it looks: an editor's "Suppress" or "Configure severity" quick fix; a pragma, suppression attribute, lint comment or lint configuration comment for another rule; a build setting that drops warnings or lowers a severity or analysis level; a skip or a loosened limit; a generated-code mark on hand-written code; a settings file in a sub-folder; a wider exemption, folder or allowed list.
4. This holds when you believe the check is wrong, and when a test sample must break a rule on purpose but no listed fixture folder takes it.
5. Then stop and report the check, the file and line, the message and your reason. Change nothing to get past it.
6. The person decides. An exception that should last goes through `/decision`.
