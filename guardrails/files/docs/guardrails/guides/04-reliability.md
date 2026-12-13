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
- Evidence: [gitlab-sizes] [aws-replicas] [gitlab-outage]
- Strength: a sizing guide, vendor documentation and an incident.
- Rules: REL-01, REL-08, REL-11

### backups: What makes a backup worth having
- Signs: any system that holds data somebody would miss.
- Try first: restore the latest backup into an empty environment, today.
- Options:
  - **Tested restores, monitored backups, a named owner**: the improvements GitLab listed after it lost six hours of production data. It had several backup and replication methods, and none was usable: the regular dumps had been failing silently, and the alert emails were being rejected [gitlab-outage].
  - **Backups out of reach of the production account**: Code Spaces had backups, but an attacker who got into its cloud console deleted the data and the backups together, and the company ceased trading [codespaces].
- Not when: never skip either.
- By scale: every scale.
- Evidence: [gitlab-outage] [codespaces]
- Strength: two published incidents.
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
- Evidence: [azure-competing-consumers] [slack-jobqueue]
- Strength: reference guidance. Slack's outage shows the related failure: a queue that could neither take new jobs nor release old ones once it was full [slack-jobqueue].
- Rules: REL-10, REL-02
