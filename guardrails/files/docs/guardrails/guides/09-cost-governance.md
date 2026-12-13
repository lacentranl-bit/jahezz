# Decisions: cost and governance

### architecture-cost: What the architecture itself costs
- Signs: the bill grows faster than usage, or a design passes data between many separately billed steps.
- Try first: count the steps and the transfers one unit of work passes through.
- Options:
  - **Fewer moving parts**: Prime Video's monitoring service paid for every state transition and every transfer between its distributed steps. Merging them into one process cut the cost by 90% [primevideo].
  - **Fewer things to operate**: Segment's cost was people: three engineers kept 140 services alive [segment-monolith].
- Not when: one case does not make a rule. The Prime Video team's own summary was that the distributed approach "wasn't bringing a lot of benefits in our specific use case" [primevideo].
- By scale: every scale.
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
