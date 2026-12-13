# Decisions: data

### datastore-choice: Which data store, and when to add or change one
- Signs: a new product needs a store; or an existing store shows measured limits.
- Try first: one proven, general-purpose store. Instagram's stated principles at 14 million users were to keep it simple, not reinvent the wheel, and use proven technology [instagram-2011]. Levels.fyi reached millions of users on a spreadsheet before building a backend [levelsfyi].
- Options:
  - **Stay on the first store**: until a measurement says otherwise.
  - **Replace it for one kind of data**: Discord started on a store chosen for speed of development and planned for an easy move. At about 100 million messages the data and its index no longer fitted in memory and response times became unpredictable. It then wrote down its requirements (linear scaling, automatic failover, low maintenance, proven technology, predictable performance) and chose the one store that met them all [discord-messages].
- Not when: do not add a second store for an imagined future load.
- By scale: S and M one store. L one per kind of data that has proved it needs its own.
- Course options: by the shape of the data [sd-database]:
  - **Relational**: when relationships, uniqueness and transactions over several records protect facts such as orders, payments and stock. The lesson's default while the model is still changing.
  - **Document**: when one object is usually read and written whole, such as a product listing or a profile with optional fields. Not when rules span several records.
  - **Key-value**: for lookups by a known key, such as sessions, idempotency records, carts and cached results. Not when queries go beyond the key.
  - **Graph**: when walking changing relationships is the main query, such as fraud rings, permissions or recommendations.
  - A read projection may never be the only source for a write that must be correct [sd-data-modeling].
- Evidence: [instagram-2011] [levelsfyi] [discord-messages]
- Strength: case studies.
- Rules: DAT-14, GOV-01, GOV-08

### read-model: Separate models for reading and writing
- Signs: reads far outnumber writes and need tuning apart from them; the interface is task-based; several people change the same data [azure-cqrs]. Or the data is hard to query in the shape it is stored [azure-materialized-view].
- Try first: one model with good indexes, then a prepared view for the one slow query.
- Options:
  - **A prepared view**: fits data that is difficult to query directly, as a rebuildable projection [azure-materialized-view].
  - **Separate read and write models** (CQRS): fits "a few complex domains"; apply it to "specific portions of a system... and not the system as a whole" [fowler-cqrs].
- Not when: "the domain or the business rules are simple", or simple create, read, update and delete screens are sufficient [azure-cqrs]; or consistency is a high priority, since the view lags [azure-materialized-view]. Fowler: "you should be very cautious about using CQRS" [fowler-cqrs].
- By scale: S never. M a prepared view. L separate models for a named part.
- Evidence: [azure-cqrs] [fowler-cqrs] [azure-materialized-view]
- Strength: reference guidance from two independent sources that agree.
- Rules: GOV-08, SCL-08

### event-sourcing: Storing events as the record
- Signs: you must "capture intent, purpose, or reason in the data", avoid conflicting updates, or replay events to restore state and keep a history [azure-event-sourcing].
- Try first: an audit table beside ordinary records.
- Options:
  - **Event sourcing for one part**: with the costs accepted: it changes how data is stored, how concurrency is handled, how schemas evolve and how state is queried, and stored events are never updated [azure-event-sourcing].
- Not when: straightforward create, read, update and delete without a need for audit or replay; prototypes and products with a short expected life; views that must be consistent in real time; mostly static reference data; a team without experience in event-driven design [azure-event-sourcing].
- By scale: S never. M and L one module, by decision.
- Evidence: [azure-event-sourcing] [azure-cqrs]
- Strength: reference guidance. No case study was collected.
- Component: event-sourcing
- Rules: DAT-17, GOV-08

### cross-system-operation: One operation that changes several systems
- Signs: an operation touches more than one system and must not end half done: an order and a payment, a record and an email.
- Try first: keep it in one database transaction, if all the data can live there.
- Options:
  - **Steps with compensation** (saga): fits when you "need to roll back or compensate if one of the operations in the sequence fails" [azure-saga].
  - **Steps that announce themselves** (choreography): "good for simple workflows that have few services" [azure-saga].
  - **A central orchestrator** (orchestration): "better suited for complex workflows or when you add new services", at the price of a point of failure [azure-saga].
  - **Reconciliation afterwards**: compare your records with the other party's and store every difference. Shopify lists it among its principles for payments [shopify-payments].
- Not when: the operations are tightly coupled, or there are cyclic dependencies between the participants [azure-saga].
- By scale: S one transaction plus an idempotent call. M steps with compensation. L an orchestrator for the complex flows.
- Course options: a saga with a compensating step for each completed step, and a transactional outbox so that the state change and the message leave together [sd-communication] [sd-message-queues].
- Evidence: [azure-saga] [shopify-payments] [stripe-idempotency]
- Strength: reference guidance and case studies from payment systems.
- Rules: DAT-18, DAT-02, BND-05

