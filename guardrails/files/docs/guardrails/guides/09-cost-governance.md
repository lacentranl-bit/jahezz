# Decisions: cost and governance

### architecture-cost: What the architecture itself costs
- Signs: the bill grows faster than usage, or a design passes data between many separately billed steps.
- Try first: count the steps and the transfers one unit of work passes through.
- Options:
  - **Fewer moving parts**: Prime Video's monitoring service paid for every state transition and every transfer between its distributed steps. Merging them into one process cut the cost by 90% [primevideo].
  - **Fewer things to operate**: Segment's cost was people: three engineers kept 140 services alive [segment-monolith].
- Not when: one case does not make a rule. The Prime Video team's own summary was that the distributed approach "wasn't bringing a lot of benefits in our specific use case" [primevideo].
- By scale: every scale.
- Course options: allocation of cost to an owner, rightsizing, commitments for steady load, interruptible capacity for work that can be restarted, and a budget per environment, all judged by cost per useful outcome [sd-finops].
- Evidence: [primevideo] [segment-monolith]
- Strength: two case studies.
- Rules: CST-02, CST-05, GOV-08

### start-simple: How much to build before the need is proven
- Signs: a design adds something for a future that has not arrived.
- Try first: the simplest thing that meets today's need, with the way out prepared.
- Options:
  - **Simple now**: Levels.fyi, a spreadsheet as the database until millions of users [levelsfyi]. Instagram, proven technology with three engineers [instagram-2011]. WhatsApp, one existing server product, optimised before scaled [whatsapp-2014].
  - **Simple now, with the exit prepared**: Discord chose its first store for speed and planned the migration path from the start [discord-messages].
- Not when: the later change would need data you did not keep. Notion's regret was not the late sharding itself but that the key had to be filled in on a database already under strain [notion-sharding].
- By scale: every scale.
- Evidence: [levelsfyi] [instagram-2011] [whatsapp-2014] [discord-messages] [notion-sharding] [fowler-monolith-first]
- Strength: case studies.
- Rules: GOV-08, COD-08, SCL-01

### cost-ownership: Knowing who pays for what
- Signs: a cloud bill that nobody can explain by owner or by environment.
- Try first: a tag for owner, environment and product on every resource.
- Options:
  - **Allocation**: cost is assigned to an owner through accounts, tags and labels; spend that is not allocated is reported; each shared cost gets a stated rule (central budget, proportional, fixed or even split) [finops-allocation].
  - **Non-production switched off outside working hours**: up to 70% saved on an instance that is needed only in business hours, because 168 hours a week become about 50 [aws-scheduler].
  - **Rightsizing, commitments for steady load, a budget per environment** [sd-finops].
- Not when: the saving is smaller than the effort; see architecture-cost for the order.
- By scale: S a ceiling and an alert. M tags and schedules. L allocation including shared costs.
- Evidence: [finops-allocation] [aws-scheduler] [sd-finops]
- Strength: reference guidance from an industry body and a vendor's own figure. That a new paid service needs an expected monthly cost before it is added (CST-06) is this package's proposal.
- Own proposal: CST-06
- Rules: CST-03, CST-04, CST-01, CST-06

### decision-records: Writing down a decision that is expensive to reverse
- Signs: a choice of architecture style, data store, outside provider, sign-in model or tenancy model.
- Try first: one short numbered file in the repository.
- Options:
  - **The record**: context with the forces at play, the decision in active voice, its status, and its consequences including the negative ones [nygard-adr].
  - **Superseded, never edited**: a reversed decision stays, marked as superseded with a pointer to its successor [nygard-adr].
  - **An exception to a rule**: the same record with the rule it breaks, the compensating measure and an expiry date. This part is this package's proposal.
- Not when: the decision is cheap to reverse.
- By scale: every scale.
- Evidence: [nygard-adr]
- Strength: one widely adopted proposal by a recognised author. Its reason: without the record, a newcomer can only accept a decision blindly or reverse it blindly [nygard-adr].
- Own proposal: GOV-03
- Rules: GOV-02, GOV-03, GOV-08

### licences: Licences of third-party code
- Signs: the product uses third-party packages and is delivered to a client or offered as a service.
- Try first: an allowlist of permissive licences that need only a notice, such as MIT, BSD and Apache 2.0.
- Options: the classes one large company publishes for its own use [google-licences]:
  - **Notice**: usable in any product, with the required notice in what is distributed.
  - **Reciprocal** (such as MPL): changes to the library itself must be published.
  - **Restricted** (such as GPL): distributing it can require publishing your own source.
  - **Not to be used** (such as AGPL and SSPL): at that company, because the network clause could require publishing the source of a service that depends on the code [google-agpl].
- Not when: a licence that is not on the list is used without a decision [google-licences].
- By scale: every scale.
- Evidence: [google-licences] [google-agpl]
- Strength: one company's published policy. Another business may decide differently; the allowlist is a legal and commercial decision for a person.
- Rules: GOV-04

### code-ownership: A named owner per module
- Signs: nobody can say who decides on a change to a module, or who answers for its incidents.
- Try first: one name per module, service, data store and pipeline.
- Options:
  - **A named owner**: a study of Microsoft products found that ownership correlated with quality [ms-ownership]. At Equifax a known patch was not applied where accountability and lines of authority were unclear [equifax-house].
- Not when: ownership is read as "nobody else may change it".
- By scale: every scale; at S the owner may be the same person for everything.
- Evidence: [ms-ownership] [equifax-house]
- Strength: mixed. The study's page notes that a replication on open-source projects raised doubts that the effect holds in general. That documentation changes together with the behaviour it describes (GOV-07) is this package's proposal.
- Own proposal: GOV-07
- Rules: GOV-06, GOV-07
