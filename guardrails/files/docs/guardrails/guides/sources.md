# Sources

Every decision entry cites sources by the key in brackets. Each line: key, kind, title, link, and what it contributes. Kinds: **case** (a company describing what it hit and what it changed), **incident** (a published failure), **sizing** (a published sizing guide), **guidance** (reference guidance from a vendor, standard body or recognised author), **course** (teaching material, illustrative and not a company's own account).

Read on 13 December 2026. A source may change; the claim attributed to it here is what it said then.

## Application size

- [gitlab-sizes]: sizing. GitLab reference architectures. https://docs.gitlab.com/administration/reference_architectures . User counts mapped to requests per second and to architecture, with the point where high availability starts.
- [jira-sizes]: sizing. Jira Data Center size profiles. https://confluence.atlassian.com/enterprise/jira-data-center-size-profiles-955171062.html . Small, medium, large and extra large by users and data volume.
- [stackoverflow-2016]: case. Stack Overflow: the architecture, 2016 edition. https://nickcraver.com/blog/2016/02/17/stack-overflow-the-architecture-2016-edition/ . 209 million requests a day on nine web servers and four database servers.
- [whatsapp-2014]: case. The WhatsApp architecture (High Scalability). http://highscalability.com/blog/2014/2/26/the-whatsapp-architecture-facebook-bought-for-19-billion.html . 450 million users with 32 engineers; optimise one server before adding more.
- [instagram-2011]: case. What powers Instagram. https://instagram-engineering.com/what-powers-instagram-hundreds-of-instances-dozens-of-technologies-adf2e22da2ad . 14 million users with three engineers; simple, proven technology.
- [levelsfyi]: case. How Levels.fyi scaled to millions of users with Google Sheets (ByteByteGo). https://bytebytego.com/guides/how-levelsfyi-scaled-to-millions-of-users-with-google-sheets/ . Start simple and iterate.
- [asvs-levels]: guidance. OWASP Application Security Verification Standard, using the levels. https://github.com/OWASP/ASVS/blob/master/4.0/en/0x03-Using-ASVS.md . Which assurance level suits which kind of application.

## Architecture and boundaries

- [fowler-monolith-first]: guidance. Monolith First, Martin Fowler. https://www.martinfowler.com/bliki/MonolithFirst.html . Successful microservice systems started as monoliths; those built as microservices from scratch ran into trouble.
- [fowler-premium]: guidance. Microservice Premium, Martin Fowler. https://martinfowler.com/bliki/MicroservicePremium.html . Do not consider microservices unless the system is too complex to manage as a monolith.
- [shopify-monolith]: case. Deconstructing the monolith, Shopify. https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity . More than a thousand developers on one modular monolith with measured boundaries.
- [segment-monolith]: case. Goodbye microservices, Segment. https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices . 140 services run by three engineers, merged back into one service.
- [primevideo]: case. Prime Video monitoring service (InfoQ report). https://www.infoq.com/news/2023/05/prime-ec2-ecs-saves-costs/ . A distributed serverless design reached 5% of expected load; one process cut cost by 90%.
- [uber-doma]: case. Domain-oriented microservice architecture, Uber. https://www.uber.com/blog/microservice-architecture/ . 2,200 services, grouped into 70 domains with one gateway each; advice by company size.
- [github-partitioning]: case. Partitioning GitHub's relational databases. https://github.blog/engineering/infrastructure/partitioning-githubs-relational-databases-scale/ . Schema domains and separate clusters before any sharding.
- [netflix-api]: case. Evolution of the Netflix API architecture (ByteByteGo). https://bytebytego.com/guides/evolution-of-the-netflix-api-architecture/ . Monolith, direct access, aggregation gateway, federated gateway.
- [uber-api]: case. Evolution of Uber's API layer (ByteByteGo). https://bytebytego.com/guides/evolution-of-ubers-api-layer/ . Three generations of gateway.
- [azure-gateway]: guidance. API gateways, Azure Architecture Center. https://learn.microsoft.com/en-us/azure/architecture/microservices/design/gateway . The problems of clients calling services directly, and what a gateway does.
- [azure-gateway-offloading]: guidance. Gateway Offloading pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-offloading . When to move shared concerns to a gateway; never business logic.
- [azure-gateway-aggregation]: guidance. Gateway Aggregation pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-aggregation . When one client operation needs several backends.
- [azure-bff]: guidance. Backends for Frontends pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends . A backend per kind of client, and when not.
- [azure-ambassador]: guidance. Ambassador pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/ambassador . An out-of-process proxy for outbound calls, and when a client library is better.
- [azure-acl]: guidance. Anti-corruption Layer pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer . A translating layer between systems with different meanings.
- [azure-strangler]: guidance. Strangler Fig pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig . Replacing a system gradually, and when that is not worth it.

## Messaging and events

- [azure-load-leveling]: guidance. Queue-Based Load Leveling pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling . A queue as a buffer against spikes.
- [azure-competing-consumers]: guidance. Competing Consumers pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers . Work queues, ordering, idempotency, poison messages.
- [azure-pubsub]: guidance. Publisher-Subscriber pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber . When to broadcast, and when not.
- [azure-eda]: guidance. Event-driven architecture style. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven . When to use it, its challenges, publish and subscribe versus streaming.
- [aws-messaging]: guidance. Amazon SQS, SNS or EventBridge decision guide. https://docs.aws.amazon.com/decision-guides/latest/sns-or-sqs-or-eventbridge/sns-or-sqs-or-eventbridge.html . Queue, topic or event bus.
- [linkedin-log]: case. The Log, Jay Kreps, LinkedIn. https://engineering.linkedin.com/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying . Why LinkedIn built Kafka: point-to-point pipelines between many systems.
- [slack-jobqueue]: case. Scaling Slack's job queue. https://slack.engineering/scaling-slacks-job-queue/ . A Redis queue at 1.4 billion jobs a day, the outage that showed its limit, and Kafka added in front.
- [mcdonalds-events]: case. McDonald's event-driven architecture (ByteByteGo). https://bytebytego.com/guides/mcdonalds-event-driven-architecture/ . Event registry with schemas, an event gateway, clusters per domain.

## Data and scaling the database

- [pg-indexes]: guidance. PostgreSQL documentation, indexes. https://www.postgresql.org/docs/current/indexes-intro.html . Indexes add overhead to writes; remove the ones seldom used.
- [pg-partitioning]: guidance. PostgreSQL documentation, table partitioning. https://www.postgresql.org/docs/current/ddl-partitioning.html . Rule of thumb for when partitioning pays, and how to choose the key.
- [pg-connections]: guidance. PostgreSQL wiki, number of database connections. https://wiki.postgresql.org/wiki/Number_Of_Database_Connections . Why fewer active connections give more throughput.
- [aws-replicas]: guidance. Amazon RDS read replicas. https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html . Uses of a read replica, asynchronous copying, the difference from a standby.
- [figma-postgres]: case. 100x Postgres scaling at Figma (ByteByteGo). https://bytebytego.com/guides/100x-postgres-scaling-at-figma/ . The order: larger server, replicas, pooling, tables moved to separate databases, then sharding.
- [notion-sharding]: case. Sharding Postgres at Notion. https://notion.com/blog/sharding-postgres-at-notion . The symptoms that forced sharding, the key they chose, and the regret of waiting too long.
- [azure-sharding]: guidance. Sharding pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/sharding . When to shard, when not, and the three strategies.
- [discord-messages]: case. How Discord stores billions of messages. https://discord.com/blog/how-discord-stores-billions-of-messages . A simple first store, replaced when data no longer fitted in memory.
- [azure-cqrs]: guidance. CQRS pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs . When separate read and write models pay off, and when not.
- [fowler-cqrs]: guidance. CQRS, Martin Fowler. https://martinfowler.com/bliki/CQRS.html . Be very cautious; only for specific portions of a system.
- [azure-materialized-view]: guidance. Materialized View pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view . Prepared views for data that is hard to query.
- [azure-event-sourcing]: guidance. Event Sourcing pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing . When to use it, and the list of cases where not to.
- [azure-saga]: guidance. Saga pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/saga . Consistency across services with compensation; choreography versus orchestration.
- [azure-tenancy]: guidance. Tenancy models, Azure Architecture Center. https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/tenancy-models . Shared, per-tenant data, mixed and dedicated models with their trade-offs.
- [azure-stamps]: guidance. Deployment Stamps pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/deployment-stamp . Copies of the whole system per group of tenants.

## Caching and delivery

- [aws-caching]: guidance. Caching challenges and strategies, Amazon Builders' Library. https://aws.amazon.com/builders-library/caching-challenges-and-strategies/ . When to add a cache, the risks, local versus shared, expiry.
- [azure-cache-aside]: guidance. Cache-Aside pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside . When to load into a cache on demand, and when not.
- [netflix-caching]: case. Four ways Netflix uses caching (ByteByteGo). https://bytebytego.com/guides/4-ways-netflix-uses-caching-to-hold-user-attention/ . Look-aside, transient data, precomputed results, high-volume data.
- [azure-static-content]: guidance. Static Content Hosting pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/static-content-hosting . Static files from storage and a delivery network; versioned addresses and purging.
- [cloudflare-wcd]: incident. Web cache deception, Cloudflare. https://blog.cloudflare.com/understanding-our-cache-and-the-web-cache-deception-attack/ . How a private page ends up in a shared cache.
- [aws-autoscaling]: guidance. Target tracking scaling, Amazon EC2 Auto Scaling. https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-scaling-target-tracking.html . Which metric can drive automatic scaling.
- [azure-leader-election]: guidance. Leader Election pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/leader-election . One instance coordinates, through a shared lease.

## Performance and reliability

- [nielsen-limits]: guidance. Response times: the three important limits, Nielsen Norman Group. https://www.nngroup.com/articles/response-times-3-important-limits/ . 0.1 second, 1 second, 10 seconds.
- [web-vitals]: guidance. Web Vitals, Google. https://web.dev/articles/vitals . Thresholds for page loading and interaction at the 75th percentile.
- [sre-monitoring]: guidance. Monitoring distributed systems, Google SRE book. https://sre.google/sre-book/monitoring-distributed-systems/ . Four golden signals, symptoms over causes, percentiles over averages.
- [aws-timeouts]: guidance. Timeouts, retries and backoff with jitter, Amazon Builders' Library. https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ . How to choose a timeout; when retries help and when they harm.
- [stripe-idempotency]: case. Designing robust and predictable APIs with idempotency, Stripe. https://stripe.com/blog/idempotency . Idempotency keys make retries safe.
- [stripe-rate-limiters]: case. Scaling your API with rate limiters, Stripe. https://stripe.com/blog/rate-limiters . Four limiters, in the order to add them.
- [shopify-payments]: case. Ten principles for resilient payment systems, Shopify (ByteByteGo). https://bytebytego.com/guides/10-principles-for-building-resilient-payment-systems-by-shopify/ . Timeouts, circuit breakers, idempotency keys, reconciliation.
- [azure-circuit-breaker]: guidance. Circuit Breaker pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker . When to stop calling a failing dependency.
- [azure-bulkhead]: guidance. Bulkhead pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead . Separate resources per dependency or consumer.
- [gitlab-outage]: incident. Postmortem of the GitLab.com database outage of 31 January 2017. https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/ . Several backup methods, none usable; six hours of data lost.
- [codespaces]: incident. Code Spaces put out of business (CSO Online). https://www.csoonline.com/article/2366122/hacker-puts-full-redundancy-codehosting-firm-out-of-business.html . An attacker with console access deleted data and backups together.

## Security

- [owasp-upload]: guidance. OWASP File Upload Cheat Sheet. https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html . The controls for accepting files.
- [azure-valet-key]: guidance. Valet Key pattern. https://learn.microsoft.com/en-us/azure/architecture/patterns/valet-key . Time-limited, narrowly scoped access to stored files.
- [owasp-ssrf]: guidance. OWASP Server-Side Request Forgery Prevention Cheat Sheet. https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html . The two cases and the defence for each.
- [capitalone]: incident. Capital One breach and server-side request forgery (TechTarget). https://www.techtarget.com/cybersecurity/news/252467901/Capital-One-hack-highlights-SSRF-concerns-for-AWS . More than 100 million people affected; the likely path ran through a server that fetched an internal address.

## Delivery, AI and code

- [fowler-test-pyramid]: guidance. The practical test pyramid, on martinfowler.com. https://martinfowler.com/articles/practical-test-pyramid.html . Many small tests, few end-to-end tests.
- [fowler-toggles]: guidance. Feature toggles, on martinfowler.com. https://martinfowler.com/articles/feature-toggles.html . Four kinds of toggle and how long each should live.
- [dora-metrics]: guidance. DORA software delivery metrics. https://dora.dev/guides/dora-metrics-four-keys/ . Five measures of delivery throughput and stability.
- [anthropic-agents]: guidance. Building effective agents, Anthropic. https://www.anthropic.com/research/building-effective-agents . Single call, workflow or agent.
- [openai-accuracy]: guidance. Optimizing LLM accuracy, OpenAI. https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy . Prompting, retrieval or fine-tuning, and in which order.
- [sds-course]: course. System Design Simplified, The Software Frontier, sixteen parts. https://www.thesoftwarefrontier.com/p/system-design-simplified-a-beginners . Used as a checklist of topics.
- [systemdesigner]: course. System Designer case studies. https://www.systemdesigner.net/case-studies . Illustrative designs. The pages say themselves that their figures are planning inputs and not the named companies' data, so they are cited only for a design idea, never for a number or a company's history.
