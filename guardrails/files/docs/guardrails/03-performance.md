# 03 Performance (PRF)

Read when: designing a user-facing path, adding a remote call, or working on anything reported as slow.
Background: https://www.systemdesigner.net/fundamentals/performance-metrics · https://www.systemdesigner.net/fundamentals/latency-vs-throughput · https://www.systemdesigner.net/fundamentals/bottleneck-analysis

### PRF-01 Budgets are percentiles per critical path
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: The design names each critical user path and gives it a response-time budget from the profile: P95 for all tiers, P99 as well for M and L. The budget holds at the profile's peak load, not on a quiet system. Averages are not accepted as a budget.
- Check: Reviewer finds a budget per critical path in the design doc.
- Why: An average hides the slow tail, and the tail is where users complain.

### PRF-02 The pipeline enforces the budget
- Tiers: M L
- Assurance: high
- Stage: release
- Type: hard (pipeline)
- Rule: A performance test runs the critical paths against a known workload and fails the build when a path exceeds its budget.
- Check: Pipeline performance stage with the budgets from the profile as thresholds.
- Why: A budget nobody measures erodes one small regression at a time.

### PRF-03 Every remote call has a deadline
- Tiers: S M L
- Stage: code
- Type: hard (test)
- Rule: Every HTTP call, database query and queue operation has an explicit timeout, and the timeout is shorter than the caller's own deadline. Framework defaults are not accepted.
- Check: Lint rule or test fails on a client constructed without a timeout.
- Why: A call with no deadline holds a thread and a connection for as long as the other side likes.

### PRF-04 A longer timeout is not extra capacity
- Tiers: S M L
- Stage: code, review
- Type: soft (review)
- Rule: Do not raise a timeout to make errors go away. Find the constrained stage (queue age, pool wait, slow dependency) and fix or protect it.
- Check: Reviewer challenges any change that increases a timeout or a retry count.
- Why: Longer waits hold more resources and make recovery slower.

### PRF-05 Queues and pools are bounded
- Tiers: M L
- Stage: design, code
- Type: soft (review)
- Rule: Every queue, thread pool and connection pool has a maximum size and a stated behaviour when full: reject, shed low-priority work, or slow the producer.
- Check: Reviewer finds the limit and the full-queue behaviour.
- Why: An unbounded queue turns overload into memory exhaustion and hours of stale work.

### PRF-06 Measure before and after
- Tiers: S M L
- Stage: code, review
- Type: soft (review)
- Rule: A change made for performance states the metric before and after, measured on the same workload.
- Check: Reviewer finds both numbers in the change description.
- Why: Unmeasured optimisation adds complexity with no proof of benefit.

### PRF-07 No query inside a loop over results
- Tiers: S M L
- Stage: code, review
- Type: soft (review)
- Rule: Fetch related data in one query or one batched call. A loop that issues a query or a remote call per item is rewritten.
- Check: Reviewer looks for data access inside loops; where the stack supports it, a query-count assertion in tests.
- Why: The per-item query is the most common cause of slow pages, and it grows with the data.
