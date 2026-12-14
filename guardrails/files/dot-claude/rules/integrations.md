---
paths:
  - "**/clients/**"
  - "**/integrations/**"
  - "**/jobs/**"
  - "**/workers/**"
  - "**/queues/**"
---

# Remote calls and background work

- Every remote call has an explicit timeout, shorter than the caller's deadline (PRF-03).
- Retry only transient failures of operations that are safe to repeat. Cap attempts, back off, add jitter (REL-02).
- Do not raise a timeout or a retry count to hide slowness (PRF-04).
- A job or event handler can run twice and still produce one effect. Check a stable operation ID first, and mark the job done only after its work is committed (BND-09).
- Tier M and L: a job on a timer is started from one place, or holds a lock that expires by itself (SCL-15).
- Tier M and L, or assurance high: when an operation changes more than one system, each step commits alone, and a failed later step is retried or the earlier ones are undone (DAT-18).
- Pass the correlation ID to every downstream call and job (OBS-01).
- State what the user sees when this dependency is slow or down. Optional work is dropped before anything that protects a business rule, and can be switched off without a deploy (REL-03).
- A consumer of events exposes how far behind it is: the age of the oldest change not yet applied (OBS-02).
- A job that has used up its retries is parked with its error, counted, and can be run again. It never blocks the jobs behind it (REL-10).
- Before calling an address a user or another system supplied, resolve it and refuse internal addresses. Check every redirect the same way (SEC-16).
- Tier M and L: an event another module consumes has a schema and a version, and changes like an API (BND-14).

Details and checks: `node scripts/guardrails.mjs list --checks --area REL,PRF`
