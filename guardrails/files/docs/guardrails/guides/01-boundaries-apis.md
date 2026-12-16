# Decisions: boundaries, APIs and messaging

### monolith-or-services: One application or several services
- Signs: several teams are blocked by one release; one part needs very different scaling or availability from the rest; a change in one area keeps breaking another; new developers need the whole code base in their head.
- Try first: modules with enforced boundaries inside one application. Shopify kept more than a thousand developers on one code base by organising it into components and measuring calls that cross a boundary [shopify-monolith]. GitHub first grouped its tables into schema domains enforced by linters, and only then moved them to separate clusters [github-partitioning].
- Options:
  - **Modular monolith**: fits most systems. "Don't even consider microservices unless you have a system that's too complex to manage as a monolith" [fowler-premium].
  - **Extract one service**: fits when one part has a measured need the rest does not have, such as its own scaling or its own release rhythm. Peel it off at the edge and leave the core [fowler-monolith-first].
  - **Many services**: fits large organisations. Uber reached 2,200 services and found that finding one fault meant working through about 50 services across 12 teams; it then grouped them into 70 domains [uber-doma].
- Not when: the team is small (Segment's three engineers spent most of their time keeping 140 services alive and merged them back into one [segment-monolith]); the boundaries are not yet known (systems built as microservices from scratch tended to end in serious trouble [fowler-monolith-first]); the work is one pipeline of steps that pass large data to each other (a distributed design at Prime Video reached about 5% of the expected load, and one process cut cost by 90% [primevideo]).
- Reconsider when: the people who run the services spend most of their time keeping them alive [segment-monolith], or passing work between the parts costs more than the split gives [primevideo]. Merging back is then an option (entry: simplify).
- By scale: S one deployable. M a modular monolith, with at most the services a measurement justifies. L services grouped by domain; Uber advises early-stage companies to hold off, and says the benefit comes with hundreds of engineers [uber-doma].
- Course options: the steps between the two ends, each taken only when the one before has stopped working [sd-monolith]:
  - **Monolith**, then **modular monolith**, then **a few selected services**, then **broad decomposition**.
  - **Moving a part out**: route a share of traffic to the new service in shadow, then to a small share of real users, then widen. The lesson gives no team-size threshold.
- Evidence: [fowler-premium] [fowler-monolith-first] [shopify-monolith] [github-partitioning] [segment-monolith] [primevideo] [uber-doma]
- Strength: case studies.
- Rules: BND-01, BND-10, GOV-08, SCL-03

### sync-or-async: Do the work in the request, or afterwards
- Signs: a request waits for slow or third-party work the caller does not need at once; bursts of work overwhelm a downstream service; the intake and the processing need to scale separately.
- Try first: make the slow step faster, or return before it and show its result later.
- Options:
  - **In the request**: fits when the caller needs the answer and it is quick.
  - **A queue between request and work**: fits when "your workload experiences intermittent spikes that can overwhelm downstream services", or intake must be decoupled from processing [azure-load-leveling].
- Not when: "the caller requires a low-latency, synchronous response", or "the workload volume is predictably low and stable, so adding queueing complexity provides little benefit" [azure-load-leveling].
- By scale: S in-process or a job table in the database. M database-backed jobs or a managed queue. L a broker.
- Evidence: [azure-load-leveling] [slack-jobqueue]
- Strength: reference guidance and one case study.
- Rules: BND-08, BND-09, REL-10, PRF-05

### messaging-shape: Work queue, publish and subscribe, or event stream
- Signs: work must leave the request (see sync-or-async), or several parts of the system must react to the same fact.
- Try first: the queue you already have. Slack ran its jobs on a Redis queue up to 1.4 billion jobs a day. It added Kafka in front only after an outage in which a slow database let the queue fill its memory, and it kept the existing interface [slack-jobqueue].
- Options:
  - **Work queue** (each job done once, by one worker): fits tasks that are independent, can run in parallel, and vary in volume. Order is not guaranteed, so handlers must be idempotent, and a job that keeps failing must be moved aside [azure-competing-consumers]. Amazon's guide describes its queue service as the choice for buffering and decoupling [aws-messaging].
  - **Publish and subscribe** (every subscriber gets its own copy): fits when information must reach many consumers that accept eventual consistency. Events are not kept, so a new subscriber does not see past events [azure-pubsub] [azure-eda].
  - **Event stream, such as Kafka** (an ordered log that is kept and can be replayed): fits when consumers join late, must reprocess after a fix, or volume is high [azure-eda]. LinkedIn built Kafka because many data systems each needed a pipeline to many others, and one log replaced that web of connections [linkedin-log]. McDonald's runs events through a schema registry and an event gateway, with a cluster per domain [mcdonalds-events].
- Not when: publish and subscribe is the wrong shape when consumers must process messages in a guaranteed order, need near real-time interaction, or the operation needs one atomic transaction across publisher and consumers [azure-pubsub]. A work queue is the wrong shape when tasks must run in a specific sequence or the caller must wait for the result [azure-competing-consumers].
- By scale: S a job table. M database-backed jobs or a managed queue; a stream only by decision. L a broker or a streaming platform.
- Course options:
  - **Delivery guarantee**: at most once (a message may be lost), at least once (a message may arrive twice, so the handler must be idempotent), or effectively once (at least once plus a handler that detects repeats) [sd-message-queues].
  - **Ordering**: only within one partition or key. One hot key concentrates load, too few partitions cap parallel work [sd-kafka].
  - **Stream or task queue**: a stream fits replay, several independent consumers and high volume. A task queue is simpler when one worker should own each task and replay is not needed. A stream is not a database, an archive or a backup [sd-kafka].
  - **State and message together**: a broker's own transactions do not cover the database or an outside API, so use an outbox or idempotency keys [sd-kafka] [sd-message-queues].
  - **Scaling signal**: the age of the oldest waiting message [sd-message-queues].
- Evidence: [azure-competing-consumers] [azure-pubsub] [azure-eda] [aws-messaging] [linkedin-log] [slack-jobqueue] [mcdonalds-events]
- Strength: reference guidance and case studies.
- Component: broker
- Rules: BND-15, BND-14, BND-09, REL-10, DAT-04

### event-driven: Events between modules or services
- Signs: "multiple subsystems must process the same events"; processing must follow the event with little delay; data arrives in high volume and at high speed [azure-eda].
- Try first: a direct call, when only one consumer exists and it needs the answer.
- Options:
  - **Events as notifications**: producers and consumers are decoupled, and there are no point-to-point integrations [azure-eda].
  - **Events with a schema registry**: needed once several teams publish and consume; McDonald's defines a standard schema for its events in a registry [mcdonalds-events].
- Not when: "simple request-response workflows", or "business transactions require strong consistency across services" [azure-eda].
- By scale: S events inside one process, if at all. M between modules, through the database (state and event saved together). L through a broker or stream.
- Course options: choose events when several capabilities react to the same fact independently, when work may finish later, when bursts need a buffer, or when facts must be replayed. Avoid them when request and response is enough, or when the team cannot yet operate consumer lag, retries, schema compatibility and replay [sd-eda].
- Evidence: [azure-eda] [mcdonalds-events] [linkedin-log]
- Strength: reference guidance and case studies. The costs are well documented: delivery guarantees, ordering, duplicate processing, data that is consistent only after a delay, and tracing across consumers [azure-eda].
- Component: events
- Rules: BND-14, DAT-04, BND-09, OBS-01

### inbound-gateway: An API gateway in front of your APIs
- Signs: clients must track several endpoints; every public service repeats authentication, TLS and rate limiting; a client needs several round trips for one screen; each public endpoint widens the attack surface [azure-gateway]. Or several kinds of client (web, mobile, partners) pull one backend in different directions [azure-bff].
- Try first: the one entry point the platform already gives you (a load balancer or reverse proxy). "Prefer built-in offerings... Only use a custom gateway if the built-in options lack necessary flexibility" [azure-gateway].
- Options:
  - **Routing and offloading**: fits when a deployment "has a shared concern such as TLS certificates or encryption", or boundary concerns should sit with a specialised team [azure-gateway-offloading].
  - **Aggregation**: fits when "a client needs to communicate with multiple back-end services to perform an operation" and uses a network with significant latency, such as a mobile network [azure-gateway-aggregation]. Netflix added an aggregation layer when exposing hundreds of services to clients directly stopped being workable [netflix-api].
  - **A backend per kind of client**: fits when a shared backend "requires substantial development overhead to maintain", or must be optimised for specific client interfaces [azure-bff].
  - **A gateway per domain, or a federated gateway**: fits at large scale. Netflix moved to a federated gateway when the aggregation layer became hard to build as developers and domains grew [netflix-api]; Uber gives each domain one gateway [uber-doma] [uber-api].
- Not when: only one interface talks to the backend, or the interfaces make the same requests [azure-bff]; the client sits near the backend and latency is not a factor [azure-gateway-aggregation]; the offloaded concern is lightweight and the workload is latency-sensitive, or the shared gateway becomes a bottleneck for changes [azure-gateway-offloading].
- By scale: S none beyond the entry point. M when there are two or more backends or kinds of client. L one per domain.
- Course options: a reverse proxy is placed by the service owner in front of the backends for routing, TLS and admission. Layer 4 balancing forwards connections without seeing their content; layer 7 reads the request and can route by host and path and apply header policy [sd-proxies].
- Evidence: [azure-gateway] [azure-gateway-offloading] [azure-gateway-aggregation] [azure-bff] [netflix-api] [uber-doma] [uber-api]
- Strength: reference guidance and case studies. Two cautions recur in every source: "Never offload business logic to the gateway", and run more than one instance so that it is not a single point of failure [azure-gateway-offloading] [azure-gateway-aggregation].
- Component: gateway
- Rules: BND-16, SEC-15, SEC-13, REL-08

### outbound-gateway: One place for calls to outside services
- Signs: several applications, or code in several languages, call the same outside services and each repeats the retries, credentials and monitoring; an older application that is hard to change needs those features; two systems with different meanings for the same data must talk [azure-ambassador] [azure-acl]. Or the server calls addresses that users supply.
- Try first: one adapter per outside service inside the application. When the connectivity features "are consumed by a single language... a better option might be a client library" [azure-ambassador].
- Options:
  - **Adapter in the code**: translation only. "Avoid placing business rules or orchestration in the layer", and expect it to add latency [azure-acl].
  - **A proxy process beside the application**: fits when you "must build a common set of client connectivity features for multiple languages or frameworks" [azure-ambassador].
  - **A controlled exit for all outbound traffic**: fits when the application should reach only known systems. Use an allow-list and network rules so that it can reach only the approved destinations [owasp-ssrf].
- Not when: "network request latency is critical", since the proxy adds overhead; or the platform already offers this, such as a service mesh [azure-ambassador].
- By scale: S an adapter per outside service, and a check on any address a user supplies. M the same, shared as a library. L, or high assurance on any scale, one controlled exit.
- Course options: a forward proxy is the mirror image of a reverse proxy: it is operated by the calling organisation for its outbound traffic and controls which destinations may be reached [sd-proxies].
- Evidence: [azure-ambassador] [azure-acl] [owasp-ssrf] [capitalone]
- Strength: reference guidance and one incident. The Capital One breach, which affected more than 100 million people, is widely attributed to a server that was made to fetch an internal address [capitalone].
- Component: outbound-gateway
- Rules: BND-17, SEC-16, SEC-17, DAT-15, PRF-03

### idempotency: Making a repeated request safe
- Signs: any write that a client, a job or a gateway may send twice: payments, orders, messages, anything behind a retry.
- Try first: nothing simpler exists. A timeout does not prove that the side effect did not happen, so retrying a write is safe only when it is idempotent [aws-timeouts].
- Options:
  - **Naturally idempotent operations**: a replace or a delete needs no extra key [stripe-idempotency].
  - **An idempotency key from the client**: the server stores the key with the result and returns the stored result for a repeat [stripe-idempotency]. Shopify uses sortable identifiers as keys [shopify-payments].
- Not when: read-only operations.
- By scale: every scale.
- Course options: the client sends an idempotency key with a write, and the server stores the key with the result so that a repeat returns the first answer [sd-api-design].
- Evidence: [stripe-idempotency] [aws-timeouts] [shopify-payments]
- Strength: case studies from payment systems.
- Rules: BND-05, BND-09

### legacy-replacement: Replace a system at once or gradually
- Signs: an old system must be replaced while it stays in use.
- Options:
  - **Gradual replacement behind a routing layer**: fits when replacing large systems or key components at once carries risk, and the original can keep running for an extended period [azure-strangler].
  - **A translating layer between old and new**: fits when the migration happens in stages and the two must keep working together [azure-acl].
- Not when: "you migrate a small system and replacing the whole system is simple", or requests to the old system cannot be intercepted [azure-strangler].
- By scale: every scale; the smaller the system, the more often a direct replacement is right.
- Evidence: [azure-strangler] [azure-acl]
- Strength: reference guidance.
- Rules: GOV-09, COD-10

### api-style: The style of an interface
- Signs: a new interface between a client and the system, or between two systems.
- Try first: resource-style HTTP with JSON. The course names it as the fit for cacheable resources and many independent consumers [sd-api-paradigms].
- Options:
  - **REST**: cacheable resources and many independent consumers. Not when clients need to choose the shape of the answer, or need live push [sd-api-paradigms].
  - **GraphQL**: clients that need different connected views of one schema. Not without strict limits on depth and cost and permission checks per field [sd-api-paradigms].
  - **gRPC**: typed calls between internal services, with generated clients and streaming [sd-api-paradigms].
  - **Webhooks**: the provider notifies others after a durable change. Not for interactive sessions [sd-api-paradigms].
  - **Server-sent events**: a one-way stream from server to browser [sd-api-paradigms].
  - **WebSocket**: low-latency messages in both directions. Not when only the server sends [sd-api-paradigms].
  - **Polling**: updates are rare, or long-lived connections are unreliable [sd-api-paradigms].
  - **Whatever the style, one error format**: a published standard defines one machine-readable shape (type, status, title, detail, instance) and warns against exposing internals such as stack dumps [rfc9457].
- Not when: "No paradigm is universally faster or simpler." Choose the shape of the interaction and its operating contract first, and the protocol second [sd-api-paradigms].
- By scale: S and M one style for the whole product. L a second style where a measured need exists, by decision record.
- Evidence: [sd-api-paradigms] [rfc9457]
- Strength: course material for the choice of style; no case study was researched for it. The error format rests on a published standard. Writing the contract before the handler (BND-03) is this package's proposal.
- Own proposal: BND-03
- Rules: BND-03, BND-04, GOV-01

### pagination: Returning a list that can grow
- Signs: an endpoint or a query returns a list whose length is not fixed.
- Try first: a maximum page size enforced by the server, with a fixed order.
- Options:
  - **Offset and limit**: simple, and the client can jump to a page. Slack found two problems: a large offset is slow because the database still reads every skipped row, and while data is being written pages skip or repeat items [slack-pagination].
  - **Cursor**: the next page starts after a reference point, so it uses an index and stays stable while data changes. Slack moved to opaque cursors and accepted the price: no jump to a given page and no total count [slack-pagination].
  - **Export job**: for a client that needs the whole set, a job that produces a file, not a walk through every page [sd-api-design].
- Not when: offsets on a collection that changes while it is being read [slack-pagination].
- By scale: every scale bounds its lists. S may use offsets on small, stable lists. Anything that grows uses a cursor.
- Evidence: [slack-pagination] [sd-api-design]
- Strength: one case study and course material.
- Rules: BND-06

### api-versioning: Changing an interface that others depend on
- Signs: clients that are not released together with the server: mobile apps, partners, customers' own integrations.
- Try first: additive change. At Stripe a new endpoint or a new field is compatible; removing a field or changing its name or type is breaking [stripe-versioning].
- Options:
  - **Dated versions with each client pinned**: Stripe names versions by date, pins an account to the version of its first request, and lets a header override it. Each breaking change lives in one module that transforms the current response back for older versions, so the main code serves only the newest shape. Stripe has stayed compatible with every version since 2011 [stripe-versioning].
  - **A version in the path or the media type**: only for a real breaking change, with deprecation and sunset headers that announce the removal date [sd-api-design].
- Not when: a version for every change. And when client and server are always released together by one team, add before you remove within the release is enough; that last point is this package's conclusion.
- By scale: S none needed while the only client ships with the server. M and L a written policy before the first outside client.
- Evidence: [stripe-versioning] [sd-api-design]
- Strength: one detailed case study and course material.
- Rules: BND-07, BND-03

### data-ownership: Who may write and read a module's data
- Signs: more than one module needs the same fact.
- Try first: one module owns the fact and the others ask it.
- Options:
  - **Shared tables**: simple, and transactions keep the data consistent. The price is coupling: a schema change needs coordination between teams, and one part's long-running lock can block another [microservices-shared-db].
  - **One owner behind an interface**: Shopify organised one code base into components and measured the calls that cross a boundary [shopify-monolith]. GitHub grouped its tables into schema domains before it considered sharding [github-partitioning].
  - **A copy for reading**: a projection that may be stale, never the only source for a write that must be correct [sd-data-modeling].
  - **A database per service**: the alternative the pattern catalogue names, which only applies once there are services [microservices-shared-db].
- Not when: a second module writes "just this one column".
- By scale: every scale has one write owner per fact. L enforces it with separate schemas or databases.
- Evidence: [microservices-shared-db] [shopify-monolith] [github-partitioning] [sd-data-modeling]
- Strength: reference guidance and two case studies. That an optional module can be switched off (BND-11) is this package's proposal.
- Own proposal: BND-11
- Rules: BND-02, BND-10, BND-11

### layering: Layers inside a module
- Signs: business rules are found in handlers or screens; a change of framework or database forces changes to business rules.
- Try first: three layers, presentation, domain and data access, each with a narrower concern [fowler-layering].
- Options:
  - **Dependencies point downwards**: presentation depends on the domain, the domain on the data source [fowler-layering].
  - **The data dependency inverted**: a mapper between domain and data makes the domain independent of the database, the hexagonal variation [fowler-layering].
  - **Strict or relaxed calls between layers**: this package's own distinction, declared in the profile.
- Not when: the layers must not be the top-level structure of a larger system. Split by domain first and layer each module inside. Teams organised by layer are an anti-pattern [fowler-layering].
- By scale: every scale. The top-level split by domain matters from M.
- Evidence: [fowler-layering]
- Strength: one recognised author's reference guidance.
- Own proposal: BND-13
- Rules: BND-12, BND-13, COD-05, DAT-15
