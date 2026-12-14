# Decisions: observability

### what-to-measure: Which signals to collect
- Signs: a critical path goes live.
- Try first: the four signals Google names for any user-facing system: latency, traffic, errors and saturation [sre-monitoring]. Shopify uses the same four for its payment systems [shopify-payments].
- Options:
  - **Latency as a distribution**: count requests in latency bands. An average hides the slow tail [sre-monitoring].
  - **One identifier through every step**: put a correlation identifier in every event, so that all consumers and logs join into one trace [azure-eda].
- Not when: do not collect a measure nobody will look at or alert on.
- By scale: every scale.
- Course options: the signals and what drives the cost of each [sd-observability]:
  - **Metrics**: rates, distributions, errors and saturation. Cost grows with the number of label combinations, so request identifiers, raw addresses and e-mail addresses do not belong in labels.
  - **Logs**: structured detail that explains a decision. Cost is events per request times request rate times event size.
  - **Traces**: the causal path across services and asynchronous work. Random sampling can drop the rare failures; sampling after the fact keeps errors but must buffer whole traces [sd-observability] [sd-observability-adv].
  - **Profiles**: sampled processor, memory and lock data to find hot code.
  - Start with one critical user journey and its indicator, before more infrastructure dashboards.
  - Where a path reads from a copy or consumes events, measure freshness apart from latency: a fast answer may be fast because it is stale [sd-airbnb-case]. See derived-copies.
- Evidence: [sre-monitoring] [shopify-payments] [azure-eda]
- Strength: reference guidance, confirmed by a case study.
- Rules: OBS-01, OBS-02

### alerting: What may wake a person
- Signs: an alert is being added, or people have started ignoring alerts.
- Try first: alert on what the user experiences, not on a cause inside the system. Spend "much more effort on catching symptoms than causes" [sre-monitoring].
- Options:
  - **Page a person**: only when it is urgent, actionable and user-visible. "Every page should be actionable" [sre-monitoring].
  - **Record for later**: everything else.
- Not when: a person can react with urgency only a few times a day before fatigue sets in [sre-monitoring].
- By scale: every scale.
- Course options: an alert either pages a person now or opens a ticket for working hours, and the lesson ties both to an objective and its error budget [sd-observability-adv].
- Evidence: [sre-monitoring] [gitlab-outage]
- Strength: reference guidance and one incident. In the GitLab outage, the backup failures did raise alerts, by email, and the emails were rejected, so nobody saw them [gitlab-outage].
- Rules: OBS-03, OBS-05

### service-objectives: Saying what "working" means
- Signs: a critical path goes live and someone must be able to say whether it is working.
- Try first: one application and five or fewer indicators, from data that already exists, such as request logs [sre-slo].
- Options:
  - **An indicator**: good events divided by valid events, by kind of component: availability and latency for requests, freshness and correctness for pipelines, durability for storage [sre-slo].
  - **A target**: start from measured performance, rounded down, and below 100% [sre-slo].
  - **An error budget and a policy**: the budget is 100% minus the target. The policy says what the team does when it is used up, and who decides [sre-slo].
- Not when: the people who build, run and own the product have not agreed that the target is worth defending [sre-slo].
- By scale: S one indicator per critical path. M targets with an alert. L an error-budget policy.
- Evidence: [sre-slo] [sre-monitoring]
- Strength: reference guidance from one company's published practice.
- Rules: OBS-06, REL-01, OBS-03

### audit-trail: A record of consequential actions
- Signs: actions with security, financial or legal weight: a login, a change of permissions, a payment, an export, a deletion, a decision about a person.
- Try first: one append-only record per action.
- Options:
  - **What to record**: successful and failed logins, refused permissions, use of high-risk functions, consent events; each with when, where, who and what [owasp-logging].
  - **Protection against tampering**: restricted and monitored access, and a prompt move to storage that cannot be changed [owasp-logging].
- Not when: the audit record contains the secret or the personal content itself [owasp-logging].
- By scale: every scale that has such actions.
- Evidence: [owasp-logging] [owasp-top10] [equifax-house]
- Strength: reference guidance. The industry list names failures of logging and monitoring among the ten most important weaknesses, and at Equifax the attackers worked unseen for 76 days [owasp-top10] [equifax-house].
- Rules: OBS-07

### health-checks: Telling the platform whether an instance may serve
- Signs: a platform or a load balancer decides whether to send traffic to an instance or to restart it.
- Try first: two separate answers: is the process alive, and can it serve now.
- Options:
  - **Layers of health**: membership, liveness, readiness, active probes, and passive detection of instances that return errors [sd-proxies].
  - **A cap on removals**: unhealthy instances are not all removed at once, so that the survivors are not overloaded [sd-proxies].
  - **A gradual return**: a recovered instance gets traffic step by step [sd-proxies].
- Not when: one check that restarts every instance because a shared dependency is down.
- By scale: S one check. M and L liveness and readiness apart.
- Evidence: [sd-proxies]
- Strength: course material only. The platform documentation that defines the two checks could not be read for this guide.
- Rules: OBS-04, REL-07
