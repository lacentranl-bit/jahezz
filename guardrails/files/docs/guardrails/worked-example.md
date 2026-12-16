# Worked example: how to reason with the guardrails

This is an illustration, not a template. It shows the reasoning on one imaginary product. Do not copy its answers into another project. Copy the questions.

## The product

A browser-based service sold first to one professional firm, whose own clients use it. About a thousand end users a year, fewer than ten at the same time. It holds personal and financial details, explains things to users with an AI model, has several domains of which some are sold as add-ons, and should later serve more firms and individual users.

Profile that follows: scale S, assurance high, all five flags yes.

The lesson of this profile: small load does not mean few rules. Scale keeps the architecture simple. Assurance keeps the care high.

## The two sizes, kept apart

The product above is small in both senses. Two other imaginary products show why load and the amount to build are separate dials. Run `node scripts/guardrails.mjs size --users <n> --rps <n> --modules <n>` to see where a product falls.

| Product | Numbers | Profile | What that means |
|---|---|---|---|
| A business application with many areas and few users | 35 modules, 500 users, 20 requests per second at peak | tier S, application size L | The structure rules switch on: one job per function, one rule in one place, a named owner per module, on top of one-way dependencies between modules. The ceiling stays at one deployable and one database. Nobody adds services because there are many modules (BND-01, GOV-08) |
| A public catalogue with heavy traffic | 3 modules, 1,500 requests per second at peak | tier L, application size S | The capacity rules switch on: the design states its numbers, load tests, known single points of failure (SCL-16, SCL-04, REL-08). The code stays one simple structure. Nobody adds layers because there is traffic |
| A few users, each starting slow work | 5 at a time, 2 requests per second, 90 seconds of processing per document | tier S, application size S | The request rate says nothing about the work behind it. The slow work leaves the request and runs as a job that is safe to run twice (BND-08, BND-09). The two sizes do not change |

## The questions, and how they were answered

