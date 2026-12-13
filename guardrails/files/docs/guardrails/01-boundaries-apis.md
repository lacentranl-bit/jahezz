# 01 Boundaries and APIs (BND)

Read when: designing a module, an endpoint, or any call between components.
Background: https://www.systemdesigner.net/fundamentals/monolith-to-microservices · https://www.systemdesigner.net/fundamentals/api-design · https://www.systemdesigner.net/fundamentals/communication-patterns

### BND-01 Modular monolith by default
- Tiers: S M
- Stage: design
- Type: soft (review)
- Rule: One deployable unit. Each module has its own vocabulary, its own data, and an interface other modules call. Splitting off a service needs an accepted decision record that names the measured constraint it removes (blocked releases, a different load profile, a different risk profile).
- Check: Reviewer confirms the design adds no deployable unit, or links the decision record.
- Why: A service boundary adds network failure, tracing and on-call work. It only pays for itself when it removes a measured constraint.

### BND-02 One write owner per fact
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Each table or entity is written by exactly one module. Other modules ask through its interface or read a copy they know may be stale. No module queries another module's tables.
- Check: Architecture test fails on any import of another module's data-access code.
- Why: Two writers for one fact is how invariants break, and it makes any later extraction impossible.

### BND-03 Contract before handler
- Tiers: M L
- Assurance: high
- Stage: design, code
- Type: hard (test)
- Rule: For every endpoint, the request, the success response, the error responses and the retry behaviour are written in a machine-readable contract (OpenAPI or equivalent) before the handler is implemented. The contract changes in the same change as the code.
- Check: Contract tests run in the pipeline and fail when the implementation and the contract disagree.
- Why: The contract is what clients depend on. Writing it first exposes design problems while they are still cheap.

### BND-04 One error shape and one naming convention
- Tiers: S M L
- Stage: code, review
- Type: soft (review)
- Rule: All endpoints share one error envelope with a stable machine-readable code, one field naming style, one timestamp format (ISO 8601, UTC) and one pagination vocabulary. The default envelope for HTTP APIs is RFC 9457 problem details (type, title, status, detail, instance), extended with the stable code; another shape needs a decision record. Errors never leak stack traces or personal data.
- Check: Reviewer compares new endpoints against an existing one.
- Why: Clients can handle a class of failures once instead of learning every handler. A published standard spares the team from designing one (guide: api-style).

### BND-05 Retriable writes are idempotent
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Any write a client may repeat after a timeout (payments, orders, submissions, outgoing messages) accepts an idempotency key. A repeat with the same key and the same request returns the first result. The same key with a different request is rejected as a conflict.
- Check: Test sends the same request twice with one key and expects exactly one record and two identical responses.
- Why: A timeout does not tell the client whether the write happened.

### BND-06 Lists are bounded
- Tiers: S M L
- Stage: code
- Type: hard (test)
- Rule: Every list endpoint and every list query has a maximum page size enforced by the server and a deterministic order with a tie-breaker. Collections that change while being read use cursor pagination. A client that needs the whole set gets an export job that produces a file, not a walk through every page.
- Check: Test requests a page larger than the maximum and expects the capped size.
- Why: An unbounded list works in development and takes the database down in production. Large offsets are slow and skip or repeat items while data changes (guide: pagination).

### BND-07 Breaking changes are versioned and announced
- Tiers: M L
- Assurance: high
- Stage: design, release
- Type: hard (pipeline)
- Rule: Add before you remove. Renaming or removing a field, changing a unit, narrowing an enum or changing an ordering is a breaking change: it gets a new version, a migration period and a removal date. The generated API description is committed with the code.
- Check: Pipeline stage fails when the committed API description differs from the contracts, and when a diff against the base branch shows a breaking change that is not versioned.
- Why: Existing clients keep working only if what they rely on stays put.

### BND-08 Wait only for what the caller needs now
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: Keep the caller waiting for the smallest immediate decision. Move work that can finish later (email, exports, thumbnails, third-party sync) to a job. Tier S and M use an in-process or database-backed job queue, not a message broker.
- Check: Reviewer checks that slow or third-party work is not on the request path.
- Why: Every synchronous dependency adds its latency and its failures to the user's request.

### BND-09 Async handlers are safe to run twice
- Tiers: S M L
- Stage: code
- Type: hard (test)
- Rule: Every job or event handler can be delivered more than once and still produce one business effect. It checks a stable operation ID before acting. A job is marked done only after its work is committed, never when it is received.
- Check: Test runs the handler twice with the same message and expects one effect.
- Why: Queues redeliver. At-least-once delivery is only safe when repeats converge on one result.

