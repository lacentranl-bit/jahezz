# Project profile

This page decides which guardrails apply to this project. It is filled in once by `/project-setup` and changed afterwards only by a person (see GOV-05). The lines under "Profile values" are read by the guardrail script and the hook, so keep the `- key: value` form.

Three dials and five flags decide which rules are active:

- **Scale** (`tier`: S, M or L) is about load. It sets the architecture ceiling and switches on the rules that only matter at size.
- **Application size** (`application-size`: S, M or L) is about how much there is to build. It switches on the rules about the structure of the code, and nothing else. A large application with little load is `tier: S` with `application-size: L`.
- **Assurance** (`assurance`: standard or high) is about what is at stake. High switches on the stricter security, privacy, AI and testing rules even on a small product.
- **Flags** say what kind of product it is. Each `yes` switches on a group of rules.

## Profile values

- product: ?
- tier: ?
- application-size: ?
- assurance: ?
- ui: ?
- ai: ?
- multi-tenant: ?
- personal-data: ?
- entitlements: ?
- components: none
- regions: ?
- languages: ?
- stack: ?
- architecture-style: ?
- layering: ?
- data-access: ?
- codebase: ?
- approved-tech: ?
- licence-allowlist: ?
- cost-unit: ?

## Targets

Start from the defaults below and change a number only with a reason. A target that is still a guess is listed under `provisional` with the date it will be revisited. A value nobody knows yet is written as `unknown`, never invented. An unknown holds a decision back only when going ahead would be expensive to reverse.

The numbers behind the two sizes (users, request rate, modules, integrations, tested capacity) are kept in `sizing.md`, each with its basis and, for an estimate, the date it is looked at again. That page may be kept up to date by anyone, an agent included. It never switches a rule on or off: `node scripts/guardrails.mjs size` compares it with this profile, and a different size is a decision for a person.

- availability: ?
- p95-interactive-ms: ?
- p99-interactive-ms: ?
- recovery-point: ?
- recovery-time: ?
- peak-concurrent-users-now: ?
- peak-concurrent-users-target: ?
- load-test-multiple: ?
- restore-drill-interval: ?
- deleted-record-retention: ?
- session-idle-timeout: ?
- session-absolute-timeout: ?
- failed-sign-in-limit: ?
- monthly-cost-ceiling-prod: ?
- monthly-cost-ceiling-nonprod: ?
- provisional: ?

## Code size limits

Defaults for every project, whatever its scale tier (COD-01). Change a number only with a reason, for example a more verbose language. Where the numbers come from, and which of them are this package's own proposal: `node scripts/guardrails.mjs guide size-limits`.

- max-function-lines: 50
- max-complexity: 10
- max-nesting-depth: 3
- max-parameters: 3
- max-file-lines: 300
- max-injected-services: 6

**A band (optional, COD-01).** Without it, each limit is one number. A person may add lines directly below the six above, in the same `- key: value` form, with nothing after the value: `fail-above-function-lines`, `fail-above-complexity` and `fail-above-file-lines`, each the edge for its limit as a whole number; and `band-share-per-module`, the largest share of a module's functions, and of its files, that may lie in the band, as a whole per cent with `%` after it. There is no default: the person chooses each number. An edge without `band-share-per-module` is invalid, because a band needs its cap.

With an edge, a value above the target and at most the edge passes and is counted, and a value above the edge fails. The cap always allows at least one function and one file per module. An edge is never below its target, and a project's check fails closed when a line it reads is missing or not a number. Nesting, parameters and injected services have no band: one more is a large step, and guard clauses, one named object or a smaller class fix it. Write the reason in a plain sentence below the lines. The sources give complexity up to 15 for projects with strong practices; the edges for lines are a project's choice (`node scripts/guardrails.mjs guide size-limits`).

`codebase` above is `new` or `existing`. A new code base meets the hard rules from the first day. An existing one records its current findings as a baseline that may only fall (GOV-09).

## Growth trigger

Build for the load expected now. Write down the events that mean the scale tier or the architecture must be reviewed, so growth is planned and not discovered.

- growth-trigger: ?

Typical triggers: a second customer organisation signs, peak concurrent users pass a stated number, a critical path misses its budget twice in a month, a second team starts working on the product, the module map grows past the range of the application size.

A trigger starts a review, not a rebuild, and it works in both directions: usage that stays well below the forecast is a reason to look again at what was built for it (GOV-10).

