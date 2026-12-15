# Decisions: scaling and caching

### scale-up-or-out: A larger server, or more of them
- Signs: a measured resource is exhausted: processor, memory, disk throughput or connections.
- Try first: find the bottleneck on one machine and remove it. WhatsApp raised one server from 200,000 to more than 2 million connections by profiling and removing contention, and added hardware only when returns diminished [whatsapp-2014]. Stack Overflow credits a hardware upgrade and performance tuning for its lower processing times [stackoverflow-2016].
- Options:
  - **A larger server**: the simplest step, and it keeps queries and transactions as they are [azure-sharding]. Figma's first step was a larger database instance [figma-postgres].
  - **More identical instances behind a load balancer**: fits when availability needs redundancy, or one instance cannot carry the peak. GitLab recommends redundancy for every component from 3,000 users [gitlab-sizes].
- Not when: the constraint is the database, not the application. More application instances in front of a full database make it worse.
- By scale: S one instance, sized up when measured. M two or more instances for redundancy. L instances per component.
- Evidence: [whatsapp-2014] [stackoverflow-2016] [figma-postgres] [gitlab-sizes] [azure-sharding]
- Strength: case studies and a sizing guide.
- Rules: SCL-01, SCL-02, SCL-16

### indexing: When to add a database index
- Signs: a query on a growing table is slow; its plan reads the whole table to find a few rows; reads drive the database's processor.
- Try first: look at the plan of the actual slow query. Add nothing for a query that does not exist.
- Options:
  - **An index on the columns the query filters, joins or sorts by**: the database "can use a more efficient method for locating matching rows" [pg-indexes].
  - **Remove an index**: "indexes that are seldom or never used in queries should be removed" [pg-indexes].
- Not when: the table is small, or it is written far more often than read. An index "adds overhead to data manipulation operations", because the database must keep it in step with the table on every change [pg-indexes].
- By scale: every scale. On S it matters as soon as one table grows without bound.
- Evidence: [pg-indexes]
- Strength: database vendor documentation. No case study was collected for this entry.
- Rules: SCL-06, PRF-07

### caching: Whether to add a cache
- Signs: a dependency is slow, expensive to scale, or throttles on a few hot keys; the same result serves many requests; the readers can accept data that is slightly out of date [aws-caching].
- Try first: fix the query, the index or the data store. Discord wanted predictable performance without having to put a cache in front of its message store, and chose the store accordingly [discord-messages].
- Options: see cache-strategy for which kind.
- Not when: "the data is sensitive or security related... always retrieve this type of data from the primary source"; "most requests don't experience a cache hit" [azure-cache-aside]; or the system would not survive without the cache.
- By scale: S the framework's and the browser's caching only. M a shared cache when measured. L caches per service.
- Evidence: [aws-caching] [azure-cache-aside] [discord-messages] [netflix-caching]
- Strength: reference guidance and case studies. Amazon's warning is that a service can become "addicted to its cache": a cold or failed cache then floods the dependency behind it. It advises load tests with the cache switched off [aws-caching].
- Component: cache
- Rules: SCL-07, SCL-12, SCL-01

### cache-strategy: Which caching strategy for which situation
- Signs: the decision to cache is made (see caching). The strategy follows from how the data changes and who reads it.
- Options:
  - **Load on demand, beside the store** (cache-aside, look-aside): the application reads the cache, and on a miss reads the store and fills the cache. Fits unpredictable demand [azure-cache-aside]. Netflix uses it in front of its services and database [netflix-caching]. It does not guarantee that cache and store agree.
  - **Fill ahead of the read** (priming, precomputing): fits data that is static or can be computed in advance. Netflix computes each profile's home page in nightly jobs and serves it from the cache [netflix-caching]. Azure advises priming at startup when the data set is static and fits in the cache [azure-cache-aside].
  - **Through the cache** (read-through, write-through): gives one uniform interface, but the cache becomes part of the store's availability [aws-caching].
  - **Inside each instance**: quick and cheap, with no extra servers. Each instance holds different data, a new instance starts empty, and the load on the dependency grows with the number of instances [aws-caching].
  - **One shared cache for all instances**: consistent across instances and survives a deployment, but it is one more thing to operate and the application needs a path for when it is down [aws-caching].
  - **Short-lived data kept only in the cache**: fits data that may be lost, such as the playback session data Netflix keeps this way [netflix-caching]. Never for data of record.
  - **Write to the cache first and to the store later** (write-behind): risks losing writes when the cache fails before it has written them [sds-course]. Not for data that matters.
