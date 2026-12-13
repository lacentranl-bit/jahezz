# Decisions: boundaries, APIs and messaging

### monolith-or-services: One application or several services
- Signs: several teams are blocked by one release; one part needs very different scaling or availability from the rest; a change in one area keeps breaking another; new developers need the whole code base in their head.
- Try first: modules with enforced boundaries inside one application. Shopify kept more than a thousand developers on one code base by organising it into components and measuring calls that cross a boundary [shopify-monolith]. GitHub first grouped its tables into schema domains enforced by linters, and only then moved them to separate clusters [github-partitioning].
- Options:
  - **Modular monolith**: fits most systems. "Don't even consider microservices unless you have a system that's too complex to manage as a monolith" [fowler-premium].
  - **Extract one service**: fits when one part has a measured need the rest does not have, such as its own scaling or its own release rhythm. Peel it off at the edge and leave the core [fowler-monolith-first].
  - **Many services**: fits large organisations. Uber reached 2,200 services and found that finding one fault meant working through about 50 services across 12 teams; it then grouped them into 70 domains [uber-doma].
- Not when: the team is small (Segment's three engineers spent most of their time keeping 140 services alive and merged them back into one [segment-monolith]); the boundaries are not yet known (systems built as microservices from scratch tended to end in serious trouble [fowler-monolith-first]); the work is one pipeline of steps that pass large data to each other (a distributed design at Prime Video reached about 5% of the expected load, and one process cut cost by 90% [primevideo]).
- By scale: S one deployable. M a modular monolith, with at most the services a measurement justifies. L services grouped by domain; Uber advises early-stage companies to hold off, and says the benefit comes with hundreds of engineers [uber-doma].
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