## Critical paths

List the three to five user journeys that must work. Budgets and end-to-end tests attach to these.

1. ?

## Module map

One line per domain or module. "Depends on" lists the modules it may call. Dependencies run one way (BND-10), and nothing depends on an optional module (BND-11).

| Module | What it owns | Optional? | Depends on | Layers merged? |
|---|---|---|---|---|
| ? | ? | ? | ? | ? |

## Choosing layers and tiers

Three questions, each with a default and the conditions that change it. The answers go in `architecture-style`, `layering` and `data-access`, and in decision record 0001.

| Question | Default | Choose differently when |
|---|---|---|
| Logical layers or physical tiers? | Logical layers inside one application. Only the database runs separately | A layer must scale separately, must sit in a different security zone, or is released by a different team |
| Strict or relaxed layering? | Strict for every write. With assurance high or multi-tenant, strict throughout | Simple read-only screens with no tenant or permission logic may use relaxed, as long as they still pass through tenant scoping |
| Which layers? | Presentation, application, domain, data access, and the database | A layer that would only pass calls through is merged in a trivial module, and the module map says so |

For `data-access`, record the tool (a full mapper, a query builder or plain queries). Whatever the answers, dependencies point towards the domain (BND-12), handlers never talk to the database (BND-13), and the data access layer is the only code that does (DAT-15).

## Choosing the flags

| Flag | Set to yes when |
|---|---|
| ui | People use the product through screens |
| ai | The product itself uses an AI model for its users. Building it with AI does not count |
| multi-tenant | More than one customer organisation shares an installation, now or in the foreseeable plan. Retrofitting tenancy is expensive, so plan it in |
| personal-data | It stores anything about identifiable people |
| entitlements | Features, modules or limits are switched on per customer or per plan |

## Choosing the scale tier

Use the load expected in the next twelve months, not the long-term ambition. Take the highest tier that any one row puts the project in, with one exception: where the peak request rate is known or can be estimated, it decides and the user count does not.

| Measure | S | M | L |
|---|---|---|---|
| Users | Up to about 2,000 | About 2,000 to 10,000 | More than about 10,000 |
| Requests per second at peak | Up to about 40 | About 40 to 200 | More than about 200 |
| Largest table | Fits in the database server's memory | Larger than that memory | Hundreds of gigabytes, or billions of rows |
| What an outage needs | A backup and a tried restore | Redundancy for every component | Redundancy across zones |

There is no industry standard for these words. The numbers come from two published sizing guides (GitLab and Jira) and from case studies, and are an order of magnitude, not a line. "Users" means the people who use the product in a busy period, not the accounts that exist: the user count only stands in for a request rate nobody has measured yet. The sources, and what each says, are in `guides/00-application-size.md` (`node scripts/guardrails.mjs guide size`).

The number of domains, features or engineers does not raise the tier. A product with many modules and little load stays on S and gets its structure from the module map. How much structure that is, the application size says.

The tier is the default, not a limit. When a project shows the signs of a situation in the decision guide, it takes that option whatever its tier, by decision record, and lists the component below.

## Choosing the application size

| Measure | S | M | L |
|---|---|---|---|
| Modules in the module map | Up to about 5 | About 6 to 15 | More than about 15 |
| Outside systems the product talks to | Up to about 2 | About 3 to 8 | More than about 8 |

Take the highest size that either row gives. These numbers are this package's proposal: the case studies show that structure follows the size of the code base and give no threshold (`node scripts/guardrails.mjs guide application-size`). `node scripts/guardrails.mjs size` counts the modules in the module map and compares.

Application size never raises the scale tier, the architecture ceiling or a target. It switches on the rules marked `Size-by: application`: one job per function, logic apart from display, one rule in one place, nothing before it is needed, search before you write, a refactor that changes structure only, the ledger of findings, and a named owner per module. A profile without the value uses the scale tier in its place.

## Choosing the components

`components` lists what this project runs beyond the basics. Each one switches on the rules written for it, on any scale. A component enters the list through an accepted decision record with a `Component` line, so the profile itself rarely needs editing; write here only what already exists at setup.

