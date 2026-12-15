---
paths:
  - "**/migrations/**"
  - "**/models/**"
  - "**/entities/**"
  - "**/repositories/**"
  - "**/*.sql"
  - "**/schema.prisma"
---

# Data code

- This layer is the only code that imports the database library. It holds no business rules and decides no permissions (DAT-15).
- Only the owning module writes a table. Other modules go through its interface (BND-02).
- Put invariants in the database where it can hold them: not null, unique, foreign key, check (DAT-01).
- Keep transactions small. No HTTP call or message send inside one (DAT-02).
- For rows two requests can compete for, put the condition and the change in one statement. Never read, decide, then write (DAT-03).
- A schema change is a new migration file. Never edit a merged migration. Keep it backward compatible: expand, migrate, contract (DAT-05, REL-06).
- A new field about a person needs a data register entry first: purpose, owner, retention, deletion path (DAT-06).
- Multi-tenant projects: every table carries its tenant, and scoping happens in the data layer, in one place. The tenant is part of unique constraints and of foreign keys between tenant-owned tables, and the row-level security setting is set per transaction (SEC-03, DAT-12).
- Records a user can delete are marked deleted and purged later, and hidden from normal queries (DAT-13).
- One primary datastore. Start normalised, and duplicate data only on a measurement (DAT-14).
- Confirm a write to the user only after it is in the database. A cache is never the only copy. A cache in memory has a maximum size and an expiry, and a tenant's or a user's value has that tenant or user in its key (SCL-07).
- No query inside a loop over results (PRF-07).
- Tier M and L: a read that follows the user's own write, or that guards a decision, goes to the primary and not to a copy (SCL-08).
- A record that more than one person or job can change carries a version. An update based on an old version gets a conflict, never a silent overwrite (DAT-22).
- Money is an exact decimal with its currency, never floating point. A calendar date is a date, not a timestamp (DAT-23).
- An outcome worked out from rules, rates or parameters that can change records the version and the inputs it used. A published version is never edited (DAT-24).
- Seed and test data are made up. No personal data from production in another environment (DAT-21).
- An estimate and a confirmed value are different types, never one cached object. A commitment uses the owner's confirmed value (DAT-19).
- Tier M and L, or a derived copy in use: a search index, read model or projection records the source version it applied, is compared with its source, and can be rebuilt from nothing (DAT-20).
- Tier M and L, or assurance high: every stored file has a row that owns it, and deletion works from that row and reaches the file (DAT-16).

Details and checks: `node scripts/guardrails.mjs list --checks --area DAT`
