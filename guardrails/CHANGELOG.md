# Changelog: guardrails

## 0.9.0 (2026-12-14)

Three outside case studies were checked against the guardrails: a search and pricing design in the style of Airbnb (System Designer), a video on designing an authentication system, and an article on authentication and authorization techniques. Where a case contradicted a standard, the standard was followed: the video's advice to keep a token in the browser's local storage and its description of signing as encryption are recorded with the source and not used.

Seven new rules, 160 in all:

- **DAT-19** An estimate never becomes a commitment (every scale).
- **DAT-20** A derived copy can be rebuilt and is checked against its source (M and L, or component `derived-copy`).
- **SEC-19** A session is unguessable, renewed, limited in time and ended on the server (every scale).
- **SEC-20** Privileged accounts sign in with a second factor; every user at high assurance (every scale).
- **SEC-21** A self-contained token is verified strictly and trusted briefly (L, or component `token`).
- **SEC-22** Sign-in gives nothing away and resists guessing (every scale).
- **SEC-23** Sign-in is not home-made (every scale).

Nine rules sharpened: a freshness signal where a path reads a copy or consumes events (OBS-02); work per request, peak factor and the busiest share in the numbers (SCL-16); an order of degradation and a switch without a deploy (REL-03); predictive models in the AI records, evaluation and signals (AIG-03, AIG-06, AIG-14); a partial or changed state on screens (ACC-07); no token in the browser's storage (SEC-10).

Decision guide: ten new entries, 103 in all (`session-lifecycle`, `multi-factor`, `token-verification`, `login-hardening`, `access-model`, `estimate-or-authority`, `derived-copies`, `staged-search`, `degradation-order`, `predictive-models`), and `sign-in` now rests on OWASP guidance and RFC 8725 instead of course material. Eleven new sources, 173 in all. By basis: 138 rules on published sources, 4 on course material only, 18 on this package's own proposal.

Profile: two new components (`token`, `derived-copy`) and three sign-in targets (`session-idle-timeout`, `session-absolute-timeout`, `failed-sign-in-limit`) with defaults per assurance. Short rule files, the architecture test guide and the worked example follow the cards.

Known limits: the version applied, the reconciliation and the freshness signal for derived copies rest on course material. The limit of failed sign-in attempts is this package's proposal. Fairness checks per group for predictive models were not researched and are not in the rules.

## 0.8.2 (2026-12-13)

The short rule files carry the sharpened rules: the manual accessibility pass (ACC-01, `ui.md`), validation of generated configuration (REL-09, `code.md`), private repositories and no production credentials for the agent (SEC-01 and DLV-09, `infra.md`). The architecture test guide has the checks for REL-09 and SEC-09. The READMEs describe the decision guide, the update path and where the rules come from.

## 0.8.1 (2026-12-13)

Eight rules sharpened by the evidence gathered for the decision guide: manual keyboard and screen-reader checks before a release (ACC-01), generated configuration validated like user input (REL-09), no production credentials in the agent's environment (DLV-09), Argon2id and the OWASP minimum settings for passwords (SEC-09), RFC 9457 as the default error envelope (BND-04), an export job for whole sets (BND-06), the load-test multiples marked as this package's proposal (SCL-04), and private repositories named as no exception for secrets (SEC-01). Each card's Why line now points to its guide entry.

## 0.8.0 (2026-12-13)

The guardrails now help to decide, and rules follow the situation as well as the scale.

- **Decision guide** in `docs/guardrails/guides/`: 93 entries across all thirteen areas. Each gives the signs of a situation, what to try first, the options and the case each fits, when not to, the usual answer per scale, and the rules that then apply. Every entry cites published sources (162 in `guides/sources.md`: case studies, incidents, laws and rulings, studies, sizing guides, project standards and tool defaults, reference guidance) and states how strong the evidence is. `node scripts/guardrails.mjs guide` reads it.
- **Course options**: 22 entries also carry the options and trade-offs from the System Designer lessons, marked as course material. A figure from a lesson is marked as its illustration.
- **Every rule is named by a decision.** `guide --rule <ID>` shows what one rule rests on, and `guide --coverage` groups all rules: 131 on published sources, 4 on course material only, 18 on this package's own proposal (named on an entry's `Own proposal` line). `check` fails when a rule has no decision.
- **A benchmark for small, medium and large**, derived from published sizing guides and case studies, replaces the earlier thresholds, which were this package's own proposals. Assurance is tied to the OWASP verification levels.
- **Components**: a rule can carry a `Component` line. A project that runs that component, by its profile or by an accepted decision record, gets the rule on any scale. Sixteen existing rules carry one.
- Two new rules: an inbound gateway carries shared concerns only (BND-16), and calls to an outside service go through one place (BND-17).
- The always-loaded rule about the architecture ceiling now says that the ceiling is a default and what a decision record must name.
- Known limits: a rule named by a sourced entry is not proven by it, and the thresholds remain a choice. Laws are quoted, not interpreted. The sources were read through extracted summaries of each page. The complexity limit of 10 is cited through a vendor's page; the original publication was not read.

