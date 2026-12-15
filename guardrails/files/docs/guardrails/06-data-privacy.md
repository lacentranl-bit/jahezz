# 06 Data and privacy (DAT)

Read when: the change adds or alters a table, a field, a transaction, a migration, a stored file, an event log, or anything that stores or moves data about a person.
Background: https://www.systemdesigner.net/fundamentals/acid-properties · https://www.systemdesigner.net/fundamentals/data-modeling · https://www.systemdesigner.net/fundamentals/privacy-engineering-architecture · https://www.systemdesigner.net/fundamentals/sovereign-cloud-systems

Note: these rules make privacy obligations enforceable. They do not decide what the law requires. Confirm legal obligations with the responsible legal or privacy owner.

### DAT-01 Each invariant is one sentence, enforced in the database
- Tiers: S M L
- Stage: design, code
- Type: soft (review)
- Rule: The design states every business invariant in one sentence ("available stock never goes below zero"). Where the database can enforce it (not null, unique, foreign key, check constraint), it does.
- Check: Reviewer finds the invariant sentences and the matching constraints in the migration.
- Why: Application code changes and has bugs. A constraint holds whatever the code does.

### DAT-02 Smallest transaction, no remote calls inside
- Tiers: S M L
- Stage: code
- Type: soft (review)
- Rule: A transaction contains only the reads and writes needed for one invariant. No HTTP call, no message send and no user wait happens while it is open.
- Check: Reviewer looks for network calls inside transaction scopes.
- Why: A transaction held open across a slow call blocks other work and turns one slow dependency into a database problem.

### DAT-03 Contended rows use guarded writes
- Tiers: S M L
- Stage: code
- Type: hard (test)
- Rule: Where two requests can compete for the same row (stock, balance, seat, quota), the condition and the change happen in one statement or under a row lock. Never read, decide in application code, then write.
- Check: Concurrency test runs competing requests and proves the invariant holds.
- Why: Read-then-write passes every single-user test and oversells under load.

### DAT-04 State and event commit together
- Tiers: M L
- Component: events
- Assurance: high
- Stage: design, code
- Type: soft (review)
- Rule: When a state change must also publish an event or trigger a job, the event is written to an outbox table in the same transaction and delivered afterwards.
- Check: Reviewer checks that no event is published before or outside the transaction that changes the state.
- Why: Otherwise the system can announce something that never happened, or change something and never announce it.

### DAT-05 Migrations are versioned and never edited after merge
- Tiers: S M L
- Stage: code, release
- Type: hard (pipeline)
- Rule: Every schema change is a versioned migration file in the repository, applied the same way in every environment. A merged migration is never edited. A fix is a new migration.
- Check: Pipeline applies all migrations to an empty database and fails on error or on a changed checksum.
- Why: Environments that drift apart cannot be reasoned about or restored.

### DAT-06 Every personal-data field is registered
- Tiers: S M L
- Applies-if: personal-data
- Stage: design
- Type: soft (review)
- Rule: Each field that describes a person has an entry in the data register: purpose, owner, retention period and deletion path. A new personal field without an entry does not get merged.
- Check: Reviewer compares schema changes with the data register.
- Why: Data without a stated purpose and an expiry is a liability that only grows.

### DAT-07 Collect only what the purpose needs
- Tiers: S M L
- Applies-if: personal-data
- Stage: design
- Type: soft (review)
- Rule: A field is collected only if a named purpose needs it now. "Might be useful later" and "for analytics" are not purposes.
- Check: Reviewer challenges each new personal field against its stated purpose.
- Why: Data that was never collected cannot leak and needs no deletion path.

### DAT-08 No personal data in logs, traces or errors
- Tiers: S M L
- Applies-if: personal-data
- Stage: code
- Type: hard (test)
- Rule: Logs, traces, error messages, analytics events and support bundles contain identifiers, never names, emails, addresses, document contents or free text typed by users. The same holds for a URL: its path and query string carry an opaque identifier, never a name, an e-mail address, a password or a session identifier.
- Check: Test exercises the main paths with marker values in personal fields and asserts the markers do not appear in log output or in the URLs requested.
- Why: Logs are copied widely, kept for a long time and rarely covered by deletion. A URL ends up in server logs and browser history and is passed to other sites in the referrer (guide: logs-and-personal-data).

### DAT-09 Deletion and export reach every copy
- Tiers: M L
- Assurance: high
- Applies-if: personal-data
- Stage: design, code
- Type: hard (test)
- Rule: A deletion or export request reaches the primary record and every derived copy: search index, embeddings and vector index, cache, analytics table, prompt and trace logs, file export, third-party processor. Backups follow a documented expiry and a deletion is reapplied after any restore.
- Check: Test deletes a subject and asserts the data is gone from each store listed in the data register.
- Why: Deleting the main row while the search index still serves it is not deletion.

