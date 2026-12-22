# Architecture tests

Tests that check the structure of the system, not a feature. They turn guardrails marked hard (test) into something the pipeline enforces.

`node scripts/guardrails.mjs check` lists the active hard rules that have no test or pipeline step yet. A rule counts as covered when a source or pipeline file mentions its ID, so put the ID in the name of the test or pipeline step that proves it, and nowhere else outside the documentation: an ID in a configuration comment counts a check that does not exist (DLV-10).

## Start with these

| Rule | What the test does | Typical tool |
|---|---|---|
| BND-02 | Fails when a module imports another module's data-access code | dependency-cruiser or ESLint boundaries (JS/TS), ArchUnit (Java), NetArchTest (.NET), import-linter (Python) |
| BND-12 | Fails when domain code imports framework, database or client libraries, or a lower layer imports a higher one | The same architecture test tools, with layers configured |
| BND-13 | Fails when presentation code imports anything but the application layer (strict), or the database library (both styles) | The same tools |
| DAT-15 | Fails when code outside the data access layer imports the database library | The same tools, or a lint rule on imports |
| AIG-10 | Asks a question whose answer is only in another tenant's documents and asserts nothing of theirs is retrieved | Integration test against the real index |
| AIG-13 | Gives the agent a task needing a tool outside the allowlist, and one exceeding the step limit | Integration test with a stubbed model |
| BND-10 | Fails on a dependency that is not in the module map, and on any cycle | The same tools, with the allowed directions configured |
| BND-11 | Runs the core journeys with each optional module disabled in turn | Test suite run with a configuration matrix |
| SEC-12 | Sends another owner's identifier in body, path and query and expects refusal | API test |
| SEC-13 | Exceeds the rate limit on a normal and a sensitive endpoint and expects "too many requests" | API test |
| SEC-14 | Calls each gated endpoint with the entitlement off, then on | API test generated from the list of entitlements |
| DAT-12 | Exports and deletes one tenant and asserts a second tenant is unchanged | Integration test against a real database |
| SEC-02 | Lists every route and fails on one without an explicit access declaration | A test over the framework's route table |
| SEC-03 | Creates two tenants and proves neither can read, search or export the other's data; with a connection pool, serves both on one connection and finds nothing of the first in the second | Integration test against a real database |
| PRF-03 | Fails on an HTTP or database client created without a timeout | Lint rule, or a test over the client factory |
| BND-06 | Requests a page larger than the maximum and expects the capped size | API test |
| BND-05 | Sends the same request twice with one idempotency key and expects one record | API test |
| DAT-08 | Runs the main paths with marker values in personal fields and asserts they are absent from the logs | Integration test capturing log output |
| OBS-01 | Asserts one correlation ID on every log line of a request, including the job it queued | Integration test capturing log output |
| REL-09 | Starts the application without a required setting and expects a failed start naming the key; loads an oversized or malformed generated file and expects it rejected while the last good version stays active | Startup test, and a test on the loader |
| SEC-09 | Reads a stored password record and checks the algorithm and its parameters against the card | Integration test against a real database |
| SEC-10 | Signs in and finds the session cookie's attributes set and no token in the browser's storage | Browser test |
| SEC-19 | Signs in and gets a new session identifier; signs out and the old one is refused; replays one after the idle timeout | API test with a controllable clock |
| SEC-20 | Signs in to a privileged account with a password alone and gets no privileged session | API test |
| SEC-21 | Presents a token with no signature, a changed algorithm, the wrong audience and after expiry, and is refused each time | API test, where tokens are in use |
| SEC-22 | Compares the answers for a known and an unknown account at sign-in and reset; exceeds the failed-attempt limit; changes the e-mail without the current password | API test |
| DAT-22 | Reads one record twice, saves the first copy, saves the second and expects a conflict with the first save intact | API test |
| DAT-24 | Produces an outcome, publishes a changed rule, and works the old case out again from its record with the same result | Integration test against a real database |
| DAT-19 | Changes the owner's value after the copy was built, starts the commitment, and expects the owner's value or a refusal | Integration test against a real database and the copy |

Rules marked hard (pipeline), such as SEC-05, DLV-06, DAT-05 and ACC-01, are pipeline stages. Put the rule ID in the stage's name. ACC-01 also needs a manual keyboard and screen-reader pass before a release, recorded with the release; no pipeline stage replaces it.

## Code quality limits (COD-01 to COD-03)

These are lint configuration, per language. For JavaScript and TypeScript the size limits are core ESLint rules. Take the numbers from the project profile. Put the rule IDs in the name of the pipeline step that runs the linter, for example `Lint (COD-01, COD-03)`, so the report counts the check where it runs:

```js
// size limits, from docs/guardrails/project-profile.md
rules: {
  'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
  complexity: ['error', 10],
  'max-depth': ['error', 3],
  'max-params': ['error', 3],
  'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
  'no-empty': ['error', { allowEmptyCatch: false }], // a caught error is never dropped; add a rule for do-nothing handlers
}
```

With a band (COD-01), set the three banded rules at their edges here, and count the band with a second run of the linter at the targets, through its API, over the same files.

On an existing code base, start these as warnings, count them, and hold the count with the ratchet (GOV-09):

```
node scripts/guardrails.mjs ratchet COD-01 <number of findings>
```

Then turn the rules into errors one clean area at a time.

## Example shape

```
test('BND-02 modules do not import each other\'s repositories', () => {
  // use the architecture test tool for this stack
});
```

Which tests apply depends on the tier and the flags in the profile. Run `node scripts/guardrails.mjs list --type hard --checks` for this project's list.
