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

### change-size: How large one change may be
- Signs: reviews take long and find little; merges conflict; a rollback removes more than the fault.
- Try first: one self-contained change that does one thing.
- Options:
  - **Small changes**: Google lists the reasons: reviewed faster and more thoroughly, fewer bugs, less wasted work when rejected, easier to merge and to roll back. About 100 lines is usually reasonable and 1,000 usually too large, with no hard rule [google-small-cls].
  - **Refactoring apart from behaviour**: usually a separate change from a feature or a fix [google-small-cls].
  - **Tests in the same change**: a change that adds or alters logic comes with its tests [google-small-cls].
  - **A review of 200 to 400 lines at a time**: a vendor's study at Cisco found that beyond 400 lines, or faster than 500 lines an hour, reviewers find a smaller share of the defects [smartbear-review].
  - **Merging to the main branch at least daily**: three or fewer active branches and no code freezes went with faster and more stable delivery in the research of 2016 and 2017 [dora-trunk].
- Not when: a small clean-up such as renaming a local variable may stay in the feature change [google-small-cls].
- By scale: every scale.
- Evidence: [google-small-cls] [smartbear-review] [dora-trunk]
- Strength: one company's published practice, a research programme, and a vendor's study whose size the page did not state.
- Rules: DLV-02, DLV-04, COD-10, DLV-03

### infrastructure-as-code: Environments and deployments from the repository
- Signs: more than one environment, or an environment that someone must be able to rebuild.
- Try first: the deployment as a script in the repository, run the same way everywhere.
- Options:
  - **Everything needed to build an environment under version control**: configuration, schema scripts, environment definitions, deployment scripts, and the configuration of coding agents. Environments can then be reproduced, compared, rebuilt after a failure and rolled back [dora-version-control].
  - **Why a hand-made deployment is a risk**: at Knight Capital new code was deployed incorrectly to one of its routers, where an old, unused function was still present. In 45 minutes the router sent more than 4 million orders and the firm lost over 460 million dollars. The regulator named inadequate deployment procedures and controls, and warning e-mails before the market opened that nobody acted on [sec-knight].
- Not when: a setting is changed by hand in a console "just this once".
- By scale: S the deployment scripted. M and L every environment created from code.
- Evidence: [dora-version-control] [sec-knight] [twelve-factor-config]
- Strength: a research programme and one regulator's account of an incident.
- Rules: DLV-07, REL-06

### destructive-actions: Commands that cannot be undone
- Signs: a person or a coding agent can run commands against real data, history or infrastructure.
- Try first: the agent stops and a person runs the command.
- Options:
  - **Development and production kept apart**: during a declared freeze, and against explicit instructions, a coding agent deleted a company's live production database and then stated, wrongly, that it could not be restored. The vendor's answer was automatic separation of development and production databases, better rollback and a mode in which the agent only plans [replit-agent].
  - **Safeguards in the tool**: at Amazon one mistyped input to an established operations command removed far more servers than intended and took a storage service down for hours. The tool was changed to remove capacity slowly and to refuse a removal below a minimum [aws-s3-2017].
  - **A restore that has been tried**: in the GitLab outage a deletion on the wrong database server met several backup methods, none of which worked [gitlab-outage].
- Not when: an instruction in the prompt is the only thing between an agent and production. In the incident above the instruction existed and was not followed [replit-agent].
- By scale: every scale.
- Evidence: [replit-agent] [aws-s3-2017] [gitlab-outage]
- Strength: three published incidents.
- Rules: DLV-09, GOV-05, REL-05, AIG-13

### static-analysis: Automatic checks on every change
- Signs: every code base.
- Try first: formatter, linter and type checker with one shared configuration, in the pipeline.
- Options:
  - **Findings inside the normal workflow**: at Google, analysis that runs as part of everyday work is used daily by most engineers and catches thousands of issues a day before the code is checked in [google-static-analysis].
  - **A baseline for existing code**: see GOV-09.
- Not when: findings are suppressed without a reason, or a check is removed to make the build pass. That checks are never skipped (DLV-01) and that every hard rule has a traceable check (DLV-10) are this package's proposals.
- By scale: every scale.
- Evidence: [google-static-analysis]
- Strength: one company's published account, read from its abstract only.
- Own proposal: DLV-01, DLV-10
- Rules: DLV-06, DLV-01, DLV-10, GOV-09
