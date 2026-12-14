# 07 Observability (OBS)

Read when: adding a critical path, a background job, an integration, or an action that must be auditable.
Background: https://www.systemdesigner.net/fundamentals/performance-metrics
Further reading: https://www.systemdesigner.net/fundamentals/advanced-observability-systems

### OBS-01 Structured logs with one correlation ID
- Tiers: S M L
- Stage: code
- Type: hard (test)
- Rule: Logs are structured (JSON or key-value), and every log line of a request carries the same correlation ID, passed on to jobs and downstream calls.
- Check: Test sends a request and asserts the correlation ID appears on every log line it produced, including the job it queued.
- Why: Without it, one failed operation cannot be reconstructed across components.

### OBS-02 Four signals per critical path
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: Each critical path exposes latency as percentiles, traffic, failed outcomes, and the saturation of its tightest resource (queue age, pool wait, CPU). Tier S may limit this to failed outcomes and latency. A path that reads from a copy (a cache filled ahead of use, a search index, a read model) or consumes events also exposes freshness: the age of the oldest change not yet applied, with an alert on it.
- Check: Reviewer finds the four signals named in the design, and the freshness signal for each copy and each consumer.
- Why: One healthy number can hide a failing one. The four together distinguish load, failure and saturation.

### OBS-03 Alerts are on user-visible symptoms, with an owner
- Tiers: M L
- Stage: design, release
- Type: soft (review)
- Rule: Alerts fire on what users experience (failed checkouts, slow pages), not on machine metrics alone. Every alert has an owner and a link to a runbook.
- Check: Reviewer checks each new alert for an owner and a runbook.
- Why: An alert nobody owns trains everyone to ignore alerts.

### OBS-04 Liveness and readiness are separate
- Tiers: S M L
- Stage: code
- Type: hard (test)
- Rule: The application exposes a liveness check (the process is running) and a readiness check (it can serve, including its required dependencies).
- Check: Test calls both endpoints, and readiness reports not ready when a required dependency is unavailable.
- Why: The platform needs to know the difference between "restart me" and "do not send me traffic yet".

### OBS-05 Failures are counted as failed user outcomes
- Tiers: M L
- Stage: code
- Type: soft (review)
- Rule: Error rate counts every outcome the user did not get: server errors, timeouts, rejections and wrong results. Fast failures are tracked separately from slow successes.
- Check: Reviewer checks how the error metric is computed.
- Why: A failure that returns quickly makes latency look better while users are worse off.

### OBS-06 A metric contract exists before launch
- Tiers: M L
- Stage: design, release
- Type: soft (review)
- Rule: For each critical path, written down before launch: the user action and its success condition, the indicator, the target and window, the resource most likely to run out, the alert threshold, and the owner.
- Check: Release checklist links the metric contract.
- Why: It prevents a dashboard from becoming a collection of gauges nobody is responsible for.

### OBS-07 Audit trail for consequential actions
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Actions with security, financial or legal weight (login, permission change, payment, data export, deletion, a decision that affects a person) write an append-only audit record: who, what, when, on which object, with which outcome.
- Check: Test performs each consequential action and asserts an audit record with the required fields.
- Why: When something is disputed, the audit trail is the only evidence.