### consistency: Keeping a rule true while requests compete
- Signs: two requests can compete for the same thing (stock, a balance, a seat, a quota), or a business rule must hold at every moment.
- Try first: a constraint in the database: not null, unique, foreign key, check [sd-data-modeling].
- Options:
  - **A guarded update**: the condition and the change in one statement, so the database decides [sd-acid].
  - **A row lock**: read the row for update, decide, write, all inside one short transaction [sd-acid].
  - **A stricter isolation level**: read committed, repeatable read or serializable, each stricter and more likely to make a transaction retry [sd-acid].
  - **Per operation, how fresh a read must be**: see read-replica.
- Not when: the application reads, decides in its own code and then writes, or a transaction contains a remote call [sd-acid].
- By scale: every scale.
- Evidence: [sd-acid] [sd-data-modeling]
- Strength: course material only. No incident or case study was researched for this entry.
- Rules: DAT-01, DAT-03, DAT-02

### personal-data: Data that describes a person
- Signs: the product stores or processes anything that identifies or describes a person.
- Try first: do not collect it. The law limits data to "what is necessary in relation to the purposes" [gdpr-art5].
- Options: these are duties, not alternatives:
  - **A register of what is processed and why**: purposes, categories of data and people, recipients, transfers, time limits for erasure, security measures. Organisations under 250 employees are exempt only if the processing is occasional, not risky and free of special categories, which rarely fits a product built on customer data [gdpr-art30].
  - **Only what each purpose needs, by default** [gdpr-art25]. A purpose allowlist in the code makes an unknown purpose fail closed [sd-privacy].
  - **A time limit**: kept "no longer than is necessary" [gdpr-art5].
  - **Consent that can be shown and withdrawn**: the controller must be able to demonstrate it, and withdrawing must be as easy as giving [gdpr-art7]. That means storing which notice version was accepted and passing a withdrawal on to every consumer [sd-privacy].
  - **Location**: data may leave for a third country only under the regulation's conditions for transfers [gdpr-art44].
- Not when: "it might be useful later" is given as the purpose.
- By scale: the technical scale does not reduce these duties. They apply wherever the profile says the product holds personal data.
- Evidence: [gdpr-art5] [gdpr-art7] [gdpr-art25] [gdpr-art30] [gdpr-art44] [sd-privacy]
- Strength: the text of the law, with course material for the engineering. This guide is not legal advice; how the law applies to a product is for a qualified person to decide.
- Rules: DAT-06, DAT-07, DAT-10, DAT-11

### erasure: Deleting and exporting a person's data
- Signs: a person can ask for their data to be deleted or handed over, or users delete records themselves.
- Try first: a deletion path written down for each personal field when the field is added.
- Options:
  - **Every copy**: the request reaches the primary record, the derived copies and the organisations the data was passed to [ico-erasure] [sd-privacy].
  - **Backups**: erasure extends to them. Data may remain until the backup is overwritten on its schedule, but must not be used for anything else in the meantime [ico-erasure].
  - **A deadline**: one month to respond, extendable for complex requests [ico-erasure].
  - **Reversible deletion for a set period**: for records a user deletes by hand. This is this package's proposal; an erasure request purges at once.
- Not when: the right is not absolute. It does not apply where the data is needed for a legal obligation or a legal claim [ico-erasure].
- By scale: every scale with personal data.
- Evidence: [ico-erasure] [gdpr-art5] [sd-privacy]
- Strength: a regulator's guidance, from the United Kingdom, and course material. The retention period for user-deleted records in the profile is this package's proposal.
- Own proposal: DAT-13
- Rules: DAT-09, DAT-13, DAT-12

### logs-and-personal-data: What may appear in logs and traces
- Signs: the product writes logs, traces, error reports or analytics events, which is always.
- Try first: identifiers, never content.
- Options:
  - **A list of what is never logged**: passwords, access tokens, session identifiers, keys, connection strings, payment data and sensitive personal data [owasp-logging].
  - **Masking before the log line is built**: at Twitter passwords reached an internal log because the line was written before the hashing finished [twitter-passwords].
  - **Short retention**: longer retention raises the impact of a breach [sd-observability].
- Not when: free text typed by users is logged "for debugging".
- By scale: every scale.
- Evidence: [owasp-logging] [twitter-passwords] [sd-observability]
- Strength: reference guidance and one incident.
- Rules: DAT-08, SEC-01, OBS-01

### schema-changes: Changing the database schema
- Signs: the schema changes, which is always.
- Try first: every change as a versioned script in the repository, applied the same way in every environment.
- Options:
  - **Schema scripts under version control**: the delivery research lists them among the things that must be versioned so that an environment can be reproduced, compared and rolled back [dora-version-control].
  - **A fix is a new script**: a merged script is never edited. This is this package's proposal.
- Not when: a change is made by hand in one environment.
- By scale: every scale.
- Evidence: [dora-version-control]
- Strength: a research programme's finding for versioning the scripts; the rest is this package's proposal.
- Rules: DAT-05, DLV-07
