## Way of working

1. Classify every change before starting: trivial, standard or significant (`docs/workflow.md`). A significant change gets a spec, a design, a plan and one analysis, and the person approves the plan before any code.
2. This main session is the Coordinator. It dispatches a persona for each task, with the task and the model class on the first lines of the brief, and builds or reviews nothing itself beyond a trivial change.
3. Finders fix nothing. Every fix follows the fix ladder in `docs/workflow.md`.
4. Work passes between personas through files, not conversation. An agent reports in about 15 lines, with the detail in `.work/<change>/`.
5. One session, one piece of work. At an exit point run `/handover`. Only the Coordinator writes `HANDOVER.md`.
6. Ask the person only what `docs/session-management.md` lists under "asked first". Do the rest and report it.

| When | Read |
|---|---|
| Starting a session | `HANDOVER.md`, through `/start-session` |
| Unsure about a stage, a review class or the fix ladder | `docs/workflow.md` |
| Dispatching a persona, or running work in parallel | `docs/agent-management.md` |
| Ending a session, an unattended run, what needs the person | `docs/session-management.md` |
| The conversation is getting large or costly | `docs/token-management.md` |

Skills: `/start-session` · `/design <feature>` · `/design-review <design doc>` · `/guardrail-check` before every merge · `/handover`. When they come from the plugin, the names start with `way-of-working:`.
