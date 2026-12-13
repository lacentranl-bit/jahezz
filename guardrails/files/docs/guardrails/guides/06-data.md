# Decisions: data

### datastore-choice: Which data store, and when to add or change one
- Signs: a new product needs a store; or an existing store shows measured limits.
- Try first: one proven, general-purpose store. Instagram's stated principles at 14 million users were to keep it simple, not reinvent the wheel, and use proven technology [instagram-2011]. Levels.fyi reached millions of users on a spreadsheet before building a backend [levelsfyi].
- Options:
  - **Stay on the first store**: until a measurement says otherwise.
  - **Replace it for one kind of data**: Discord started on a store chosen for speed of development and planned for an easy move. At about 100 million messages the data and its index no longer fitted in memory and response times became unpredictable. It then wrote down its requirements (linear scaling, automatic failover, low maintenance, proven technology, predictable performance) and chose the one store that met them all [discord-messages].
- Not when: do not add a second store for an imagined future load.
- By scale: S and M one store. L one per kind of data that has proved it needs its own.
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
- Evidence: [azure-saga] [shopify-payments] [stripe-idempotency]
- Strength: reference guidance and case studies from payment systems.
- Rules: DAT-18, DAT-02, BND-05