- Try first: the expiry rules that every strategy needs. Set the lifetime by how stale the data may be. Use a soft lifetime that triggers a refresh and a hard one after which stale data is no longer served. Cache failures too, briefly, so an outage is not hammered. Let only one request fetch a missing item while the others wait [aws-caching].
- Not when: session state in an in-instance cache when there are several instances [azure-cache-aside].
- By scale: S in-instance or none. M one shared cache, load on demand. L mixed, per kind of data.
- Evidence: [aws-caching] [azure-cache-aside] [netflix-caching] [sds-course]
- Strength: reference guidance and one case study. The write-behind warning rests on course material only.
- Component: cache
- Rules: SCL-07, SCL-12

### read-replica: A copy of the database for reads
- Signs: read volume is the bottleneck, not writes or storage; reports or analytics slow down production [aws-replicas]. "Your bottleneck is read volume" is exactly the case where replicas and caching fit better than sharding [azure-sharding].
- Try first: indexes and query fixes, then a larger server.
- Options:
  - **Read replica**: reads are routed to a copy that is updated asynchronously, so its data can be stale [aws-replicas]. Figma added replicas early in its growth [figma-postgres].
  - **Standby for availability**: replicated synchronously and not used for reads. A different purpose from a read replica [aws-replicas].
- Not when: the reads must see the latest write. And a replica is not a backup: in the GitLab outage the secondary had fallen behind and could not catch up, and was never meant as a backup [gitlab-outage].
- By scale: S none. M one, when measured. L several.
- Course options:
  - **Asynchronous or synchronous copy**: with an asynchronous copy the lag is also the amount of data lost if the primary fails; a synchronous copy loses nothing but makes every write wait [sd-replication].
  - **Say per operation how fresh a read must be** [sd-advanced-scaling]: strong (the latest write or an error; a balance check), bounded staleness (at most a stated age; a dashboard), session (a user sees their own writes; editing a profile and viewing it), eventual (copies converge; a view count).
  - A replica can break the expectation that a user reads back what they just wrote [sd-latency].
- Evidence: [aws-replicas] [azure-sharding] [figma-postgres] [gitlab-outage]
- Strength: reference guidance, one case study, one incident.
- Component: replica
- Rules: SCL-08, REL-11, SCL-01

### partitioning: Splitting a table, or moving tables apart
- Signs: a table is larger than the database server's memory; most heavily used rows sit in one recent slice; old data must be removed in bulk [pg-partitioning]. Or one database cluster carries unrelated features and an incident there hits all of them [github-partitioning].
- Try first: indexes, and archiving rows nobody reads.
- Options:
  - **Partition one table**: the rule of thumb is that "the size of the table should exceed the physical memory of the database server". Choose the key from "the column or set of columns which most commonly appear in WHERE clauses" [pg-partitioning].
  - **Move groups of tables to their own databases**: Figma moved its high-traffic tables into separate databases before any sharding [figma-postgres]. GitHub split one cluster that served 950,000 queries per second by feature area, and halved the load per host [github-partitioning].
- Not when: the table fits in memory. "Too many partitions can mean longer query planning times and higher memory consumption" [pg-partitioning].
- By scale: S none. M one or two large tables, when measured. L routine.
- Evidence: [pg-partitioning] [figma-postgres] [github-partitioning]
- Strength: vendor documentation and case studies.
- Component: partition
- Rules: SCL-09, SCL-01

### sharding: Splitting data across database servers
- Signs: "the total data volume exceeds the storage capacity of a single database instance, and no vertical scaling option addresses the shortfall" [azure-sharding]. At Notion the signs were processor spikes, unsafe migrations, and maintenance (VACUUM) that stalled until transaction identifiers risked running out [notion-sharding]. At Figma, tables of several terabytes and disk throughput beyond what the platform offered [figma-postgres].
- Try first: everything else, in the order Figma took: a larger server, read replicas, connection pooling, tables moved to separate databases [figma-postgres].
- Options:
  - **By lookup, usually on the tenant**: a map routes each request to its shard. Fits multi-tenant products [azure-sharding]. Notion chose the workspace as the key because users query within one workspace, and spread 480 logical shards over 32 databases [notion-sharding].
  - **By range**: keeps related items together and suits range queries, but does not balance load evenly [azure-sharding].
  - **By hash**: spreads load evenly, but rebalancing is difficult [azure-sharding].