| Someone proposes | Ask | Answer here | What would change it |
|---|---|---|---|
| An API gateway in front of the APIs | What problem does it solve, and do we have it now? (GOV-08) | It routes between services. There is one application, so nothing to route. The real needs (one public address, encryption, rate limits) are met by a reverse proxy (SEC-09, SEC-13) | Services split off, or an API opened to other organisations |
| A cache for speed | Which measurement shows the need? (SCL-01) | None. The budget is two seconds and the database answers directly | A critical path misses its budget under the load test |
| Microservices, one per domain | Which measured constraint does a separate deployable remove? (BND-01) | None. Domains become modules with one-way dependencies and a test that keeps them apart (BND-02, BND-10) | Several teams blocking each other's releases, or one module with a very different load |
| A message broker for emails and exports | Does the work need more than "later, reliably"? (BND-08) | No. A job table in the same database, with handlers that are safe to run twice (BND-09) | Modules become services, or volume outgrows the table |
| An event stream as the history of everything | What do we need the history for? | An audit trail of consequential actions, which is one table (OBS-07) | Many independent systems need to replay the same events |
| A second datastore for flexible or searchable data | Which access pattern can the primary one not serve? (DAT-14) | None yet. A structured column and the database's own search cover it | A measured query the primary datastore cannot serve within budget |
| A database per customer for isolation | What does isolation have to guarantee? (SEC-03, DAT-12) | No mixing, and export, archive, restore and delete per customer. A tenant column enforced in the data layer plus a tested per-tenant lifecycle gives that | A customer contract that demands physical separation |
| "It is only one customer, add tenancy later" | What does adding it later cost? | Every table and query reworked. So the flag is yes from day one, and a single user is a tenant of one | Nothing. This one is cheaper now |
| Nightly backup is enough | How much work may users lose, separately from how long it may be down? (REL-01, REL-05) | Two days of downtime is acceptable, an hour of lost work is not. So continuous backup with point-in-time restore, and a recycle period for user deletions (DAT-13) | Data that users can easily re-enter |
| Hide the features a customer has not bought | Where is the check? (SEC-14) | On the server, in one function, off by default, tested on and off. Hiding the button is presentation only | Nothing. This holds at any size |
| Let the AI apply filters and explain content | Does it suggest or decide, and can the user see and undo it? (AIG-01, AIG-09) | Filtering is low risk and reversible, so it acts and shows what it did. Explanations are relied upon, so they are labelled, logged and checked against an evaluation set (AIG-02, AIG-03, AIG-06) | An AI output that triggers something irreversible: then a person confirms first |
| Put presentation, application and data access on separate servers | Must a layer scale separately, sit in another security zone, or be released by another team? (GOV-08) | No. Layers are a logical grouping inside one application, and only the database runs separately | One of those three becomes true |
| Let handlers query the database for simple screens | What would the skipped layer have checked? (BND-13, DAT-15) | Tenant scoping and permissions. So strict layering for every write, and reads still go through data access | A read-only screen with no tenant or permission logic, on a product with standard assurance |
| A retrieval pipeline with a vector database for the AI explanations | Does the content fit in the prompt, or would plain search do? Where must the index live? (GOV-08, DAT-14) | Start with the content in the prompt or a search in the primary datastore. If retrieval is needed, the index lives there too, and permissions are applied in the retrieval query (AIG-10) | The content outgrows the prompt and plain search misses on the evaluation set |
| A content delivery network in front of everything | What is the same for every visitor? (SCL-12) | Only the static files. They may go through one. Every response behind the login is marked as not to be stored by a shared cache | Users far away with a measured slow path |
| A read replica to spread the load | Which resource is exhausted, and which reads may lag? (SCL-01, SCL-08) | None is exhausted with ten users at a time. One database, and no stale reads to reason about | The database measured as the constraint on read paths |
| Shard the data by customer, ready for growth | Which earlier step was measured and found short? (SCL-10) | None. The tenant column already separates customers, and one server holds them all | Tier L, after indexes, a cache, a replica and partitioning |
| A public storage location, so documents load fast | Who may open the link? (SEC-18) | Only the person with permission. Private storage, and links that expire within minutes | Files that are public by nature, such as a logo |
| Let the server fetch any link a user pastes | Where could that address point? (SEC-16) | At the internal network. So the address is resolved and checked first, and redirects are checked again | Nothing. This holds at any size |
| Keep the backups in the same account, it is simpler | What destroys the original, and does it reach the backup too? (REL-12) | A leaked credential or a wrong delete command would. So backups go to a separate account, locked against deletion, with the stored files included | Nothing. This holds at any size |
| Take the payment, then save the order | What if the second step fails? (DAT-18) | The customer has paid for nothing. So the order is saved first as pending, the payment call is safe to repeat, and a job finishes or refunds what is left halfway | An operation that touches only one system |
| Design for a hundred concurrent users from the start | What is the load in the next twelve months? | Under ten. Test at today's peak with headroom, keep the application stateless, and write down the growth trigger (SCL-01, SCL-02) | The growth trigger fires |
| Keeping the sign-in token in the browser's local storage, because a tutorial said it avoids forged requests | What does the standard say? (SEC-10, SEC-23) | It trades forged requests for theft by any script on the page. The framework's session in an HttpOnly cookie, with its forgery protection on | Nothing: this is not a question of scale |
| Showing the price from the search results at checkout | Who owns the price, and is this copy confirmed? (DAT-19) | The search result is an estimate. Checkout reads the price from its owner, and the screen says so if it changed | Nothing: every scale confirms before a commitment |
| Administrators signing in with a password only, for now | Whose account would hurt most if taken over? (SEC-20) | A second factor for every privileged account from the first release | Nothing: privileged accounts need it on every scale |
| Copying last night's production database into the test environment to chase a bug | Who can open the test environment, and what was the data collected for? (DAT-21) | More people and fewer controls than production, and not the purpose the data was given for. Made-up data; an anonymised copy only as a recorded exception with an end date | Nothing: this holds wherever there is personal data |
| Recognising a returning user by the e-mail address the identity provider sends | Which value does the provider promise will never change or be given to someone else? (SEC-23) | Only the issuer and the subject together. The e-mail address is contact data | Nothing: this is not a question of scale |
| Editing the calculation rules in place when the regulation changes | Can last month's result still be explained? (DAT-24) | Not once the rules it used are gone. A new version with a starting date, and every result records its version and its inputs | Nothing: this holds wherever results depend on rules that change |
| Two colleagues have the same case open and both press save | Whose work is lost, and does anyone find out? (DAT-22) | The first one's, silently. So the record carries a version, the second save gets a conflict, and the screen says the case has changed | A record only one person can ever change |

## The pattern behind the answers

1. Name the need behind the proposal, in one sentence.
2. Ask whether the project has that need now, and what the evidence is.
3. If yes, take the simplest thing the tier allows that meets it.
4. If no, write down the trigger that would make it a yes, and move on.
5. If the simplest thing is above the tier's ceiling, that is a decision record for a person, not a workaround.
6. When the need behind something already built has gone, ask the same questions again. What no longer has a reason is removed by a decision of its own (GOV-10).
