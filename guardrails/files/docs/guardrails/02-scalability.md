# 02 Scalability (SCL)

Read when: the design adds a cache, a replica, a partition, a queue, a new datastore, a content delivery network, or any component whose purpose is capacity.
Background: https://www.systemdesigner.net/fundamentals/scalability-basics · https://www.systemdesigner.net/fundamentals/advanced-scaling · https://www.systemdesigner.net/fundamentals/bottleneck-analysis

### SCL-01 Scale what is measured, not what is imagined
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: A component added for capacity (cache, replica, queue, partition, shard, content delivery network, extra instance) cites the measurement that justifies it: which resource is exhausted, under which workload. User count alone is not a reason. Build for today's load and keep growth possible. The profile's growth trigger says when the scale tier is reviewed.
- Check: Reviewer finds the measurement in the design doc.
- Why: Building for a million users when there are a thousand spends money and adds failure modes for nothing.

### SCL-02 The application tier is stateless
- Tiers: S M L
- Stage: design, code
- Type: soft (review)
- Rule: No session, upload or job state lives in the memory or local disk of an application instance. State goes to the database, the cache or object storage.
- Check: Reviewer checks for in-memory session stores, local file writes and instance-local caches used as a source of truth.
- Why: Stateless instances can be restarted, replaced and added without losing anything.

### SCL-03 Stay under the tier's architecture ceiling
- Tiers: S M L
- Stage: design, code
- Type: hard (hook)
- Rule: The project profile sets the ceiling. Technology on the tier's needs-decision list (for example brokers, orchestrators and service meshes on tier S) cannot be added until an accepted decision record has a matching `Allows:` line.
- Check: The pre-tool hook blocks dependency manifests and install commands that introduce listed technology without a matching decision record.
- Why: This is the rule that keeps a small product small. Complexity enters through dependencies.

### SCL-04 Load test against the profile's peak
- Tiers: M L
- Assurance: high
- Stage: release
- Type: hard (pipeline)
- Rule: Before the first production release and before any known peak, run a load test at the multiple of expected peak set in the profile, with a realistic request mix. Test against today's expected peak, not the long-term target. Tier L adds a spike test.
- Check: Pipeline stage runs the load test and fails on budget breach or error rate above the profile's limit.
- Why: Capacity that has not been tested is a guess. The multiples in the profile (2 x for M, 3 x for L) are this package's proposal: the only published figure found is one company's drills at 150% of its previous peak (guide: load-testing).

### SCL-05 Database connections are pooled and bounded
- Tiers: S M L
- Stage: code
- Type: soft (review)
- Rule: All database access goes through a pool with a maximum size and an acquisition timeout. Instances multiplied by pool size stays below the database's connection limit.
- Check: Reviewer checks pool configuration and the arithmetic.
- Why: Connection exhaustion is usually the first thing that breaks under load.

### SCL-06 Queries on growing tables use an index
- Tiers: M L
- Stage: code, review
- Type: soft (review)
- Rule: Every query against a table that grows with usage is covered by an index, and no request path scans a whole table. New queries on large tables come with their query plan in the change description. An index is added for a query that exists, because every index slows writes, and an index nothing uses is removed.
- Check: Reviewer asks for the query plan on new queries against growing tables.
- Why: A full scan is invisible at ten thousand rows and an outage at ten million.

### SCL-07 Caches have an expiry and an invalidation rule
- Tiers: M L
- Component: cache
- Stage: design, code
- Type: soft (review)
- Rule: Every cache entry has a time to live with jitter, a stated invalidation rule, and a stated behaviour when the cache is empty or down. The database must survive a cold cache. A write is confirmed to the user only after it is in the database: a cache is never the only copy of data that matters. A cache in an instance's own memory follows the same rule and has a maximum size as well. Its design accepts that instances hold different values until entries expire, and that a new instance starts empty. A cached value that belongs to a tenant or a user has that tenant or user in its key.
- Check: Reviewer finds TTL, invalidation and cold-start behaviour in the design, and for a cache in memory its maximum size and what its keys contain.
- Why: A cache restart that sends every request to the database at once is a classic self-inflicted outage.

### SCL-08 A read from a copy says how stale it may be
- Tiers: M L
- Component: replica
- Stage: design, code
- Type: soft (review)
- Rule: A design that reads from a replica, or from any other copy of the data (a cache, a search index, a read model), lists which reads may lag and by how much. A read that follows the user's own write, and a read that guards a decision (a permission, a balance, a stock level, an entitlement), goes to the primary. Writes go to one primary.
- Check: Reviewer finds the list of lagging reads in the design. Where a critical path reads after writing, a test asserts it sees its own write.
- Why: A copy is always a little behind. The user who saves and then sees the old value, and the check that passes on a permission already withdrawn, are the bugs this causes.

### SCL-09 A table is partitioned on a measurement, by a key every query carries
- Tiers: M L
- Component: partition
- Stage: design
- Type: soft (review)
- Rule: A table is partitioned only when a measurement shows the need: queries or maintenance on it miss their budget, or old data must be dropped or archived in bulk. Indexing and archiving old rows are tried first (SCL-06). The partition key comes from the access pattern, usually time or tenant, and every query on a critical path includes it.
- Check: Reviewer finds the measurement, the key and the reason for it in the design, and checks that the critical-path queries filter on the key.
- Why: A partitioned table queried without its key searches every partition, which is slower than the table it replaced.

