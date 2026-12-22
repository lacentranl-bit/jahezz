---
paths:
  - "**/*.{test,spec}.*"
  - "**/tests/**"
  - "**/e2e/**"
---

# Test code

- Assert outcomes a user or caller can observe, not implementation details (DLV-03).
- A bug fix starts with a test that fails for the bug (DLV-03).
- A test that enforces a hard guardrail carries the rule ID in its name or a test trait, for example `BND-05 repeat with same key creates one record`. Write a rule ID outside the documentation only where a test or step proves that rule: an ID in a configuration comment or a sample counts a check that does not exist (DLV-10).
- A sample that must break a rule on purpose goes in a fixture folder on the project's pinned list, never behind a disable comment (COD-02).
- Never weaken, skip or delete a failing test to get a pass. Fix the code, or raise it with the person (DLV-01).
- No real personal data and no real secrets in fixtures (SEC-01, DAT-08).
- Keep end-to-end tests few: one per critical journey (DLV-08).

Details: `node scripts/guardrails.mjs list --checks --type hard`