### DAT-10 Data stays in the regions in the profile
- Tiers: S M L
- Applies-if: personal-data
- Stage: design, release
- Type: hard (pipeline)
- Rule: Storage, backups, logs and third-party processors for personal data are located in the regions listed in the profile. A processor outside those regions needs a decision record.
- Check: Infrastructure configuration check rejects resources outside the allowed regions.
- Why: Residency is a contractual and regulatory commitment, and it is easy to break by accident with one managed service.

### DAT-11 Consent is versioned and checked at use
- Tiers: M L
- Assurance: high
- Applies-if: personal-data
- Stage: design, code
- Type: soft (review)
- Rule: Where processing relies on consent, the system stores which notice version was accepted and checks the current state when the data is used. Withdrawal stops new processing and reaches downstream consumers.
- Check: Reviewer finds the consent check on the processing path, not only in the preference screen.
- Why: A cached "yes" that outlives a withdrawal is unlawful processing.

### DAT-12 One tenant can be exported, archived, restored and deleted alone
- Tiers: S M L
- Applies-if: multi-tenant
- Stage: design, code
- Type: hard (test)
- Rule: Every record carries its owning tenant, and a single user is treated as a tenant of one. The design says how one tenant's data is exported, archived, deleted, and restored from backup to an earlier point in time, without touching any other tenant.
- Check: Test exports and then deletes one tenant and asserts a second tenant is unchanged. The restore drill of REL-05 includes bringing back one tenant from a backup restored on the side.
- Why: Customers leave, make mistakes and ask for their data. In a shared database none of that is possible unless it was designed in.

### DAT-13 Deletion by users is reversible for a set period
- Tiers: S M L
- Stage: design, code
- Type: soft (review)
- Rule: Records a user can delete are marked as deleted and kept for the retention window in the profile, then purged by a scheduled job. Deleted records are hidden from every normal query. An erasure request under DAT-09 purges at once.
- Check: Reviewer finds the deleted marker, the purge job and the window for each user-deletable record type.
- Why: Most data loss is someone deleting the wrong thing. A waiting period makes that a click to undo, not a restore from backup.

### DAT-14 One datastore, normalised first
- Tiers: S M
- Stage: design
- Type: soft (review)
- Rule: The product has one primary datastore, chosen from its consistency needs and access patterns. Document-style, search and similarity needs are met inside it first. A second datastore needs a decision record naming the access pattern the first cannot serve. Start with a normalised model, and duplicate data for speed only on a measurement.
- Check: Reviewer finds one datastore in the design, or the decision record for each additional one.
- Why: Every extra datastore is another thing to back up, secure, keep consistent and restore per tenant.

### DAT-15 Data access is one layer with one job
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: The data access layer is the only code in a module that talks to the database, and it touches only its own module's tables. The layers above ask in business terms and never write a query. Its functions return the module's own types, never the database library's, and apply tenant scoping, the deleted marker and audit fields once, for every query. Outside systems (mail, file storage, queues, third parties) sit behind gateways in the same layer, and a gateway holds no query. The layer holds no business rules and decides no permissions.
- Check: Architecture test fails when code outside the data access layer imports the database library or query builder.
- Why: Scoping and audit applied in one place cannot be forgotten in the hundredth query. Queries scattered through handlers can.

### DAT-16 Every stored file has a record that owns it
- Tiers: M L
- Component: file-storage
- Assurance: high
- Stage: design, code
- Type: soft (review)
- Rule: Files live in object storage, not in database rows and not on an instance's disk (SCL-02). Each file has a row in the database that says who owns it, what it is for and how long it is kept. That row is the truth: deletion, export and the per-tenant lifecycle work from it and reach the file itself (DAT-09, DAT-12). Files without a row, and files past their retention, are removed by a scheduled job. Storage that holds personal data is encrypted and lies in the profile's regions (SEC-09, DAT-10).
- Check: Reviewer finds the file record in the data model and the clean-up job, and a deletion test that asserts the file itself is gone.
- Why: Files outlive the rows that pointed to them. Without an owning record nobody can say whose a file is, or when it may be deleted.

### DAT-17 Events are the source of truth only by decision, one module at a time
- Tiers: M L
- Component: event-sourcing
- Stage: design
- Type: soft (review)
- Rule: Storing events as the record and deriving the current state from them is chosen for one module, not for the system, and needs a decision record naming what requires it: a complete history by construction, or the state as it was at a past moment. An audit table is tried first (OBS-07). The record says how stored events are read after their shape changes, how the derived views are rebuilt, and how a person's data is deleted from a log that is never edited: kept out of the events, or held by reference.
- Check: Reviewer finds the decision record with those three answers.
- Why: A log that is never edited and a person's right to have their data deleted pull in opposite directions. That has to be solved before the first event is written.

