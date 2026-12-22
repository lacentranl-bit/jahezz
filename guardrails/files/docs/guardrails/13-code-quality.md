# 13 Code quality (COD)

Read when: writing, splitting or reviewing code. These rules hold for code written by a person or by an agent. The size limits, a caught error and the plain way hold on every size. The others follow the application size (how much there is to build), not the load, and high assurance switches them on as well.

The size limits are numbers in the project profile, so a project can adjust them once, with a reason. Three of them may also have a band, an edge above the target with what lies between counted (`README.md`, "Hard and soft"). Each project supplies the lint configuration for its own language. `tests/architecture/README.md` shows an example.

### COD-01 Functions and files stay small
- Tiers: S M L
- Stage: code
- Type: hard (pipeline)
- Rule: Production code stays within the limits in the profile: lines per function, complexity, nesting depth, parameters per function (more become one named object), lines per file, and services injected into one class. Blank lines and comments do not count. Tests, generated files and migrations are excluded; generated means made by a tool, decided by what the tool controls (a compiler-made name, a migration tool's own output files), never by a name, a folder or a mark a person can type. Where the profile gives lines per function, complexity or lines per file a band, a value above the target and at most the edge passes and is counted, and a value above the edge fails.
- Check: Lint stage in the pipeline with the profile's limits as errors. With a band, the lint fails at the edge, and a second run of the same tool at the target counts what lies in the band, so the count and the gate cannot disagree. That run prints each item, keeps the totals per module in a committed file, and fails when that file differs from a fresh count or a module's share in the band passes `band-share-per-module`. A limit moves to its edge only in the change that adds its count. On an existing code base the count of findings is held by the ratchet (GOV-09).
- Why: Small units can be read, tested and reviewed. An agent also works more reliably, and more cheaply, on small files.

### COD-02 An exception to a size limit has a fixed, written reason
- Tiers: S M L
- Stage: code, review
- Type: hard (test)
- Rule: Only code that is long by nature (a schema, a route table, a contract, a dispatch table) or whose shape a framework fixes may exceed a limit, or its band's edge. Each exception is a disable comment on one line, member or file, never on a folder, module, project or assembly; a file-wide one has its reason at the top of the file. The reason starts `framework shape:` or `long by nature:` and says what; every language in the project accepts these two openings and no other. "Hard to split", a placeholder or the rule's own title is not a reason. A disable comment names only the size rules, never another rule. Every way to turn a rule off or lower its severity for some code counts as a disable comment: a pragma, a lint or lint-configuration comment, a suppression attribute or file, a settings-file switch, a generated-code mark on hand-written code. A size rule takes only the comment form, and settings-file forms never reach production code. A sample that must break another rule on purpose, to prove a check, lives in a fixture folder on one pinned list, where one setting for that folder switches that rule off; a disable comment in a sample is only ever the known-bad input of this check.
- Check: Test over the code base fails on a disable comment in any of these forms without a valid reason, on one that names a rule outside the size rules, and on one that reaches wider than a file. Each entry on the fixture-folder list is a full path from the repository root, with no wildcard, to a folder that exists and holds no production code; every scan that leaves samples out reads that list and never a name pattern, and a test fails otherwise. The test prints the number of exceptions per module, beside the count in the band (COD-01).
- Why: A limit with free exceptions is a suggestion. Counting them shows whether the limit is holding.

### COD-03 A caught error is never dropped
- Tiers: S M L
- Stage: code
- Type: hard (pipeline)
- Rule: Every caught error is either shown to the person who started the action, as a short message, or logged with an event name and identifiers only. An empty catch is not allowed, nor a handler that returns nothing, a null or a default value without showing or logging the error.
- Check: Lint rule in the pipeline that reports empty catch blocks and do-nothing failure handlers. Where no tool sees a handler that only returns a default, review does, and the project writes that down as a known limit of the check.
- Why: A swallowed error turns a visible failure into a silent wrong result that surfaces days later.

### COD-04 One job per function, at one level of detail
- Tiers: M L
- Size-by: application
- Assurance: high
- Stage: code, review
- Type: soft (review)
- Rule: A function, component or class does one thing and its name says what. If describing it needs "and", it is split. A high-level function reads like a table of contents and the detail lives in what it calls. A block that needs a comment to say what it does becomes a named function. Comments that say why stay. Guard clauses at the top replace deep nesting. Names come from the domain's own words.
- Check: Reviewer reads each new or changed function for a single job and a name that matches it.
- Why: Code is read far more often than it is written, by people and by agents with a limited context.

### COD-05 Logic apart from display, and calculate or change
- Tiers: M L
- Size-by: application
- Assurance: high
- Stage: code, review
- Type: soft (review)
- Rule: Presentation code shows. Fetching, state and effects live apart from it, and calculations are plain functions without side effects. A function either returns a value or changes something (saves, sends, sets state), not both.
- Check: Reviewer looks for business decisions inside presentation code and for functions that both return and mutate.
- Why: Pure calculations can be tested without a screen, a server or a database.

### COD-06 One rule in one place
- Tiers: M L
- Size-by: application
- Assurance: high
- Stage: code, review
- Type: soft (review)
- Rule: A business rule (a limit, a time window, a set of statuses or roles, a security check, a format, an error-to-message map) is written once and imported everywhere it is needed. It lives in the shared module when more than one application uses it, otherwise in the owning module's rules. A new literal that looks like a rule is checked against the existing ones first.
- Check: Reviewer searches for a second copy of any rule the change adds or touches.
- Why: Two copies of a rule disagree sooner or later, and an agent copies more readily than it searches.

### COD-07 The plain way
- Tiers: S M L
- Stage: code, review
- Type: soft (review)
- Rule: The simplest code that works and reads clearly. No function that only passes its arguments to one other function, unless it is the gate of a layer. No parameter default that every caller overrides. No clever construct where a plain one reads as well. A size limit is met by a better design, not by a new shape: not by a function that only forwards, an object that bundles unrelated parameters, or a file cut in the middle of one job.
- Check: Reviewer challenges indirection and options that have a single use, and asks of every split made to meet a limit what the new piece is responsible for.
- Why: Every layer of indirection is something the next reader has to see through.

### COD-08 Nothing before it is needed
- Tiers: M L
- Size-by: application
- Assurance: high
- Stage: design, code, review
- Type: soft (review)
- Rule: A feature, parameter, option, flag, helper or abstraction is added by the work that first really uses it. Code with no production caller is not added, and is deleted when found. A piece becomes shared only when a second caller exists.
- Check: Reviewer asks for the production caller of anything new.
- Why: Speculative code is maintained, tested and read without ever paying for itself.

### COD-09 Search before you write
- Tiers: M L
- Size-by: application
- Assurance: high
- Stage: design, code
- Type: soft (review)
- Rule: Before adding a function, component, rule or helper, search the code base for one that already does the job, and reuse or extend it. The design or build plan names the existing pieces the work must use. Moved and split code counts as touched.
- Check: Reviewer finds the reuse search in the design or the change description, and spot-checks one new piece for an existing equivalent.
- Why: Duplication is the most common defect in agent-written code, because writing is cheaper for it than looking.

### COD-10 A refactor changes structure, not behaviour
- Tiers: M L
- Size-by: application
- Assurance: high
- Stage: code, review
- Type: soft (review)
- Rule: A change made to restructure code leaves screens, texts, responses, status codes and logs as they were. Existing tests change only their imports or the shape of a call, never their assertions, data or names.
- Check: Reviewer checks the test diff of a refactor for changed assertions. A test-name inventory taken before and after shows that no test was lost (DLV-01).
- Why: A refactor that also changes behaviour cannot be reviewed as either.

### COD-11 Findings outside the change go on a ledger
- Tiers: M L
- Size-by: application
- Assurance: high
- Stage: review
- Type: soft (review)
- Rule: A code-quality finding in a file the change touches is fixed in that change. A finding that belongs elsewhere is written to a ledger with its location and an owner, never left unrecorded.
- Check: Reviewer adds out-of-scope findings to the ledger. The ledger's open count is reported at each release.
- Why: "We will clean it up later" only happens when later has a list.
