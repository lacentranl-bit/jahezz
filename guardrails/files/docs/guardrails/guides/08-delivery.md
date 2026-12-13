# Decisions: delivery

### test-levels: Which kind of test for what
- Signs: new behaviour needs a test, or the test suite is slow and brittle.
- Try first: the lowest level that can prove the behaviour.
- Options:
  - **Many small unit tests**: fast and isolated.
  - **Some integration tests**: one outside boundary at a time, such as the database.
  - **Contract tests**: the consumer states what it expects, and the provider verifies it.
  - **Very few end-to-end tests**: "a bare minimum", covering a few high-value journeys, because they are slow and costly to maintain [fowler-test-pyramid].
- Not when: do not test the same thing at two levels. If a higher-level test fails and no lower one does, add the lower one, and delete high-level tests the lower levels already cover [fowler-test-pyramid].
- By scale: every scale.
- Evidence: [fowler-test-pyramid]
- Strength: reference guidance.
- Rules: DLV-03, DLV-08

### feature-flags: Which kind of flag, and for how long
- Signs: work must be merged before it is finished, a feature must be switchable in production, or a feature depends on the customer's plan.
- Try first: ask which of the four kinds it is, because they live for different times.
- Options:
  - **Release flag**: a week or two.
  - **Experiment flag**: hours to weeks.
  - **Operational switch**: mostly short; a few kill switches stay.
  - **Permission flag**: may live for years, decided per request. This is what an entitlement is [fowler-toggles].
- Not when: flags are "inventory" with a carrying cost. Some teams cap their number, so that adding one means removing one [fowler-toggles].
- By scale: every scale.
- Evidence: [fowler-toggles]
- Strength: reference guidance.
- Rules: DLV-05, SEC-14

### delivery-measures: How to tell whether delivery is healthy
- Signs: the team wants to know whether it is getting faster or less stable.
- Options:
  - **Five measures**: lead time for a change, deployment frequency, time to recover from a failed deployment, share of deployments that fail, and share of deployments that are unplanned rework. Speed and stability are not a trade-off; the best performers do well on all five [dora-metrics].
- Not when: do not compare teams with each other on them.
- By scale: every scale.
- Evidence: [dora-metrics]
- Strength: reference guidance. The page read for this entry gives no thresholds for good or poor performance.
- Rules: DLV-04