### DAT-18 An operation across several systems says how it ends
- Tiers: M L
- Assurance: high
- Stage: design, code
- Type: soft (review)
- Rule: An operation that changes more than one system (two modules with their own data, the database and a payment provider, the database and a mail or file service) is a sequence of steps that each commit on their own. For each step the design says what happens when a later step fails: the later step is retried until it succeeds, so it must be safe to repeat (BND-05), or the earlier steps are undone by a compensating action. The progress of the operation is stored, so that it can be resumed or found after a crash. No transaction is held open across systems (DAT-02), and there is no two-phase commit across services.
- Check: Reviewer finds, for each such operation, what happens when each step fails. A test fails a later step and asserts the retry or the compensation.
- Why: Money taken with no order saved is not an edge case. It is what happens every time the second step fails, unless the design says otherwise.

### DAT-19 An estimate never becomes a commitment
- Tiers: S M L
- Stage: design, code, review
- Type: hard (test)
- Rule: A value read from a copy or produced by a prediction (a cached price, an availability projection, a balance in a read model, a model's estimate) may be shown as an indication. Before it is presented as final or acted on (a booking, an order, a payment, a quote), the module that owns the fact confirms it, and the confirmed value carries a version and, where it can change, an expiry. In the code an estimate and a confirmed value are different types, and they are never stored together in one cached object.
- Check: Test changes the owner's value after the copy was built, then starts the commitment, and expects the owner's value or a refusal, never the stale one.
- Why: A results page built from yesterday's prices is acceptable. A checkout that charges yesterday's price is a financial and a legal problem (guide: estimate-or-authority).

### DAT-20 A derived copy can be rebuilt and is checked against its source
- Tiers: M L
- Component: derived-copy
- Stage: design, review
- Type: soft (review)
- Rule: Every copy derived from another store (a search index, a read model, a projection fed by events, a cache filled ahead of use) records which version of the source it has applied. The design says how the copy is compared with its source and repaired, and how it is rebuilt from the source from nothing. Delivery of every event is never assumed.
- Check: Reviewer finds the comparison and the rebuild procedure in the design. The rebuild has been run once before launch.
- Why: An event that was lost or applied twice leaves a copy quietly wrong, and without a comparison nobody finds out until a user does (guide: derived-copies).

### DAT-21 No real personal data outside production
- Tiers: S M L
- Applies-if: personal-data
- Stage: design, release
- Type: soft (review)
- Rule: Development, test and demonstration environments run on made-up data that looks like the real thing. Personal data from production is not copied into them. Where a problem can only be reproduced with production data, the copy is anonymised first, or the exception is a decision record with a reason, a named person and an end date (GOV-03).
- Check: Reviewer finds the generator or seed for test data in the repository, and no step that restores a production backup into another environment.
- Why: Test environments have more people, weaker access rules and more copies than production. A data protection authority calls testing with production data a diversion from the purpose it was collected for (guide: test-data).

### DAT-22 A stale edit never overwrites a newer one
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: A record that more than one person or job can change carries a version. An update states the version it was based on, and the server applies it only if that is still the current one, in the same statement as the change (DAT-03). Otherwise it answers with a conflict, and the screen says that the record has changed and offers a way forward. Over HTTP the version travels as an entity tag and the update as a conditional request.
- Check: Test reads one record twice, saves the first copy, then saves the second and expects a conflict and the first save intact.
- Why: Without the check the last save wins silently, and somebody's work disappears with no error anywhere (guide: concurrent-edits).

### DAT-23 Money is exact, and a date is not a moment
- Tiers: S M L
- Stage: design, code
- Type: soft (review)
- Rule: An amount of money is stored and calculated in an exact decimal type, together with its currency, never in a binary floating-point type, and the design says where and how amounts are rounded. A moment (when something happened) is stored as an instant in UTC and shown in the viewer's time zone. A calendar date that means the same everywhere (a date of birth, a due date, the day a rule takes effect) is stored as a date without a time or a zone, and is never converted through one.
- Check: Reviewer finds no floating-point type on an amount in the schema or the code, the rounding rule in the design, and date-only fields for calendar dates.
- Why: Binary floating point cannot hold most decimal fractions exactly, so sums drift. A calendar date pushed through a time zone becomes the day before or the day after for some users (guide: money-and-dates).

### DAT-24 An outcome can be traced to the rules that produced it
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Where the product works out an outcome for a person or a customer from rules, rates or parameters that can change (an eligibility, a price, a score, a calculated amount), each published version of those rules is kept unchanged and has a date from which it applies. The outcome records which version it used and the inputs it was given, so that it can be worked out again and explained later. A new version never changes an outcome that was already given: applying it to an existing case is a separate, recorded step. An outcome produced with an AI model follows AIG-03 as well.
- Check: Test produces an outcome, publishes a changed rule, and works the old case out again from its record with the same result. Reviewer finds the version and the inputs on the outcome's record.
- Why: When someone asks why they got a result, "the rules were different then" is an answer only if the system can show which rules. For automated decisions about people, the EU's highest court requires an explanation of how the decision was actually reached (guide: reproducible-outcomes).