### SCL-10 Sharding is a last step, with its key and its costs written down
- Tiers: L
- Component: shard
- Stage: design
- Type: soft (review)
- Rule: Data is split across database servers only after indexing, caching, a larger server, read replicas and partitioning have been measured and found short. The decision record names the shard key, shows that the critical paths need no query and no transaction across shards, and says how a shard is split or moved, how identifiers stay unique, and how one tenant is still exported, restored and deleted alone (DAT-12). Below tier L this is above the architecture ceiling (SCL-03).
- Check: Reviewer finds the decision record with each of those points answered.
- Why: Sharding cannot be undone cheaply, and it turns every question that spans shards into application code.

### SCL-11 One writer, unless the conflicts are designed
- Tiers: L
- Component: multi-writer
- Stage: design
- Type: soft (review)
- Rule: Each piece of data has one place that accepts writes. More than one writable copy (multi-master, or active in several regions at once) needs a decision record that names the need it meets: writes must survive the loss of a region, or users far apart need local write speed. For each kind of record it says what happens when two copies change it at the same time, and which database invariants no longer hold across copies (DAT-01). Below tier L this is above the architecture ceiling (SCL-03).
- Check: Reviewer finds the decision record, with a conflict rule for each kind of record that is written in more than one place.
- Why: Two writers will disagree. Without a stated rule the database picks a winner, and a user's change disappears without an error.

### SCL-12 A shared cache never holds a private response
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: A response that depends on who is asking (the user, the tenant, a permission, an entitlement) tells every cache between the application and the browser not to store it for anyone else. Only responses that are the same for everybody are cached by a content delivery network or a shared proxy cache. A new endpoint is not cacheable until the design says it may be.
- Check: Test calls an endpoint behind login and asserts the response forbids shared caching. Where a content delivery network is used, its configuration caches only the paths the design lists.
- Why: One wrongly cached page shows one customer's data to the next visitor, and the application's access checks never see that request.

### SCL-13 Content served from the edge is versioned and can be purged
- Tiers: M L
- Component: cdn
- Stage: design, release
- Type: soft (review)
- Rule: Static files are published under names that change when their content changes, so they can be cached for a long time, and the document that refers to them is cached briefly or not at all. There is a way to purge a cached item, and it has been tried. Speeding up dynamic responses through the delivery network is a capacity component and cites its measurement (SCL-01). Edge locations that store or log personal data lie in the profile's regions (DAT-10).
- Check: Reviewer finds the caching rule for each kind of content, and the purge procedure, in the design or the runbook.
- Why: A long cache time without versioned names means users keep a broken file until it expires, and nobody can take it back.

### SCL-14 Code at the edge is a deployable, and the origin still decides
- Tiers: M L
- Component: cdn
- Stage: design
- Type: soft (review)
- Rule: Logic that runs in the delivery network (rewriting requests, redirects, token checks, personalisation) counts as a deployable of its own: it is in the repository, tested, and released through the pipeline (DLV-07). It keeps no data of record and holds only the secrets it needs. A check it makes (authentication, a permission, a rate limit) is made again at the origin, which never trusts a request only because it came through the edge.
- Check: Reviewer finds the edge code in the repository and the pipeline, and an origin-side check for each check made at the edge.
- Why: Edge code that is the only guard is bypassed by anyone who reaches the origin directly, and edge code outside the repository changes with no review.

### SCL-15 A scheduled job runs once, however many instances are running
- Tiers: M L
- Component: multi-instance
- Stage: design, code
- Type: soft (review)
- Rule: Work that runs on a timer is started from exactly one place: the platform's scheduler, or a lock that only one instance can hold at a time, taken in the database or another shared store. The lock expires by itself when its holder dies. The job is still safe to run twice (BND-09), because a lock can be lost halfway.
- Check: Reviewer finds, for each scheduled job, the one place that starts it or the lock it takes.
- Why: The day a second instance is added, every nightly job runs twice: two invoices, two reminder emails.

### SCL-16 A design states its numbers
- Tiers: M L
- Stage: design
- Type: soft (review)
- Rule: Before choosing components, the design estimates what it must carry over the next twelve months, starting from the profile's targets: requests per second at peak (daily volume times a stated peak factor), concurrent users, the rows and the bytes added each month, and the storage that adds up to. It also states the work one request causes downstream (rows read, items scored, calls fanned out), because that multiplies the load on the next stage, and the share of the load that the busiest tenant, key or region can take. Rough figures with a stated margin are enough. Each capacity choice in the design refers to one of these numbers.
- Check: Reviewer finds the estimate in the design doc, and the number behind each capacity choice.
- Why: Ten minutes of arithmetic shows whether the data fits one database for ten years or outgrows it in six months. Either answer changes the design.

### SCL-17 Automatic scaling has a floor, a ceiling and a real signal
- Tiers: M L
- Component: autoscaling
- Stage: design, release
- Type: soft (review)
- Rule: Where the number of instances changes by itself, the configuration has a minimum, a maximum that fits the environment's cost ceiling (CST-01), and a signal that reflects load on the resource that is actually constrained. The maximum stays inside what the dependencies can take: instances multiplied by pool size stays below the database's connection limit (SCL-05). Reaching the maximum raises an alert. A new instance takes traffic only when it reports ready (OBS-04).
- Check: Reviewer finds the minimum, the maximum, the signal and the alert in the infrastructure definition.
- Why: Scaling without a ceiling turns a traffic spike, or an attack, into a bill. More instances in front of a full database make the outage worse.
