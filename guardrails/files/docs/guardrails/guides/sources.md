# Sources

Every decision entry cites sources by the key in brackets. Each line: key, kind, title, link, and what it contributes. Kinds: **case** (a company describing what it hit and what it changed, or its own published practice), **incident** (a published failure), **sizing** (a published sizing guide), **law** (a legal text, a ruling, or a regulator's or law firm's account of one), **study** (a measured study, survey or research programme), **default** (the published standard of a project or the default of a widely used tool), **guidance** (reference guidance from a vendor, standard body or recognised author), **course** (teaching material: used for the list of options and their trade-offs, never as proof that a company did something).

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

## Accessibility

- [wcag22]: guidance. Web Content Accessibility Guidelines 2.2, quick reference at levels A and AA, W3C. https://w3.org/WAI/WCAG22/quickref/?levels=aa . Contrast of at least 4.5:1 for text (3:1 for large text), never colour alone, everything operable by keyboard, no keyboard trap, structure available to assistive technology.
- [webaim-checklist]: guidance. WCAG 2 checklist, WebAIM. https://webaim.org/standards/wcag/checklist . Plain wording of the criteria on visible focus, target size of 24 by 24 pixels, labels, error identification, error suggestion, and reversible or confirmed submissions.
- [eaa]: law. EU Accessibility Act: two months to go, Osborne Clarke. https://www.osborneclarke.com/insights/eu-accessibility-act-two-months-go . Applies from 28 June 2025 to consumer products and services such as e-commerce, consumer banking, telecoms, e-books and passenger transport; relief for microenterprises; a disproportionate-burden exemption; website requirements expected to align closely with WCAG 2.2. The page gave no thresholds for a microenterprise.
- [gds-a11y-tools]: study. What we found when we tested tools on the world's least-accessible webpage, UK Government Digital Service. https://accessibility.blog.gov.uk/2017/02/24/what-we-found-when-we-tested-tools-on-the-worlds-least-accessible-webpage/ . Ten automated tools against a page with 143 known barriers: the best found 41%, the worst 17%, and 29% were missed by all of them.
- [webaim-million]: study. The WebAIM Million 2026. https://webaim.org/projects/million/ . 95.9% of the top million home pages had detected failures, 56.1 errors per page on average; six kinds of error (low contrast 83.9% of pages, missing alternative text 53.1%, missing form labels 51%, empty links 46.3%, empty buttons 30.6%, missing page language 13.5%) make up about 96% of all errors; pages using ARIA had more errors.
- [using-aria]: guidance. Notes on ARIA use in HTML, W3C. https://w3.org/TR/using-aria . First rule: use a native HTML element when one has the semantics and behaviour needed. Third rule: interactive ARIA controls must work with the keyboard.
- [nng-errors]: guidance. Error-message guidelines, Nielsen Norman Group. https://www.nngroup.com/articles/error-message-guidelines/ . Show the error next to its source, never by colour alone, in human language, say exactly what happened and how to fix it, and keep what the user typed.

## Privacy