| Component | Means | Decision guide entry |
|---|---|---|
| `cache` | A cache the application fills itself: shared, or in each instance's own memory | `caching`, `cache-strategy` |
| `replica` | A copy of the database that is read from, or a standby | `read-replica`, `availability-setup` |
| `partition` | A partitioned table, or tables moved to their own database | `partitioning` |
| `shard` | Data split across database servers | `sharding` |
| `multi-writer` | More than one copy that accepts writes | `multi-writer` |
| `cdn` | A content delivery network, or code at the edge | `cdn` |
| `autoscaling` | The number of instances changes by itself | `autoscaling` |
| `multi-instance` | More than one instance of the application runs | `scheduled-jobs` |
| `broker` | A message broker or a streaming platform | `messaging-shape` |
| `events` | Events that other modules or services consume | `event-driven` |
| `event-sourcing` | Events stored as the record | `event-sourcing` |
| `gateway` | An API gateway in front of the product's APIs | `inbound-gateway` |
| `outbound-gateway` | One place for calls to outside services | `outbound-gateway` |
| `file-storage` | Files that users upload or the product generates | `file-uploads` |
| `token` | Self-contained tokens such as JWT, the product's own or an identity provider's | `token-verification`, `sign-in` |
| `derived-copy` | A copy of data in another store or shape: a search index, a read model, a projection fed by events | `derived-copies`, `read-model` |

## Choosing assurance

One "high" answer makes the project high. This follows the OWASP verification levels: standard is for an application that handles no sensitive data, and high is the level OWASP recommends for most applications (`node scripts/guardrails.mjs guide assurance`).

| Question | Standard | High |
|---|---|---|
| Who relies on it | Staff or a pilot group. A mistake is an inconvenience | Paying customers or the public. A mistake costs trust, money or legal exposure |
| Data | No personal data, or staff data only | Customers' personal data, or anything financial, legal, medical or about children |
| AI | None, or convenience only | People rely on the AI's output to understand or decide something |

Assurance also sets the sign-in targets (SEC-19, SEC-20, SEC-22). The timeouts are taken from the ranges in the OWASP session guidance; the limit of failed attempts is this package's proposal (`node scripts/guardrails.mjs guide session-lifecycle`).

| Target | Standard | High |
|---|---|---|
| `session-idle-timeout` | 30 minutes | 5 minutes for the sensitive parts, at most 15 elsewhere |
| `session-absolute-timeout` | 8 hours | 4 hours |
| `failed-sign-in-limit` | 10 attempts, then a growing delay | 5 attempts, then a growing delay or a lock |
| Second factor | Privileged accounts | Every user |

## Defaults by scale tier

These are starting values proposed with this pack, not industry standards. Adjust them to the product.

| Target | S | M | L |
|---|---|---|---|
| Availability | 99% (about 3.65 days a year) | 99.9% (about 8.8 hours a year) | 99.95% (about 4.4 hours a year) |
| P95, interactive request | 800 ms | 400 ms | 250 ms |
| P99, interactive request | not set | 1,000 ms | 600 ms |
| Recovery point / recovery time | 24 h / 24 h | 1 h / 4 h | 5 min / 1 h |
| Load test | smoke test, or 1 x expected peak when assurance is high | 2 x expected peak | 3 x expected peak, plus a spike test |
| Restore drill | yearly | quarterly | monthly |
| Deleted-record retention | 30 days | 30 days | 30 days |
| Architecture ceiling | One deployable, one database, in-process jobs | Modular monolith, cache, database-backed jobs, read replica when measured | Services where measured, message broker, more than one zone |
| Scaling the database | Indexes, then a larger server | Cache and one read replica when measured; a partitioned table when measured | Sharding, or more than one writer, by decision record |
| Content delivery | The platform's default, or a delivery network for public static files only | Delivery network for static files, with versioned names and a purge | Code at the edge and faster dynamic responses, when measured |
| Outbound calls | A destination check on any address a user supplies | The same | One controlled exit with a list of destinations (also on any tier with assurance high) |

Downtime and data loss are separate decisions. A product can tolerate a day of downtime and still need a recovery point of minutes. With assurance high, set the recovery point from how much work users can afford to lose, not from the tier default.

## What each tier blocks without a decision record

Enforced by the hook from `.claude/hooks/guard-config.json` (rule SCL-03). The list there is the source of truth and can be extended by the team. The technologies the project itself is built on are unlocked in decision record 0001.

- S: message brokers, streaming platforms, container orchestration, service meshes, microservice frameworks, API gateway products, caches, search clusters, vector databases, sharding middleware, and datastores beyond the primary one.
- M: streaming platforms, service meshes, wide-column stores, vector databases, sharding middleware.
- L: nothing blocked by default.
