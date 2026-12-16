# 13 Code quality (COD)

Read when: writing, splitting or reviewing code. These rules hold for code written by a person or by an agent. The size limits, a caught error and the plain way hold on every size. The others follow the application size (how much there is to build), not the load, and high assurance switches them on as well.

The size limits are numbers in the project profile, so a project can adjust them once, with a reason. Each project supplies the lint configuration for its own language. `tests/architecture/README.md` shows an example.

### COD-01 Functions and files stay small
- Tiers: S M L
- Stage: code
- Type: hard (pipeline)
- Rule: Production code stays within the limits in the profile: lines per function, complexity, nesting depth, parameters per function (more become one named object), lines per file, and services injected into one class. Blank lines and comments do not count. Tests, generated files and migrations are excluded.
- Check: Lint stage in the pipeline with the profile's limits as errors. On an existing code base the count of findings is held by the ratchet (GOV-09).
- Why: Small units can be read, tested and reviewed. An agent also works more reliably, and more cheaply, on small files.

### COD-02 An exception to a size limit has a fixed, written reason
- Tiers: S M L
- Stage: code, review
- Type: hard (test)
- Rule: Only code that is long by nature (a schema, a route table, a contract, a dispatch table) or whose shape a framework fixes may exceed a limit. Each exception is a disable comment on that line or file with its reason. A disable comment names only the size rules, never another rule. "Hard to split" is not a reason.
- Check: Test over the code base fails on a disable comment without a reason, and on one that disables a rule outside the size rules. The number of exceptions is reported (`node scripts/guardrails.mjs report`).
- Why: A limit with free exceptions is a suggestion. Counting them shows whether the limit is holding.

### COD-03 A caught error is never dropped
- Tiers: S M L
- Stage: code
- Type: hard (pipeline)
- Rule: Every caught error is either shown to the person who started the action, as a short message, or logged with an event name and identifiers only. An empty catch, or a handler that returns nothing, is not allowed.
- Check: Lint rule in the pipeline that reports empty catch blocks and do-nothing failure handlers.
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
