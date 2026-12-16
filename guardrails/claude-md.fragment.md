## Guardrails

<!-- profile:start -->
Project profile: NOT SET. Do no design or code work yet. Ask the user to run `/project-setup`.
<!-- profile:end -->

Rules that always hold:

1. The tier's architecture ceiling is the default. A new service, broker, datastore, paid service or technology outside the approved list needs an accepted decision record (`/decision`) that names the signs from the decision guide.
2. Never read, print, log or commit secrets. Never put personal data in logs, errors or prompts.
3. Every remote call has a timeout. Every list is paginated. Every write a client may retry is idempotent.
4. A handler never talks to the database. The acting user and tenant come from the session, never from the request.
5. New behaviour ships with a test. Never skip, disable or weaken a check, a limit or a lint rule to get a pass.
6. Do not edit guardrail cards, hooks, settings, baselines or the set profile. If a rule is wrong for this project, propose an exception with `/decision` and stop.

Read only what the task needs:

| When | Read |
|---|---|
| Any change | `node scripts/guardrails.mjs list --stage <design or code> --area <PREFIX,...>` |
| Designing | `docs/guardrails/project-profile.md` |
| A number about users, load or modules is asked or has changed | `node scripts/guardrails.mjs size`. Write the number in `docs/guardrails/sizing.md` with its basis; never invent one, `unknown` is allowed |
| Choosing a pattern, a component or a data store | `node scripts/guardrails.mjs guide --area <PREFIX>` or `guide --search <word>` for the decisions, then `guide <name>`: the signs, what to try first, which option fits, with sources. `guide --rule <ID>` says what a rule rests on |
| A rule is unclear | The one card for that prefix in `docs/guardrails/` |
| Choosing technology or deviating | `docs/decisions/README.md` |

Area prefixes: BND boundaries and APIs, SCL scalability, PRF performance, REL reliability, SEC security, DAT data and privacy, OBS observability, DLV delivery, CST cost, GOV governance, ACC accessibility, AIG AI governance, COD code quality.

Do not read all the cards. Do not import them here.

<!-- commands:start -->
- Guardrail check: `node scripts/guardrails.mjs check`
- Guardrail report: `node scripts/guardrails.mjs report`
- Build: (set by /project-setup)
- Test: (set by /project-setup)
- Lint: (set by /project-setup)
<!-- commands:end -->

Skills: `/project-setup` once per project · `/decision <title>` · `/architecture-review <what changed>`