## 0.7.0 (2026-12-13)

- The package is now also a Claude Code plugin: `.claude-plugin/plugin.json` replaces `manifest.json` and holds the version, `hooks/hooks.json` registers the guard, and the plugin-only `sync` command copies the project files into a project.
- `tools/install.mjs` installs this one package and is the same file in every package. `--plugin` copies only the project's own files, and `--repo` writes the marketplace and the plugin into the project's settings.
- The guard also protects the plugin's own files when it runs from a plugin.
- `/project-setup` says what to do when the project files are not there yet.

## 0.6.0 (2026-12-13)

Five rules and three sharpened ones, from a coverage check against a sixteen-part system design course.

- Every tier: a backup survives whatever destroys the original (REL-12): separate location, locked against deletion, encrypted, stored files included.
- Tier M and L: a scheduled job runs once across instances (SCL-15), a design states its numbers (SCL-16), automatic scaling has a floor, a ceiling and a real signal (SCL-17). An operation across several systems says how it ends (DAT-18) also applies with assurance high.
- Sharpened: an index is added for a query that exists (SCL-06), a cache is never the only copy (SCL-07), a job is marked done only after its work is committed (BND-09).
- Left out on purpose: product internals, consensus algorithms, storage hardware, big-data tools.

## 0.5.0 (2026-12-13)

Seventeen rules from a coverage check against database scaling, proxies, content delivery, file storage, message brokers and event-driven design. Each is set to the tiers where it earns its place.

- Every tier: a shared cache never holds a private response (SCL-12), a failing job is parked where someone sees it (REL-10), one entry point and no trust in forged caller headers (SEC-15), a destination check before the server fetches a supplied address (SEC-16), private file storage and server-side upload checks (SEC-18).
- Tier M and L: stale reads from a copy are listed (SCL-08), partitioning on a measurement (SCL-09), versioned and purgeable edge content (SCL-13), code at the edge is a deployable (SCL-14), rehearsed failover (REL-11), events as contracts (BND-14), the messaging shape before the product (BND-15), event sourcing by decision (DAT-17). A record that owns every stored file (DAT-16) also applies with assurance high.
- Tier L: sharding as a last step (SCL-10), one writer unless conflicts are designed (SCL-11). One controlled exit for outbound traffic (SEC-17) also applies with assurance high.
- The profile's tier table has rows for scaling the database, content delivery and outbound calls. The worked example has five more questions. The short rule files carry the new code-stage rules. The hook asks for a decision before sharding middleware on tier S and M.

## 0.4.1 (2026-12-12)

- `/project-setup` no longer writes to a progress file. That file belonged to the way of working, which this package never refers to.

## 0.4.0 (2026-12-12)

- Split from the way of working. This package no longer contains personas, workflow or model rules. The rule on capping agent runs moved to the way-of-working package.
- New area 13, code quality (COD-01 to COD-11): size limits as hard lint with numbers in the profile, exceptions with a written reason, no silent catch, and the review principles (one job, one rule in one place, the plain way, nothing before it is needed, search before you write).
- Existing code bases: a ratchet (GOV-09, `ratchet` command) holds a count of findings that may only fall.
- `report` command: rules active, checks in place, exceptions, decisions waiting, baselines.
- `check` now fails on a rule ID that no card defines.
- Sharpened from Lacentra's service-desk project: scoped tenant handle and two barriers (SEC-03), access declared in the contract and a negative access test (SEC-02), one permission list for API and interface (SEC-14), breaking-change gate in the pipeline (BND-07, now hard), test inventory (DLV-01), tests on guard configuration (GOV-05), gateways for outside systems (DAT-15).

## 0.3.0 (2026-12-12)

- Layers and tiers (BND-12, BND-13, DAT-15), retrieval and agent rules (AIG-10 to AIG-14), corrected AIG-04.

## 0.2.0 (2026-12-12)

- Two dials (scale and assurance), fifth flag (entitlements), ten rules from the first gap check, worked example.

## 0.1.0 (2026-12-12)

- First version: twelve areas, one tier, hook, script.