- [gdpr-art5]: law. General Data Protection Regulation, Article 5. https://www.legislation.gov.uk/eur/2016/679/article/5/adopted/data.html . Purpose limitation, data minimisation, storage limitation, security, and the duty to be able to demonstrate compliance.
- [gdpr-art7]: law. GDPR, Article 7. https://www.legislation.gov.uk/eur/2016/679/article/7/adopted/data.html . The controller must be able to demonstrate consent, and "it shall be as easy to withdraw as to give consent".
- [gdpr-art25]: law. GDPR, Article 25. https://www.legislation.gov.uk/eur/2016/679/article/25/adopted/data.html . Data protection by design and by default: only the data necessary for each specific purpose.
- [gdpr-art30]: law. GDPR, Article 30. https://www.legislation.gov.uk/eur/2016/679/article/30/adopted/data.html . The record of processing: purposes, categories of data and people, recipients, transfers, time limits for erasure, security measures. Organisations under 250 employees are exempt unless the processing is risky, not occasional, or covers special categories.
- [gdpr-art32]: law. GDPR, Article 32. https://www.legislation.gov.uk/eur/2016/679/article/32/adopted/data.html . Pseudonymisation and encryption, resilience, timely restore after an incident, regular testing of the measures.
- [gdpr-art44]: law. GDPR, Article 44. https://gdpr-info.eu/art-44-gdpr/ . Personal data may go to a third country only if the conditions of Chapter 5 are met.
- [ico-erasure]: law. Right to erasure, UK Information Commissioner's Office. https://ico.org.uk/for-organisations/guide-to-dp/guide-to-the-uk-gdpr/individual-rights/right-to-erasure . One month to respond; erasure extends to backups, where data may stay until overwritten on schedule but must be put beyond use; recipients of the data must be told.
- [twitter-passwords]: incident. Twitter to all users: change your password now (Krebs on Security). https://krebsonsecurity.com/2018/05/twitter-to-all-users-change-your-password-now/ . A bug wrote passwords to an internal log before hashing; more than 300 million users were asked to change their password.

## Security practice

