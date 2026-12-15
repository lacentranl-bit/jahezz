# 04 Reliability (REL)

Read when: the design depends on another service, a database, a third party, a background job, a standby, or a deployment step.
Background: https://www.systemdesigner.net/fundamentals/reliability-availability · https://www.systemdesigner.net/fundamentals/communication-patterns

### REL-01 The availability target is a downtime budget
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: Use the target in the profile as time, not as a percentage: 99% is about 3.65 days a year, 99.9% about 8.8 hours, 99.99% about 53 minutes. The design states how detection, rollback and recovery fit inside that budget.
- Check: Reviewer finds the budget and the recovery reasoning in the design doc.
- Why: Each extra nine costs far more. The percentage only becomes a design input once it is minutes.

### REL-02 Retries are selective, capped and jittered
- Tiers: S M L
- Stage: code
- Type: soft (review)
- Rule: Retry only transient failures of operations that are safe to repeat. Cap the attempts, back off exponentially, add jitter. Never retry on a validation or permission error.
- Check: Reviewer checks every retry for a cap, backoff, jitter and an idempotent target.
- Why: Uncapped retries multiply load on a dependency that is already struggling.

### REL-03 Every dependency has a stated fallback
- Tiers: M L
- Assurance: high
- Stage: design
- Type: soft (review)
- Rule: For each external dependency the design says what the user sees when it is slow or down. Optional features degrade. Anything protecting a business invariant (payment, entitlement, legal state) fails closed. The design gives the order of degradation: what is dropped first under pressure, and what is never dropped. An optional feature on a critical path can be switched off without a deploy, and the switch has been tried.
- Check: Reviewer finds a fallback line per dependency, the order of degradation, and the switch for each optional feature on a critical path.
- Why: Failure behaviour chosen in advance is a product decision. Failure behaviour discovered in production is an incident.

### REL-04 Cascades are contained
- Tiers: L
- Stage: design, code
- Type: soft (review)
- Rule: Calls to dependencies that can fail together are protected by a circuit breaker and isolated pools, so one slow dependency cannot consume every thread or connection.
- Check: Reviewer finds breaker and pool isolation for each shared dependency.
- Why: Most large outages are one slow component taking the rest down with it.

### REL-05 Backups are restored, not just taken
- Tiers: S M L
- Stage: release
- Type: hard (pipeline)
- Rule: Backups run on a schedule that meets the profile's recovery point, and a restore drill runs at the profile's interval into a clean environment, with the result recorded.
- Check: Scheduled restore job that fails loudly, with the last successful restore date visible.
- Why: A backup that has never been restored is an assumption.

### REL-06 Rollback is one step and has been tried
- Tiers: S M L
- Stage: release
- Type: hard (pipeline)
- Rule: Every release can be rolled back with one command or one click. Database migrations are backward compatible (expand, migrate, contract) so the previous version still runs against the new schema.
- Check: Pipeline has a rollback job, and the migration check rejects destructive changes shipped in the same release as the code that needs them.
- Why: Recovery time is the part of availability a small team can actually control.

### REL-07 Health checks and staged rollout
- Tiers: M L
- Stage: release
- Type: hard (pipeline)
- Rule: A release reaches a small share of traffic first, with a stop rule on error rate and latency, before it reaches everyone. Health checks gate each step.
- Check: Pipeline deploys in stages and aborts on the stop rule.
- Why: A staged rollout turns a full outage into a small, short one.

### REL-08 Single points of failure are known
- Tiers: M L
- Stage: design
- Type: soft (review)
- Rule: The design lists every single point of failure on the critical path. Tier M may accept one in a decision record. Tier L removes them, placing the redundant copy outside the boundary that can fail (process, zone, region).
- Check: Reviewer finds the list and a decision per item.
- Why: Redundancy only helps when the healthy copy sits outside whatever failed.

### REL-09 Configuration is validated at startup
- Tiers: S M L
- Stage: code
- Type: hard (test)
- Rule: The application validates all required configuration when it starts and refuses to start with a clear message if anything is missing or malformed. Configuration, rules or feature data that another system produces, internal ones included, are validated like user input before use (schema, size, value ranges), and a file that fails keeps the last good version in use.
- Check: Test starts the application with a missing required value and expects a failed start with a named key. Test loads an oversized or malformed generated file and expects it rejected while the last good version stays active.
- Why: A configuration typo should stop a deploy, not surface as failed requests an hour later. An internally generated file that doubled in size took a large network provider's proxy down for hours (guide: configuration-validation).

### REL-10 A job that keeps failing is parked where someone sees it
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: When a job or a message has used up its retries (REL-02), it is moved aside with its error and enough to run it again, and the work behind it carries on. The number of parked jobs is a metric with an alert (OBS-03). There is a way to run a parked job again after the fix.
- Check: Test makes a handler fail every time, and asserts that the job ends up parked after the capped attempts and that the next job is still processed.
- Why: A failing job that retries for ever blocks the queue. One that is dropped loses the user's email, export or payment without anyone knowing.

### REL-11 Failover to a standby has been tried
- Tiers: M L
- Component: replica
- Stage: design, release
- Type: soft (review)
- Rule: Where the design relies on a replica or a standby to take over (a database, an instance, a region), the switch is rehearsed at the restore drill's interval and the result is recorded: how long it took, and how much of what was written just before the switch was missing. Both fit the profile's recovery time and recovery point. The application reconnects by itself.
- Check: Reviewer finds the date and the result of the last rehearsal.
- Why: An untested failover is a second outage waiting behind the first, and the replication lag at the moment of failure is data loss nobody measured.

### REL-12 A backup survives whatever destroys the original
- Tiers: S M L
- Stage: design, release
- Type: soft (review)
- Rule: Backups are kept apart from what they protect: in a different account or location, under credentials that neither the application nor the deploy pipeline holds. They cannot be deleted or overwritten during their retention period. They are encrypted. They cover every store of record: the database, the stored files, and the configuration needed to restore. The restore drill (REL-05) restores the files as well as the database. The keys and secrets needed to read a restored copy (the key that encrypts the backup, and any key that encrypts fields inside the database) are kept recoverable in a place apart from the backup itself, and the restore drill uses those copies.
- Check: Reviewer finds the separate location, the lock against deletion, the list of stores covered and the place the keys are kept in the infrastructure definition.
- Why: Ransomware, a leaked credential and a mistaken delete command all destroy a backup that sits beside the original, at the moment it is needed. A backup whose key is lost cannot be read at all (guide: backups).