- Not when: "your bottleneck is read volume, not write volume or storage capacity" [azure-sharding]. Sharding "introduces substantial and permanent complexity", and queries across shards add latency and cost [azure-sharding].
- By scale: S and M never, but keep the likely key (the tenant) on every row from the start. L when the signs appear. Notion's main regret was waiting too long, while it also warns that sharding too early constrains the product [notion-sharding].
- Course options: what each choice of key is good for, and what goes wrong [sd-advanced-scaling]:
  - **Hash by tenant**: keeps a tenant's reads and writes together, but one very large tenant stays an indivisible hot spot.
  - **Hash by entity, such as the order**: spreads single writes well, but a tenant's history must be gathered from every shard.
  - **Range by time**: makes scans over a period direct, but all current writes land in the newest range.
  - **Directory**: lets one hot tenant be moved alone, but the directory becomes a component every request depends on.
- Evidence: [azure-sharding] [notion-sharding] [figma-postgres]
- Strength: case studies and reference guidance.
- Component: shard
- Rules: SCL-10, DAT-12

### cdn: A content delivery network
- Signs: the product serves static resources and wants to lower hosting cost, or has users in more than one geographical area [azure-static-content].
- Try first: versioned file names and correct caching headers from the application itself.
- Options:
  - **Static files only**: the common case. Publish changed files at new, versioned addresses before the pages that refer to them [azure-static-content].
  - **Media from the edge, control from the centre**: a design in which the catalogue and permissions stay in the central system and the media is served close to viewers. Described in course material only [systemdesigner].
- Not when: "the application must process or personalize content for each request", or "the volume of static content is very small" [azure-static-content].
- By scale: S the hosting platform's default. M static files, when users are spread out. L also dynamic content, when measured.
- Evidence: [azure-static-content] [cloudflare-wcd]
- Strength: reference guidance and a documented attack. Two warnings: a purge takes time and does not clear browsers [azure-static-content], and a private page can be stored and served to others when the origin answers a made-up path such as a page address ending in an image file name [cloudflare-wcd].
- Component: cdn
- Rules: SCL-12, SCL-13, SCL-14

### autoscaling: Changing the number of instances automatically
- Signs: load varies through the day or week by more than the cost of running for the peak all the time.
- Try first: a fixed number of instances sized for the peak, when the difference is small.
- Options:
  - **Scale on a utilisation measure**: the measure must change in proportion to the number of instances. Total request count and latency do not, so they cannot drive it directly; average processor use and requests per instance can [aws-autoscaling].
- Not when: start-up is slow compared with the spike. New instances must be warm before they count [aws-autoscaling].
- By scale: S none. M when measured. L routine.
- Evidence: [aws-autoscaling]
- Strength: one vendor's documentation. No case study was collected, and the source says nothing about an upper limit; the limit in rule SCL-17 is this package's own requirement.
- Component: autoscaling
- Rules: SCL-17, SCL-05, CST-01

### scheduled-jobs: A job on a timer when several instances run
- Signs: more than one instance of the application runs, and a job on a timer would start on each of them.
- Try first: the platform's scheduler, which starts the job once.
- Options:
  - **A shared lease**: instances race for a lock in a shared store; the holder runs the job and must keep renewing the lease [azure-leader-election].
- Not when: there is "a natural leader or dedicated process", or ordinary locking on the data is enough [azure-leader-election].
- By scale: S not needed with one instance. M and L always.
- Evidence: [azure-leader-election]
- Strength: reference guidance.
- Component: multi-instance
- Rules: SCL-15, BND-09

### connection-pool: How many database connections
- Signs: the database slows down as more application instances or workers connect.
- Try first: a pool with a fixed upper limit.
- Options:
  - **Size by processor cores**: the PostgreSQL project's rule of thumb for active connections is about twice the number of cores plus the number of disks in use; beyond that, contention lowers throughput [pg-connections].
  - **A pooler in front of the database**: Figma and Instagram both ran one [figma-postgres] [instagram-2011].
