# 09 Cost (CST)

Read when: the design adds a paid service, a new environment or a larger resource.
Background: https://www.systemdesigner.net/fundamentals/finops-engineering-systems

### CST-01 Every environment has a ceiling and an alert
- Tiers: S M L
- Stage: design, release
- Type: hard (pipeline)
- Rule: Each environment has the monthly cost ceiling from the profile and budget alerts at 50%, 80% and 100% that reach a named person.
- Check: Infrastructure code defines the budget and the alerts, and the configuration check fails without them.
- Why: Cloud bills grow silently. An alert at half the budget leaves time to react.

### CST-02 Cost is judged per useful outcome
- Tiers: M L
- Stage: design
- Type: soft (review)
- Rule: The product names one unit that matters to the business (per active customer, per completed order, per resolved case) and tracks cost against it. A higher bill with a falling unit cost is healthy. A lower bill that comes from dropped work is not.
- Check: Reviewer finds the unit named in the profile and used in cost discussions.
- Why: The bill alone cannot tell growth from waste.

### CST-03 Every resource has an owner and an environment
- Tiers: M L
- Stage: code, release
- Type: hard (pipeline)
- Rule: Every cloud resource is tagged with owner, environment and product. Untagged resources are reported, never ignored.
- Check: Infrastructure policy check rejects resources without the required tags.
- Why: Cost nobody owns is cost nobody reduces.

### CST-04 Non-production does not run at production size or hours
- Tiers: M L
- Stage: design
- Type: soft (review)
- Rule: Development and test environments use the smallest size that works and are scheduled off outside working hours unless a test needs them.
- Check: Reviewer checks sizes and schedules in infrastructure code.
- Why: Idle test environments are the easiest waste to remove.

### CST-05 Optimise in order
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: First remove what is unused. Then right-size what remains. Only then commit to reserved capacity, and only for the stable baseline. Verify savings against service quality before counting them.
- Check: Reviewer checks that a cost change follows this order and names its verification.
- Why: Committing first locks in the waste.

### CST-06 A new paid service needs a number
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: Adding a paid service, a higher plan or a larger resource class needs a decision record with the expected monthly cost at current and at target usage.
- Check: Reviewer finds the decision record with both numbers.
- Why: Per-unit pricing looks small until it is multiplied by real usage.
