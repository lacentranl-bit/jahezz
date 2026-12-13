# Decisions: observability

### what-to-measure: Which signals to collect
- Signs: a critical path goes live.
- Try first: the four signals Google names for any user-facing system: latency, traffic, errors and saturation [sre-monitoring]. Shopify uses the same four for its payment systems [shopify-payments].
- Options:
  - **Latency as a distribution**: count requests in latency bands. An average hides the slow tail [sre-monitoring].
  - **One identifier through every step**: put a correlation identifier in every event, so that all consumers and logs join into one trace [azure-eda].
- Not when: do not collect a measure nobody will look at or alert on.
- By scale: every scale.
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
- Evidence: [sre-monitoring] [gitlab-outage]
- Strength: reference guidance and one incident. In the GitLab outage, the backup failures did raise alerts, by email, and the emails were rejected, so nobody saw them [gitlab-outage].
- Rules: OBS-03, OBS-05