### BND-10 Module dependencies run one way
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: The design holds a module map with the allowed direction of every dependency. There are no cycles. Shared core modules never depend on a feature module, and no module depends on an optional one.
- Check: Architecture test fails on a dependency that is not in the module map, and on any cycle.
- Why: A cycle welds two modules into one. A core that depends on an optional part makes that part mandatory.

### BND-11 Optional modules can be switched off
- Tiers: S M L
- Applies-if: entitlements
- Stage: design, code
- Type: hard (test)
- Rule: A module the module map marks as optional can be disabled for a customer, or left out altogether, and everything else still works. Facts that several modules need are entered once in a shared module and read from there.
- Check: Test run with each optional module disabled in turn, and the core journeys still pass.
- Why: "Optional" is only true once it has been tested with the option off.

### BND-12 Layers inside a module point one way
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Inside a module the code is grouped into presentation (screens and handlers), application (use cases), domain (business rules) and data access. Dependencies point towards the domain. The domain layer knows nothing about the web framework, the database or any external service. A layer that would only pass calls through may be merged with its neighbour in a trivial module, and the module map says so.
- Check: Architecture test fails when domain code imports framework, database or client libraries, and when a lower layer imports a higher one.
- Why: Business rules that do not depend on a framework can be tested in isolation and survive a change of technology. An agent left alone will put them wherever the current file is.

### BND-13 The layering style is declared and writes never skip a layer
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: The profile declares the layering style. Strict: each layer calls only the one directly below it. Relaxed: presentation may also call read-only queries directly. In both styles a handler never talks to the database itself, every write goes through the application layer, which opens the transaction and checks permission and entitlement, and nothing bypasses the layer where tenant scoping is applied.
- Check: Architecture test for the declared style: presentation code may import the application layer only (strict), or the application layer and the read-query entry point (relaxed), and never the database library.
- Why: A skipped layer is a skipped check. The shortcut an agent takes most often is a handler that queries the database directly.

### BND-14 An event other modules consume is a contract
- Tiers: M L
- Component: events
- Stage: design, code
- Type: soft (review)
- Rule: An event that crosses a module boundary has a name in the past tense, a written schema and a version. It carries an event ID, the time it happened and the tenant. It changes like an API: add before you remove (BND-07). Consumers ignore fields they do not know. It carries no more personal data than its consumers need (DAT-07).
- Check: Reviewer finds the schema and the version for each cross-module event, and checks a changed event against its consumers.
- Why: An event is an API whose callers you cannot see. A renamed field breaks them without an error anywhere.

### BND-15 Choose the messaging shape before the product
- Tiers: M L
- Component: broker
- Stage: design
- Type: soft (review)
- Rule: A design that sends messages says which shape it needs: a work queue (each job is done once, by one worker), publish and subscribe (every subscriber gets its own copy), or an event stream (an ordered, kept log that consumers can replay). It states the delivery guarantee and the ordering the feature relies on, and the key that order is kept by. The product follows from the shape and the tier: a job table in the database serves a work queue (BND-08), and a broker or a streaming platform is a tier L component or a decision record.
- Check: Reviewer finds the shape, the delivery guarantee and the ordering key in the design.
- Why: A streaming platform used as a job queue, or a job queue expected to replay history, is a product chosen before the problem was named.

### BND-16 An inbound gateway carries shared concerns only
- Tiers: L
- Component: gateway
- Stage: design, code
- Type: soft (review)
- Rule: A gateway in front of the product's APIs does what is the same for every request: encryption, checking that the caller is who it claims to be, limits per caller, routing, logging with the correlation ID, and combining calls for a client. It holds no business rule and makes no decision about a specific record. The application still checks permissions itself (SEC-02) and does not trust a request only because it came through the gateway. The gateway runs as more than one instance (REL-08), and its routes are in the repository (DLV-07).
- Check: Reviewer reads the gateway's configuration and finds no business rule in it, and finds the application's own permission check behind each route.
- Why: A gateway that knows the business becomes the place every change must pass through, and the published guidance on gateways repeats one caution above all: never move business logic into it.

### BND-17 Calls to an outside service go through one place
- Tiers: M L
- Component: outbound-gateway
- Stage: design, code
- Type: soft (review)
- Rule: Each outside service is called through one adapter, which owns its credentials, deadline, retries, limits and logging, and translates the outside service's terms into the product's own. It holds no business rule. When several applications or languages need the same adapter, it becomes a shared library, or a proxy beside the application when a library cannot serve them all. An address that a user supplies is checked before it is called (SEC-16).
- Check: Reviewer searches for the outside service's address or client and finds it in one place.
- Why: Credentials, retries and limits repeated in every caller drift apart, and an outside service's own vocabulary spreads through the code until the service cannot be replaced.