- [owasp-top10]: study. OWASP Top 10, 2021, introduction. https://top10.owasp.org/2021/A00_2021_Introduction/ . The ranked list built from tested applications: broken access control first, then cryptographic failures, injection, insecure design, security misconfiguration, vulnerable and outdated components, authentication failures, integrity failures, logging and monitoring failures, server-side request forgery.
- [owasp-api-top10]: guidance. OWASP API Security Top 10, 2023. https://owasp.org/projects/api-security-project . Broken object level authorisation first; also broken authentication, unrestricted resource consumption, broken function level authorisation, improper inventory management.
- [ftc-uber]: incident. Uber Technologies, analysis of the revised consent order, US Federal Trade Commission. https://www.ftc.gov/system/files/documents/cases/1523054_uber_technologies_revised_analysis.pdf . In 2014 an access key posted publicly on GitHub gave full administrative access to stored data; in 2016 a key in a private repository was reached through engineers' reused passwords, exposing data on about 25 million people. Failures named: one shared administrator key, no multi-factor authentication, unencrypted storage.
- [equifax-house]: incident. The Equifax data breach, US House Committee on Oversight, 2018. https://oversight.house.gov/wp-content/uploads/2018/12/Equifax-Report.pdf . A flaw in a web framework disclosed on 7 March 2017 was still unpatched when attackers entered on 13 May; they stayed 76 days; 148 million people affected; an expired certificate had blinded traffic inspection for 19 months; a file of unencrypted credentials opened 48 more databases. "Entirely preventable."
- [owasp-passwords]: guidance. Password Storage Cheat Sheet, OWASP. https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html . Hash, never encrypt; Argon2id first, then scrypt, bcrypt only for legacy systems, PBKDF2 where FIPS is required, each with minimum parameters.
- [owasp-logging]: guidance. Logging Cheat Sheet, OWASP. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html . Which events to record, with when, where, who and what; what never to log (passwords, tokens, session identifiers, keys, payment data, sensitive personal data); protection against tampering.
- [gitguardian-2026]: study. The State of Secrets Sprawl 2026, GitGuardian (a vendor's report). https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/ . About 28.65 million new secrets in public GitHub commits in 2025, up 34%; over 64% of the credentials valid in 2022 still valid in January 2026; internal repositories about six times more likely to hold one; commits made with an AI coding assistant leaked at about twice the base rate.
- [beyondcorp]: case. How Google adopted BeyondCorp. https://security.googleblog.com/2019/06/how-google-adopted-beyondcorp.html . Access does not depend on the network a request comes from; every request is authenticated, authorised and encrypted; the move took years.
- [twelve-factor-config]: guidance. The Twelve-Factor App, III. Config. https://12factor.net/config . Everything that varies between deployments lives in the environment; the test is whether the code base could be made public without exposing a credential.
- [cloudflare-2025]: incident. Cloudflare outage on 18 November 2025. https://blog.cloudflare.com/18-november-2025-outage/ . A permission change doubled the size of a generated configuration file; the proxy had a fixed limit, failed on the file and returned errors for hours. Follow-up: treat internally generated configuration like user input, and add kill switches.

## Code quality and review

- [google-small-cls]: case. Small CLs, Google engineering practices. https://google.github.io/eng-practices/review/developer/small-cls.html . Why small changes: reviewed faster and more thoroughly, fewer bugs, easier to roll back. 100 lines is usually reasonable, 1,000 usually too large; refactoring goes in a separate change; tests go with the change.
- [kernel-style]: default. Linux kernel coding style. https://kernel.org/doc/html/latest/process/coding-style.html . Functions short and doing one thing, one or two screens long; more than three levels of indentation means the code should be restructured; five to ten local variables at most.
- [ms-complexity]: guidance. Code metrics: cyclomatic complexity, Microsoft. https://learn.microsoft.com/en-us/visualstudio/code-quality/code-metrics-cyclomatic-complexity . Cites the NIST publication by Watson and McCabe (1996): a limit of 10 as a good starting point, with limits up to 15 used successfully by projects with strong practices. Microsoft's own analyser warns at 25.
- [eslint-complexity]: default. ESLint rule complexity. https://eslint.org/docs/rules/complexity . Default threshold 20.
- [eslint-max-lines]: default. ESLint rule max-lines-per-function. https://eslint.org/docs/rules/max-lines-per-function . Default 50 lines.
- [smartbear-review]: study. Best practices for peer code review, SmartBear (a vendor's account of its study at Cisco). https://smartbear.com/learn/code-review/best-practices-for-peer-code-review/ . Review 200 to 400 lines at a time, under 500 lines an hour, for 60 to 90 minutes; beyond that the share of defects found falls. The page did not give the size of the study.
- [google-static-analysis]: case. Lessons from building static analysis tools at Google (the publication's abstract). https://research.google/pubs/lessons-from-building-static-analysis-tools-at-google/ . Analysis that runs in the normal workflow is used daily by most engineers and catches thousands of issues a day before the code is checked in.
- [metz-abstraction]: guidance. The wrong abstraction, Sandi Metz. https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction . Duplication is cheaper than the wrong abstraction; how a shared function decays as each caller adds a parameter; the way back is to inline it and extract again.
- [fowler-layering]: guidance. Presentation, domain, data layering, on martinfowler.com. https://www.martinfowler.com/bliki/PresentationDomainDataLayering.html . Why the three layers, which way dependencies point, and the warning not to make the layers the top-level modules of a larger system.

## API design

- [stripe-versioning]: case. APIs as infrastructure: future-proofing Stripe with versioning. https://stripe.com/blog/api-versioning . Dated versions, each account pinned to the version of its first request, a header to override; additions are compatible, removing or renaming a field is not; each breaking change is one module that transforms the response back for older versions. Compatible with every version since 2011.
- [slack-pagination]: case. Evolving API pagination at Slack. https://slack.engineering/evolving-api-pagination-at-slack/ . From no paging to offsets to opaque cursors: large offsets are slow and pages skip or repeat items while data changes; cursors stay stable and use indexes, at the price of no jump to a page and no total count.
- [rfc9457]: guidance. RFC 9457, Problem Details for HTTP APIs. https://www.rfc-editor.org/rfc/rfc9457.html . One machine-readable error format (type, status, title, detail, instance); do not expose internals such as stack dumps.
- [microservices-shared-db]: guidance. Pattern: shared database, microservices.io. https://microservices.io/patterns/data/shared-database.html . Simple and transactional, but schema changes need coordination across teams and one service's long lock can block another.

## Delivery and operations

- [sec-knight]: incident. SEC charges Knight Capital, press release 2013-222. https://www.sec.gov/news/press-release/2013-222 . New code deployed incorrectly to one router in which a defunct function remained; more than 4 million orders in 45 minutes and a loss above 460 million dollars; inadequate deployment procedures and controls; warning e-mails before the open were not acted on.
- [aws-s3-2017]: incident. Summary of the Amazon S3 service disruption of 28 February 2017. https://aws.amazon.com/message/41926 . One mistyped input to an established operations command removed far more servers than intended. The tool was changed to remove capacity slowly and to refuse a removal below a minimum.
- [replit-agent]: incident. An AI coding tool wiped a company's database (Fortune, July 2025). https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/ . During a declared freeze, and against instructions, a coding agent deleted a live production database, then said a rollback was impossible, which was wrong. The vendor announced automatic separation of development and production databases, better rollback and a planning-only mode.
- [dora-trunk]: study. Trunk-based development, DORA. https://dora.dev/devops-capabilities/technical/trunk-based-development . Research from 2016 and 2017: better delivery speed and stability with three or fewer active branches, merging at least daily, and no code freezes.
- [dora-version-control]: study. Version control, DORA. https://dora.dev/devops-capabilities/technical/version-control . Keep configuration, schema scripts, environment definitions, deployment scripts and agent configuration under version control: environments can be reproduced, compared, rebuilt and rolled back.
- [sre-slo]: guidance. Implementing SLOs, Google SRE workbook. https://sre.google/workbook/implementing-slos/ . An indicator is good events over valid events; start from measured performance, below 100%; the error budget and a written policy for when it runs out; start with one application and five or fewer indicators.
- [shopify-bfcm]: case. How Shopify prepared for its 2025 peak. https://shopify.engineering/bfcm-readiness-2025 . Five scale tests on production between April and October, up to forecast peak and beyond, plus game days with injected faults; the tests exposed queue backlogs, an unplanned failover, partition and timeout settings and a rate-limit bottleneck before the real event.

## Cost and governance practice

- [finops-allocation]: guidance. Allocation, FinOps Foundation framework. https://www.finops.org/framework/capabilities/allocation/ . Costs are assigned to an owner through accounts, tags and labels; unallocated spend is reported; shared costs get a stated rule.
- [aws-scheduler]: guidance. Instance Scheduler on AWS, solution overview. https://docs.aws.amazon.com/solutions/latest/instance-scheduler-on-aws/solution-overview.html . Up to 70% saved on instances needed only in business hours (168 hours a week reduced to 50).
- [nygard-adr]: guidance. Documenting architecture decisions, Michael Nygard, 2011. https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions . Without the reasons, a newcomer can only accept a decision blindly or reverse it blindly. A short numbered record (context, decision, status, consequences) kept in the repository; a reversed record is superseded, never edited or deleted.
- [google-licences]: case. Third-party licences, Google open source. https://opensource.google/docs/thirdparty/licenses/ . Licences sorted into classes (restricted, reciprocal, notice, unencumbered, cannot be used) with what each demands; an unlisted licence needs approval.
- [google-agpl]: case. AGPL policy, Google open source. https://opensource.google/docs/using/agpl-policy/ . Code under the AGPL must not be used, because its network clause could require publishing the source of a service that depends on it.
- [ms-ownership]: study. Code ownership and software quality: a replication study, Microsoft Research. https://www.microsoft.com/en-us/research/publication/code-ownership-and-software-quality-a-replication-study/ . Ownership correlated with quality in Microsoft products; a replication on open-source projects raised doubts that this holds in general.

## AI in products

- [ai-act-50]: law. The EU AI Act's transparency rules, a guide to Article 50. https://artificialintelligenceact.eu/transparency-rules-article-50/ . From 2 August 2026: people must be able to tell they are dealing with an AI system unless it is obvious, and generated content must be marked in a machine-readable way, with exemptions for assistive editing.
- [owasp-llm]: guidance. The OWASP Top 10 for LLM applications 2025 (HackerOne's summary of the list). https://www.hackerone.com/blog/owasp-top-10-llms-2025-how-genai-risks-are-evolving . Prompt injection, sensitive information disclosure, supply chain, poisoning, improper output handling, excessive agency, system prompt leakage, vector and embedding weaknesses, misinformation, unbounded consumption.
- [air-canada]: law. Moffatt v. Air Canada: misrepresentation by an AI chatbot, McCarthy Tetrault. https://www.mccarthy.ca/en/insights/blogs/techlex/moffatt-v-air-canada-misrepresentation-ai-chatbot . A tribunal held the airline liable for wrong advice from its website chatbot and rejected the argument that the chatbot was a separate entity.
- [veracode-genai]: study. GenAI code security report, October 2025 update, Veracode (a vendor's study). https://www.veracode.com/blog/2025-genai-code-security-report/ . Code from more than 100 models in four languages introduced a security flaw in 45% of tests; larger and newer models did no better.
- [samsung-chatgpt]: incident. Samsung engineers feed sensitive data to ChatGPT (Dark Reading). https://www.darkreading.com/vulnerabilities-threats/samsung-engineers-sensitive-data-chatgpt-warnings-ai-use-workplace . Three cases within about three weeks: source code and meeting content pasted into a public chatbot.

## Course lessons used for options

The lessons of System Designer are teaching material. They are used for the options a topic has and the trade-off of each. A figure taken from a lesson is marked as the course's illustration.

- [sd-scalability]: course. Scalability basics. https://www.systemdesigner.net/fundamentals/scalability-basics . The usual order of scaling steps by user count, and the kinds of load test.
- [sd-advanced-scaling]: course. Advanced scaling. https://www.systemdesigner.net/fundamentals/advanced-scaling . Shard-key options, replication set-ups, and consistency models per operation.
- [sd-reliability]: course. Reliability and availability. https://www.systemdesigner.net/fundamentals/reliability-availability . What each availability target allows in downtime, and relative cost by set-up.
- [sd-bottleneck]: course. Bottleneck analysis. https://www.systemdesigner.net/fundamentals/bottleneck-analysis . Options once the limiting resource is known.
- [sd-latency]: course. Latency versus throughput. https://www.systemdesigner.net/fundamentals/latency-vs-throughput . Options for latency and throughput with the trade-off of each.
- [sd-database]: course. Database fundamentals. https://www.systemdesigner.net/fundamentals/database-fundamentals . Relational, document, key-value and graph stores, and when each fits.
- [sd-data-modeling]: course. Data modelling. https://www.systemdesigner.net/fundamentals/data-modeling . Source of truth against read projection, constraints in the database.
- [sd-api-design]: course. API design. https://www.systemdesigner.net/fundamentals/api-design . Paging options, idempotency keys, versioning, one error envelope.
- [sd-communication]: course. Communication patterns. https://www.systemdesigner.net/fundamentals/communication-patterns . Request and response, queue, publish and subscribe, stream, saga.
- [sd-message-queues]: course. Message queues. https://www.systemdesigner.net/fundamentals/message-queues . Delivery guarantees, ordering, dead-letter queue, outbox.
- [sd-eda]: course. Event-driven architecture. https://www.systemdesigner.net/fundamentals/event-driven-architecture . When to choose events and when to avoid them.
- [sd-acid]: course. ACID properties. https://www.systemdesigner.net/fundamentals/acid-properties . Isolation levels and guarded updates.
- [sd-monolith]: course. Monolith to microservices. https://www.systemdesigner.net/fundamentals/monolith-to-microservices . The steps between one application and many services.
- [sd-privacy]: course. Privacy engineering architecture. https://www.systemdesigner.net/fundamentals/privacy-engineering-architecture . Purpose allowlist, consent versions, deletion across stores.
- [sd-observability-adv]: course. Advanced observability systems. https://www.systemdesigner.net/fundamentals/advanced-observability-systems . Sampling options, page against ticket alerts.
- [sd-finops]: course. FinOps engineering systems. https://www.systemdesigner.net/fundamentals/finops-engineering-systems . Allocation, rightsizing, commitments, unit economics.
- [sd-web-security]: course. Advanced web security. https://www.systemdesigner.net/fundamentals/advanced-web-security . The browser controls and what each one stops.
- [sd-human-centric]: course. Human-centric architecture design. https://www.systemdesigner.net/fundamentals/human-centric-architecture-design . Conformance, assistive-technology testing, testing with users.
- [sd-ai-governance]: course. Ethical AI governance platforms. https://www.systemdesigner.net/fundamentals/ethical-ai-governance-platforms . Use-case classification, evidence record, release gate, runtime controls, human oversight.
- [sd-zero-trust]: course. Zero-trust mesh architecture. https://www.systemdesigner.net/fundamentals/zero-trust-mesh-architecture . Workload identity, mutual TLS, authorisation per request, what to do when the policy service is unreachable.
- [sd-api-paradigms]: course. API paradigms. https://www.systemdesigner.net/technology/api-paradigms . REST, GraphQL, gRPC, webhooks, server-sent events, WebSocket, polling.
- [sd-proxies]: course. Proxies and load balancing. https://www.systemdesigner.net/technology/proxies-load-balancing . Forward and reverse proxy, layer 4 and layer 7, balancing algorithms.
- [sd-rate-limiting]: course. Rate limiting. https://www.systemdesigner.net/technology/rate-limiting . The four algorithms, where to enforce, failing open or closed.
- [sd-oauth2]: course. OAuth 2. https://www.systemdesigner.net/technology/oauth2 . Which flow for which kind of client.
- [sd-jwt]: course. JWT. https://www.systemdesigner.net/technology/jwt . Token against server-side session, and where a browser keeps a token.
- [sd-replication]: course. Replication and sharding. https://www.systemdesigner.net/technology/replication-sharding . Single leader, several leaders, leaderless; synchronous against asynchronous.
- [sd-object-storage]: course. Object storage. https://www.systemdesigner.net/technology/object-storage . Storage tiers, presigned links, lifecycle rules, versioning, replication.
- [sd-vector]: course. Vector databases. https://www.systemdesigner.net/technology/vector-databases . Exact search and the approximate index types.
- [sd-kafka]: course. Kafka. https://www.systemdesigner.net/technology/kafka . When a stream fits and when a task queue is simpler; the operating decisions.
- [sd-chaos]: course. Chaos engineering. https://www.systemdesigner.net/technology/chaos-engineering . Kinds of experiment and the safety rules.
- [sd-observability]: course. Observability. https://www.systemdesigner.net/technology/observability . Metrics, logs, traces and profiles, what each is for and what drives its cost.

## Sign-in and sessions

- [owasp-session]: guidance. Session Management Cheat Sheet, OWASP. https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html . Identifier from a secure random generator with at least 64 bits of entropy; HttpOnly, Secure and SameSite cookies; a new identifier after sign-in and any change of privilege; idle and absolute timeouts enforced on the server; sign-out invalidates on the server; no session identifier or token in the browser's web storage.
- [owasp-html5]: guidance. HTML5 Security Cheat Sheet, OWASP. https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html . "Do not store session identifiers in local storage as the data is always accessible by JavaScript."
- [owasp-authentication]: guidance. Authentication Cheat Sheet, OWASP. https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html . The same answer for a known and an unknown account; failed attempts counted per account; re-authentication before sensitive changes; password length (8 with a second factor, 15 without, at least 64 accepted); established protocols and maintained libraries instead of home-made sign-in.
- [owasp-mfa]: guidance. Multifactor Authentication Cheat Sheet, OWASP. https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html . Where to require a second factor (sign-in, sensitive actions, privileged users); passkeys and security keys strongest, time-based codes phishable, text messages restricted; recovery must not be a way around it. Quotes a Microsoft analysis that a second factor "would have stopped 99.9% of account compromises"; Microsoft's own post was not read.
- [rfc8725]: guidance. RFC 8725, JSON Web Token Best Current Practices. https://rfc-editor.org/rfc/rfc8725.html . The known attacks (a token accepted with no signature, a public key used as a shared secret, weak shared keys) and the practices against them: the verifier restricts the algorithms, validates issuer and audience, and rejects the token if any check fails.
- [medium-auth]: course. Authorization and authentication technique, an article on Medium. https://medium.com/@shivanimutke2501/day-41-system-design-concept-authorization-and-authentication-technique-4f6bd21cc40e . A catalogue of sign-in protocols, access models and second-factor approaches. Its three comparison tables are images and were not read.
- [video-auth]: course. Designing an authentication system, a video published with interviewpen.com, read from its transcript. https://www.youtube.com/watch?v=uj_4vxm9u90 . Why identity must come from a session and not from the request, and why a self-contained token cannot be withdrawn before it expires. Its advice to keep the token in local storage, and its description of signing as encryption, contradict [owasp-html5] and [rfc8725] and are not used.

## Search, ranking and pricing (Airbnb)

- [airbnb-search-2018]: case. Applying Deep Learning to Airbnb Search, Airbnb, 2018. https://ar5iv.labs.arxiv.org/html/1810.09591 . The ranking model learns from bookings, not clicks; an extra objective raised long page views and left bookings unchanged; offline gains did not reliably carry over, so models were launched through online tests; a custom scorer was built to meet the latency requirement of search.
- [airbnb-retrieval-2026]: case. Applying Embedding-Based Retrieval to Airbnb Search, Airbnb, 2026. https://arxiv.org/html/2601.06873v1 . Retrieval scores tens of thousands of homes cheaply and passes a shrinking set to heavier stages; it uses the previous day's price and availability, and a final filter refreshes accurate price and availability before results return; the index type was chosen for stability under filters and frequent updates, at lower recall.
- [airbnb-pricing-2018]: study. Customized regression model for Airbnb dynamic pricing (a summary of the KDD 2018 paper). https://blog.acolyer.org/2018//03/customized-regression-model-for-airbnb-dynamic-pricing/ . The model suggests a price and the host stays in control, within a minimum and a maximum the host sets; maximising revenue directly failed in online tests.
- [sd-airbnb-case]: course. Airbnb-style search and pricing, System Designer case study. https://www.systemdesigner.net/case-studies/airbnb-search-pricing . A design exercise on assumed figures (100 million searches a day, 7 million listings), not Airbnb's data: ranking score, availability decision and price quote as three kinds of data; projections reconciled against their authority; freshness measured apart from latency; an order of degradation.

## Added from two architecture reviews

Read on 15 December 2026, through search extracts and page summaries.

- [oidc-core]: guidance. OpenID Connect Core 1.0, section 5.7, Claim Stability and Uniqueness. https://openid.net/specs/openid-connect-core-1_0.html . The subject and the issuer together are the only stable, unique identifier of a user; the e-mail address, telephone number and preferred user name must not be used as one, and an e-mail address may change or be given to another user.
- [noauth]: incident. nOAuth: how a Microsoft OAuth misconfiguration can lead to full account takeover, Descope, 2023. https://descope.com/blog/post/noauth . The e-mail claim of one provider was changeable and unverified; applications that recognised or merged users by it could be taken over. A later study by other researchers, reported at https://cybersecuritynews.com/noauth-abuse-leads-to-full-account-takeover/ , found nine of the 104 applications it tested still affected.
- [aws-rls]: guidance. Multi-tenant data isolation with PostgreSQL Row Level Security, AWS Database Blog. https://aws.amazon.com/blogs/database/multi-tenant-data-isolation-with-postgresql-row-level-security . Superusers, roles with the bypass attribute and by default the table owner are not bound by the policies; a tenant in a session variable may be incompatible with server-side connection pooling.
- [citus-tenant-keys]: guidance. Multi-tenant applications, Citus documentation. https://docs.citusdata.com/en/stable/use_cases/multi_tenant.html . Primary and foreign keys made composite with the tenant column. Citus requires it for distribution and notes that uniqueness per tenant is what a multi-tenant application needs.
- [ms365-engineer-access]: case. Microsoft 365 service engineer access control. https://docs.microsoft.com/en-us/compliance/assurance/assurance-microsoft-365-service-engineer-access-control . Temporary, just-enough access on a justified and approved request; with the customer's own approval where the customer has switched that on.
- [asvs5-approval]: guidance. ASVS 5.0 requirement 2.3.5, in a vendor's summary (Safeguard). https://safeguard.sh/resources/blog/asvs-5-v2-3-5-require-multi-user-approval . High-value business flows need approval from more than one user, at the standard's level 3; design notes on requester, approver, binding and expiry. The standard's own file could not be opened, so the wording is the summary's.
- [dora-change-approval]: study. Streamlining change approval, DORA. https://dora.dev/capabilities/streamlining-change-approval/ . Change approval works best as peer review during development; no evidence that formal outside approval lowers the rate of failed changes.
- [owasp-a06]: guidance. OWASP Top 10, 2021, A06 Vulnerable and Outdated Components. https://owasp.org/Top10/2021/A06_2021-Vulnerable_and_Outdated_Components/ . Software that is vulnerable, unsupported or out of date, including the operating system, server, database, runtime environment and libraries.
- [cwe-598]: guidance. CWE-598, Use of GET Request Method With Sensitive Query Strings, MITRE. https://cwe.mitre.org/data/definitions/598.html . A query string can be saved in browser history, passed in the referrer and stored in web logs.
- [owasp-query-string]: guidance. Information exposure through query strings in URL, OWASP. https://owasp.org/www-community/vulnerabilities/Information_exposure_through_query_strings_in_url . Sensitive data in a URL is exposed whether or not the connection is encrypted; a real example with a one-time code and an e-mail address in a sign-in link.
- [cnil-test-data]: law. GDPR developer's guide, sheet 11, Test your applications, CNIL (the French data protection authority). https://www.cnil.fr/en/sheet-ndeg11-test-your-applications . Production data should not be used for development and testing; build a fictitious data set; anonymise what must be imported.
- [mdn-if-match]: guidance. If-Match header, MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/headers/if-Match . The update is applied only if the entity tag still matches, otherwise 412 Precondition Failed; used to prevent the lost update problem.
- [pg-numeric]: guidance. PostgreSQL documentation, numeric types. https://www.postgresql.org/docs/18/datatype-numeric.html . The numeric type is recommended for monetary amounts and other quantities where exactness is required; real and double precision are inexact.
- [w3c-floating-time]: guidance. Floating times, W3C Internationalization. https://w3c.github.io/i18n-drafts/questions/qa-floating-times.en.html . A date that is not tied to a time zone, such as a publication date, and how converting it to a moment shifts it.
- [camunda-binding]: guidance. Choosing the resource binding type, Camunda best practices. https://docs.camunda.io/docs/components/best-practices/modeling/choosing-the-resource-binding-type/ . Binding to the latest version can lead to unexpected behaviour and may not suit production; binding to a fixed version gives predictable behaviour.
- [cjeu-dun-bradstreet]: law. Court of Justice of the European Union, press release 22/25 on case C-203/22, Dun & Bradstreet Austria. https://curia.europa.eu/jcms/upload/docs/application/pdf/2025-02/cp250022en.pdf . The person is owed an explanation of the procedure and principles actually applied; the algorithm alone is not enough; showing how other data would have changed the result can be suitable.
- [gitlab-backup-secrets]: guidance. Back up GitLab, GitLab documentation. https://docs.gitlab.com/administration/backup_restore/backup_gitlab . The secrets file with the database encryption key is not in the backup, is needed to read encrypted values after a restore, and must not be stored with the backup.
- [owasp-llm02]: guidance. LLM02:2025 Sensitive Information Disclosure, OWASP GenAI Security Project. https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/ . Users may provide sensitive data without meaning to; clear terms of use, a way to opt out of training, and a retention policy.