- Not when: never skip it.
- By scale: every scale.
- Evidence: [pg-connections] [figma-postgres] [instagram-2011]
- Strength: vendor guidance and case studies.
- Rules: SCL-05, PRF-05

### multi-writer: More than one copy that accepts writes
- Signs: writes must survive the loss of a whole region, or writers far apart need local write speed.
- Try first: one writer with a standby and a tried failover.
- Options:
  - **Single leader**: one copy accepts writes and the others follow [sd-replication].
  - **Several leaders**: only when latency or availability justifies it, and it needs a model for conflicting writes [sd-advanced-scaling].
  - **Leaderless with a quorum**: a write and a read each need enough copies to overlap (readers plus writers greater than the number of copies) [sd-advanced-scaling].
- Not when: there is no designed answer to two conflicting writes to the same record.
- By scale: S and M never. L by decision record.
- Evidence: [sd-replication] [sd-advanced-scaling]
- Strength: course material only. No case study was researched, so treat the rule as this package's proposal supported by teaching material.
- Component: multi-writer
- Rules: SCL-11

### load-testing: Proving the capacity before it is needed
- Signs: a first production release, or a known peak such as a campaign, a season or a launch.
- Try first: a test at today's expected peak with a realistic mix of requests.
- Options:
  - **Kinds of test**: load (the expected peak), stress (beyond it, to find the limit), spike (a sudden jump), endurance (hours, to find leaks), volume (large data) [sd-scalability].
  - **Regular tests in production**: Shopify ran five scale tests between April and October, the last above its forecast peak, and drills at 150% of the previous year's peak. The tests exposed queue backlogs, an unplanned failover, partition and timeout settings and a rate-limit bottleneck before the real event [shopify-bfcm].
  - **Game days**: faults injected on the critical journeys, such as added network latency and a lost cache [shopify-bfcm].
  - **A performance test in the pipeline**: each critical path against a known workload, failing the build over its budget. This is this package's proposal.
- Not when: testing a long-term target nobody expects this year.
- By scale: S a smoke test before launch. M before each known peak. L regularly, in production, with injected faults.
- Evidence: [shopify-bfcm] [sd-scalability]
- Strength: one case study at very large scale and course material. Shopify's 150% is the only published multiple found; the multiples in the profile are this package's proposal.
- Own proposal: PRF-02
- Rules: SCL-04, PRF-02, SCL-16

### staged-search: Searching and ranking a large catalogue
- Signs: users search a catalogue too large to score in full for every request, and the order of results matters to the business.
- Try first: one query on the primary store with filters and an index, ordered by a simple rule.
- Options:
  - **Stages that narrow**: a cheap first stage scores a broad set and passes a shrinking set to heavier stages. At Airbnb the first stage scores tens of thousands of homes and each later stage sees fewer [airbnb-retrieval-2026].
  - **Work per request as the capacity number**: the load on the ranking stage is requests times candidates. In the course's example, 6,000 searches a second with 800 candidates each are 4.8 million scores a second [sd-airbnb-case]. The figures are the course's illustration.
  - **Peak from daily volume**: average rate times a peak factor (5 in the course's example), and the share one hot region can take, because demand concentrates [sd-airbnb-case].
  - **Stability over the best score**: Airbnb chose an index type with lower recall because it stayed stable under filters and frequent updates and used less memory [airbnb-retrieval-2026].
  - **A scorer built for the deadline**: Airbnb wrote its own scorer to meet "the strict latency requirement of search" [airbnb-search-2018].
  - **Confirmation at the end**: see estimate-or-authority.
- Not when: a separate search system is added before the primary store's own search has been measured and found short (DAT-14).
- By scale: S and M the primary store's search. L a separate index with stages.
- Evidence: [airbnb-retrieval-2026] [airbnb-search-2018] [sd-airbnb-case]
- Strength: two papers by one company at very large scale; course material for the arithmetic. No source was found for a threshold at which stages become necessary.
- Rules: SCL-16, DAT-14, PRF-01, SCL-01, GOV-08
