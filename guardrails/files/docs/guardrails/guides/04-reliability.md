# Decisions: reliability

### retries: When to try again
- Signs: a call to another system failed or timed out.
- Try first: decide whether the operation is safe to repeat (see idempotency).
- Options:
  - **Retry with growing, randomised waits**: fits rare, transient or partial failures. The random part matters, because clients that fail together otherwise retry together [aws-timeouts] [stripe-idempotency].
  - **Retry at one layer only**: retries at every layer multiply. Three retries at each of five layers put 243 times the load on the database [aws-timeouts].
  - **A retry budget**: retry freely while a budget lasts, then at a fixed low rate [aws-timeouts].
- Not when: the failure comes from overload. Retries then add load and delay recovery [aws-timeouts].
- By scale: every scale.
- Evidence: [aws-timeouts] [stripe-idempotency]
- Strength: reference guidance from a large operator.
- Rules: REL-02, BND-05

### circuit-breaker: Stopping calls to a failing dependency
- Signs: a dependency is slow or down, and callers pile up waiting for it until they fail too.
- Try first: a timeout and a capped retry. If "well-known retry algorithms are sufficient", a breaker adds nothing [azure-circuit-breaker].
- Options:
  - **Circuit breaker**: fits when you "want to prevent cascading failures by stopping excessive remote service calls... if these operations are likely to fail" [azure-circuit-breaker]. Shopify wraps its database, cache and outbound calls in one [shopify-payments].
  - **Separate resources per dependency** (bulkhead): fits when a disruption in one dependency must not take the whole application, or critical consumers must be kept apart from the rest [azure-bulkhead].
- Not when: the resource is local and in memory; the architecture is message-driven, where the queue already absorbs the failure [azure-circuit-breaker]; or the less efficient use of resources is not acceptable [azure-bulkhead].
- By scale: S timeouts and a stated fallback are enough. M for each critical dependency. L routine.
- Evidence: [azure-circuit-breaker] [azure-bulkhead] [shopify-payments]
- Strength: reference guidance and one case study.
- Rules: REL-03, REL-04, PRF-03

### availability-setup: One node with backups, or redundancy
- Signs: the cost of an outage, set against the availability target in the profile.
- Try first: one node and a restore that has been tried. GitLab says that for many customers under 3,000 users "a backup strategy is sufficient" [gitlab-sizes].
- Options:
  - **Redundancy for every component**: recommended from 3,000 users in GitLab's guide. It means each component is multiplied and can survive a failure [gitlab-sizes].
  - **A standby database**: replicated synchronously for failover, separate from any read replica [aws-replicas].
- Not when: redundancy is no substitute for backups. A replica copies a mistaken deletion at once [gitlab-outage].
- By scale: S backups and a tried restore. M redundancy for the application and a standby database. L redundancy across zones.
- Course options:
  - **What a target allows in a year**: 99% is about 3.7 days of downtime, 99.9% about 8.8 hours, 99.99% about 52 minutes, 99.999% about 5.3 minutes [sd-reliability]. This is arithmetic, not an estimate.
  - **Relative cost**, as the course's illustration: one zone 1.0, several zones about 1.8, several regions about 3.2 [sd-reliability].
  - **Primary with replicas**: on failover the old primary must be fenced off so that it cannot accept writes [sd-advanced-scaling].
  - **Load balancer in front of several instances**: round robin fits similar instances and similar requests; least active requests fits requests of varying length; consistent hashing fits cache locality but lets one hot key overload a target. A recovered instance should return gradually, and removal of unhealthy instances must be capped so that the survivors are not overloaded [sd-proxies].
  - **Failure experiments**: deliberately removing an instance, slowing a dependency or filling a disk, first outside production, then on a small bounded share with a stop condition and a person able to stop it [sd-chaos].
- Evidence: [gitlab-sizes] [aws-replicas] [gitlab-outage]
- Strength: a sizing guide, vendor documentation and an incident.
- Rules: REL-01, REL-08, REL-11

### backups: What makes a backup worth having
- Signs: any system that holds data somebody would miss.
- Try first: restore the latest backup into an empty environment, today.
- Options:
  - **Tested restores, monitored backups, a named owner**: the improvements GitLab listed after it lost six hours of production data. It had several backup and replication methods, and none was usable: the regular dumps had been failing silently, and the alert emails were being rejected [gitlab-outage].
  - **The keys kept apart, and kept**: GitLab's backup leaves out the file that holds the key for the encrypted values in its database. Its documentation says that without that file those values cannot be read, and that the key does not belong in the same place as the backup, because encrypted data stored beside its key is not protected [gitlab-backup-secrets].
  - **Backups out of reach of the production account**: Code Spaces had backups, but an attacker who got into its cloud console deleted the data and the backups together, and the company ceased trading [codespaces].
