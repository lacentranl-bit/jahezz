# Decisions: performance

### latency: The system is slow
- Signs: a critical path misses its budget. Published reference points: 0.1 second feels instant, 1 second keeps the user's train of thought, 10 seconds is the limit of attention [nielsen-limits]. For web pages, the main content within 2.5 seconds and a response to an interaction within 200 milliseconds, at the 75th percentile [web-vitals].
- Try first: measure where the time goes, as a distribution and not an average, because a slow tail in one component becomes the typical case for whatever calls it [sre-monitoring].
- Options:
  - **The time is in a database query**: see indexing. A query inside a loop is the usual cause.
  - **The time is in a slow dependency**: give the call a deadline (see timeouts), then consider a cache or moving the work out of the request (see caching, sync-or-async).
  - **The time is in round trips between client and server**: combine the calls. An aggregating gateway fits when the client is on a slow network [azure-gateway-aggregation].
  - **The time is in delivery to distant users**: see cdn.
  - **The time is in waiting for a free worker or connection**: see connection-pool and scale-up-or-out.
- Not when: do not add a component before the measurement says which of these it is.
- By scale: every scale. Discord alerted when the 95th percentile of its API passed 80 milliseconds [discord-messages].
- Evidence: [nielsen-limits] [web-vitals] [sre-monitoring] [azure-gateway-aggregation] [discord-messages]
- Strength: reference guidance and one case study.
- Rules: PRF-01, PRF-06, PRF-07, PRF-03

### timeouts: How long to wait for another system
- Signs: any call that leaves the process.
- Try first: the client library's own timeout, checked to cover connecting as well as the request [aws-timeouts].
- Options:
  - **From the dependency's measured latency**: choose the share of false timeouts you accept, for example 0.1%, and set the timeout at that percentile of the dependency's latency [aws-timeouts].
  - **A low fixed value where no measurement exists yet**: Shopify suggests 5 seconds for reads and 1 second for writes, against a library default of 60 seconds [shopify-payments].
- Not when: never leave the default in place unexamined.
- By scale: every scale.
- Evidence: [aws-timeouts] [shopify-payments]
- Strength: reference guidance and one case study.
- Rules: PRF-03, PRF-04

### rate-limiting: Limiting what callers may send
- Signs: one caller's burst or runaway script can slow everybody else. A limiter fits when callers can spread their requests without harm [stripe-rate-limiters].
- Try first: a limit on requests per caller per second. Stripe calls it the most important one and the one to start with [stripe-rate-limiters].
- Options:
  - **Requests per caller per second**: stops bursts and runaway scripts.
  - **Requests in progress per caller**: protects endpoints that use a lot of processor time.
  - **Shedding low-priority traffic when the whole system is under strain**: reserves capacity for the critical calls [stripe-rate-limiters].
- Not when: the callers need every request served in real time. That calls for more capacity, not a limiter [stripe-rate-limiters].
- By scale: S one limit at the entry point for public endpoints. M per caller. L the full set.
- Evidence: [stripe-rate-limiters]
- Strength: one detailed case study. Its rollout advice: run a new limiter in observe-only mode first, let traffic through if the limiter itself fails, and keep a switch to turn it off [stripe-rate-limiters].
- Rules: SEC-13, PRF-05
