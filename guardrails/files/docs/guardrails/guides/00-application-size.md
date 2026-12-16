# Application size and assurance: the benchmark

There is no industry standard that defines a small, medium or large application. What exists are published sizing guides for specific products, and case studies that show how far a simple setup carried a real company. This page derives the three tiers from those, and names the source of every number. Where the sources say nothing, the page says so.

### size: Which scale tier is this project
- Signs: use the load expected in the next twelve months. Take the highest tier that any one row puts you in, as the Jira guide does [jira-sizes]. One exception: the user count stands in for the request rate. GitLab sizes by requests per second at peak first, and gives its user counts for when that rate cannot be determined, at 20 API requests per second for every 1,000 users [gitlab-sizes]. So where the peak rate is known or can be estimated, the rate decides and not the user count. And count the people who use the product in a busy period, not the accounts that exist: a product that each person uses a few times a year carries far less load than its number of accounts suggests. That last reading is this package's own.
- Try first: S, M or L from the person is enough to start, and "I don't know" is an answer. Where numbers exist, the script turns them into a size and back, so that two sessions do not classify the same product differently (`node scripts/guardrails.mjs size`, `size --ranges`). The numbers are kept in `sizing.md` with their basis (confirmed, measured, estimated or default), and an estimate with the date it is looked at again. This way of recording is this package's own.
- Options:
  - **S, small**: up to about 2,000 users, or a peak of up to about 40 requests per second. One node, or a few without redundancy, and a tested backup is enough. GitLab recommends a standalone setup for 2,000 users (40 requests per second) or fewer, and says that for many customers under 3,000 users a backup strategy is sufficient [gitlab-sizes]. Jira calls an instance small up to 1,000 users and 150,000 issues [jira-sizes].
  - **M, medium**: about 2,000 to 10,000 users, or a peak of about 40 to 200 requests per second. Redundancy for every component starts here. GitLab recommends high availability from 3,000 users (60 requests per second) and sizes 10,000 users at 200 requests per second [gitlab-sizes]. Jira's medium profile is 1,000 to 10,000 users and 150,000 to 600,000 issues [jira-sizes].
  - **L, large**: more than about 10,000 users, or a peak above about 200 requests per second. GitLab's largest reference sizes are 25,000 and 50,000 users at 500 and 1,000 requests per second [gitlab-sizes]. Jira's large profile is 10,000 to 100,000 users and 600,000 to 2,000,000 issues, with extra large above that [jira-sizes].
- Not when: do not raise the tier because of ambition, the number of features or the number of modules. Stack Overflow served 209 million requests a day from nine web servers and four database servers, and says one web server would have been enough [stackoverflow-2016]. WhatsApp served 450 million users with 32 engineers by optimising one server before adding more [whatsapp-2014]. Instagram served 14 million users with three engineers [instagram-2011]. How much there is to build is a size of its own (entry: application-size): it decides how the code is structured, never how much infrastructure runs. And a range that is crossed is a reason to review, not to rebuild: the numbers are an order of magnitude, so a product that moves from 1,900 to 2,100 users has not changed.
- By scale: data volume is a second measure. A table that fits in the database server's memory is small. A table larger than that memory is where partitioning starts to pay [pg-partitioning]. Notion planned its sharding around limits of 500 GB for one table and 10 TB for one database [notion-sharding], and Figma sharded when single tables reached several terabytes and billions of rows [figma-postgres]. Those are large.
- Course options: the course's own ladder counts consumer users with light use, not staff working all day in one heavy application, so its numbers are far higher than the benchmark above. As an illustration only [sd-scalability]:
  - **One larger server**: hundreds to a few thousand users.
  - **The database on its own server**: about 1,000 to 10,000.
  - **Load balancer, cache and delivery network**: about 10,000 to 100,000.
  - **Read replicas**: about 100,000 to 1 million, for a product that reads far more than it writes.
  - **Services and message queues**: beyond 1 million.
- Evidence: [gitlab-sizes] [jira-sizes] [stackoverflow-2016] [whatsapp-2014] [instagram-2011] [pg-partitioning] [notion-sharding] [figma-postgres]
- Strength: sizing guides and case studies. The user and request numbers come from two products' sizing guides, so treat them as an order of magnitude, not a line. No source was found that gives thresholds by team size; the case studies show that team size does not follow load.
- Rules: SCL-03, SCL-16

### application-size: How much there is to build
- Signs: count what the product consists of, not who uses it: the modules in the module map, the outside systems it talks to, the roles and workflows it has, and whether a change in one area keeps reaching into another. Shopify's own sign was not a number: adding features had become slow and hard to test [shopify-monolith].
- Try first: the module map in the profile. It already lists the modules, so their number is counted, not asked (`node scripts/guardrails.mjs size`).
- Options:
  - **S, small**: up to about 5 modules and up to about 2 integrations. One cohesive code base. The structure rules that hold on every size (one-way dependencies, layers, writes through the application layer) and the size limits are enough.
  - **M, medium**: about 6 to 15 modules, or about 3 to 8 integrations. The rules for keeping code apart and findable switch on: one job per function, one rule in one place, nothing before it is needed, search before you write, and a named owner per module.
  - **L, large**: more than about 15 modules, or more than about 8 integrations. The same rules, with boundaries that tooling measures or enforces. Shopify labelled about 6,000 classes into components by business domain and scored the calls that cross a boundary in its pipeline, and it stayed one deployable [shopify-monolith]. GitHub grouped its tables into schema domains enforced by linters before it moved any of them [github-partitioning]. Uber grouped 2,200 services into 70 domains [uber-doma].
- Not when: do not read application size as a reason for infrastructure. A large application with little load stays one deployable on one database; Fowler's advice is to leave microservices alone until the system is too complex to manage as a monolith [fowler-premium]. And do not read load as a reason for structure: a small application with heavy traffic needs capacity, not more layers.
- By scale: application size and the scale tier are set apart. The scale tier decides the architecture ceiling, capacity and the targets. Application size decides only the rules marked `Size-by: application`. A profile without the value uses its scale tier for both.
- Evidence: [shopify-monolith] [github-partitioning] [uber-doma] [fowler-premium]
- Strength: case studies and one recognised author. They show that structure follows the size of the code base and of the organisation, not the load. None of them gives a threshold: Shopify's article names no number of components and no size at which to start. The numbers of modules and integrations above are this package's proposal, to be corrected from real projects. The highest of the two rows counts, as for the scale tier.
- Rules: BND-10, BND-12, GOV-06, COD-04, COD-06, COD-08, COD-09

### assurance: Standard or high assurance
- Signs: what data the application holds and what a mistake costs, not how big it is.
- Options:
  - **Standard**: the application does not store or handle sensitive data. This matches OWASP's level 1, "for low assurance levels" [asvs-levels].
  - **High**: the application contains sensitive data that requires protection, such as personal, health or financial data, or handles significant business transactions. This matches OWASP's level 2, which OWASP calls "the recommended level for most apps" [asvs-levels].
  - **Beyond high**: the most critical applications, such as high-value transactions, sensitive medical data, safety or critical infrastructure, are OWASP's level 3 [asvs-levels]. This package has no third setting. Such a project takes high assurance and adds its own rules by decision record.
- Not when: do not choose standard because the product is small or new. The OWASP levels depend on the data, not on the size.
- Evidence: [asvs-levels]
- Strength: reference standard.
- Rules: SEC-07, SEC-11