- Not when: never skip either.
- By scale: every scale.
- Course options: replication of stored files adds a serving location and is not a backup, because a deletion or a corrupt overwrite is replicated too. Versioning and immutable retention are the options that protect against it [sd-object-storage].
- Evidence: [gitlab-outage] [codespaces] [gitlab-backup-secrets]
- Strength: two published incidents, and one product's documentation for the keys.
- Rules: REL-05, REL-12

### rollout: Releasing a change safely
- Signs: a change could harm users or data if it is wrong.
- Try first: make it small and reversible.
- Options:
  - **A release toggle**: hides unfinished work; should live a week or two [fowler-toggles].
  - **An operational switch**: turns a feature or a limiter off quickly without a deployment [fowler-toggles] [stripe-rate-limiters].
  - **Run in the shadow first**: Slack wrote to the new and the old path at once, compared, then moved one job type at a time [slack-jobqueue]. Stripe launches a limiter in observe-only mode [stripe-rate-limiters].
- Not when: toggles are not free. They are "inventory" with a carrying cost; add a removal task when you create one [fowler-toggles].
- By scale: every scale; the shadow run from M.
- Evidence: [fowler-toggles] [slack-jobqueue] [stripe-rate-limiters]
- Strength: reference guidance and case studies.
- Rules: REL-06, REL-07, DLV-05

### failed-jobs: A job that keeps failing
- Signs: a malformed message, or a job that needs something unavailable, fails every time it is tried.
- Try first: a limit on attempts.
- Options:
  - **Move it aside after the limit**: "the system should prevent these messages from returning to the queue indefinitely"; queue products do this automatically after a set number of deliveries [azure-competing-consumers].
- Not when: never drop it silently.
- By scale: every scale that runs background jobs.
- Course options: a dead-letter queue for messages that have used up their retries, and a delayed redrive that feeds them back after the fault is fixed [sd-message-queues].
- Evidence: [azure-competing-consumers] [slack-jobqueue]
- Strength: reference guidance. Slack's outage shows the related failure: a queue that could neither take new jobs nor release old ones once it was full [slack-jobqueue].
- Rules: REL-10, REL-02

### configuration-validation: Trusting configuration and generated data
- Signs: the application reads configuration, rules or feature data at startup or while running, including files that another internal system generates.
- Try first: validate every required value at startup and refuse to start with a clear message.
- Options:
  - **Configuration in the environment**: everything that varies between deployments lives outside the code [twelve-factor-config].
  - **Generated configuration treated like user input**: at Cloudflare a permission change doubled the size of an internally generated file. The proxy had a fixed limit, failed on the file, and served errors for hours. The file was regenerated every five minutes, so the service recovered and failed in cycles, which made the cause hard to see. The follow-up was to validate such files like user input and to add switches that turn a feature off globally [cloudflare-2025].
- Not when: a value is checked only when it is first used, hours after the deployment.
- By scale: every scale validates at startup. M and L also validate configuration that is distributed while running, and roll it out in stages.
- Evidence: [cloudflare-2025] [twelve-factor-config]
- Strength: one detailed incident and reference guidance.
- Rules: REL-09, REL-07

### degradation-order: What to drop first under pressure
- Signs: a critical path has optional parts (personalisation, recommendations, enrichment, a model call) next to parts that protect a business rule.
- Try first: write the order down: what is dropped first, and what is never dropped.
- Options:
  - **Optional before correct**: degrade personalisation before availability or price correctness; reduce optional work or the breadth of a search before skipping a validation [sd-airbnb-case].
  - **A deterministic fallback**: when the model or the feature store fails, a plain ordering by fixed rules still returns valid results [sd-airbnb-case].
  - **A switch without a deploy**: after an outage caused by a generated configuration file, one provider's follow-up was to add switches that turn a feature off globally [cloudflare-2025]. Operational toggles are one of the kinds of flag; see feature-flags.
  - **Isolation of a hot part**: cap the work for one overloaded region or tenant and keep its queue apart, so the others are unaffected [sd-airbnb-case]. See circuit-breaker.
- Not when: the fallback for a missing authoritative value is a stale one shown as current.
- By scale: S a fallback per dependency. M and L the written order and tried switches.
- Evidence: [sd-airbnb-case] [cloudflare-2025]
- Strength: course material for the order; one incident's follow-up for the switch.
- Rules: REL-03, PRF-05, REL-04, AIG-07, DLV-05
